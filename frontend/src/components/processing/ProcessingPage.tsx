"use client";
import React, { useEffect } from "react";
import { useJob } from "@/store/assessmentStore";
import { useWebSocket } from "@/hooks/useWebSocket";
import { ProgressRing } from "@/components/ui/ProgressRing";

export function ProcessingPage() {
  const job = useJob();
  useWebSocket(job.jobId);  // ← real WebSocket client with reconnect

  return (
    <div className="page">
      <div className="proc-container">
        {/* Animated ring */}
        <div className="proc-ring-wrap">
          <ProgressRing progress={job.progress} size={108} stroke={7} />
        </div>

        <h1 className="proc-title">Generating Your Paper</h1>
        <p className="proc-sub">
          Claude AI is crafting a structured, exam-ready question paper…
        </p>

        {/* Progress bar */}
        <div className="prog-track" role="progressbar"
          aria-valuenow={job.progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="prog-fill" style={{ width: `${job.progress}%` }} />
        </div>

        {/* Current step */}
        <p className="proc-step">{job.currentStep}</p>

        {/* WebSocket status badge */}
        <div className={`ws-badge ${job.wsConnected ? "ws-on" : "ws-off"}`}>
          <span className="ws-dot" />
          {job.wsConnected
            ? "WebSocket connected — receiving live updates"
            : "Connecting to WebSocket…"}
        </div>

        {/* Job ID */}
        {job.jobId && (
          <p className="proc-jobid">
            Job ID: <code>{job.jobId}</code>
          </p>
        )}

        {/* Completed steps */}
        {job.steps.length > 0 && (
          <div className="done-steps">
            {job.steps.map((s, i) => (
              <div key={i} className="done-step">
                <span className="done-check">✓</span>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {job.status === "failed" && job.error && (
          <div className="proc-error">
            ⚠ Generation failed: {job.error}
          </div>
        )}
      </div>
    </div>
  );
}
