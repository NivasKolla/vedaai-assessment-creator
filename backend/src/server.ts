import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import mongoose from "mongoose";
import cors from "cors";
import { config } from "./config";
import { redis } from "./services/cacheService";
import { wsManager } from "./services/wsManager";
import { startWorker } from "./workers/generationWorker";
import assignmentsRouter from "./routes/assignments";

async function bootstrap() {
  /* ── Connect Redis ── */
  await redis.ping();
  console.log("[Redis] Connected");

  /* ── Connect MongoDB ── */
  await mongoose.connect(config.mongoUri);
  console.log("[MongoDB] Connected");

  /* ── Express app ── */
  const app  = express();
  const http = createServer(app);
  const wss  = new WebSocketServer({ server: http });

  /* ── Attach WebSocket manager ── */
  wsManager.attach(wss);

  /* ── Middleware ── */
  app.use(cors({ origin: config.frontendUrl, credentials: true }));
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  /* ── Routes ── */
  app.get("/health", (_req, res) =>
    res.json({ status: "ok", timestamp: new Date().toISOString() })
  );
  app.use("/api/assignments", assignmentsRouter);

  /* ── 404 ── */
  app.use((_req, res) =>
    res.status(404).json({ success: false, error: "Route not found" })
  );

  /* ── Error handler ── */
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[Error]", err.message);
    res.status(500).json({ success: false, error: err.message });
  });

  /* ── Start HTTP ── */
  await new Promise<void>((resolve) => http.listen(config.port, resolve));
  console.log(`[Server] HTTP on http://localhost:${config.port}`);
  console.log(`[Server] WS   on ws://localhost:${config.port}`);

  /* ── Start BullMQ worker (same process in dev) ── */
  await startWorker();
}

bootstrap().catch((err) => {
  console.error("[Bootstrap] Failed:", err);
  process.exit(1);
});

/* ── Graceful shutdown ── */
const shutdown = async (signal: string) => {
  console.log(`\n[${signal}] Shutting down…`);
  await mongoose.disconnect();
  redis.disconnect();
  process.exit(0);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));
