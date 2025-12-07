import { Server, Socket } from "socket.io";

/**
 * Chat WebSocket Handler
 * Person 3: Implement real-time chat messaging logic here
 * 
 * Requirements:
 * - Validate sender is part of the chat room (buyer or seller)
 * - Persist message to database (chat_messages table)
 * - Broadcast message to both buyer and seller in room
 * - Update chat_room.last_message_at timestamp
 * - Send push notification to recipient if offline
 * - Mark messages as read when recipient is in room
 */

interface ChatMessageData {
  storeId: number;
  buyerId: number;
  messageType: "text" | "product" | "order";
  content: string;
  productId?: number;
  orderId?: number;
}

export async function handleChatMessage(
  socket: Socket,
  data: ChatMessageData,
  io: Server
): Promise<void> {
  const user = socket.data.user;
  const { storeId, buyerId, messageType, content, productId, orderId } = data;

  try {
    console.log(`[Chat] Message from user ${user.id} in room ${storeId}:${buyerId}`);

    // TODO: Person 3 - Implement the following steps:

    // 1. Validate user is part of this chat room
    // Buyer: user.id === buyerId
    // Seller: user.store_id === storeId
    // if (!isAuthorized) throw new Error("Not authorized for this chat room");

    // 2. Get or create chat room
    // let room = await ChatRoom.findByStoreAndBuyer(storeId, buyerId);
    // if (!room) {
    //   room = await ChatRoom.create({ storeId, buyerId });
    // }

    // 3. Persist message to database
    // const message = await ChatMessage.create({
    //   room_id: room.id,
    //   sender_id: user.id,
    //   message_type: messageType,
    //   content: content,
    //   product_id: productId,
    //   order_id: orderId,
    //   is_read: false,
    // });

    // 4. Update chat room's last_message_at
    // await ChatRoom.updateLastMessage(room.id);

    // 5. Broadcast message to room (both buyer and seller)
    // const roomId = `chat:${storeId}:${buyerId}`;
    // io.to(roomId).emit("chat:message", {
    //   messageId: message.id,
    //   senderId: user.id,
    //   senderName: user.full_name,
    //   senderRole: user.role,
    //   messageType,
    //   content,
    //   productId,
    //   orderId,
    //   createdAt: message.created_at,
    //   isRead: false,
    // });

    // 6. Send push notification to recipient if not in room
    // const recipientId = user.role === "BUYER" ? sellerId : buyerId;
    // const isRecipientOnline = await checkUserOnline(recipientId, roomId);
    // if (!isRecipientOnline) {
    //   await PushService.sendNotification(recipientId, {
    //     title: `New message from ${user.full_name}`,
    //     body: content.substring(0, 100),
    //   });
    // }

    // Temporary response (remove when implemented)
    socket.emit("chat:error", {
      message: "Chat messaging not yet implemented. Person 3: Implement in websocket/chat.ts",
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error(`[Chat] Message error:`, error);
    
    socket.emit("chat:error", {
      message: error instanceof Error ? error.message : "Failed to send message",
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Mark messages as read when user joins chat room
 * Person 3: Implement read status update
 */
export async function markMessagesAsRead(
  socket: Socket,
  data: { storeId: number; buyerId: number }
): Promise<void> {
  const user = socket.data.user;
  const { storeId, buyerId } = data;

  try {
    // TODO: Person 3 - Implement mark as read
    
    // 1. Find chat room
    // const room = await ChatRoom.findByStoreAndBuyer(storeId, buyerId);
    // if (!room) return;

    // 2. Update all unread messages where recipient is current user
    // await ChatMessage.markAsRead(room.id, user.id);

    // 3. Notify sender that messages were read
    // const roomId = `chat:${storeId}:${buyerId}`;
    // socket.to(roomId).emit("chat:messages_read", {
    //   userId: user.id,
    //   timestamp: new Date().toISOString(),
    // });

    console.log(`[Chat] Mark messages as read for user ${user.id} in room ${storeId}:${buyerId} (not yet implemented)`);

  } catch (error) {
    console.error(`[Chat] Mark as read error:`, error);
  }
}

/**
 * Get chat room history
 * Person 3: Implement message history retrieval
 */
export async function getChatHistory(
  socket: Socket,
  data: { storeId: number; buyerId: number; limit?: number; offset?: number }
): Promise<void> {
  const user = socket.data.user;
  const { storeId, buyerId, limit = 50, offset = 0 } = data;

  try {
    // TODO: Person 3 - Implement chat history
    
    // 1. Validate user is part of chat room
    
    // 2. Find chat room
    // const room = await ChatRoom.findByStoreAndBuyer(storeId, buyerId);
    // if (!room) {
    //   socket.emit("chat:history", { messages: [] });
    //   return;
    // }

    // 3. Get messages with pagination
    // const messages = await ChatMessage.getByRoomId(room.id, limit, offset);

    // 4. Send history to requester
    // socket.emit("chat:history", {
    //   messages: messages.map(m => ({
    //     messageId: m.id,
    //     senderId: m.sender_id,
    //     senderName: m.sender_name,
    //     messageType: m.message_type,
    //     content: m.content,
    //     productId: m.product_id,
    //     orderId: m.order_id,
    //     createdAt: m.created_at,
    //     isRead: m.is_read,
    //   })),
    //   hasMore: messages.length === limit,
    // });

    console.log(`[Chat] Get history for user ${user.id} in room ${storeId}:${buyerId} (not yet implemented)`);
    
    socket.emit("chat:history", {
      messages: [],
      hasMore: false,
      message: "Chat history not yet implemented",
    });

  } catch (error) {
    console.error(`[Chat] Get history error:`, error);
    socket.emit("chat:error", {
      message: "Failed to load chat history",
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Check if user is currently online in a specific room
 */
async function checkUserOnline(userId: number, roomId: string): Promise<boolean> {
  // TODO: Person 3 - Implement online status check
  // Could use Redis to track active socket connections per user
  return false;
}
