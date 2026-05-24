"use client";
import React, { useState, useRef, useCallback } from "react";
import { useAssessmentStore, useAssignment, useErrors } from "@/store/assessmentStore";
import { useGenerateAssignment } from "@/hooks/useGenerateAssignment";
import { useWebSocket } from "@/hooks/useWebSocket";
import { validateAssignment } from "@/lib/validation";
import type { QuestionType, Difficulty, SectionConfig } from "@/types";

const QTYPES: { id: QuestionType; label: string; icon: string }[] = [
  { id: "mcq",       label: "Multiple Choice", icon: "◉"   },
  { id: "short",     label: "Short Answer",    icon: "✏"   },
  { id: "long",      label: "Long Answer",     icon: "📝"  },
  { id: "truefalse", label: "True / False",    icon: "⚖"   },
  { id: "fillblank", label: "Fill in Blank",   icon: "___" },
  { id: "matchcol",  label: "Match Column",    icon: "↔"   },
];

const DIFFS: Difficulty[] = ["easy", "medium", "hard", "mixed"];

const GRADES = [
  "Grade 1–3","Grade 4–6","Grade 7–8","Grade 9–10",
  "Grade 11–12","Undergraduate","Postgraduate",
];

const SUBJECTS = [
  "Mathematics","Physics","Chemistry","Biology","History",
  "Geography","English","Computer Science","Economics","Other",
];

export function CreatePage() {
  const assignment = useAssignment();
  const errors     = useErrors();
  const store      = useAssessmentStore();
  const { generate } = useGenerateAssignment();
  const [loading, setLoading] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = useCallback(<K extends keyof typeof assignment>(
    key: K, val: typeof assignment[K]
  ) => store.setField(key, val), [store]);

  const activeQTs = QTYPES.filter((q) => assignment.questionTypes.includes(q.id));

  const handleFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      store.setFileContent(e.target?.result as string, file.name);
    };
    reader.readAsText(file);
  };

  const handleSubmit = async () => {
    if (loading) return;
    setLoading(true);
    try { await generate(); }
    finally { setLoading(false); }
  };

  const totalQs = assignment.sections.reduce((a, s) => a + (Number(s.count) || 0), 0);
  const totalMk = assignment.sections.reduce((a, s) => a + (Number(s.count) || 0) * (Number(s.marks) || 0), 0);

  return (
    <div className="page">
      <div className="ph fu">
        <h1>Create Assessment</h1>
        <p>Configure your assignment — Claude AI generates a structured, exam-ready question paper.</p>
      </div>

      {/* ASSIGNMENT DETAILS */}
      <div className="card fu fu1">
        <div className="ct"><span className="ct-ic">📋</span>Assignment Details</div>
        <div className="fg2">
          <div className="fc full">
            <label>Assignment Title <span className="req">*</span></label>
            <input type="text" value={assignment.title}
              placeholder="e.g. Mid-Term Physics Examination 2025"
              className={errors.title ? "err-f" : ""}
              onChange={(e) => set("title", e.target.value)} />
            {errors.title && <span className="em">{errors.title}</span>}
          </div>
          <div className="fc">
            <label>Subject <span className="req">*</span></label>
            <select value={assignment.subject} className={errors.subject ? "err-f" : ""}
              onChange={(e) => set("subject", e.target.value)}>
              <option value="">Select subject…</option>
              {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
            {errors.subject && <span className="em">{errors.subject}</span>}
          </div>
          <div className="fc">
            <label>Grade / Level <span className="req">*</span></label>
            <select value={assignment.grade} className={errors.grade ? "err-f" : ""}
              onChange={(e) => set("grade", e.target.value)}>
              <option value="">Select grade…</option>
              {GRADES.map((g) => <option key={g}>{g}</option>)}
            </select>
            {errors.grade && <span className="em">{errors.grade}</span>}
          </div>
          <div className="fc">
            <label>Due Date</label>
            <input type="date" value={assignment.dueDate}
              onChange={(e) => set("dueDate", e.target.value)} />
          </div>
          <div className="fc">
            <label>Total Marks <span className="req">*</span></label>
            <input type="number" min="1" value={assignment.totalMarks} placeholder="e.g. 100"
              className={errors.totalMarks ? "err-f" : ""}
              onChange={(e) => set("totalMarks", e.target.value)} />
            {errors.totalMarks && <span className="em">{errors.totalMarks}</span>}
          </div>
        </div>
      </div>

      {/* QUESTION TYPES */}
      <div className="card fu fu2">
        <div className="ct"><span className="ct-ic">❓</span>Question Types</div>
        <div className="qgrid">
          {QTYPES.map((qt) => {
            const on = assignment.questionTypes.includes(qt.id);
            return (
              <div key={qt.id} className={`qchip ${on ? "on" : ""}`}
                onClick={() => store.toggleQType(qt.id)}>
                <span style={{ fontSize: 14 }}>{qt.icon}</span>
                <span className="qchip-lbl">{qt.label}</span>
                <span className="qck">{on ? "✓" : ""}</span>
              </div>
            );
          })}
        </div>
        {errors.qtypes && (
          <span className="em" style={{ display: "block", marginTop: 8 }}>{errors.qtypes}</span>
        )}
      </div>

      {/* OVERALL DIFFICULTY */}
      <div className="card fu fu2">
        <div className="ct"><span className="ct-ic">⚡</span>Overall Difficulty</div>
        <div className="drow">
          {DIFFS.map((d) => (
            <button key={d}
              className={`dbtn d-${d} ${assignment.difficulty === d ? "on" : ""}`}
              onClick={() => set("difficulty", d)}>
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* PAPER SECTIONS */}
      <div className="card fu fu3">
        <div className="ct" style={{ justifyContent: "space-between" }}>
          <span><span className="ct-ic">🗂</span>Paper Sections</span>
          {totalQs > 0 && (
            <span style={{ fontSize: 12, color: "var(--ink3)", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>
              {totalQs} Qs · {totalMk} marks planned
            </span>
          )}
        </div>

        {!assignment.questionTypes.length ? (
          <p style={{ fontSize: 13, color: "var(--ink3)", textAlign: "center", padding: ".75rem 0" }}>
            ← Select question types above, then add sections.
          </p>
        ) : (
          <>
            {assignment.sections.length > 0 && (
              <div className="sec-hdr-row">
                <div />
                <span className="col-hdr">Type</span>
                <span className="col-hdr"># Qs</span>
                <span className="col-hdr">Marks</span>
                <span className="col-hdr">Difficulty</span>
                <div />
              </div>
            )}
            {assignment.sections.map((sec, i) => (
              <div className="sec-row" key={sec.id}>
                <div className="sec-ltr">{String.fromCharCode(65 + i)}</div>
                <select value={sec.qtype}
                  onChange={(e) => store.updateSection(i, { ...sec, qtype: e.target.value as QuestionType })}>
                  {activeQTs.map((qt) => (
                    <option key={qt.id} value={qt.id}>{qt.label}</option>
                  ))}
                </select>
                <input type="number" min="1" max="30" value={sec.count}
                  onChange={(e) => store.updateSection(i, { ...sec, count: Number(e.target.value) })} />
                <input type="number" min="1" max="50" value={sec.marks}
                  onChange={(e) => store.updateSection(i, { ...sec, marks: Number(e.target.value) })} />
                <select value={sec.difficulty}
                  onChange={(e) => store.updateSection(i, { ...sec, difficulty: e.target.value as Difficulty })}>
                  {DIFFS.map((d) => (
                    <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                  ))}
                </select>
                <button className="rm" onClick={() => store.removeSection(i)} aria-label="Remove section">✕</button>
              </div>
            ))}
            <button className="add-sec" onClick={() => {
              store.addSection({
                id:         Date.now().toString(),
                qtype:      assignment.questionTypes[0] as QuestionType,
                count:      5,
                marks:      2,
                difficulty: "mixed",
              });
            }}>
              ＋ Add Section
            </button>
          </>
        )}
        {errors.sections && (
          <span className="em" style={{ display: "block", marginTop: 8 }}>{errors.sections}</span>
        )}
      </div>

      {/* FILE UPLOAD */}
      <div className="card fu fu4">
        <div className="ct">
          <span className="ct-ic">📎</span>Source Material
          <span style={{ fontSize: 11, color: "var(--ink3)", textTransform: "none", letterSpacing: 0, fontWeight: 400, marginLeft: 4 }}>
            (optional)
          </span>
        </div>
        <div
          className={`fdrop ${drag ? "drag" : ""}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
        >
          <div className="fdrop-ic">☁</div>
          <div className="fdrop-txt">Drop a PDF or TXT file here, or click to browse</div>
          <div className="fdrop-sub">AI uses it as reference context for question generation</div>
          {assignment.fileName && (
            <div className="fname">📄 {assignment.fileName}</div>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".pdf,.txt"
          style={{ display: "none" }}
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
      </div>

      {/* ADDITIONAL INSTRUCTIONS */}
      <div className="card fu fu5">
        <div className="ct"><span className="ct-ic">💡</span>Additional Instructions</div>
        <textarea
          value={assignment.instructions}
          rows={3}
          placeholder="e.g. Focus on chapters 5–8, include application-based questions, avoid calculus…"
          onChange={(e) => set("instructions", e.target.value)}
        />
      </div>

      <div className="btn-row fu fu6">
        <button className="btn-s" onClick={() => store.reset()}>↺ Reset</button>
        <button className="btn-p" disabled={loading} onClick={handleSubmit}>
          {loading ? "⏳ Submitting…" : "✦ Generate Question Paper"}
        </button>
      </div>
    </div>
  );
}
