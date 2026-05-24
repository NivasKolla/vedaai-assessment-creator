"use client";
import React, { useState, lazy, Suspense } from "react";
import { useAssessmentStore, usePaper, useAssignment, useJob } from "@/store/assessmentStore";
import { useGenerateAssignment } from "@/hooks/useGenerateAssignment";
import { ExamPaper } from "./ExamPaper";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";

// Lazy-load PDF renderer (large bundle)
const PDFDownloadLink = lazy(() =>
  import("@react-pdf/renderer").then((m) => ({ default: m.PDFDownloadLink }))
);
const PaperPDFDocument = lazy(() =>
  import("@/components/pdf/PaperPDFDocument").then((m) => ({ default: m.PaperPDFDocument }))
);

export function OutputPage() {
  const paper      = usePaper();
  const assignment = useAssignment();
  const job        = useJob();
  const store      = useAssessmentStore();
  const { regenerate } = useGenerateAssignment();
  const [regenLoading, setRegenLoading] = useState(false);

  if (!paper) return null;

  // ── Stats ──
  const allQs  = paper.sections?.flatMap((s) => s.questions ?? []) ?? [];
  const easy   = allQs.filter((q) => q.difficulty === "easy").length;
  const medium = allQs.filter((q) => q.difficulty === "medium").length;
  const hard   = allQs.filter((q) => q.difficulty === "hard").length;
  const total  = allQs.length;

  const handleRegenFull = async () => {
    setRegenLoading(true);
    await regenerate();
    setRegenLoading(false);
  };

  const handleRegenSection = async (sectionId: string) => {
    console.log(`Regenerating section ${sectionId}`);
    // For full regen in demo; production would call /api/assignments/:jobId/regenerate-section
    await handleRegenFull();
  };

  const pdfFileName = `${paper.paperTitle.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`;

  return (
    <div className="page">
      {/* ── Output Header ── */}
      <div className="out-header">
        <div>
          <h1 className="out-title">Question Paper</h1>
          <div className="diff-legend">
            <span className="diff-pill easy">🟢 {easy} Easy</span>
            <span className="diff-pill medium">🟡 {medium} Moderate</span>
            <span className="diff-pill hard">🔴 {hard} Hard</span>
            <span className="diff-pill total">{total} Total Questions</span>
          </div>
        </div>

        {/* ── Action Bar ── */}
        <div className="action-bar">
          {/* PDF Download via @react-pdf/renderer */}
          <Suspense fallback={
            <button className="btn-outline" disabled>⏳ Loading PDF…</button>
          }>
            <PDFDownloadLink
              document={<PaperPDFDocument paper={paper} dueDate={assignment.dueDate} />}
              fileName={pdfFileName}
              className="btn-outline"
            >
              {({ loading }: { loading: boolean }) =>
                loading ? "⏳ Preparing PDF…" : "⬇ Download PDF"
              }
            </PDFDownloadLink>
          </Suspense>

          {/* Browser print fallback */}
          <button className="btn-outline" onClick={() => window.print()}>
            🖨 Print
          </button>

          {/* Regenerate full paper */}
          <button
            className="btn-regen"
            onClick={handleRegenFull}
            disabled={regenLoading}
          >
            {regenLoading ? "⏳ Regenerating…" : "↺ Regenerate Paper"}
          </button>

          {/* New paper */}
          <button className="btn-primary" onClick={() => store.reset()}>
            ＋ New Paper
          </button>
        </div>
      </div>

      {/* ── Exam Paper ── */}
      <ExamPaper
        paper={paper}
        dueDate={assignment.dueDate}
        onRegenSec={handleRegenSection}
      />

      {/* ── Summary Card ── */}
      <div className="card summary-card">
        <div className="card-title">
          <span className="ct-ic">📊</span> Paper Summary
        </div>
        <div className="summary-grid">
          {[
            { label: "Total Questions", value: total },
            { label: "Total Marks",     value: paper.totalMarks },
            { label: "Sections",        value: paper.sections?.length ?? 0 },
            { label: "Duration",        value: paper.duration },
            { label: "Job ID",          value: job.jobId?.slice(0, 8) + "…" },
            { label: "Grade",           value: paper.grade },
          ].map((m) => (
            <div key={m.label} className="summary-cell">
              <p className="summary-label">{m.label}</p>
              <p className="summary-value">{m.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
