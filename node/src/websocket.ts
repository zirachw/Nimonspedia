import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import { RedisService } from "./services/RedisService.js";
import { setupAuctionWebSocket } from "./websocket/auction.js";
import { setupChatWebSocket } from "./websocket/chat.js";

export interface SocketUser {
  id: number;
  email: string;
  role: string;
}

declare module "socket.io" {
  interface Socket {
    user?: SocketUser;
  }
}

export const authMiddleware = async (socket: Socket, next: (err?: Error) => void) => {
  try {
    const cookies = socket.handshake.headers.cookie;
    console.log("[WebSocket Auth] Cookies received:", cookies ? "Yes" : "No");

    if (!cookies) {
      console.error("[WebSocket Auth] No cookies in headers");
      return next(new Error("No cookies provided"));
    }

    const sessionCookie = cookies
      .split(";")
      .find((c) => c.trim().startsWith("nimonspedia_session="));

    if (!sessionCookie) {
      console.error("[WebSocket Auth] No session cookie found in:", cookies);
      return next(new Error("No session cookie"));
    }

    const sessionId = sessionCookie.split("=")[1];
    console.log("[WebSocket Auth] Session ID:", sessionId);

    const redis = RedisService.getInstance();
    const sessionData = await redis.get(`PHPREDIS_SESSION:${sessionId}`);

    if (!sessionData) {
      console.error("[WebSocket Auth] No session data in Redis for:", sessionId);
      return next(new Error("Invalid session"));
    }

    console.log("[WebSocket Auth] Session data found, length:", sessionData.length);

    const userIdMatch = sessionData.match(/user_id\|i:(\d+)/);
    const roleMatch = sessionData.match(/user_role\|s:\d+:"([^"]+)"/);

    if (!userIdMatch || !roleMatch) {
      console.error("[WebSocket Auth] Failed to parse session data:", {
        hasUserId: !!userIdMatch,
        hasRole: !!roleMatch,
        sessionData: sessionData.substring(0, 100)
      });
      return next(new Error("Invalid session data"));
    }

    const userId = parseInt(userIdMatch[1]!, 10);
    const userRole = roleMatch[1]!;

    // Fetch email from database since it's not in session
    const db = (await import("./services/DatabaseService.js")).DatabaseService.getInstance();
    const userResult = await db.query("SELECT email FROM users WHERE id = $1", [userId]);

    if (userResult.rows.length === 0) {
      console.error("[WebSocket Auth] User not found in database:", userId);
      return next(new Error("User not found"));
    }

    socket.user = {
      id: userId,
      email: userResult.rows[0].email,
      role: userRole,
    };

    next();
  } catch (error) {
    next(new Error("Authentication failed"));
  }
};

export function setupWebSocket(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost",
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.use(authMiddleware);

  io.on("connection", (socket) => {
    console.log(`[WebSocket] User connected: ${socket.user?.email} (ID: ${socket.user?.id})`);

    socket.on("disconnect", () => {
      console.log(`[WebSocket] User disconnected: ${socket.user?.email}`);
    });
  });

  setupAuctionWebSocket(io);
  setupChatWebSocket(io);

  return io;
}
