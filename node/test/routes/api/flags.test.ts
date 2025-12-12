import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { config } from "dotenv";
import { resolve } from "path";
import errorHandler from "../../../src/plugins/errorHandler.js";
import publicFlagsRoutes from "../../../src/routes/api/flags.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import { RedisService } from "../../../src/services/RedisService.js";
import bcrypt from "bcrypt";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

describe("User Feature Flags API", () => {
  let buyerId: number;
  let buyerSessionId: string;
  let buyerEmail: string;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    buyerEmail = `buyer_me_${Date.now()}@test.com`;
    const password = "Password123!";
    const hashedPassword = await bcrypt.hash(password, 10);

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Test User", "Address"]
    );
    buyerId = buyerResult.rows[0].id;

    buyerSessionId = `test-buyer-flags-${Date.now()}`;
    await redis.set(
      `PHPREDIS_SESSION:${buyerSessionId}`,
      `user_id|i:${buyerId};user_role|s:5:"BUYER";email|s:${buyerEmail.length}:"${buyerEmail}";`,
      300
    );
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();
    await db.query("DELETE FROM users WHERE email = $1", [buyerEmail]);
    await redis.del(`PHPREDIS_SESSION:${buyerSessionId}`).catch(() => {});
  });

  it("should return user's effective flags as booleans", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(publicFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/api/flags/me",
      headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
    expect(typeof body.data.checkout_enabled).toBe("boolean");
    expect(typeof body.data.chat_enabled).toBe("boolean");
    expect(typeof body.data.auction_enabled).toBe("boolean");

    await fastify.close();
  });

  it("should reject unauthenticated requests", async () => {
    const fastify = Fastify();
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(publicFlagsRoutes);

    const response = await fastify.inject({
      method: "GET",
      url: "/api/flags/me",
    });

    expect(response.statusCode).toBe(401);

    await fastify.close();
  });
});
