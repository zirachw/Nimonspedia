import { describe, it, beforeAll } from "bun:test";
import Fastify from "fastify";
import { config } from "dotenv";
import { resolve } from "path";
import errorHandler from "../../../src/plugins/errorHandler.js";
import adminAuthRoutes from "../../../src/routes/admin/auth.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import bcrypt from "bcrypt";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

describe("Admin Auth Routes", () => {
  let adminEmail: string;
  let adminPassword: string;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();

    adminEmail = `admin_${Date.now()}@test.com`;
    adminPassword = "AdminPass123!";
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [adminEmail, hashedPassword, "ADMIN", "Test Admin", "Test Address"]
    );
  });

  it("POST /admin/login - should login with valid credentials", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: {
        email: adminEmail,
        password: adminPassword,
      },
    });

    if (response.statusCode !== 200) {
      throw new Error(`Expected 200, got ${response.statusCode}: ${response.body}`);
    }

    const body = JSON.parse(response.body);
    if (!body.success) {
      throw new Error("Expected success: true");
    }
    if (!body.data.token) {
      throw new Error("Expected token in response");
    }
    if (body.data.user.email !== adminEmail) {
      throw new Error("Expected correct email in response");
    }

    await fastify.close();
  });

  it("POST /admin/login - should reject Invalid email or password", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: {
        email: adminEmail,
        password: "WrongPassword",
      },
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    const body = JSON.parse(response.body);
    if (!body.error?.includes("Invalid email or password")) {
      throw new Error("Expected 'Invalid email or password' error");
    }

    await fastify.close();
  });

  it("POST /admin/login - should reject missing fields", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const response = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: {
        email: adminEmail,
      },
    });

    if (response.statusCode !== 400) {
      throw new Error(`Expected 400, got ${response.statusCode}`);
    }

    await fastify.close();
  });

  it("GET /admin/me - should return admin info with valid token", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const loginResponse = await fastify.inject({
      method: "POST",
      url: "/admin/login",
      payload: {
        email: adminEmail,
        password: adminPassword,
      },
    });

    const loginBody = JSON.parse(loginResponse.body);
    const token = loginBody.data.token;

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/me",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    if (response.statusCode !== 200) {
      throw new Error(`Expected 200, got ${response.statusCode}: ${response.body}`);
    }

    const body = JSON.parse(response.body);
    if (!body.success) {
      throw new Error("Expected success: true");
    }
    if (body.data.email !== adminEmail) {
      throw new Error("Expected correct email in response");
    }

    await fastify.close();
  });

  it("GET /admin/me - should reject without token", async () => {
    const fastify = Fastify();
    await fastify.register(errorHandler);
    await fastify.register(adminAuthRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/admin/me",
    });

    if (response.statusCode !== 401) {
      throw new Error(`Expected 401, got ${response.statusCode}`);
    }

    await fastify.close();
  });
});
