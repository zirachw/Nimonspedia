import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { ChatRoom } from "../../models/ChatRoom.js";
import { ChatMessage } from "../../models/ChatMessage.js";

interface CreateRoomBody {
  seller_id: number;
  order_id?: number;
}

interface CreateMessageBody {
  room_id: number;
  message: string;
}

interface GetMessagesParams {
  roomId: string;
}

interface GetMessagesQuery {
  limit?: string;
  offset?: string;
}

interface MarkReadParams {
  messageId: string;
}

export default async function chatRoutes(fastify: FastifyInstance) {
  const chatRoom = new ChatRoom();
  const chatMessage = new ChatMessage();

  fastify.get(
    "/api/chat/rooms",
    async (
      request: FastifyRequest<{
        Querystring: { user_id: string; role: string };
      }>,
      reply: FastifyReply
    ) => {
      try {
        // Get user from session middleware (req.user)
        const userId = parseInt(request.query.user_id, 10);
        const userRole = request.query.role;

        if (!userId || !userRole) {
          return reply.code(400).send({
            success: false,
            error: "Missing user_id or role in query params",
          });
        }

        if (userRole !== "BUYER" && userRole !== "SELLER") {
          return reply.code(400).send({
            success: false,
            error: "Role must be BUYER or SELLER",
          });
        }

        const rooms = await chatRoom.getRooms(userId, userRole);

        return {
          success: true,
          data: rooms,
          count: rooms.length,
        };
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error:
            error instanceof Error ? error.message : "Failed to fetch chat rooms",
        });
      }
    }
  );

  fastify.get(
    "/api/chat/rooms/:roomId/messages",
    async (
      request: FastifyRequest<{
        Params: GetMessagesParams;
        Querystring: GetMessagesQuery;
      }>,
      reply: FastifyReply
    ) => {
      try {
        const roomId = parseInt(request.params.roomId, 10);
        const limit = request.query.limit
          ? parseInt(request.query.limit, 10)
          : 50;
        const offset = request.query.offset
          ? parseInt(request.query.offset, 10)
          : 0;

        if (isNaN(roomId)) {
          return reply.code(400).send({
            success: false,
            error: "Invalid room ID",
          });
        }

        const room = await chatRoom.getRoomById(roomId);
        if (!room) {
          return reply.code(404).send({
            success: false,
            error: "Chat room not found",
          });
        }

        // Verify user has access to this room (buyer_id or seller_id matches)

        const messages = await chatMessage.getMessages(roomId, {
          limit,
          offset,
        });
        const totalCount = await chatMessage.getMessageCount(roomId);

        return {
          success: true,
          data: messages,
          pagination: {
            limit,
            offset,
            total: totalCount,
            has_more: offset + messages.length < totalCount,
          },
        };
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error:
            error instanceof Error ? error.message : "Failed to fetch messages",
        });
      }
    }
  );

  fastify.post(
    "/api/chat/rooms",
    async (
      request: FastifyRequest<{
        Body: CreateRoomBody & { buyer_id: number };
      }>,
      reply: FastifyReply
    ) => {
      try {
        const { buyer_id, seller_id, order_id } = request.body;

        // Get buyer_id from session (req.user.id)
        if (!buyer_id || !seller_id) {
          return reply.code(400).send({
            success: false,
            error: "Missing buyer_id or seller_id",
          });
        }

        // Verify buyer_id matches logged-in user
        // Verify seller exists and has role SELLER
        // If order_id provided, verify order exists and belongs to buyer

        const room = await chatRoom.createRoom({
          buyer_id,
          seller_id,
          order_id,
        });

        return reply.code(201).send({
          success: true,
          data: room,
          message: "Chat room created successfully",
        });
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error:
            error instanceof Error ? error.message : "Failed to create chat room",
        });
      }
    }
  );

  fastify.post(
    "/api/chat/messages",
    async (
      request: FastifyRequest<{
        Body: CreateMessageBody & { sender_id: number };
      }>,
      reply: FastifyReply
    ) => {
      try {
        const { room_id, sender_id, message } = request.body;

        // Get sender_id from session (req.user.id)
        if (!room_id || !sender_id || !message) {
          return reply.code(400).send({
            success: false,
            error: "Missing room_id, sender_id, or message",
          });
        }

        if (message.trim().length === 0) {
          return reply.code(400).send({
            success: false,
            error: "Message cannot be empty",
          });
        }

        if (message.length > 1000) {
          return reply.code(400).send({
            success: false,
            error: "Message cannot exceed 1000 characters",
          });
        }

        const room = await chatRoom.getRoomById(room_id);
        if (!room) {
          return reply.code(404).send({
            success: false,
            error: "Chat room not found",
          });
        }

        // Verify sender is participant (buyer_id or seller_id)

        const newMessage = await chatMessage.createMessage({
          room_id,
          sender_id,
          message: message.trim(),
        });

        await chatRoom.updateLastMessage(room_id);

        return reply.code(201).send({
          success: true,
          data: newMessage,
          message: "Message sent successfully",
        });
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to send message",
        });
      }
    }
  );

  // Add authentication
  fastify.patch(
    "/api/chat/messages/:messageId/read",
    async (
      request: FastifyRequest<{ Params: MarkReadParams }>,
      reply: FastifyReply
    ) => {
      try {
        const messageId = parseInt(request.params.messageId, 10);

        if (isNaN(messageId)) {
          return reply.code(400).send({
            success: false,
            error: "Invalid message ID",
          });
        }

        // Verify user has access to this message (is recipient)

        await chatMessage.markAsRead(messageId);

        return {
          success: true,
          message: "Message marked as read",
        };
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error:
            error instanceof Error ? error.message : "Failed to mark message as read",
        });
      }
    }
  );

  // Add authentication
  fastify.post(
    "/api/chat/rooms/:roomId/read",
    async (
      request: FastifyRequest<{
        Params: GetMessagesParams;
        Body: { user_id: number };
      }>,
      reply: FastifyReply
    ) => {
      try {
        const roomId = parseInt(request.params.roomId, 10);
        const { user_id } = request.body;

        // Get user_id from session (req.user.id)
        if (isNaN(roomId) || !user_id) {
          return reply.code(400).send({
            success: false,
            error: "Invalid room ID or missing user_id",
          });
        }

        const room = await chatRoom.getRoomById(roomId);
        if (!room) {
          return reply.code(404).send({
            success: false,
            error: "Chat room not found",
          });
        }

        // Verify user is participant in this room

        await chatMessage.markRoomAsRead(roomId, user_id);

        return {
          success: true,
          message: "All messages marked as read",
        };
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Failed to mark messages as read",
        });
      }
    }
  );
}
