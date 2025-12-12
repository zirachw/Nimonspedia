import { Server as SocketIOServer, Socket } from "socket.io";
import { ChatController } from "../controllers/ChatController.js";
import { PushService } from "../services/PushService.js";
import { authMiddleware } from "../websocket.js";

const typingTimeouts = new Map<string, NodeJS.Timeout>();
const activeRoomUsers = new Map<string, Set<number>>();

let chatController: ChatController;
let pushService: PushService;

function initServices() {
  if (!chatController) {
    chatController = new ChatController();
    pushService = PushService.getInstance();
  }
}

interface JoinChatData {
  storeId: number;
  buyerId: number;
}

interface SendMessageData {
  storeId: number;
  buyerId: number;
  content: string;
  messageType?: "text" | "image" | "item_preview";
  productId?: number;
}

interface TypingData {
  storeId: number;
  buyerId: number;
}

export function setupChatWebSocket(io: SocketIOServer) {
  initServices();
  const chatNamespace = io.of("/chat");
  chatNamespace.use(authMiddleware);

  chatNamespace.on("connection", (socket: Socket) => {
    if (!socket.user) {
      socket.disconnect();
      return;
    }

    // Join user-specific room for sidebar updates
    socket.join(`user:${socket.user.id}`);

    socket.on("chat:join", async (data: JoinChatData) => {
      try {
        const { storeId, buyerId } = data;

        let room;
        try {
          room = await chatController.getRoomByIds(storeId, buyerId);
        } catch (error) {
          // Room not found
          room = null;
        }

        // Allow buyers to join even if room doesn't exist yet (will be created on first message)
        if (!room && socket.user!.role === "BUYER" && socket.user!.id === buyerId) {
          const roomName = `chat:${storeId}:${buyerId}`;
          await socket.join(roomName);

          if (!activeRoomUsers.has(roomName)) {
            activeRoomUsers.set(roomName, new Set());
          }
          activeRoomUsers.get(roomName)!.add(socket.user!.id);

          socket.emit("chat:joined", {
            room: null,
            messages: [],
          });

          console.log(`[Chat] Buyer ${socket.user!.email} joined pending room ${roomName}`);
          return;
        }

        if (!room) {
          socket.emit("chat:error", { message: "Chat room not found" });
          return;
        }

        chatController.checkRoomAccess({
          userId: socket.user!.id,
          role: socket.user!.role as "BUYER" | "SELLER",
          buyerId,
          sellerId: room.seller_id,
        });

        const roomName = `chat:${storeId}:${buyerId}`;
        await socket.join(roomName);

        if (!activeRoomUsers.has(roomName)) {
          activeRoomUsers.set(roomName, new Set());
        }
        activeRoomUsers.get(roomName)!.add(socket.user!.id);

        const messages = await chatController.getMessages(storeId, buyerId, 50, 0);

        await chatController.markAsRead(storeId, buyerId, socket.user!.id);

        socket.emit("chat:joined", {
          room,
          messages,
        });

        chatNamespace.to(roomName).emit("chat:messages_read", {
          readerId: socket.user!.id,
          storeId,
          buyerId,
        });

        const buyerSocketRoom = `user:${buyerId}`;
        const sellerSocketRoom = `user:${room.seller_id}`;
        chatNamespace.to(buyerSocketRoom).to(sellerSocketRoom).emit("chat:room_update");

        console.log(`[Chat] User ${socket.user!.email} joined room ${roomName}`);
      } catch (error: any) {
        socket.emit("chat:error", { message: error.message });
      }
    });

    socket.on("chat:leave", (data: JoinChatData) => {
      const { storeId, buyerId } = data;
      const roomName = `chat:${storeId}:${buyerId}`;
      socket.leave(roomName);

      // Remove user from active users tracking
      if (socket.user && activeRoomUsers.has(roomName)) {
        activeRoomUsers.get(roomName)!.delete(socket.user.id);
        if (activeRoomUsers.get(roomName)!.size === 0) {
          activeRoomUsers.delete(roomName);
        }
      }

      console.log(`[Chat] User ${socket.user?.email} left room ${roomName}`);
    });

    socket.on("chat:message", async (data: SendMessageData) => {
      try {
        const { storeId, buyerId, content, messageType, productId } = data;

        if (!socket.user) {
          socket.emit("chat:error", { message: "Unauthorized" });
          return;
        }

        const result = await chatController.createMessage(
          {
            store_id: storeId,
            buyer_id: buyerId,
            sender_id: socket.user.id,
            content,
            message_type: messageType || "text",
            product_id: productId,
          },
          socket.user.role as string
        );

        const { message, room } = result;

        const roomName = `chat:${storeId}:${buyerId}`;
        chatNamespace.to(roomName).emit("chat:message", message);

        const activeUsers = activeRoomUsers.get(roomName);
        if (activeUsers) {
          for (const userId of activeUsers) {
            if (userId !== socket.user.id) {
              await chatController.markAsRead(storeId, buyerId, userId);
              chatNamespace.to(roomName).emit("chat:messages_read", {
                readerId: userId,
                storeId,
                buyerId,
              });
            }
          }
        }

        const buyerSocketRoom = `user:${buyerId}`;
        const sellerSocketRoom = `user:${room.seller_id}`;
        chatNamespace.to(buyerSocketRoom).to(sellerSocketRoom).emit("chat:room_update");

        const recipientId = socket.user.role === "BUYER" ? room.seller_id : buyerId;
        if (recipientId) {
          const senderName = socket.user.email;
          const chatUrl = `/react/chat?store=${storeId}&buyer=${buyerId}`;

          pushService
            .sendChatNotification(recipientId, senderName, content.substring(0, 100), chatUrl)
            .catch((error) => {
              console.error(`[Chat] Failed to send push notification:`, error);
            });
        }

        const typingKey = `${roomName}:${socket.user.id}`;
        if (typingTimeouts.has(typingKey)) {
          clearTimeout(typingTimeouts.get(typingKey)!);
          typingTimeouts.delete(typingKey);
        }
        chatNamespace.to(roomName).emit("chat:stop_typing", {
          userId: socket.user.id,
        });

        console.log(`[Chat] Message sent by ${socket.user.email} in room ${roomName}`);
      } catch (error: any) {
        socket.emit("chat:error", { message: error.message });
      }
    });

    socket.on("chat:typing", async (data: TypingData) => {
      try {
        const { storeId, buyerId } = data;

        if (!socket.user) {
          return;
        }

        const roomName = `chat:${storeId}:${buyerId}`;
        const typingKey = `${roomName}:${socket.user.id}`;

        socket.to(roomName).emit("chat:typing", {
          userId: socket.user.id,
          userName: socket.user.email,
        });

        if (typingTimeouts.has(typingKey)) {
          clearTimeout(typingTimeouts.get(typingKey)!);
        }

        const timeout = setTimeout(() => {
          socket.to(roomName).emit("chat:stop_typing", {
            userId: socket.user!.id,
          });
          typingTimeouts.delete(typingKey);
        }, 3000);

        typingTimeouts.set(typingKey, timeout);
      } catch (error: any) {
        socket.emit("chat:error", { message: error.message });
      }
    });

    socket.on("chat:stop_typing", (data: TypingData) => {
      try {
        const { storeId, buyerId } = data;

        if (!socket.user) {
          return;
        }

        const roomName = `chat:${storeId}:${buyerId}`;
        const typingKey = `${roomName}:${socket.user.id}`;

        if (typingTimeouts.has(typingKey)) {
          clearTimeout(typingTimeouts.get(typingKey)!);
          typingTimeouts.delete(typingKey);
        }

        socket.to(roomName).emit("chat:stop_typing", {
          userId: socket.user.id,
        });
      } catch (error: any) {
        socket.emit("chat:error", { message: error.message });
      }
    });

    socket.on("chat:load_more", async (data: JoinChatData & { offset: number }) => {
      try {
        const { storeId, buyerId, offset } = data;

        if (!socket.user) {
          socket.emit("chat:error", { message: "Unauthorized" });
          return;
        }

        const messages = await chatController.getMessages(storeId, buyerId, 50, offset);

        socket.emit("chat:more_messages", messages);
      } catch (error: any) {
        socket.emit("chat:error", { message: error.message });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Chat] User ${socket.user?.email} disconnected`);

      // Clean up typing timeouts
      typingTimeouts.forEach((timeout, key) => {
        if (key.includes(`:${socket.user?.id}`)) {
          clearTimeout(timeout);
          typingTimeouts.delete(key);
        }
      });

      // Clean up active room users tracking
      if (socket.user) {
        activeRoomUsers.forEach((users, roomName) => {
          users.delete(socket.user!.id);
          if (users.size === 0) {
            activeRoomUsers.delete(roomName);
          }
        });
      }
    });
  });
}
