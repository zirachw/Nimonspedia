import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { config } from "dotenv";
import { DatabaseService } from "./services/DatabaseService.js";
import { RedisService } from "./services/RedisService.js";
import { initializeWebSocket } from "./websocket.js";
import { auctionRoutes } from "./routes/api/auctions.js";

// Load .env from root directory
config({ path: "../.env" });

// Initialize Fastify with logger
const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === "production" ? "info" : "debug",
  },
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

// Register Rate Limit plugin
await fastify.register(rateLimit, {
  max: 100,
  timeWindow: "1 minute",
});

// Initialize Database and Redis connections
const db = DatabaseService.getInstance();
const redis = RedisService.getInstance();

// Register routes
await fastify.register(auctionRoutes);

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
    
    // Initialize WebSocket server after Fastify is listening
    const io = initializeWebSocket(fastify.server);
    
    console.log(`Server listening on port ${port}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log(`WebSocket server ready`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
