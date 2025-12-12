import { describe, it, expect, beforeAll, afterAll, mock } from "bun:test";
import Fastify, { FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

// Mock web-push
mock.module("web-push", () => {
  const mockWebPush = {
    setVapidDetails: () => {},
    sendNotification: async () => Promise.resolve({ statusCode: 201 }),
  };
  return {
    ...mockWebPush,
    default: mockWebPush,
  };
});

import errorHandler from "../../../src/plugins/errorHandler.js";
import chatRoutes from "../../../src/routes/api/chat.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import { RedisService } from "../../../src/services/RedisService.js";
import { PushService } from "../../../src/services/PushService.js";
import bcrypt from "bcrypt";

describe("Chat Routes", () => {
  let sellerId: number;
  let buyerId: number;
  let anotherBuyerId: number;
  let storeId: number;
  let sellerSessionId: string;
  let buyerSessionId: string;
  let anotherBuyerSessionId: string;
  let sellerEmail: string;
  let buyerEmail: string;
  let anotherBuyerEmail: string;

  async function setupFastify(): Promise<FastifyInstance> {
    const fastify = Fastify({ logger: false });
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(chatRoutes);
    return fastify;
  }

  beforeAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    sellerEmail = `seller_chat_${Date.now()}@test.com`;
    buyerEmail = `buyer_chat_${Date.now()}@test.com`;
    anotherBuyerEmail = `buyer2_chat_${Date.now()}@test.com`;

    const hashedPassword = await bcrypt.hash("password123", 10);

    const sellerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [sellerEmail, hashedPassword, "SELLER", "Seller Chat Test", "Address"]
    );
    sellerId = sellerResult.rows[0].id;

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Buyer Chat Test", "Address"]
    );
    buyerId = buyerResult.rows[0].id;

    const anotherBuyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [anotherBuyerEmail, hashedPassword, "BUYER", "Another Buyer", "Address"]
    );
    anotherBuyerId = anotherBuyerResult.rows[0].id;

    const storeResult = await db.query(
      "INSERT INTO stores (user_id, name, description) VALUES ($1, $2, $3) RETURNING id",
      [sellerId, "Test Chat Store", "Test Description"]
    );
    storeId = storeResult.rows[0].id;

    sellerSessionId = `test-seller-chat-session-${Date.now()}`;
    buyerSessionId = `test-buyer-chat-session-${Date.now()}`;
    anotherBuyerSessionId = `test-buyer2-chat-session-${Date.now()}`;

    await redis.set(
      `PHPREDIS_SESSION:${sellerSessionId}`,
      `user_id|i:${sellerId};user_role|s:6:"SELLER";email|s:${sellerEmail.length}:"${sellerEmail}";`,
      300
    );

    await redis.set(
      `PHPREDIS_SESSION:${buyerSessionId}`,
      `user_id|i:${buyerId};user_role|s:5:"BUYER";email|s:${buyerEmail.length}:"${buyerEmail}";`,
      300
    );

    await redis.set(
      `PHPREDIS_SESSION:${anotherBuyerSessionId}`,
      `user_id|i:${anotherBuyerId};user_role|s:5:"BUYER";email|s:${anotherBuyerEmail.length}:"${anotherBuyerEmail}";`,
      300
    );
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();
    await db.query("DELETE FROM chat_messages WHERE store_id = $1", [storeId]);
    await db.query("DELETE FROM chat_rooms WHERE store_id = $1", [storeId]);
    await db.query("DELETE FROM stores WHERE id = $1", [storeId]);
    await db.query("DELETE FROM users WHERE id IN ($1, $2, $3)", [sellerId, buyerId, anotherBuyerId]);
  });

  describe("POST /api/chat/rooms", () => {
    it("should create chat room successfully as buyer", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "POST",
        url: "/api/chat/rooms",
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
        payload: {
          store_id: storeId,
        },
      });

      expect(response.statusCode).toBe(201);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.store_id).toBe(storeId);
      expect(json.data.buyer_id).toBe(buyerId);

      await fastify.close();
    });

    it("should reject if seller tries to create room", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "POST",
        url: "/api/chat/rooms",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
        payload: {
          store_id: storeId,
        },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Only buyers can create chat rooms");

      await fastify.close();
    });

    it("should return existing room if already exists", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "POST",
        url: "/api/chat/rooms",
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
        payload: {
          store_id: storeId,
        },
      });

      expect(response.statusCode).toBe(201);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.buyer_id).toBe(buyerId);

      await fastify.close();
    });
  });

  describe("GET /api/chat/rooms", () => {
    it("should get buyer's chat rooms with search", async () => {
      const fastify = await setupFastify();

      const allRooms = await fastify.inject({
        method: "GET",
        url: "/api/chat/rooms",
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(allRooms.statusCode).toBe(200);
      const json = allRooms.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThan(0);
      expect(json.data[0].store_name).toBeDefined();
      expect(json.data[0].unread_count).toBeDefined();

      const withSearch = await fastify.inject({
        method: "GET",
        url: "/api/chat/rooms?search=Test",
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(withSearch.statusCode).toBe(200);
      expect(withSearch.json().success).toBe(true);

      await fastify.close();
    });

    it("should get seller's chat rooms with search", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: "/api/chat/rooms",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
      if (json.data.length > 0) {
        expect(json.data[0].buyer_name).toBeDefined();
        expect(json.data[0].unread_count).toBeDefined();
      }

      await fastify.close();
    });
  });

  describe("GET /api/chat/rooms/:storeId/:buyerId", () => {
    it("should get specific chat room as buyer", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}`,
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.store_id).toBe(storeId);
      expect(json.data.buyer_id).toBe(buyerId);

      await fastify.close();
    });

    it("should reject unauthorized buyer access", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}`,
        headers: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Unauthorized");

      await fastify.close();
    });

    it("should get specific chat room as seller", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}`,
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.store_id).toBe(storeId);

      await fastify.close();
    });
  });

  describe("GET /api/chat/rooms/:storeId/:buyerId/messages", () => {
    it("should get messages with pagination", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}/messages?limit=50&offset=0`,
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);

      await fastify.close();
    });

    it("should reject unauthorized access to messages", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}/messages`,
        headers: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);

      await fastify.close();
    });

    it("should validate pagination parameters", async () => {
      const fastify = await setupFastify();

      const invalidLimit = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}/messages?limit=0&offset=0`,
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(invalidLimit.statusCode).toBe(400);

      const invalidOffset = await fastify.inject({
        method: "GET",
        url: `/api/chat/rooms/${storeId}/${buyerId}/messages?limit=50&offset=-1`,
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(invalidOffset.statusCode).toBe(400);

      await fastify.close();
    });
  });

  describe("GET /api/chat/stores", () => {
    it("should get available stores for buyer to chat", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: "/api/chat/stores",
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);

      await fastify.close();
    });

    it("should reject if seller tries to get stores", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: "/api/chat/stores",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Only buyers can access");

      await fastify.close();
    });
  });

  describe("Authentication & Authorization", () => {
    it("should reject unauthenticated requests", async () => {
      const fastify = await setupFastify();

      const endpoints = [
        { method: "POST", url: "/api/chat/rooms" },
        { method: "GET", url: "/api/chat/rooms" },
        { method: "GET", url: `/api/chat/rooms/${storeId}/${buyerId}` },
        { method: "GET", url: `/api/chat/rooms/${storeId}/${buyerId}/messages` },
        { method: "GET", url: "/api/chat/stores" },
      ];

      for (const endpoint of endpoints) {
        const response = await fastify.inject({
          method: endpoint.method as any,
          url: endpoint.url,
        });

        expect(response.statusCode).toBe(401);
        const json = response.json();
        expect(json.success).toBe(false);
      }

      await fastify.close();
    });
  });

  describe("PushService Integration", () => {
    it("should save subscription", async () => {
      const pushService = PushService.getInstance();
      const subscription = {
        user_id: buyerId,
        endpoint: `https://fcm.googleapis.com/fcm/send/test-endpoint-${Date.now()}`,
        p256dh_key: "test-p256dh-key",
        auth_key: "test-auth-key",
      };

      const saved = await pushService.saveSubscription(subscription);
      expect(saved).toBeDefined();
      expect(saved.user_id).toBe(buyerId);
      expect(saved.endpoint).toBe(subscription.endpoint);
    });

    it("should get user preferences (default)", async () => {
      const pushService = PushService.getInstance();
      const prefs = await pushService.getUserPreferences(buyerId);

      expect(prefs).toBeDefined();
      expect(prefs.user_id).toBe(buyerId);
      expect(prefs.chat_enabled).toBe(true);
      expect(prefs.auction_enabled).toBe(true);
      expect(prefs.order_enabled).toBe(true);
    });

    it("should update user preferences", async () => {
      const pushService = PushService.getInstance();
      const updated = await pushService.updateUserPreferences(buyerId, {
        chat_enabled: false,
      });

      expect(updated.chat_enabled).toBe(false);
      expect(updated.auction_enabled).toBe(true);

      const prefs = await pushService.getUserPreferences(buyerId);
      expect(prefs.chat_enabled).toBe(false);
    });

    it("should send notification (mocked)", async () => {
      const pushService = PushService.getInstance();

      await pushService.updateUserPreferences(buyerId, { chat_enabled: true });

      const result = await pushService.sendChatNotification(buyerId, "Sender", "Hello", "/chat/1");

      expect(result.success).toBe(1);
      expect(result.failed).toBe(0);
    });

    it("should not send notification if disabled in preferences", async () => {
      const pushService = PushService.getInstance();

      await pushService.updateUserPreferences(buyerId, { chat_enabled: false });

      const result = await pushService.sendChatNotification(buyerId, "Sender", "Hello", "/chat/1");

      expect(result.success).toBe(0);
      expect(result.failed).toBe(0);
    });
  });
});
