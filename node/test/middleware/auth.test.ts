import { describe, it } from "bun:test";
import Fastify from "fastify";
import { authMiddleware, adminOnly } from "../../src/middleware/auth.js";
import errorHandler from "../../src/plugins/errorHandler.js";

describe("Auth Middleware", () => {
  it("should reject request without token", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: authMiddleware }, async () => {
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
    if (!body.error?.includes("No token provided")) {
      throw new Error("Expected 'No token provided' error");
    }

    await fastify.close();
  });

  it("should reject request with invalid token format", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: authMiddleware }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
      headers: {
        authorization: "InvalidFormat token123",
      },
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("No token provided")) {
      throw new Error("Expected 'No token provided' error");
    }

    await fastify.close();
  });

  it("should reject request with invalid token", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: authMiddleware }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
      headers: {
        authorization: "Bearer invalid_token_here",
      },
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("Invalid or expired token")) {
      throw new Error("Expected 'Invalid or expired token' error");
    }

    await fastify.close();
  });
});

describe("Admin Only Middleware", () => {
  it("should reject request without user", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    fastify.get("/test", { preHandler: adminOnly }, async () => {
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
    if (!body.error?.includes("Authentication required")) {
      throw new Error("Expected 'Authentication required' error");
    }

    await fastify.close();
  });

  it("should reject non-admin user", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    // middleware that sets a non-admin user
    fastify.decorateRequest("user", undefined);
    fastify.addHook("preHandler", async (request, _reply) => {
      request.user = {
        id: 1,
        email: "buyer@test.com",
        role: "BUYER",
      };
    });

    fastify.get("/test", { preHandler: adminOnly }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
    });

    if (response.statusCode !== 403) {
      throw new Error(`Expected 403, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("Admin access required")) {
      throw new Error("Expected 'Admin access required' error");
    }

    await fastify.close();
  });

  it("should accept admin user", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);

    // middleware that sets an admin user
    fastify.decorateRequest("user", undefined);
    fastify.addHook("preHandler", async (request, _reply) => {
      request.user = {
        id: 1,
        email: "admin@test.com",
        role: "ADMIN",
      };
    });

    fastify.get("/test", { preHandler: adminOnly }, async () => {
      return { success: true };
    });

    const response = await fastify.inject({
      method: "GET",
      url: "/test",
    });

    if (response.statusCode !== 200) {
      throw new Error(`Expected 200, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.success) {
      throw new Error("Expected success: true");
    }

    await fastify.close();
  });
});
