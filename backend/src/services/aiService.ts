import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config";
import type { AssignmentPayload, GeneratedPaper } from "../utils/types";

const client = new Anthropic({ apiKey: config.anthropicKey });

const QTYPE_DESC: Record<string, string> = {
  mcq:       "Multiple Choice Questions (4 options A–D, mark the correct answer)",
  short:     "Short Answer Questions (2–4 lines expected from student)",
  long:      "Long Answer / Essay Questions",
  truefalse: "True or False Questions (options: A) True, B) False)",
  fillblank: "Fill in the Blank (use ___ in question text)",
  matchcol:  "Match the Column (provide matchPairs with left/right strings)",
};

function buildPrompt(payload: AssignmentPayload): string {
  const sectionLines = payload.sections
    .map((s, i) => {
      const letter = String.fromCharCode(65 + i);
      return `  Section ${letter}: ${s.count} × "${QTYPE_DESC[s.qtype] || s.qtype}", ${s.marks} marks each, difficulty: ${s.difficulty}`;
    })
    .join("\n");

  const ref = payload.fileContent
    ? `\n- Reference material:\n${payload.fileContent.slice(0, 800)}`
    : "";

  return `You are an expert academic exam paper generator. Return ONLY a valid JSON object — no markdown, no explanation.

Assignment:
- Title: ${payload.title}
- Subject: ${payload.subject}
- Grade/Level: ${payload.grade}
- Total Marks: ${payload.totalMarks}
- Overall Difficulty: ${payload.difficulty}
- Additional Instructions: ${payload.instructions || "none"}${ref}

Sections:
${sectionLines}

Return EXACTLY this JSON shape (no extra keys):
{
  "paperTitle": "string",
  "subject": "string",
  "grade": "string",
  "totalMarks": number,
  "duration": "string (e.g. '2 Hours 30 Minutes')",
  "generalInstructions": ["string"],
  "sections": [
    {
      "id": "A",
      "title": "Section A",
      "type": "short type label",
      "instruction": "Attempt all questions. Each question carries X marks.",
      "totalMarks": number,
      "questions": [
        {
          "no": 1,
          "text": "full question text",
          "type": "mcq|short|long|truefalse|fillblank|matchcol",
          "difficulty": "easy|medium|hard",
          "marks": number,
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "answer": "A",
          "matchPairs": [{"left":"...","right":"..."}]
        }
      ]
    }
  ]
}

Rules:
1. Generate EXACTLY the specified number of questions per section.
2. difficulty per question: easy, medium, or hard (never "mixed").
3. MCQ: 4 options + answer field.
4. truefalse: options: ["A) True","B) False"], answer: "A" or "B".
5. matchcol: matchPairs array (5–6 pairs). No options.
6. fillblank: ___ in text. No options needed.
7. Vary difficulty when section difficulty is "mixed".
8. Content must be relevant to ${payload.subject} at ${payload.grade} level.
9. Return ONLY the JSON. Nothing else.`;
}

export async function generatePaper(payload: AssignmentPayload): Promise<GeneratedPaper> {
  const prompt = buildPrompt(payload);

  const message = await client.messages.create({
    model:      "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages:   [{ role: "user", content: prompt }],
  });

  const raw = message.content
    .filter((b) => b.type === "text")
    .map((b) => (b as Anthropic.TextBlock).text)
    .join("");

  // Robust JSON extraction
  const clean = raw.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end   = clean.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model returned no valid JSON object");
  }

  let parsed: GeneratedPaper;
  try {
    parsed = JSON.parse(clean.slice(start, end + 1));
  } catch (e) {
    throw new Error(`JSON parse error: ${(e as Error).message}`);
  }

  // Validate structure
  if (!Array.isArray(parsed.sections) || parsed.sections.length === 0) {
    throw new Error("Invalid paper structure: missing sections array");
  }

  // Ensure question numbers are correct
  let qNo = 1;
  for (const sec of parsed.sections) {
    for (const q of sec.questions ?? []) {
      q.no = qNo++;
      if (!["easy","medium","hard"].includes(q.difficulty)) q.difficulty = "medium";
    }
  }

  return parsed;
}
