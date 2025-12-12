import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import Fastify from "fastify";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

import errorHandler from "../../../src/plugins/errorHandler.js";
import adminAuthRoutes from "../../../src/routes/admin/auth.js";
import adminUsersRoutes from "../../../src/routes/admin/users.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import bcrypt from "bcrypt";

describe("Admin Users Routes", () => {
  let adminToken: string;
  let testUserId: number;
  let adminEmail: string;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();

    adminEmail = `admin_users_${Date.now()}@test.com`;
    const adminPassword = "AdminPass123!";
    const hashedAdminPassword = await bcrypt.hash(adminPassword, 10);

    await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5)",
      [adminEmail, hashedAdminPassword, "ADMIN", "Test Admin", "Test Address"]
    );

    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const loginResponse = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: { email: adminEmail, password: adminPassword },
    });

    const loginBody = JSON.parse(loginResponse.body);
    adminToken = loginBody.data.token;

    await fastify.close();

    const testUserEmail = `testuser_${Date.now()}@test.com`;
    const testUserPassword = await bcrypt.hash("TestPass123!", 10);

    const userResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address, balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [testUserEmail, testUserPassword, "BUYER", "Test User", "Test Address", 1000]
    );
    testUserId = userResult.rows[0].id;
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();
    await db.query("DELETE FROM users WHERE email = $1", [adminEmail]);
    await db.query("DELETE FROM users WHERE id = $1", [testUserId]);
  });

  it("should return paginated users", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users?page=1&limit=10",
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.pagination).toBeDefined();
    expect(body.pagination.page).toBe(1);
    expect(body.pagination.limit).toBe(10);

    await fastify.close();
  });

  it("should reject without token", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users",
    });

    expect(response.statusCode).toBe(401);

    await fastify.close();
  });

  it("should filter users by role", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users?page=1&limit=10&role=BUYER",
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);

    for (const user of body.data) {
      expect(user.role).toBe("BUYER");
    }

    await fastify.close();
  });

  it("should support search", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users?page=1&limit=10&search=Test",
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);

    await fastify.close();
  });

  it("should support search with role filter", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users?page=1&limit=10&search=Test&role=BUYER",
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);

    await fastify.close();
  });

  it("should reject invalid pagination", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminUsersRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/users?page=0&limit=10",
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
    });

    expect(response.statusCode).toBe(400);

    await fastify.close();
  });
});
