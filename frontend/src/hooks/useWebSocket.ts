import { useEffect, useRef, useCallback } from "react";
import { useAssessmentStore } from "@/store/assessmentStore";
import type { GeneratedPaper } from "@/types";

const WS_URL    = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000";
const MAX_RETRY = 5;
const RETRY_MS  = [1000, 2000, 4000, 8000, 16000];

type WSMessage =
  | { type: "connected";  jobId: string }
  | { type: "progress";   jobId: string; step: string; progress: number }
  | { type: "complete";   jobId: string; paper: GeneratedPaper }
  | { type: "error";      jobId: string; error: string };

export function useWebSocket(jobId: string | null) {
  const wsRef       = useRef<WebSocket | null>(null);
  const retryCount  = useRef(0);
  const retryTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldRetry = useRef(true);

  const { setJob, addJobStep, setPaper, setView } = useAssessmentStore.getState();

  const connect = useCallback(() => {
    if (!jobId || !shouldRetry.current) return;

    const url = `${WS_URL}?jobId=${jobId}`;
    const ws  = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log(`[WS] Connected for job ${jobId}`);
      retryCount.current = 0;
      setJob({ wsConnected: true, error: null });
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const msg: WSMessage = JSON.parse(event.data as string);

        switch (msg.type) {
          case "connected":
            setJob({ wsConnected: true });
            break;

          case "progress":
            setJob({
              progress:    msg.progress,
              currentStep: msg.step,
              status:      "processing",
            });
            addJobStep(msg.step);
            break;

          case "complete":
            setJob({ progress: 100, currentStep: "Done!", status: "done", wsConnected: false });
            setPaper(msg.paper);
            setTimeout(() => setView("output"), 600);
            ws.close(1000, "done");
            break;

          case "error":
            setJob({ status: "failed", error: msg.error, wsConnected: false });
            ws.close(1000, "error");
            break;
        }
      } catch (e) {
        console.error("[WS] Parse error:", e);
      }
    };

    ws.onerror = (e) => {
      console.error("[WS] Error:", e);
      setJob({ wsConnected: false });
    };

    ws.onclose = (event) => {
      setJob({ wsConnected: false });

      if (event.code !== 1000 && shouldRetry.current && retryCount.current < MAX_RETRY) {
        const delay = RETRY_MS[retryCount.current] ?? 16000;
        console.log(`[WS] Reconnecting in ${delay}ms (attempt ${retryCount.current + 1})`);
        retryCount.current++;
        retryTimer.current = setTimeout(connect, delay);
      }
    };
  }, [jobId, setJob, addJobStep, setPaper, setView]);

  useEffect(() => {
    if (!jobId) return;
    shouldRetry.current = true;
    connect();

    return () => {
      shouldRetry.current = false;
      if (retryTimer.current) clearTimeout(retryTimer.current);
      if (wsRef.current) {
        wsRef.current.close(1000, "unmount");
        wsRef.current = null;
      }
    };
  }, [jobId, connect]);

  const disconnect = useCallback(() => {
    shouldRetry.current = false;
    wsRef.current?.close(1000, "manual");
  }, []);

  return { disconnect };
}
