import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import Fastify, { FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../../.env");
config({ path: envPath });

import errorHandler from "../../../src/plugins/errorHandler.js";
import auctionRoutes from "../../../src/routes/api/auction.js";
import { DatabaseService } from "../../../src/services/DatabaseService.js";
import { RedisService } from "../../../src/services/RedisService.js";
import bcrypt from "bcrypt";

describe("Auction Routes", () => {
  let sellerId: number;
  let buyerId: number;
  let productId: number;
  let auctionId: number;
  let sellerSessionId: string;
  let buyerSessionId: string;
  let sellerEmail: string;
  let buyerEmail: string;

  async function setupFastify(): Promise<FastifyInstance> {
    const fastify = Fastify({ logger: false });
    await fastify.register(cookie);
    await fastify.register(errorHandler);
    await fastify.register(auctionRoutes);
    return fastify;
  }

  beforeAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    sellerEmail = `seller_auction_${Date.now()}@test.com`;
    buyerEmail = `buyer_auction_${Date.now()}@test.com`;

    const hashedPassword = await bcrypt.hash("password123", 10);

    const sellerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [sellerEmail, hashedPassword, "SELLER", "Seller Test", "Address"]
    );
    sellerId = sellerResult.rows[0].id;

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Buyer Test", "Address"]
    );
    buyerId = buyerResult.rows[0].id;

    const storeResult = await db.query(
      "INSERT INTO stores (user_id, name, description) VALUES ($1, $2, $3) RETURNING id",
      [sellerId, "Test Store", "Test Description"]
    );
    const storeId = storeResult.rows[0].id;

    const productResult = await db.query(
      "INSERT INTO products (store_id, name, description, price, stock) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [storeId, "Test Product", "Description", 100000, 10]
    );
    productId = productResult.rows[0].id;

    sellerSessionId = "test-seller-session";
    buyerSessionId = "test-buyer-session";

    await redis.set(
      `PHPREDIS_SESSION:${sellerSessionId}`,
      `user_id|i:${sellerId};user_role|s:6:"SELLER";email|s:15:"seller@test.com";`,
      300
    );

    await redis.set(
      `PHPREDIS_SESSION:${buyerSessionId}`,
      `user_id|i:${buyerId};user_role|s:5:"BUYER";email|s:14:"buyer@test.com";`,
      300
    );
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();
    await db.query("DELETE FROM auctions WHERE product_id = $1", [productId]);
    await db.query("DELETE FROM users WHERE id IN ($1, $2)", [sellerId, buyerId]);
  });

  describe("POST /api/auctions/create", () => {
    it("should reject invalid inputs", async () => {
      const db = DatabaseService.getInstance();
      await db.query("DELETE FROM auctions WHERE product_id = $1", [productId]);

      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const tests = [
        {
          payload: {
            product_id: productId,
            quantity: 5,
            starting_price: 0,
            min_increment: 5000,
            start_time: startTime.toISOString(),
          },
          error: "Starting price must be greater than 0",
        },
        {
          payload: {
            product_id: productId,
            quantity: 5,
            starting_price: -100,
            min_increment: 5000,
            start_time: startTime.toISOString(),
          },
          error: "Starting price must be greater than 0",
        },
        {
          payload: {
            product_id: productId,
            quantity: 5,
            starting_price: 50000,
            min_increment: 0,
            start_time: startTime.toISOString(),
          },
          error: "Minimum increment must be greater than 0",
        },
        {
          payload: {
            product_id: productId,
            quantity: 5,
            starting_price: 50000,
            min_increment: -10,
            start_time: startTime.toISOString(),
          },
          error: "Minimum increment must be greater than 0",
        },
        {
          payload: {
            product_id: productId,
            quantity: 5,
            starting_price: 50000,
            min_increment: 5000,
            start_time: new Date(Date.now() - 1000).toISOString(),
          },
          error: "Start time must be in the future",
        },
        {
          payload: {
            product_id: productId,
            quantity: 15,
            starting_price: 50000,
            min_increment: 5000,
            start_time: startTime.toISOString(),
          },
          error: "Quantity exceeds available stock",
        },
      ];

      for (const test of tests) {
        const response = await fastify.inject({
          method: "POST",
          url: "/api/auctions/create",
          headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
          payload: test.payload,
        });

        expect(response.statusCode).toBe(400);
        const json = response.json();
        expect(json.success).toBe(false);
        expect(json.error).toContain(test.error);
      }

      await fastify.close();
    });

    it("should reject if auction feature is disabled", async () => {
      const db = DatabaseService.getInstance();
      await db.query("DELETE FROM auctions WHERE product_id = $1", [productId]);

      const redis = RedisService.getInstance();
      await redis.set(
        `feature:auction_enabled:${sellerId}`,
        JSON.stringify({ is_enabled: false })
      );

      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const response = await fastify.inject({
        method: "POST",
        url: "/api/auctions/create",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
        payload: {
          product_id: productId,
          quantity: 5,
          starting_price: 50000,
          min_increment: 5000,
          start_time: startTime.toISOString(),
        },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("disabled");

      await redis.del(`feature:auction_enabled:${sellerId}`);
      await fastify.close();
    });

    it("should create auction successfully", async () => {
      const db = DatabaseService.getInstance();
      await db.query("DELETE FROM auctions WHERE product_id = $1", [productId]);

      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const response = await fastify.inject({
        method: "POST",
        url: "/api/auctions/create",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
        payload: {
          product_id: productId,
          quantity: 5,
          starting_price: 50000,
          min_increment: 5000,
          start_time: startTime.toISOString(),
        },
      });

      expect(response.statusCode).toBe(201);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.product_id).toBe(productId);
      expect(json.data.status).toBe("scheduled");
      expect(json.data.end_time).toBeNull();
      auctionId = json.data.auction_id;

      await fastify.close();
    });

    it("should reject if seller already has active auction", async () => {
      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const response = await fastify.inject({
        method: "POST",
        url: "/api/auctions/create",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
        payload: {
          product_id: productId,
          quantity: 5,
          starting_price: 50000,
          min_increment: 5000,
          start_time: startTime.toISOString(),
        },
      });

      expect(response.statusCode).toBe(400);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("already have an active auction");

      await fastify.close();
    });

    it("should reject if seller tries to create auction for product they don't own", async () => {
      const db = DatabaseService.getInstance();

      const anotherSellerEmail = `another_seller_${Date.now()}@test.com`;
      const hashedPassword = await import("bcrypt").then((m) => m.hash("password123", 10));

      const anotherSellerResult = await db.query(
        "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [anotherSellerEmail, hashedPassword, "SELLER", "Another Seller", "Address"]
      );
      const anotherSellerId = anotherSellerResult.rows[0].id;

      const anotherSellerSessionId = `test-another-seller-${Date.now()}`;
      const redis = RedisService.getInstance();
      await redis.set(
        `PHPREDIS_SESSION:${anotherSellerSessionId}`,
        `user_id|i:${anotherSellerId};user_role|s:6:"SELLER";email|s:${anotherSellerEmail.length}:"${anotherSellerEmail}";`,
        300
      );

      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const response = await fastify.inject({
        method: "POST",
        url: "/api/auctions/create",
        headers: { cookie: `nimonspedia_session=${anotherSellerSessionId}` },
        payload: {
          product_id: productId,
          quantity: 1,
          starting_price: 50000,
          min_increment: 5000,
          start_time: startTime.toISOString(),
        },
      });

      expect(response.statusCode).toBe(403);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("own products");

      await db.query("DELETE FROM users WHERE id = $1", [anotherSellerId]);
      await fastify.close();
    });

    it("should reduce product stock when auction is created", async () => {
      const db = DatabaseService.getInstance();

      const stockBefore = await db.query("SELECT stock FROM products WHERE id = $1", [productId]);
      const initialStock = stockBefore.rows[0].stock;

      await db.query("DELETE FROM auctions WHERE product_id = $1", [productId]);

      const fastify = await setupFastify();
      const startTime = new Date(Date.now() + 5 * 60 * 1000);

      const response = await fastify.inject({
        method: "POST",
        url: "/api/auctions/create",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
        payload: {
          product_id: productId,
          quantity: 2,
          starting_price: 50000,
          min_increment: 5000,
          start_time: startTime.toISOString(),
        },
      });

      expect(response.statusCode).toBe(201);

      const stockAfter = await db.query("SELECT stock FROM products WHERE id = $1", [productId]);
      expect(stockAfter.rows[0].stock).toBe(initialStock - 2);

      auctionId = response.json().data.auction_id;
      await fastify.close();
    });
  });

  describe("GET /api/auctions", () => {
    it("should get auction list with various filters", async () => {
      const fastify = await setupFastify();

      const withStatus = await fastify.inject({
        method: "GET",
        url: "/api/auctions?status=scheduled&page=1&limit=12",
      });
      expect(withStatus.statusCode).toBe(200);
      expect(withStatus.json().success).toBe(true);
      expect(withStatus.json().pagination).toBeDefined();

      const withoutStatus = await fastify.inject({
        method: "GET",
        url: "/api/auctions?page=1&limit=12",
      });
      expect(withoutStatus.statusCode).toBe(200);
      expect(Array.isArray(withoutStatus.json().data)).toBe(true);

      const withSearch = await fastify.inject({
        method: "GET",
        url: "/api/auctions?search=Test",
      });
      expect(withSearch.statusCode).toBe(200);
      expect(withSearch.json().success).toBe(true);

      await fastify.close();
    });
  });

  describe("GET /api/auctions/seller", () => {
    it("should get seller's auctions with bids", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: "/api/auctions/seller",
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(Array.isArray(json.data)).toBe(true);
      expect(json.data.length).toBeGreaterThan(0);
      expect(json.data[0].bids).toBeDefined();

      await fastify.close();
    });
  });

  describe("GET /api/auctions/:id", () => {
    it("should get auction details with bids", async () => {
      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "GET",
        url: `/api/auctions/${auctionId}`,
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.success).toBe(true);
      expect(json.data.auction_id).toBe(auctionId);
      expect(json.data.bids).toBeDefined();

      await fastify.close();
    });
  });

  describe("DELETE /api/auctions/:id", () => {
    it("should cancel auction with no bids successfully", async () => {
      const fastify = await setupFastify();

      const cancelSuccess = await fastify.inject({
        method: "DELETE",
        url: `/api/auctions/${auctionId}`,
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });
      expect(cancelSuccess.statusCode).toBe(200);
      expect(cancelSuccess.json().success).toBe(true);

      await fastify.close();
    });

    it("should reject unauthorized cancellation", async () => {
      const db = DatabaseService.getInstance();

      const startTime = new Date(Date.now() + 5 * 60 * 1000);
      const tempAuction = await db.query(
        "INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id",
        [productId, 1, 30000, 3000, 30000, startTime, "scheduled"]
      );
      const tempAuctionId = tempAuction.rows[0].auction_id;

      const fastify = await setupFastify();

      const cancelFail = await fastify.inject({
        method: "DELETE",
        url: `/api/auctions/${tempAuctionId}`,
        headers: { cookie: `nimonspedia_session=${buyerSessionId}` },
      });
      expect(cancelFail.statusCode).toBe(400);

      await db.query("DELETE FROM auctions WHERE auction_id = $1", [tempAuctionId]);
      await fastify.close();
    });

    it("should reject cancellation of auction with bids", async () => {
      const db = DatabaseService.getInstance();

      const startTime = new Date(Date.now() + 5 * 60 * 1000);
      const auctionWithBid = await db.query(
        "INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id",
        [productId, 1, 30000, 3000, 30000, startTime, "active"]
      );
      const auctionWithBidId = auctionWithBid.rows[0].auction_id;

      await db.query(
        "INSERT INTO auction_bids (auction_id, bidder_id, bid_amount) VALUES ($1, $2, $3)",
        [auctionWithBidId, buyerId, 35000]
      );

      const fastify = await setupFastify();

      const response = await fastify.inject({
        method: "DELETE",
        url: `/api/auctions/${auctionWithBidId}`,
        headers: { cookie: `nimonspedia_session=${sellerSessionId}` },
      });

      expect(response.statusCode).toBe(400);
      const json = response.json();
      expect(json.success).toBe(false);
      expect(json.error).toContain("Cannot cancel");

      await db.query("DELETE FROM auction_bids WHERE auction_id = $1", [auctionWithBidId]);
      await db.query("DELETE FROM auctions WHERE auction_id = $1", [auctionWithBidId]);
      await fastify.close();
    });
  });
});
