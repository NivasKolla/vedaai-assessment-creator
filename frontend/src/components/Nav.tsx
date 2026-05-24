"use client";
import React from "react";
import { useView } from "@/store/assessmentStore";
import type { AppView } from "@/types";

const STEPS: { id: AppView; label: string }[] = [
  { id: "create",     label: "Create Assignment" },
  { id: "processing", label: "AI Generating"     },
  { id: "output",     label: "View Paper"         },
];

export function Nav() {
  const view = useView();
  const idx  = STEPS.findIndex((s) => s.id === view);

  return (
    <nav className="nav">
      <div className="nav-logo">
        <div className="logo-mark">⚡</div>
        <span className="logo-text">VedaAI</span>
      </div>
      <span className="nav-pill">Assessment Creator</span>

      <ol className="nav-steps" aria-label="Progress">
        {STEPS.map((step, i) => (
          <li key={step.id}
            className={`nav-step ${i === idx ? "active" : ""} ${i < idx ? "done" : ""}`}
            aria-current={i === idx ? "step" : undefined}
          >
            <span className="step-num">
              {i < idx ? "✓" : i + 1}
            </span>
            <span className="step-label">{step.label}</span>
            {i < STEPS.length - 1 && <span className="step-sep" aria-hidden>›</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
