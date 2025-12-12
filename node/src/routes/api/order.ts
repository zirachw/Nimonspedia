import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { PushService } from "../../services/PushService.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

interface OrderNotificationBody {
  user_id: number;
  order_id: number;
  status: "approved" | "rejected" | "on_delivery" | "received" | "new_order";
  secret?: string; 
}

export default async function orderNotificationRoutes(fastify: FastifyInstance) {
  const pushService = PushService.getInstance();
  const PHP_NOTIFICATION_SECRET = process.env.PHP_NOTIFICATION_SECRET || "php_notification_secret_key";

  fastify.post<{ Body: OrderNotificationBody }>(
    "/api/orders/notify",
    async (request: FastifyRequest<{ Body: OrderNotificationBody }>, reply: FastifyReply) => {
      const { user_id, order_id, status, secret } = request.body;

      // Validate secret
      if (secret !== PHP_NOTIFICATION_SECRET) {
        throw new BadRequestError("Invalid authentication");
      }

      if (!user_id || !order_id || !status) {
        throw new BadRequestError("Missing required fields: user_id, order_id, status");
      }

      const validStatuses = ["approved", "rejected", "on_delivery", "received", "new_order"];
      if (!validStatuses.includes(status)) {
        throw new BadRequestError(`Invalid status. Must be one of: ${validStatuses.join(", ")}`);
      }

      try {
        // If it's a "new_order", the recipient is a Seller -> go to seller dashboard.
        // Otherwise, the recipient is a Buyer -> go to order detail.
        let orderUrl = `/orders/${order_id}`;
        if (status === 'new_order') {
            orderUrl = `/seller/orders/${order_id}`;
        }
        
        const result = await pushService.sendOrderStatusNotification(
          user_id,
          order_id,
          status,
          orderUrl
        );

        console.log(`[Order Notification] Sent to user ${user_id} for order ${order_id}: ${status}`);

        return reply.send({
          success: true,
          message: "Notification sent successfully",
          data: {
            sent: result.success,
            failed: result.failed,
          },
        });
      } catch (error: any) {
        console.error(`[Order Notification] Failed to send:`, error);
        return reply.status(500).send({
          success: false,
          message: "Failed to send notification",
          error: error.message,
        });
      }
    }
  );


  fastify.post<{ Body: { auction_id: number; product_name: string; seconds_remaining: number; bidder_ids: number[]; secret?: string } }>(
    "/api/auctions/notify-ending-soon",
    async (request, reply) => {
      const { auction_id, product_name, seconds_remaining, bidder_ids, secret } = request.body;

      // Validate secret
      if (secret !== PHP_NOTIFICATION_SECRET) {
        throw new BadRequestError("Invalid authentication");
      }

      if (!auction_id || !product_name || !seconds_remaining || !bidder_ids || bidder_ids.length === 0) {
        throw new BadRequestError("Missing required fields");
      }

      try {
        const auctionUrl = `/react/auctions/${auction_id}`;
        
        const results = await Promise.all(
          bidder_ids.map(userId =>
            pushService.sendAuctionEndingSoonNotification(
              userId,
              product_name,
              seconds_remaining,
              auctionUrl
            )
          )
        );

        const totalSent = results.reduce((sum, r) => sum + r.success, 0);
        const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);

        console.log(`[Auction Ending Soon] Sent to ${bidder_ids.length} bidders: ${totalSent} success, ${totalFailed} failed`);

        return reply.send({
          success: true,
          message: "Notifications sent successfully",
          data: {
            sent: totalSent,
            failed: totalFailed,
          },
        });
      } catch (error: any) {
        console.error(`[Auction Ending Soon] Failed to send:`, error);
        return reply.status(500).send({
          success: false,
          message: "Failed to send notifications",
          error: error.message,
        });
      }
    }
  );
}