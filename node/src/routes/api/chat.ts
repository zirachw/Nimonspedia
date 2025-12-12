import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { ChatController } from "../../controllers/ChatController.js";
import { sessionMiddleware } from "../../middleware/session.js";
import { BadRequestError, ForbiddenError } from "../../utils/errors.js";

interface CreateRoomBody {
  store_id: number;
}

interface RoomParams {
  storeId: string;
  buyerId: string;
}

interface MessagesQuery {
  limit?: number;
  offset?: number;
}

interface SearchQuery {
  search?: string;
}

export default async function chatRoutes(fastify: FastifyInstance) {
  const chatController = new ChatController();

  fastify.get<{ Querystring: SearchQuery }>(
    "/api/chat/rooms",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const userId = request.user!.id;
      const role = request.user!.role as "BUYER" | "SELLER";
      const { search = "" } = request.query;

      const rooms = await chatController.getRoomsByUser(userId, role, search);
      return reply.send({ success: true, data: rooms });
    }
  );

  fastify.post<{ Body: CreateRoomBody }>(
    "/api/chat/rooms",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const { store_id } = request.body;
      const userId = request.user!.id;
      const role = request.user!.role;

      const room = await chatController.createOrGetRoom({ store_id, buyer_id: userId }, userId, role);
      return reply.code(201).send({ success: true, data: room });
    }
  );

  fastify.get<{ Params: RoomParams }>(
    "/api/chat/rooms/:storeId/:buyerId",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const storeId = parseInt(request.params.storeId, 10);
      const buyerId = parseInt(request.params.buyerId, 10);

      if (isNaN(storeId) || isNaN(buyerId)) {
        throw new BadRequestError("Invalid store or buyer ID");
      }

      const room = await chatController.getRoomByIds(storeId, buyerId);

      chatController.checkRoomAccess({
        userId: request.user!.id,
        role: request.user!.role as "BUYER" | "SELLER",
        buyerId,
        sellerId: room.seller_id,
      });

      return reply.send({ success: true, data: room });
    }
  );

  fastify.get<{ Params: RoomParams; Querystring: MessagesQuery }>(
    "/api/chat/rooms/:storeId/:buyerId/messages",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const storeId = parseInt(request.params.storeId, 10);
      const buyerId = parseInt(request.params.buyerId, 10);
      const { limit = 50, offset = 0 } = request.query;

      if (isNaN(storeId) || isNaN(buyerId)) {
        throw new BadRequestError("Invalid store or buyer ID");
      }

      const limitNum = typeof limit === "string" ? parseInt(limit, 10) : limit;
      const offsetNum = typeof offset === "string" ? parseInt(offset, 10) : offset;

      if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
        throw new BadRequestError("Invalid limit");
      }
      if (isNaN(offsetNum) || offsetNum < 0) {
        throw new BadRequestError("Invalid offset");
      }

      const room = await chatController.getRoomByIds(storeId, buyerId);

      chatController.checkRoomAccess({
        userId: request.user!.id,
        role: request.user!.role as "BUYER" | "SELLER",
        buyerId,
        sellerId: room.seller_id,
      });

      const messages = await chatController.getMessages(storeId, buyerId, limitNum, offsetNum);
      return reply.send({ success: true, data: messages });
    }
  );

  fastify.get(
    "/api/chat/stores",
    { preHandler: [sessionMiddleware] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      if (request.user!.role !== "BUYER") {
        throw new ForbiddenError("Only buyers can access this endpoint");
      }

      const stores = await chatController.getStoresBuyerCanChat();
      return reply.send({ success: true, data: stores });
    }
  );
}
