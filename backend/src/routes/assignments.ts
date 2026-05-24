import { Router, Request, Response } from "express";
import { v4 as uuid } from "uuid";
import { Assignment } from "../models/Assignment";
import { generationQueue } from "../queue/generationQueue";
import { cacheService } from "../services/cacheService";
import type { AssignmentPayload } from "../utils/types";

const router = Router();

/* ── Validation ── */
function validatePayload(p: Partial<AssignmentPayload>): string[] {
  const errors: string[] = [];
  if (!p.title?.trim())          errors.push("title is required");
  if (!p.subject)                errors.push("subject is required");
  if (!p.grade)                  errors.push("grade is required");
  if (!p.totalMarks || Number(p.totalMarks) <= 0)
                                 errors.push("totalMarks must be > 0");
  if (!p.sections?.length)       errors.push("at least one section is required");
  if (p.sections?.some(s => !s.count || s.count <= 0))
                                 errors.push("all sections need count > 0");
  if (p.sections?.some(s => !s.marks || s.marks <= 0))
                                 errors.push("all sections need marks > 0");
  return errors;
}

/* ────────────────────────────────────────
   POST /api/assignments
   Queue a new generation job
──────────────────────────────────────── */
router.post("/", async (req: Request, res: Response) => {
  const payload = req.body as AssignmentPayload;

  const errors = validatePayload(payload);
  if (errors.length) {
    return res.status(400).json({ success: false, errors });
  }

  const jobId = uuid();

  // Save to MongoDB
  await Assignment.create({ jobId, payload, status: "queued" });

  // Enqueue BullMQ job
  await generationQueue.add("generate", { jobId, payload }, { jobId });

  console.log(`[API] Queued job ${jobId} for "${payload.title}"`);

  res.status(202).json({
    success: true,
    jobId,
    wsUrl:   `${process.env.WS_URL || "ws://localhost:4000"}?jobId=${jobId}`,
    message: "Job queued. Connect to wsUrl for real-time updates.",
  });
});

/* ────────────────────────────────────────
   GET /api/assignments
   List recent assignments
──────────────────────────────────────── */
router.get("/", async (_req: Request, res: Response) => {
  const list = await Assignment
    .find({}, { paper: 0 })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.json({ success: true, count: list.length, data: list });
});

/* ────────────────────────────────────────
   GET /api/assignments/:jobId
   Poll status (Redis-cached for 30s)
──────────────────────────────────────── */
router.get("/:jobId", async (req: Request, res: Response) => {
  const { jobId } = req.params;

  // Try Redis cache first
  const cached = await cacheService.getStatus<object>(jobId);
  if (cached) return res.json(cached);

  const doc = await Assignment.findOne({ jobId }).lean();
  if (!doc) return res.status(404).json({ success: false, error: "Job not found" });

  const result = {
    success:   true,
    jobId:     doc.jobId,
    status:    doc.status,
    progress:  doc.progress,
    paper:     doc.paper ?? null,
    cacheHit:  doc.cacheHit,
    error:     doc.error ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  // Cache for 30s
  await cacheService.setStatus(jobId, result);
  res.json(result);
});

/* ────────────────────────────────────────
   POST /api/assignments/:jobId/regenerate
   Re-run generation (new job, same payload)
──────────────────────────────────────── */
router.post("/:jobId/regenerate", async (req: Request, res: Response) => {
  const { jobId: origJobId } = req.params;

  const original = await Assignment.findOne({ jobId: origJobId }).lean();
  if (!original) {
    return res.status(404).json({ success: false, error: "Original job not found" });
  }

  const newJobId = uuid();
  await Assignment.create({ jobId: newJobId, payload: original.payload, status: "queued" });
  await generationQueue.add("generate", { jobId: newJobId, payload: original.payload }, { jobId: newJobId });

  res.status(202).json({
    success: true,
    jobId:   newJobId,
    wsUrl:   `${process.env.WS_URL || "ws://localhost:4000"}?jobId=${newJobId}`,
    message: "Regeneration job queued.",
  });
});

/* ────────────────────────────────────────
   DELETE /api/assignments/:jobId
──────────────────────────────────────── */
router.delete("/:jobId", async (req: Request, res: Response) => {
  const { jobId } = req.params;
  await Assignment.deleteOne({ jobId });
  await cacheService.del(`status:${jobId}`);
  res.json({ success: true, message: "Deleted" });
});

export default router;
