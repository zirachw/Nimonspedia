import { FastifyInstance } from "fastify";
import { AuctionModel } from "../../models/Auction.js";
import { sessionMiddleware, requireRole } from "../../middleware/session.js";
import { DatabaseService } from "../../services/DatabaseService.js";

export async function auctionRoutes(fastify: FastifyInstance) {
  /**
   * GET /api/auctions - Get all active auctions
   */
  fastify.get("/api/auctions", async (request, reply) => {
    try {
      const { page = 1, limit = 20 } = request.query as any;
      
      const auctions = await AuctionModel.findActive(
        parseInt(page),
        parseInt(limit)
      );

      return reply.send({
        success: true,
        data: auctions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
        },
      });
    } catch (error) {
      request.log.error({ error }, "Error fetching auctions");
      return reply.status(500).send({
        success: false,
        error: "Failed to fetch auctions",
      });
    }
  });

  /**
   * GET /api/auctions/:id - Get auction by ID
   */
  fastify.get("/api/auctions/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      
      const auction = await AuctionModel.findById(parseInt(id));

      if (!auction) {
        return reply.status(404).send({
          success: false,
          error: "Auction not found",
        });
      }

      return reply.send({
        success: true,
        data: auction,
      });
    } catch (error) {
      request.log.error({ error }, "Error fetching auction");
      return reply.status(500).send({
        success: false,
        error: "Failed to fetch auction",
      });
    }
  });

  /**
   * GET /api/auctions/:id/bids - Get bid history
   */
  fastify.get("/api/auctions/:id/bids", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const { limit = 50 } = request.query as any;
      
      const bids = await AuctionModel.getBidHistory(
        parseInt(id),
        parseInt(limit)
      );

      return reply.send({
        success: true,
        data: bids,
      });
    } catch (error) {
      request.log.error({ error }, "Error fetching bid history");
      return reply.status(500).send({
        success: false,
        error: "Failed to fetch bid history",
      });
    }
  });

  /**
   * POST /api/seller/auctions/create - Create new auction (seller only)
   */
  fastify.post(
    "/api/seller/auctions/create",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      try {
        if (request.user!.role !== 'SELLER') {
          return reply.status(403).send({
            success: false,
            error: "Only sellers can create auctions",
          });
        }

        const { product_id, starting_price, duration } = request.body as {
          product_id: number;
          starting_price: number;
          duration: number;
        };

        if (!product_id || !starting_price || !duration) {
          return reply.status(400).send({
            success: false,
            error: "Missing required fields",
          });
        }

        // Calculate end_time based on duration (in minutes)
        const endTime = new Date(Date.now() + duration * 60 * 1000);

        // Insert auction
        const db = DatabaseService.getInstance();
        const result = await db.query(
          `INSERT INTO auctions (product_id, seller_id, starting_price, current_price, start_time, end_time, status)
           VALUES ($1, $2, $3, $3, NOW(), $4, 'active')
           RETURNING id`,
          [product_id, request.user!.id, starting_price, endTime]
        );

        return reply.send({
          success: true,
          auction_id: result.rows[0].id,
        });
      } catch (error) {
        request.log.error({ error }, "Error creating auction");
        return reply.status(500).send({
          success: false,
          error: "Failed to create auction",
        });
      }
    }
  );

  /**
   * GET /api/user/bids - Get user's bid history (requires auth)
   */
  fastify.get(
    "/api/user/bids",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      try {
        const { limit = 20 } = request.query as any;
        
        const bids = await AuctionModel.getUserBids(
          request.user!.id,
          parseInt(limit)
        );

        return reply.send({
          success: true,
          data: bids,
        });
      } catch (error) {
        request.log.error({ error }, "Error fetching user bids");
        return reply.status(500).send({
          success: false,
          error: "Failed to fetch bid history",
        });
      }
    }
  );
}
