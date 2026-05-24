import { WebSocket, WebSocketServer } from "ws";
import type { IncomingMessage } from "http";

type WSPayload =
  | { type: "connected";  jobId: string }
  | { type: "progress";   jobId: string; step: string; progress: number }
  | { type: "complete";   jobId: string; paper: object }
  | { type: "error";      jobId: string; error: string };

class WSManager {
  private clients = new Map<string, Set<WebSocket>>();

  /** Register a client for a jobId */
  register(jobId: string, ws: WebSocket): void {
    if (!this.clients.has(jobId)) this.clients.set(jobId, new Set());
    this.clients.get(jobId)!.add(ws);

    ws.on("close", () => {
      this.clients.get(jobId)?.delete(ws);
      if (this.clients.get(jobId)?.size === 0) this.clients.delete(jobId);
    });

    this.send(jobId, { type: "connected", jobId });
  }

  /** Send message to all clients subscribed to a jobId */
  send(jobId: string, payload: WSPayload): void {
    const msg  = JSON.stringify(payload);
    const subs = this.clients.get(jobId);
    if (!subs) return;

    for (const ws of subs) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(msg, (err) => {
          if (err) console.error(`[WS] Send error for job ${jobId}:`, err.message);
        });
      }
    }
  }

  progress(jobId: string, step: string, progress: number): void {
    this.send(jobId, { type: "progress", jobId, step, progress });
  }

  complete(jobId: string, paper: object): void {
    this.send(jobId, { type: "complete", jobId, paper });
  }

  error(jobId: string, error: string): void {
    this.send(jobId, { type: "error", jobId, error });
  }

  /** Attach to an HTTP server */
  attach(wss: WebSocketServer): void {
    wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
      const url    = new URL(req.url ?? "/", "http://localhost");
      const jobId  = url.searchParams.get("jobId");

      if (!jobId) {
        ws.close(1008, "jobId query param required");
        return;
      }

      console.log(`[WS] Client connected for job ${jobId}`);
      this.register(jobId, ws);

      ws.on("error", (e) => console.error(`[WS] Error for job ${jobId}:`, e.message));
    });
  }
}

export const wsManager = new WSManager();
