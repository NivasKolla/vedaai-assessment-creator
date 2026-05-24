import { Queue, QueueEvents } from "bullmq";
import { config } from "../config";

const connection = { host: config.redis.host, port: config.redis.port };

/* ── Paper generation queue ── */
export const generationQueue = new Queue("paper-generation", {
  connection,
  defaultJobOptions: {
    attempts:  3,
    backoff:   { type: "exponential", delay: 2000 },
    removeOnComplete: { count: 200 },
    removeOnFail:     { count: 100 },
  },
});

/* ── Queue events (for monitoring) ── */
export const queueEvents = new QueueEvents("paper-generation", { connection });

queueEvents.on("completed", ({ jobId }) =>
  console.log(`[Queue] ✓ Job ${jobId} completed`)
);
queueEvents.on("failed", ({ jobId, failedReason }) =>
  console.error(`[Queue] ✗ Job ${jobId} failed: ${failedReason}`)
);

export type GenerationJobData = {
  jobId:   string;
  payload: import("../utils/types").AssignmentPayload;
};
