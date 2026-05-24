/**
 * BullMQ Generation Worker
 * Run independently: `npm run worker`
 * Or alongside server in dev
 */
import "dotenv/config";
import { Worker, Job } from "bullmq";
import mongoose from "mongoose";
import { config } from "../config";
import { Assignment } from "../models/Assignment";
import { generatePaper } from "../services/aiService";
import { cacheService, redis } from "../services/cacheService";
import { wsManager } from "../services/wsManager";
import type { GenerationJobData } from "../queue/generationQueue";

const connection = { host: config.redis.host, port: config.redis.port };

/* ── Connect DB ── */
async function connectDB() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(config.mongoUri);
    console.log("[Worker] MongoDB connected");
  }
}

/* ── Job processor ── */
async function processJob(job: Job<GenerationJobData>): Promise<void> {
  const { jobId, payload } = job.data;
  console.log(`[Worker] Processing job ${jobId} (attempt ${job.attemptsMade + 1})`);

  // Step 1 — Mark processing
  wsManager.progress(jobId, "Validating assignment parameters…", 10);
  await Assignment.findOneAndUpdate({ jobId }, { status: "processing", progress: 10 });

  // Step 2 — Check Redis cache
  wsManager.progress(jobId, "Checking Redis cache…", 20);
  const cacheKey = cacheService.makeKey(payload);
  const cached   = await cacheService.get<import("../utils/types").GeneratedPaper>(cacheKey);

  let paper: import("../utils/types").GeneratedPaper;
  let cacheHit = false;

  if (cached) {
    // ── Cache hit ──
    console.log(`[Worker] Cache HIT for job ${jobId}`);
    wsManager.progress(jobId, "Cache hit — loading from Redis…", 55);
    paper    = cached;
    cacheHit = true;
    await new Promise((r) => setTimeout(r, 400));
  } else {
    // ── Cache miss — generate ──
    wsManager.progress(jobId, "Cache miss — calling Claude AI…", 35);
    await Assignment.findOneAndUpdate({ jobId }, { progress: 35 });

    wsManager.progress(jobId, "AI model generating question paper…", 50);
    paper = await generatePaper(payload);

    wsManager.progress(jobId, "Parsing & validating AI output…", 70);
    await Assignment.findOneAndUpdate({ jobId }, { progress: 70 });

    // Cache for 1 hour
    wsManager.progress(jobId, "Caching result in Redis (1hr TTL)…", 78);
    await cacheService.set(cacheKey, paper, 3600);
  }

  // Step 3 — Persist to MongoDB
  wsManager.progress(jobId, "Storing result in MongoDB…", 85);
  await Assignment.findOneAndUpdate(
    { jobId },
    { status: "done", paper, progress: 85, cacheHit }
  );

  // Invalidate status cache so next poll is fresh
  await cacheService.del(`status:${jobId}`);

  // Step 4 — Notify frontend via WebSocket
  wsManager.progress(jobId, "Broadcasting via WebSocket…", 95);
  await new Promise((r) => setTimeout(r, 300));

  wsManager.progress(jobId, "Complete!", 100);
  await Assignment.findOneAndUpdate({ jobId }, { progress: 100 });
  wsManager.complete(jobId, paper);

  console.log(`[Worker] Job ${jobId} done. Cache hit: ${cacheHit}`);
}

/* ── Worker instance ── */
export async function startWorker() {
  await connectDB();

  const worker = new Worker<GenerationJobData>(
    "paper-generation",
    processJob,
    {
      connection,
      concurrency: 3,
    }
  );

  worker.on("completed", (job) =>
    console.log(`[Worker] ✓ Job ${job.id} completed`)
  );

  worker.on("failed", async (job, err) => {
    console.error(`[Worker] ✗ Job ${job?.id} failed:`, err.message);
    if (job) {
      const { jobId } = job.data as GenerationJobData;
      await Assignment.findOneAndUpdate(
        { jobId },
        { status: "failed", error: err.message }
      ).catch(() => null);
      wsManager.error(jobId, err.message);
    }
  });

  worker.on("error", (e) => console.error("[Worker] Error:", e));

  console.log(`[Worker] Started (concurrency: 3)`);
  return worker;
}

/* ── Standalone entry ── */
if (require.main === module) {
  startWorker().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
