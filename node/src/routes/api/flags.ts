import { FastifyInstance } from "fastify";
import { FeatureFlag } from "../../models/FeatureFlag.js";
import { sessionMiddleware } from "../../middleware/session.js";

export default async function publicFlagsRoutes(fastify: FastifyInstance) {
  const flagModel = new FeatureFlag();

  fastify.get("/api/flags/me", { preHandler: [sessionMiddleware] }, async (request, reply) => {
    const userId = request.user!.id;
    const effectiveFlags = await flagModel.getEffectiveFlags(userId);

    return reply.send({
      success: true,
      data: {
        checkout_enabled: effectiveFlags.checkout_enabled,
        chat_enabled: effectiveFlags.chat_enabled,
        auction_enabled: effectiveFlags.auction_enabled,
      },
    });
  });
}
