import { Server as HTTPServer } from "http";
import { Server, Socket } from "socket.io";
import { RedisService } from "./services/RedisService.js";
import { handleAuctionBid, startAuctionCountdownChecker } from "./websocket/auction.js";

interface UserSession {
  id: number;
  email: string;
  full_name: string;
  role: string;
  balance?: number;
}

interface SocketData {
  user: UserSession;
  currentRoom?: string;
}

/**
 * Initialize Socket.io server with session authentication
 * Supports real-time auction bidding and chat messaging
 */
export function initializeWebSocket(httpServer: HTTPServer): Server<{}, {}, {}, SocketData> {
  const io = new Server<{}, {}, {}, SocketData>(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    // WebSocket configuration
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Session authentication middleware
  const sessionMiddleware = async (socket: Socket, next: (err?: Error) => void) => {
    try {
      // Extract session ID from cookie
      const cookieHeader = socket.handshake.headers.cookie;
      
      if (!cookieHeader) {
        return next(new Error("No session cookie found"));
      }

      // Parse session cookie (format: nimonspedia_session=<session_id>)
      const sessionCookie = cookieHeader
        .split(";")
        .find((c) => c.trim().startsWith("nimonspedia_session="));

      if (!sessionCookie) {
        return next(new Error("Session cookie not found"));
      }

      const sessionId = sessionCookie.split("=")[1]?.trim();

      if (!sessionId) {
        return next(new Error("Invalid session ID"));
      }

      // Validate session in Redis (PHP session format: PHPREDIS_SESSION:<session_id>)
      const redis = RedisService.getInstance();
      const sessionData = await redis.get(`PHPREDIS_SESSION:${sessionId}`);

      if (!sessionData) {
        return next(new Error("Session not found or expired"));
      }

      // Parse PHP serialized session data
      // Format: user_id|i:1;email|s:15:"user@email.com";...
      const user = parsePhpSession(sessionData);

      if (!user || !user.id) {
        return next(new Error("Invalid session data"));
      }

      // Attach user info to socket
      socket.data.user = user;

      console.log(`WebSocket authenticated: User ${user.id} (${user.email})`);
      next();
    } catch (error) {
      console.error("WebSocket authentication error:", error);
      next(new Error("Authentication failed"));
    }
  };

  // Apply middleware to main namespace
  io.use(sessionMiddleware);

  // Connection event
  io.on("connection", (socket: Socket) => {
    const user = socket.data.user;
    console.log(`User connected: ${user.full_name} (${user.role})`);

    // Send welcome message
    socket.emit("connected", {
      userId: user.id,
      userName: user.full_name,
      role: user.role,
      timestamp: new Date().toISOString(),
    });

    // Heartbeat/ping-pong
    socket.on("ping", () => {
      socket.emit("pong", { timestamp: new Date().toISOString() });
    });

    // Disconnection event
    socket.on("disconnect", (reason) => {
      console.log(`User disconnected: ${user.full_name} - Reason: ${reason}`);
      
      // Clean up any rooms
      if (socket.data.currentRoom) {
        socket.leave(socket.data.currentRoom);
      }
    });

    // Error handling
    socket.on("error", (error) => {
      console.error(`Socket error for user ${user.id}:`, error);
    });
  });

  // Setup auction namespace
  setupAuctionNamespace(io);

  // Setup chat namespace
  setupChatNamespace(io);

  // Start auction countdown checker
  startAuctionCountdownChecker(io);

  console.log(" WebSocket server initialized");
  console.log("   - Auction namespace: /auction");
  console.log("   - Chat namespace: /chat");

  return io;
}

/**
 * Setup auction namespace for real-time bidding
 */
function setupAuctionNamespace(io: Server): void {
  const auctionNamespace = io.of("/auction");

  // Apply session middleware to auction namespace
  auctionNamespace.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) return next(new Error("No session cookie found"));

      const sessionCookie = cookieHeader
        .split(";")
        .find((c) => c.trim().startsWith("nimonspedia_session="));

      if (!sessionCookie) return next(new Error("Session cookie not found"));

      const sessionId = sessionCookie.split("=")[1]?.trim();
      if (!sessionId) return next(new Error("Invalid session ID"));

      const redis = RedisService.getInstance();
      const sessionData = await redis.get(`PHPREDIS_SESSION:${sessionId}`);

      if (!sessionData) return next(new Error("Session not found or expired"));

      const user = parsePhpSession(sessionData);
      if (!user || !user.id) return next(new Error("Invalid session data"));

      socket.data.user = user;
      next();
    } catch (error) {
      console.error("Auction namespace auth error:", error);
      next(new Error("Authentication failed"));
    }
  });

  auctionNamespace.on("connection", (socket: Socket) => {
    const user = socket.data.user;
    if (!user) {
      console.error("[Auction] Connection without user data - disconnecting");
      socket.disconnect();
      return;
    }
    console.log(`[Auction] User ${user.full_name} connected`);

    // Join specific auction room
    socket.on("auction:join", (auctionId: number) => {
      const roomId = `auction:${auctionId}`;
      socket.join(roomId);
      socket.data.currentRoom = roomId;
      
      console.log(`[Auction] User ${user.id} joined auction ${auctionId}`);
      
      socket.emit("auction:joined", {
        auctionId,
        message: "Successfully joined auction",
        timestamp: new Date().toISOString(),
      });
    });

    // Leave auction room
    socket.on("auction:leave", (auctionId: number) => {
      const roomId = `auction:${auctionId}`;
      socket.leave(roomId);
      
      if (socket.data.currentRoom === roomId) {
        socket.data.currentRoom = undefined;
      }
      
      console.log(`[Auction] User ${user.id} left auction ${auctionId}`);
    });

    // Handle bid event
    socket.on("auction:bid", async (data: { auctionId: number; amount: number }) => {
      await handleAuctionBid(socket, data, io);
    });

    socket.on("disconnect", () => {
      console.log(`[Auction] User ${user.full_name} disconnected`);
    });
  });
}

/**
 * Setup chat namespace for real-time messaging
 */
function setupChatNamespace(io: Server): void {
  const chatNamespace = io.of("/chat");

  // Apply session middleware to chat namespace
  chatNamespace.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) return next(new Error("No session cookie found"));

      const sessionCookie = cookieHeader
        .split(";")
        .find((c) => c.trim().startsWith("nimonspedia_session="));

      if (!sessionCookie) return next(new Error("Session cookie not found"));

      const sessionId = sessionCookie.split("=")[1]?.trim();
      if (!sessionId) return next(new Error("Invalid session ID"));

      const redis = RedisService.getInstance();
      const sessionData = await redis.get(`PHPREDIS_SESSION:${sessionId}`);

      if (!sessionData) return next(new Error("Session not found or expired"));

      const user = parsePhpSession(sessionData);
      if (!user || !user.id) return next(new Error("Invalid session data"));

      socket.data.user = user;
      next();
    } catch (error) {
      console.error("Chat namespace auth error:", error);
      next(new Error("Authentication failed"));
    }
  });

  chatNamespace.on("connection", (socket: Socket) => {
    const user = socket.data.user;
    if (!user) {
      console.error("[Chat] Connection without user data - disconnecting");
      socket.disconnect();
      return;
    }
    console.log(`[Chat] User ${user.full_name} connected`);

    // Join chat room (buyer-seller conversation)
    socket.on("chat:join", (data: { storeId: number; buyerId: number }) => {
      const roomId = `chat:${data.storeId}:${data.buyerId}`;
      socket.join(roomId);
      socket.data.currentRoom = roomId;
      
      console.log(`[Chat] User ${user.id} joined room ${roomId}`);
      
      socket.emit("chat:joined", {
        roomId,
        message: "Successfully joined chat room",
        timestamp: new Date().toISOString(),
      });
    });

    // Leave chat room
    socket.on("chat:leave", (data: { storeId: number; buyerId: number }) => {
      const roomId = `chat:${data.storeId}:${data.buyerId}`;
      socket.leave(roomId);
      
      if (socket.data.currentRoom === roomId) {
        socket.data.currentRoom = undefined;
      }
      
      console.log(`[Chat] User ${user.id} left room ${roomId}`);
    });

    // Typing indicator
    socket.on("chat:typing", (data: { storeId: number; buyerId: number }) => {
      const roomId = `chat:${data.storeId}:${data.buyerId}`;
      
      // Broadcast to others in room (not sender)
      socket.to(roomId).emit("chat:typing", {
        userId: user.id,
        userName: user.full_name,
        timestamp: new Date().toISOString(),
      });
    });

    // Stop typing indicator
    socket.on("chat:stop_typing", (data: { storeId: number; buyerId: number }) => {
      const roomId = `chat:${data.storeId}:${data.buyerId}`;
      
      socket.to(roomId).emit("chat:stop_typing", {
        userId: user.id,
        timestamp: new Date().toISOString(),
      });
    });

    // Placeholder for message event (will be implemented by Person 3)
    socket.on("chat:message", async (data: any) => {
      console.log(`[Chat] Message received from user ${user.id}:`, data);
      
      // TODO: Implement message persistence and broadcasting
      // This will be handled by Person 3 in chat.ts
      
      socket.emit("chat:error", {
        message: "Chat messaging not yet implemented",
        timestamp: new Date().toISOString(),
      });
    });

    socket.on("disconnect", () => {
      console.log(`[Chat] User ${user.full_name} disconnected`);
    });
  });
}

/**
 * Parse PHP serialized session data
 * Format: user_id|i:1;email|s:15:"user@email.com";role|s:5:"BUYER";...
 */
function parsePhpSession(sessionData: string): UserSession | null {
  try {
    const data: any = {};
    
    // Split by semicolon and parse each key-value pair
    const pairs = sessionData.split(";").filter(Boolean);
    
    for (const pair of pairs) {
      const [key, value] = pair.split("|");
      
      if (!key || !value) continue;
      
      // Parse value based on type prefix
      if (value.startsWith("i:")) {
        // Integer
        data[key] = parseInt(value.substring(2), 10);
      } else if (value.startsWith("s:")) {
        // String - format: s:length:"value"
        const match = value.match(/s:\d+:"(.*)"/);
        if (match) {
          data[key] = match[1];
        }
      } else if (value.startsWith("d:")) {
        // Double/Float
        data[key] = parseFloat(value.substring(2));
      } else if (value.startsWith("b:")) {
        // Boolean
        data[key] = value.substring(2) === "1";
      }
    }
    
    return {
      id: data.user_id || data.id,
      email: data.email,
      full_name: data.full_name || data.name,
      role: data.role,
      balance: data.balance,
    };
  } catch (error) {
    console.error("Error parsing PHP session:", error);
    return null;
  }
}
