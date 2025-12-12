import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { config } from "dotenv";
import { resolve } from "path";
import errorHandler from "../../../src/plugins/errorHandler.js";
import adminFlagsRoutes from "../../../src/routes/admin/flags.js";
import adminAuthRoutes from "../../../src/routes/admin/auth.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import { RedisService } from "../../../src/services/RedisService.js";
import bcrypt from "bcrypt";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

describe("Admin Feature Flags API", () => {
  let adminToken: string;
  let testUserId: number;
  let adminEmail: string;
  let buyerEmail: string;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();

    adminEmail = `admin_flags_${Date.now()}@test.com`;
    buyerEmail = `buyer_flags_${Date.now()}@test.com`;
    const password = "Password123!";
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5)",
      [adminEmail, hashedPassword, "ADMIN", "Admin User", "Address"]
    );

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Buyer User", "Address"]
    );
    testUserId = buyerResult.rows[0].id;

    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const loginResponse = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: { email: adminEmail, password: password },
    });

    const loginBody = JSON.parse(loginResponse.body);
    adminToken = loginBody.data.token;

    await fastify.close();
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    try {
      await db.query("DELETE FROM users WHERE email IN ($1, $2)", [adminEmail, buyerEmail]);

      const features = ["checkout_enabled", "chat_enabled", "auction_enabled"];
      const cleanupPromises = features.flatMap((f) => [
        redis.del(`feature:${f}:global`).catch(() => {}),
        redis.del(`feature:${f}:user:${testUserId}`).catch(() => {}),
      ]);
      await Promise.allSettled(cleanupPromises);
    } catch (error) {
      console.error("Cleanup error:", error);
    }
  });

  it("should get global flags", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/flags/global",
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(3);
    expect(body.data[0].user_id).toBeNull();

    await fastify.close();
  });

  it("should update global flags", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: "/admin/flags/global",
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        flags: {
          checkout_enabled: { is_enabled: false, reason: "Global maintenance in progress for testing" },
          chat_enabled: { is_enabled: true, reason: null },
          auction_enabled: { is_enabled: true, reason: null },
        },
      },
    });

    if (response.statusCode !== 200) {
      console.error("Error response:", response.body);
    }
    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data[0].user_id).toBeNull();

    await fastify.close();
  });

  it("should reject invalid global reason", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: "/admin/flags/global",
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        flags: {
          checkout_enabled: { is_enabled: false, reason: "short" },
          chat_enabled: { is_enabled: true, reason: null },
          auction_enabled: { is_enabled: true, reason: null },
        },
      },
    });

    expect(response.statusCode).toBe(400);

    await fastify.close();
  });

  it("should get all user flags", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/flags/users",
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);

    await fastify.close();
  });

  it("should get specific user flags", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: `/admin/flags/users/${testUserId}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(3);
    expect(body.data[0].user_id).toBe(testUserId);

    await fastify.close();
  });

  it("should reject invalid user ID", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/flags/users/invalid",
      headers: { authorization: `Bearer ${adminToken}` },
    });

    expect(response.statusCode).toBe(400);

    await fastify.close();
  });

  it("should update user flags", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: `/admin/flags/users/${testUserId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        flags: {
          checkout_enabled: { is_enabled: true, reason: null },
          chat_enabled: { is_enabled: false, reason: "User spamming" },
          auction_enabled: { is_enabled: true, reason: null },
        },
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data[0].user_id).toBe(testUserId);

    await fastify.close();
  });

  it("should reject invalid user reason", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: `/admin/flags/users/${testUserId}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        flags: {
          checkout_enabled: { is_enabled: false, reason: "x" },
          chat_enabled: { is_enabled: true, reason: null },
          auction_enabled: { is_enabled: true, reason: null },
        },
      },
    });

    expect(response.statusCode).toBe(400);

    await fastify.close();
  });

  it("should reject non-admin", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(adminFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/flags/global",
    });

    expect(response.statusCode).toBe(401);

    await fastify.close();
  });
});
