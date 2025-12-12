import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { io as ioClient } from "socket.io-client";
import { config } from "dotenv";
import { resolve } from "path";

const envPath = resolve(import.meta.dir, "../../../.env");
config({ path: envPath });

import { DatabaseService } from "../../src/services/DatabaseService.js";
import { RedisService } from "../../src/services/RedisService.js";
import { setupWebSocket } from "../../src/websocket.js";
import bcrypt from "bcrypt";

describe("Auction WebSocket", () => {
  let httpServer: ReturnType<typeof createServer>;
  let io: SocketIOServer;
  let sellerId: number;
  let buyerId: number;
  let anotherBuyerId: number;
  let storeId: number;
  let productId: number;
  let auctionId: number;
  let sellerSessionId: string;
  let buyerSessionId: string;
  let anotherBuyerSessionId: string;
  let serverPort: number;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    const sellerEmail = `seller_ws_auction_${Date.now()}@test.com`;
    const buyerEmail = `buyer_ws_auction_${Date.now()}@test.com`;
    const anotherBuyerEmail = `buyer2_ws_auction_${Date.now()}@test.com`;

    const hashedPassword = await bcrypt.hash("password123", 10);

    const sellerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address, balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [sellerEmail, hashedPassword, "SELLER", "Seller WS Test", "Address", 1000000]
    );
    sellerId = sellerResult.rows[0].id;

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address, balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Buyer WS Test", "Address", 1000000]
    );
    buyerId = buyerResult.rows[0].id;

    const anotherBuyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address, balance) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [anotherBuyerEmail, hashedPassword, "BUYER", "Another Buyer WS", "Address", 1000000]
    );
    anotherBuyerId = anotherBuyerResult.rows[0].id;

    const storeResult = await db.query(
      "INSERT INTO stores (user_id, name, description) VALUES ($1, $2, $3) RETURNING id",
      [sellerId, "Test WS Store", "Test Description"]
    );
    storeId = storeResult.rows[0].id;

    const productResult = await db.query(
      "INSERT INTO products (store_id, name, description, price, stock) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [storeId, "Test WS Product", "Description", 100000, 20]
    );
    productId = productResult.rows[0].id;

    const auctionResult = await db.query(
      `INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id`,
      [productId, 5, 50000, 5000, 50000, new Date(), "active"]
    );
    auctionId = auctionResult.rows[0].auction_id;

    await db.query("UPDATE products SET stock = stock - 5 WHERE id = $1", [productId]);

    sellerSessionId = `test-seller-ws-auction-${Date.now()}`;
    buyerSessionId = `test-buyer-ws-auction-${Date.now()}`;
    anotherBuyerSessionId = `test-buyer2-ws-auction-${Date.now()}`;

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

    httpServer = createServer();
    io = setupWebSocket(httpServer);

    serverPort = 3001;
    await new Promise<void>((resolve) => {
      httpServer.listen(serverPort, () => resolve());
    });
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();

    await db.query("DELETE FROM auction_bids WHERE auction_id = $1", [auctionId]);
    await db.query("DELETE FROM auctions WHERE auction_id = $1", [auctionId]);
    await db.query("DELETE FROM products WHERE id = $1", [productId]);
    await db.query("DELETE FROM stores WHERE id = $1", [storeId]);
    await db.query("DELETE FROM users WHERE id IN ($1, $2, $3)", [
      sellerId,
      buyerId,
      anotherBuyerId,
    ]);

    io.close();
    httpServer.close();
  });

  describe("Connection", () => {
    it("should reject connection without authentication", (done) => {
      const client = ioClient(`http://localhost:${serverPort}/auction`, {
        reconnection: false,
      });

      client.on("connect", () => {
        client.close();
        done(new Error("Should not connect without auth"));
      });

      client.on("connect_error", () => {
        client.close();
        done();
      });

      client.on("disconnect", () => {
        client.close();
        done();
      });

      setTimeout(() => {
        client.close();
        done(new Error("Connection timeout - no error or disconnect"));
      }, 1000);
    });
  });

  describe("Bidding", () => {
    it("should place bid successfully and notify other users", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
        transports: ["websocket", "polling"],
      });

      const anotherBuyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
        reconnection: false,
        transports: ["websocket", "polling"],
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          setTimeout(() => {
            buyerClient.emit("auction:bid", {
              auctionId,
              bidAmount: 60000,
            });
          }, 100);
        }
      };

      buyerClient.on("connect", checkReady);
      anotherBuyerClient.on("connect", checkReady);

      buyerClient.on("connect_error", (error) => {
        buyerClient.close();
        anotherBuyerClient.close();
        done(new Error(`Buyer connection failed: ${error.message}`));
      });

      anotherBuyerClient.on("connect_error", (error) => {
        buyerClient.close();
        anotherBuyerClient.close();
        done(new Error(`Another buyer connection failed: ${error.message}`));
      });

      anotherBuyerClient.on(
        `auction:${auctionId}:update`,
        (data: { auction: { current_price: number }; latestBid: { bid_amount: number } }) => {
          expect(data.auction).toBeDefined();
          expect(data.auction.current_price).toBe(60000);
          expect(data.latestBid).toBeDefined();
          expect(data.latestBid.bid_amount).toBe(60000);

          buyerClient.close();
          anotherBuyerClient.close();
          done();
        }
      );

      buyerClient.on("auction:error", (error: { message: string }) => {
        buyerClient.close();
        anotherBuyerClient.close();
        done(new Error(`Bid failed: ${error.message}`));
      });
    });

    it("should reject bid from seller", (done) => {
      const sellerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      sellerClient.on("connect", () => {
        sellerClient.emit("auction:bid", {
          auctionId,
          bidAmount: 70000,
        });
      });

      sellerClient.on("auction:error", (error: { message: string }) => {
        expect(error.message).toContain("Seller cannot bid");
        sellerClient.close();
        done();
      });

      sellerClient.on(`auction:${auctionId}:update`, () => {
        sellerClient.close();
        done(new Error("Seller should not be able to bid"));
      });
    });

    it("should reject bid lower than current price", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      buyerClient.on("connect", () => {
        buyerClient.emit("auction:bid", {
          auctionId,
          bidAmount: 50000,
        });
      });

      buyerClient.on("auction:error", (error: { message: string }) => {
        expect(error.message).toBeDefined();
        buyerClient.close();
        done();
      });

      buyerClient.on(`auction:${auctionId}:update`, () => {
        buyerClient.close();
        done(new Error("Should reject low bid"));
      });
    });

    it("should handle concurrent bids with redis locking", (done) => {
      const buyer1 = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const buyer2 = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyer1.emit("auction:bid", { auctionId, bidAmount: 75000 });
          buyer2.emit("auction:bid", { auctionId, bidAmount: 80000 });
        }
      };

      buyer1.on("connect", checkReady);
      buyer2.on("connect", checkReady);

      let updateReceived = false;
      const cleanup = () => {
        if (!updateReceived) {
          updateReceived = true;
          setTimeout(() => {
            buyer1.close();
            buyer2.close();
            done();
          }, 500);
        }
      };

      buyer1.on(`auction:${auctionId}:update`, cleanup);
      buyer2.on(`auction:${auctionId}:update`, cleanup);
    });
  });

  describe("Auction Stop", () => {
    it("should allow seller to stop auction", (done) => {
      const sellerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      sellerClient.on("connect", () => {
        sellerClient.emit("auction:stop", { auctionId });
      });

      sellerClient.on(`auction:${auctionId}:ended`, (data: { auction: { status: string } }) => {
        expect(data.auction).toBeDefined();
        expect(data.auction.status).toBe("ended");
        sellerClient.close();
        done();
      });

      sellerClient.on("auction:error", (error: { message: string }) => {
        sellerClient.close();
        done(new Error(`Stop failed: ${error.message}`));
      });
    });

    it("should reject non-seller from stopping auction", (done) => {
      const db = DatabaseService.getInstance();

      db.query(
        "INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id",
        [productId, 2, 30000, 3000, 30000, new Date(), "active"]
      ).then((result) => {
        const tempAuctionId = result.rows[0].auction_id;

        const buyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
          extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
          reconnection: false,
        });

        buyerClient.on("connect", () => {
          buyerClient.emit("auction:stop", { auctionId: tempAuctionId });
        });

        buyerClient.on("auction:error", (error: { message: string }) => {
          expect(error.message).toContain("Only seller can stop");
          buyerClient.close();

          db.query("DELETE FROM auctions WHERE auction_id = $1", [tempAuctionId]).then(() => {
            done();
          });
        });

        buyerClient.on(`auction:${tempAuctionId}:ended`, () => {
          buyerClient.close();
          db.query("DELETE FROM auctions WHERE auction_id = $1", [tempAuctionId]).then(() => {
            done(new Error("Buyer should not be able to stop auction"));
          });
        });
      });
    });
  });

  describe("Feature Flag Integration", () => {
    it("should reject bids when auction feature is disabled for user", async () => {
      const db = DatabaseService.getInstance();
      const redis = RedisService.getInstance();

      // Create a fresh auction for this test
      const testAuctionResult = await db.query(
        "INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id",
        [productId, 2, 60000, 5000, 60000, new Date(), "active"]
      );
      const testAuctionId = testAuctionResult.rows[0].auction_id;

      await db.query(
        "UPDATE user_feature_access SET is_enabled = $3 WHERE user_id = $1 AND feature_name = $2",
        [buyerId, "auction_enabled", false]
      );
      await redis.del(`feature:auction_enabled:user:${buyerId}`);

      await new Promise<void>((resolve) => {
        const buyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
          extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
          reconnection: false,
        });

        buyerClient.on("connect", () => {
          buyerClient.emit("auction:bid", {
            auctionId: testAuctionId,
            bidAmount: 70000,
          });
        });

        buyerClient.on("auction:error", (error: { message: string }) => {
          expect(error.message).toContain("disabled");
          buyerClient.close();
          resolve();
        });

        buyerClient.on(`auction:${testAuctionId}:update`, () => {
          buyerClient.close();
          throw new Error("Should not allow bid when feature disabled");
        });
      });

      await db.query(
        "UPDATE user_feature_access SET is_enabled = $3 WHERE user_id = $1 AND feature_name = $2",
        [buyerId, "auction_enabled", true]
      );
      await redis.del(`feature:auction_enabled:user:${buyerId}`);

      // Cleanup
      await db.query("DELETE FROM auctions WHERE auction_id = $1", [testAuctionId]);
    });
  });

  describe("Auction Finalization", () => {
    it("should create an order when auction with bids is stopped", async () => {
      const db = DatabaseService.getInstance();

      // Create a separate auction for this test
      const auctionResult = await db.query(
        "INSERT INTO auctions (product_id, quantity, starting_price, min_increment, current_price, start_time, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING auction_id",
        [productId, 1, 40000, 5000, 40000, new Date(), "active"]
      );
      const testAuctionId = auctionResult.rows[0].auction_id;

      // Place a bid
      const buyerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      await new Promise<void>((resolve, reject) => {
        buyerClient.on("connect", () => {
          buyerClient.emit("auction:bid", {
            auctionId: testAuctionId,
            bidAmount: 45000,
          });
        });

        buyerClient.on(`auction:${testAuctionId}:update`, () => {
          buyerClient.close();
          resolve();
        });

        buyerClient.on("auction:error", (err) => {
          buyerClient.close();
          reject(new Error(`Bid failed: ${err.message}`));
        });
      });

      // Stop the auction
      const sellerClient = ioClient(`http://localhost:${serverPort}/auction`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      await new Promise<void>((resolve, reject) => {
        sellerClient.on("connect", () => {
          sellerClient.emit("auction:stop", { auctionId: testAuctionId });
        });

        sellerClient.on(`auction:${testAuctionId}:ended`, () => {
          sellerClient.close();
          resolve();
        });

        sellerClient.on("auction:error", (err) => {
          sellerClient.close();
          reject(new Error(`Stop failed: ${err.message}`));
        });
      });

      // Verify order creation (poll since it happens after event emission)
      let orderCreated = false;
      let orderId: number | null = null;

      for (let i = 0; i < 10; i++) {
        const orderResult = await db.query(
          "SELECT * FROM orders WHERE user_id = $1 AND total_amount = $2 ORDER BY created_at DESC LIMIT 1",
          [buyerId, 45000]
        );

        if (orderResult.rows.length > 0) {
          orderCreated = true;
          orderId = orderResult.rows[0].id;
          break;
        }
        await new Promise((r) => setTimeout(r, 200));
      }

      expect(orderCreated).toBe(true);

      // Cleanup
      if (orderId) {
        await db.query("DELETE FROM order_items WHERE order_id = $1", [orderId]);
        await db.query("DELETE FROM orders WHERE id = $1", [orderId]);
      }
      await db.query("DELETE FROM auction_bids WHERE auction_id = $1", [testAuctionId]);
      await db.query("DELETE FROM auctions WHERE auction_id = $1", [testAuctionId]);
    });
  });
});
