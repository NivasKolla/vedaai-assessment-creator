import "dotenv/config";

export const config = {
  port:         Number(process.env.PORT) || 4000,
  mongoUri:     process.env.MONGODB_URI        || "mongodb://localhost:27017/vedaai",
  redisUrl:     process.env.REDIS_URL          || "redis://localhost:6379",
  anthropicKey: process.env.ANTHROPIC_API_KEY  || "",
  frontendUrl:  process.env.FRONTEND_URL       || "http://localhost:3000",
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
  },
} as const;
