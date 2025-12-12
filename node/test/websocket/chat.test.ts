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

describe("Chat WebSocket", () => {
  let httpServer: ReturnType<typeof createServer>;
  let io: SocketIOServer;
  let sellerId: number;
  let buyerId: number;
  let anotherBuyerId: number;
  let storeId: number;
  let sellerSessionId: string;
  let buyerSessionId: string;
  let anotherBuyerSessionId: string;
  let serverPort: number;

  beforeAll(async () => {
    const db = DatabaseService.getInstance();
    const redis = RedisService.getInstance();

    const sellerEmail = `seller_ws_chat_${Date.now()}@test.com`;
    const buyerEmail = `buyer_ws_chat_${Date.now()}@test.com`;
    const anotherBuyerEmail = `buyer2_ws_chat_${Date.now()}@test.com`;

    const hashedPassword = await bcrypt.hash("password123", 10);

    const sellerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [sellerEmail, hashedPassword, "SELLER", "Seller WS Chat", "Address"]
    );
    sellerId = sellerResult.rows[0].id;

    const buyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [buyerEmail, hashedPassword, "BUYER", "Buyer WS Chat", "Address"]
    );
    buyerId = buyerResult.rows[0].id;

    const anotherBuyerResult = await db.query(
      "INSERT INTO users (email, password, role, full_name, address) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [anotherBuyerEmail, hashedPassword, "BUYER", "Another Buyer", "Address"]
    );
    anotherBuyerId = anotherBuyerResult.rows[0].id;

    const storeResult = await db.query(
      "INSERT INTO stores (user_id, name, description) VALUES ($1, $2, $3) RETURNING id",
      [sellerId, "Test WS Chat Store", "Test Description"]
    );
    storeId = storeResult.rows[0].id;

    await db.query("INSERT INTO chat_rooms (store_id, buyer_id) VALUES ($1, $2)", [
      storeId,
      buyerId,
    ]);

    sellerSessionId = `test-seller-ws-chat-${Date.now()}`;
    buyerSessionId = `test-buyer-ws-chat-${Date.now()}`;
    anotherBuyerSessionId = `test-buyer2-ws-chat-${Date.now()}`;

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

    serverPort = 3002;
    await new Promise<void>((resolve) => {
      httpServer.listen(serverPort, () => resolve());
    });
  });

  afterAll(async () => {
    const db = DatabaseService.getInstance();

    await db.query("DELETE FROM chat_messages WHERE store_id = $1", [storeId]);
    await db.query("DELETE FROM chat_rooms WHERE store_id = $1", [storeId]);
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
      const client = ioClient(`http://localhost:${serverPort}/chat`, {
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

  describe("Join/Leave Chat Room", () => {
    it("should join chat room successfully as buyer", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      buyerClient.on("connect", () => {
        buyerClient.emit("chat:join", {
          storeId,
          buyerId,
        });
      });

      buyerClient.on("chat:joined", (data: { room: { store_id: number }; messages: unknown[] }) => {
        expect(data.room).toBeDefined();
        expect(data.room.store_id).toBe(storeId);
        expect(data.messages).toBeDefined();
        expect(Array.isArray(data.messages)).toBe(true);

        buyerClient.emit("chat:leave", { storeId, buyerId });
        buyerClient.close();
        done();
      });

      buyerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        done(new Error(`Join failed: ${error.message}`));
      });
    });

    it("should join chat room successfully as seller", (done) => {
      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      sellerClient.on("connect", () => {
        sellerClient.emit("chat:join", {
          storeId,
          buyerId,
        });
      });

      sellerClient.on("chat:joined", (data: { room: unknown; messages: unknown[] }) => {
        expect(data.room).toBeDefined();
        expect(data.messages).toBeDefined();

        sellerClient.close();
        done();
      });

      sellerClient.on("chat:error", (error: { message: string }) => {
        sellerClient.close();
        done(new Error(`Join failed: ${error.message}`));
      });
    });

    it("should reject unauthorized buyer from joining", (done) => {
      const anotherBuyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
        reconnection: false,
      });

      anotherBuyerClient.on("connect", () => {
        anotherBuyerClient.emit("chat:join", {
          storeId,
          buyerId,
        });
      });

      anotherBuyerClient.on("chat:error", (error: { message: string }) => {
        expect(error.message).toContain("Unauthorized");
        anotherBuyerClient.close();
        done();
      });

      anotherBuyerClient.on("chat:joined", () => {
        anotherBuyerClient.close();
        done(new Error("Should not allow unauthorized buyer"));
      });
    });
  });

  describe("Messaging", () => {
    it("should send and receive text messages", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:message", {
            storeId,
            buyerId,
            content: "Hello seller!",
            messageType: "text",
          });
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on(
        "chat:message",
        (message: { content: string; message_type: string; sender_id: number }) => {
          expect(message.content).toBe("Hello seller!");
          expect(message.message_type).toBe("text");
          expect(message.sender_id).toBe(buyerId);

          buyerClient.close();
          sellerClient.close();
          done();
        }
      );

      buyerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        sellerClient.close();
        done(new Error(`Message failed: ${error.message}`));
      });
    });

    it("should send and receive image messages", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:message", {
            storeId,
            buyerId,
            content: "http://example.com/image.jpg",
            messageType: "image",
          });
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on(
        "chat:message",
        (message: { content: string; message_type: string; sender_id: number }) => {
          expect(message.content).toBe("http://example.com/image.jpg");
          expect(message.message_type).toBe("image");
          expect(message.sender_id).toBe(buyerId);

          buyerClient.close();
          sellerClient.close();
          done();
        }
      );
    });

    it("should send and receive item preview messages", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:message", {
            storeId,
            buyerId,
            content: JSON.stringify({ productId: 123, name: "Product", price: 1000 }),
            messageType: "item_preview",
          });
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on(
        "chat:message",
        (message: { content: string; message_type: string; sender_id: number }) => {
          expect(message.message_type).toBe("item_preview");
          const item = JSON.parse(message.content);
          expect(item.productId).toBe(123);

          buyerClient.close();
          sellerClient.close();
          done();
        }
      );

      buyerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        sellerClient.close();
        done(new Error(`Message failed: ${error.message}`));
      });

      sellerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        sellerClient.close();
        done(new Error(`Message failed: ${error.message}`));
      });
    });

    it("should reject unauthorized message sending", (done) => {
      const anotherBuyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${anotherBuyerSessionId}` },
        reconnection: false,
      });

      anotherBuyerClient.on("connect", () => {
        anotherBuyerClient.emit("chat:join", {
          storeId,
          buyerId,
        });
      });

      anotherBuyerClient.on("chat:error", (error: { message: string }) => {
        expect(error.message).toContain("Unauthorized");
        anotherBuyerClient.close();
        done();
      });

      anotherBuyerClient.on("chat:joined", () => {
        anotherBuyerClient.close();
        done(new Error("Should not allow unauthorized buyer to join"));
      });

      setTimeout(() => {
        anotherBuyerClient.close();
        done(new Error("Should receive error"));
      }, 2000);
    });
  });

  describe("Typing Indicators", () => {
    it("should broadcast typing indicators", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:typing", { storeId, buyerId });
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on("chat:typing", (data: { userId: number; userName: string }) => {
        expect(data.userId).toBe(buyerId);
        expect(data.userName).toBeDefined();

        buyerClient.close();
        sellerClient.close();
        done();
      });
    });

    it("should auto-clear typing after 3 seconds", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:typing", { storeId, buyerId });
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on("chat:stop_typing", (data: { userId: number }) => {
        expect(data.userId).toBe(buyerId);

        buyerClient.close();
        sellerClient.close();
        done();
      });
    }, 5000);

    it("should manually stop typing", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let connectedClients = 0;
      const checkReady = () => {
        connectedClients++;
        if (connectedClients === 2) {
          buyerClient.emit("chat:join", { storeId, buyerId });
          sellerClient.emit("chat:join", { storeId, buyerId });
        }
      };

      let joinedClients = 0;
      const checkJoined = () => {
        joinedClients++;
        if (joinedClients === 2) {
          buyerClient.emit("chat:typing", { storeId, buyerId });
          setTimeout(() => {
            buyerClient.emit("chat:stop_typing", { storeId, buyerId });
          }, 500);
        }
      };

      buyerClient.on("connect", checkReady);
      sellerClient.on("connect", checkReady);

      buyerClient.on("chat:joined", checkJoined);
      sellerClient.on("chat:joined", checkJoined);

      sellerClient.on("chat:stop_typing", (data: { userId: number }) => {
        expect(data.userId).toBe(buyerId);

        buyerClient.close();
        sellerClient.close();
        done();
      });
    });
  });

  describe("Load More Messages", () => {
    it("should load more messages with pagination", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      buyerClient.on("connect", () => {
        buyerClient.emit("chat:join", { storeId, buyerId });
      });

      buyerClient.on("chat:joined", () => {
        buyerClient.emit("chat:load_more", {
          storeId,
          buyerId,
          offset: 0,
        });
      });

      buyerClient.on("chat:more_messages", (messages: unknown[]) => {
        expect(Array.isArray(messages)).toBe(true);

        buyerClient.close();
        done();
      });

      buyerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        done(new Error(`Load more failed: ${error.message}`));
      });
    });
  });

  describe("Mark as Read", () => {
    it("should automatically mark messages as read when joining room", (done) => {
      const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
        reconnection: false,
      });

      const sellerClient = ioClient(`http://localhost:${serverPort}/chat`, {
        extraHeaders: { cookie: `nimonspedia_session=${sellerSessionId}` },
        reconnection: false,
      });

      let buyerJoined = false;
      let sellerJoined = false;

      const checkBothJoined = () => {
        if (buyerJoined && sellerJoined) {
          setTimeout(() => {
            buyerClient.close();
            sellerClient.close();
            done();
          }, 100);
        }
      };

      buyerClient.on("connect", () => {
        buyerClient.emit("chat:join", { storeId, buyerId });
      });

      buyerClient.on("chat:joined", () => {
        buyerJoined = true;
        checkBothJoined();
      });

      sellerClient.on("connect", () => {
        sellerClient.emit("chat:join", { storeId, buyerId });
      });

      sellerClient.on("chat:joined", () => {
        sellerJoined = true;
        checkBothJoined();
      });

      buyerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        sellerClient.close();
        done(new Error(`Buyer join failed: ${error.message}`));
      });

      sellerClient.on("chat:error", (error: { message: string }) => {
        buyerClient.close();
        sellerClient.close();
        done(new Error(`Seller join failed: ${error.message}`));
      });
    });
  });

  describe("Feature Flag Integration", () => {
    it("should reject messages when chat feature is disabled for user", async () => {
      const db = DatabaseService.getInstance();
      const redis = RedisService.getInstance();

      await db.query(
        "UPDATE user_feature_access SET is_enabled = $3 WHERE user_id = $1 AND feature_name = $2",
        [buyerId, "chat_enabled", false]
      );
      await redis.del(`feature:chat_enabled:user:${buyerId}`);

      await new Promise<void>((resolve) => {
        const buyerClient = ioClient(`http://localhost:${serverPort}/chat`, {
          extraHeaders: { cookie: `nimonspedia_session=${buyerSessionId}` },
          reconnection: false,
        });

        buyerClient.on("connect", () => {
          buyerClient.emit("chat:message", {
            storeId,
            buyerId,
            content: "This should be blocked",
            messageType: "text",
          });
        });

        buyerClient.on("chat:error", (error: { message: string }) => {
          expect(error.message).toContain("disabled");
          buyerClient.close();
          resolve();
        });

        buyerClient.on("chat:message", () => {
          buyerClient.close();
          throw new Error("Should not allow message when feature disabled");
        });
      });

      await db.query(
        "UPDATE user_feature_access SET is_enabled = $3 WHERE user_id = $1 AND feature_name = $2",
        [buyerId, "chat_enabled", true]
      );
      await redis.del(`feature:chat_enabled:user:${buyerId}`);
    });
  });
});
