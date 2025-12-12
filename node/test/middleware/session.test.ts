import { describe, it } from "bun:test";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { sessionMiddleware } from "../../src/middleware/session.js";
import { RedisService } from "../../src/services/RedisService.js";
import errorHandler from "../../src/plugins/errorHandler.js";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../.env");
config({ path: envPath });

const SESSION_COOKIE_NAME = "nimonspedia_session";

describe("Session Middleware", () => {
  it("should reject request without session cookie", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: sessionMiddleware }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("No session found")) {
      throw new Error("Expected 'No session found' error");
    }

    await fastify.close();
  });

  it("should reject request with invalid session", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: sessionMiddleware }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
      cookies: {
        [SESSION_COOKIE_NAME]: "invalid_session_id",
      },
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("Invalid or expired session")) {
      throw new Error("Expected 'Invalid or expired session' error");
    }

    await fastify.close();
  });

  it("should accept request with valid session", async () => {
    const redis = RedisService.getInstance();
    const testSessionId = `test_session_${Date.now()}`;
    const testSessionData =
      'user_id|i:42;email|s:14:"test@test.com";user_role|s:5:"BUYER";name|s:9:"Test User";';

    await redis.set(`PHPREDIS_SESSION:${testSessionId}`, testSessionData);

    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: sessionMiddleware }, async (request) => {
      return { success: true, user: request.user };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
      cookies: {
        [SESSION_COOKIE_NAME]: testSessionId,
      },
    });

    if (response.statusCode !== 200) {
      throw new Error(`Expected 200, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.success) {
      throw new Error("Expected success: true");
    }
    if (!body.user || body.user.id !== 42) {
      throw new Error("Expected user.id to be 42");
    }
    if (body.user.email !== "test@test.com") {
      throw new Error("Expected user.email to be test@test.com");
    }

    await redis.del(`PHPREDIS_SESSION:${testSessionId}`);
    await fastify.close();
  });
});
