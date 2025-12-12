import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { PushService } from "../../services/PushService.js";
import { sessionMiddleware } from "../../middleware/session.js";
import { BadRequestError } from "../../utils/errors.js";

interface SubscribeBody {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface UpdatePreferencesBody {
  chat_enabled?: boolean;
  auction_enabled?: boolean;
  order_enabled?: boolean;
}

interface UnsubscribeBody {
  endpoint: string;
}

export default async function pushRoutes(fastify: FastifyInstance) {
  const pushService = PushService.getInstance();

  fastify.post<{ Body: SubscribeBody }>(
    "/api/push/subscribe",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const { endpoint, keys } = request.body;
      const userId = request.user!.id;

      if (!endpoint || !keys?.p256dh || !keys?.auth) {
        throw new BadRequestError("Missing required subscription fields");
      }

      const subscription = await pushService.saveSubscription({
        user_id: userId,
        endpoint,
        p256dh_key: keys.p256dh,
        auth_key: keys.auth,
      });

      return reply.send({
        success: true,
        message: "Push subscription saved successfully",
        data: subscription,
      });
    }
  );

  fastify.delete<{ Body: UnsubscribeBody }>(
    "/api/push/unsubscribe",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const { endpoint } = request.body;

      if (!endpoint) {
        throw new BadRequestError("Endpoint is required");
      }

      const removed = await pushService.removeSubscription(endpoint);

      return reply.send({
        success: true,
        message: removed ? "Subscription removed successfully" : "Subscription not found",
      });
    }
  );

  fastify.get(
    "/api/push/preferences",
    { preHandler: [sessionMiddleware] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const userId = request.user!.id;
      const preferences = await pushService.getUserPreferences(userId);

      return reply.send({
        success: true,
        data: preferences,
      });
    }
  );

  fastify.put<{ Body: UpdatePreferencesBody }>(
    "/api/push/preferences",
    { preHandler: [sessionMiddleware] },
    async (request, reply) => {
      const userId = request.user!.id;
      const { chat_enabled, auction_enabled, order_enabled } = request.body;

      if (
        chat_enabled === undefined &&
        auction_enabled === undefined &&
        order_enabled === undefined
      ) {
        throw new BadRequestError("At least one preference field is required");
      }

      const preferences = await pushService.updateUserPreferences(userId, {
        chat_enabled,
        auction_enabled,
        order_enabled,
      });

      return reply.send({
        success: true,
        message: "Preferences updated successfully",
        data: preferences,
      });
    }
  );

  fastify.get(
    "/api/push/vapid-public-key",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;

      if (!vapidPublicKey) {
        throw new BadRequestError("VAPID public key not configured");
      }

      return reply.send({
        success: true,
        data: { publicKey: vapidPublicKey },
      });
    }
  );
}
