import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { AuctionController } from "../../controllers/AuctionController.js";
import { sessionMiddleware } from "../../middleware/session.js";
import { BadRequestError } from "../../utils/errors.js";

interface CreateAuctionBody {
  product_id: number;
  quantity: number;
  starting_price: number;
  min_increment: number;
  start_time: string;
}

interface AuctionParams {
  id: string;
}

interface AuctionListQuery {
  status?: "active" | "scheduled" | "ended" | "cancelled";
  page?: number;
  limit?: number;
  search?: string;
}

export default async function auctionRoutes(fastify: FastifyInstance) {
  const auctionController = new AuctionController();

  // Get auction list with filters and pagination
  fastify.get(
    "/api/auctions",
    async (request: FastifyRequest<{ Querystring: AuctionListQuery }>, reply: FastifyReply) => {
      const { status, page = 1, limit = 12, search = "" } = request.query;

      const pageNum = typeof page === "string" ? parseInt(page, 10) : page;
      const limitNum = typeof limit === "string" ? parseInt(limit, 10) : limit;

      if (isNaN(pageNum) || pageNum < 1) throw new BadRequestError("Invalid page number");
      if (isNaN(limitNum) || limitNum < 1 || limitNum > 100)
        throw new BadRequestError("Invalid limit");

      const result = await auctionController.getList(status, pageNum, limitNum, search);
      return reply.send({ success: true, data: result.data, pagination: result.pagination });
    }
  );

  // Get auction by ID with bids
  fastify.get(
    "/api/auctions/:id",
    async (request: FastifyRequest<{ Params: AuctionParams }>, reply: FastifyReply) => {
      const auctionId = parseInt(request.params.id, 10);
      const data = await auctionController.getById(auctionId);
      return reply.send({ success: true, data });
    }
  );

  // Get bids for auction
  fastify.get(
    "/api/auctions/:id/bids",
    async (request: FastifyRequest<{ Params: AuctionParams }>, reply: FastifyReply) => {
      const auctionId = parseInt(request.params.id, 10);
      if (isNaN(auctionId)) throw new BadRequestError("Invalid auction ID");

      const bids = await auctionController.getBidsByAuction(auctionId);
      return reply.send({ success: true, data: bids });
    }
  );

  // Get seller's auctions
  fastify.get(
    "/api/auctions/seller",
    { preHandler: [sessionMiddleware] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const userId = request.user!.id;
      const auctionsWithBids = await auctionController.getSellerAuctions(userId);
      return reply.send({ success: true, data: auctionsWithBids });
    }
  );

  // Create new auction
  fastify.post<{ Body: CreateAuctionBody }>(
    "/api/auctions/create",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const { product_id, quantity, starting_price, min_increment, start_time } = request.body;
      const userId = request.user!.id;

      const startTimeDate = new Date(start_time);

      const auction = await auctionController.create(
        {
          product_id,
          quantity,
          starting_price,
          min_increment,
          start_time: startTimeDate,
        },
        userId
      );

      const { emitAuctionCreated } = await import("../../websocket/auction.js");
      emitAuctionCreated(auction);

      return reply.code(201).send({ success: true, data: auction });
    }
  );

  // Cancel auction
  fastify.delete<{ Params: AuctionParams }>(
    "/api/auctions/:id",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const auctionId = parseInt(request.params.id, 10);
      const userId = request.user!.id;

      await auctionController.cancel(auctionId, userId);

      const { emitAuctionCancelled } = await import("../../websocket/auction.js");
      emitAuctionCancelled(auctionId);

      return reply.send({ success: true, message: "Auction cancelled successfully" });
    }
  );
}
