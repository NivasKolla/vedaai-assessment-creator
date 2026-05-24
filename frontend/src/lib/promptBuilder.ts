import type { AssignmentPayload, SectionConfig } from "@/types";

const QTYPE_DESC: Record<string, string> = {
  mcq:       "Multiple Choice Questions (4 options A–D, mark the correct answer)",
  short:     "Short Answer Questions (2–4 lines expected from student)",
  long:      "Long Answer / Essay Questions (detailed response required)",
  truefalse: "True or False Questions",
  fillblank: "Fill in the Blank (use ___ in question text)",
  matchcol:  "Match the Column (provide matchPairs array with left/right)",
};

export function buildPrompt(payload: AssignmentPayload): string {
  const sectionLines = payload.sections
    .map((s: SectionConfig, i: number) => {
      const letter = String.fromCharCode(65 + i);
      return `  Section ${letter}: ${s.count} × "${QTYPE_DESC[s.qtype] || s.qtype}", ${s.marks} marks each, difficulty: ${s.difficulty}`;
    })
    .join("\n");

  const refMaterial = payload.fileContent
    ? `\n- Reference material (first 800 chars):\n${payload.fileContent.slice(0, 800)}`
    : "";

  return `You are an expert academic exam paper generator. Return ONLY a valid JSON object — no markdown, no preamble, no explanation.

Assignment:
- Title: ${payload.title}
- Subject: ${payload.subject}
- Grade/Level: ${payload.grade}
- Total Marks: ${payload.totalMarks}
- Overall Difficulty: ${payload.difficulty}
- Additional Instructions: ${payload.instructions || "none"}${refMaterial}

Sections to generate:
${sectionLines}

Return ONLY this exact JSON structure (no extra fields, no omissions):
{
  "paperTitle": "string",
  "subject": "string",
  "grade": "string",
  "totalMarks": number,
  "duration": "string (e.g. '2 Hours 30 Minutes')",
  "generalInstructions": ["string", "..."],
  "sections": [
    {
      "id": "A",
      "title": "Section A",
      "type": "e.g. Multiple Choice Questions",
      "instruction": "e.g. Attempt all questions. Each question carries 2 marks.",
      "totalMarks": number,
      "questions": [
        {
          "no": 1,
          "text": "Full question text here?",
          "type": "mcq",
          "difficulty": "easy",
          "marks": 2,
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "answer": "A",
          "matchPairs": [{"left": "...", "right": "..."}]
        }
      ]
    }
  ]
}

Critical rules:
1. Generate EXACTLY the number of questions specified per section (no more, no less).
2. difficulty per question must be: easy, medium, or hard (never "mixed").
3. MCQ: include "options" (4 items) + "answer" field.
4. True/False: options: ["A) True", "B) False"], answer: "A" or "B".
5. matchcol: include "matchPairs" array with 5–6 pairs. Do NOT include options.
6. fillblank: embed ___ in the question text. No options needed.
7. short/long: no options, no matchPairs needed.
8. When difficulty is "mixed", vary question difficulties across easy/medium/hard.
9. All questions must be relevant to ${payload.subject} at ${payload.grade} level.
10. Return ONLY the raw JSON object. No code fences, no prose.`;
}
