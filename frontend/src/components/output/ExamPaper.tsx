"use client";
import React from "react";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";
import type { GeneratedPaper, PaperSection, Question } from "@/types";

/* ── Individual Question ── */
function QuestionCard({ q, no }: { q: Question; no: number }) {
  return (
    <div className="q-card">
      <span className="q-no">Q{no}.</span>

      <div className="q-body">
        <p className="q-text">{q.text}</p>

        {/* MCQ / True-False options */}
        {q.options && q.options.length > 0 && (
          <div className="q-options">
            {q.options.map((opt, i) => (
              <span key={i} className="q-opt">{opt}</span>
            ))}
          </div>
        )}

        {/* Match the column */}
        {q.matchPairs && q.matchPairs.length > 0 && (
          <div className="q-match">
            <div className="q-match-col">
              <p className="q-match-hdr">Column A</p>
              {q.matchPairs.map((p, i) => (
                <p key={i} className="q-match-row">
                  ({i + 1}) {p.left}
                </p>
              ))}
            </div>
            <div className="q-match-col">
              <p className="q-match-hdr">Column B</p>
              {q.matchPairs.map((p, i) => (
                <p key={i} className="q-match-row">
                  ({String.fromCharCode(97 + i)}) {p.right}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="q-meta">
        <DifficultyBadge difficulty={q.difficulty ?? "easy"} />
        <span className="q-marks">
          <strong>[{q.marks}]</strong> {q.marks === 1 ? "mark" : "marks"}
        </span>
      </div>
    </div>
  );
}

/* ── Section Block ── */
function SectionBlock({
  sec,
  startNo,
  onRegenerate,
}: {
  sec:          PaperSection;
  startNo:      number;
  onRegenerate: (id: string) => void;
}) {
  return (
    <div className="paper-sec">
      <div className="sec-header">
        <div className="sec-badge-wrap">
          <span className="sec-badge">Section {sec.id}</span>
          <div>
            <p className="sec-type">{sec.type}</p>
            <p className="sec-instr">{sec.instruction}</p>
          </div>
        </div>
        <div className="sec-right">
          <span className="sec-total-marks">{sec.totalMarks} marks</span>
          <button
            className="btn-regen-sec"
            onClick={() => onRegenerate(sec.id)}
            title={`Regenerate Section ${sec.id}`}
          >
            ↺ Regen
          </button>
        </div>
      </div>

      <div className="q-list">
        {sec.questions?.map((q, i) => (
          <QuestionCard key={i} q={q} no={startNo + i} />
        ))}
      </div>
    </div>
  );
}

/* ── Full Exam Paper ── */
interface Props {
  paper:        GeneratedPaper;
  dueDate?:     string;
  onRegenSec:   (id: string) => void;
}

export function ExamPaper({ paper, dueDate, onRegenSec }: Props) {
  let qCounter = 1;

  return (
    <div className="exam-paper" id="exam-paper">
      {/* ── Header ── */}
      <div className="paper-header">
        <p className="paper-school">Academic Examination · {new Date().getFullYear()}</p>
        <h1 className="paper-title">{paper.paperTitle}</h1>
        <p className="paper-subject">{paper.subject}</p>
      </div>

      {/* ── Meta strip ── */}
      <div className="paper-meta">
        <span><strong>Class:</strong> {paper.grade}</span>
        <span><strong>Time:</strong> {paper.duration}</span>
        <span><strong>Max Marks:</strong> {paper.totalMarks}</span>
        <span><strong>Date:</strong> {dueDate || new Date().toLocaleDateString()}</span>
      </div>

      {/* ── Student info ── */}
      <div className="student-info">
        <div className="stu-field">
          <label>Student Name</label>
          <div className="stu-line" />
        </div>
        <div className="stu-field">
          <label>Roll Number</label>
          <div className="stu-line" />
        </div>
        <div className="stu-field">
          <label>Section</label>
          <div className="stu-line" />
        </div>
      </div>

      {/* ── General Instructions ── */}
      {paper.generalInstructions?.length > 0 && (
        <div className="gen-instr">
          <p className="gi-title">General Instructions</p>
          <ol>
            {paper.generalInstructions.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ol>
        </div>
      )}

      {/* ── Sections ── */}
      {paper.sections?.map((sec) => {
        const startNo = qCounter;
        qCounter += sec.questions?.length ?? 0;
        return (
          <SectionBlock
            key={sec.id}
            sec={sec}
            startNo={startNo}
            onRegenerate={onRegenSec}
          />
        );
      })}
    </div>
  );
}
