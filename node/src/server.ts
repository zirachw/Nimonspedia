import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: resolve(__dirname, "../../.env") });

import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import cookie from "@fastify/cookie";
import { DatabaseService } from "./services/DatabaseService.js";
import { RedisService } from "./services/RedisService.js";
import { setupWebSocket } from "./websocket.js";
import { startAuctionScheduler } from "./websocket/auction.js";
import errorHandler from "./plugins/errorHandler.js";
import adminAuthRoutes from "./routes/admin/auth.js";
import adminUsersRoutes from "./routes/admin/users.js";
import adminFlagsRoutes from "./routes/admin/flags.js";
import adminReviewsRoutes from "./routes/admin/reviews.js";
import auctionRoutes from "./routes/api/auction.js";
import chatRoutes from "./routes/api/chat.js";
import pushRoutes from "./routes/api/push.js";
import publicFlagsRoutes from "./routes/api/flags.js";
import authRoutes from "./routes/api/auth.js";
import uploadRoutes from "./routes/api/upload.js";
import orderRoutes from "./routes/api/order.js";

// Initialize Fastify with logger
const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === "production" ? "info" : "debug",
  },
  disableRequestLogging: false,
});

// Register CORS plugin
await fastify.register(cors, {
  origin: true,
  credentials: true,
});

// Register Helmet plugin for security headers
await fastify.register(helmet, {
  global: true,
});

// Register Rate Limit plugin with higher limits for chat
await fastify.register(rateLimit, {
  max: 300,
  timeWindow: "1 minute",
  skipOnError: true,
  nameSpace: "rate-limit:",
});

// Register Cookie plugin
await fastify.register(cookie);

// Register Error Handler plugin
await fastify.register(errorHandler);

// Initialize Database and Redis connections
const db = DatabaseService.getInstance();
const redis = RedisService.getInstance();

// Register routes
await fastify.register(adminAuthRoutes);
await fastify.register(adminUsersRoutes);
await fastify.register(adminFlagsRoutes);
await fastify.register(adminReviewsRoutes);
await fastify.register(auctionRoutes);
await fastify.register(chatRoutes);
await fastify.register(pushRoutes);
await fastify.register(publicFlagsRoutes);
await fastify.register(authRoutes);
await fastify.register(uploadRoutes);
await fastify.register(orderRoutes);

// Health check endpoint
fastify.get("/api/health", async (request, reply) => {
  try {
    // Check database connection
    await db.query("SELECT 1");

    // Check redis connection
    await redis.set("health:check", "ok", 10);
    const redisCheck = await redis.get("health:check");

    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      services: {
        database: "connected",
        redis: redisCheck === "ok" ? "connected" : "error",
      },
    };
  } catch (error) {
    reply.status(503);
    return {
      status: "error",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

const start = async () => {
  try {
    const port = parseInt(process.env.NODE_PORT!, 10);
    await fastify.listen({ port, host: "0.0.0.0" });

    const io = setupWebSocket(fastify.server);
    startAuctionScheduler(io);

    console.log(`Server listening on port ${port}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log(`WebSocket server ready`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
