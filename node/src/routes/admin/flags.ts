import { FastifyInstance } from "fastify";
import { BatchFlagInput } from "../../models/FeatureFlag.js";
import { FlagController } from "../../controllers/FlagController.js";
import { authMiddleware, adminOnly } from "../../middleware/auth.js";

export default async function adminFlagsRoutes(fastify: FastifyInstance) {
  const flagController = new FlagController();

  fastify.get("/admin/flags/global", { preHandler: [authMiddleware, adminOnly] }, async (_request, reply) => {
    const flags = await flagController.getGlobalFlags();
    return reply.send({ success: true, data: flags });
  });

  fastify.post("/admin/flags/global", { preHandler: [authMiddleware, adminOnly] }, async (request, reply) => {
    const { flags } = request.body as { flags: BatchFlagInput };
    const result = await flagController.updateGlobalFlags(flags);
    return reply.send({ success: true, data: result });
  });

  fastify.get("/admin/flags/users", { preHandler: [authMiddleware, adminOnly] }, async (_request, reply) => {
    const flags = await flagController.getAllUserFlags();
    return reply.send({ success: true, data: flags });
  });

  fastify.get("/admin/flags/users/:userId", { preHandler: [authMiddleware, adminOnly] }, async (request, reply) => {
    const { userId } = request.params as { userId: string };
    const userIdNum = parseInt(userId);
    const userFlags = await flagController.getUserFlags(userIdNum);
    return reply.send({ success: true, data: userFlags });
  });

  fastify.post("/admin/flags/users/:userId", { preHandler: [authMiddleware, adminOnly] }, async (request, reply) => {
    const { userId } = request.params as { userId: string };
    const { flags } = request.body as { flags: BatchFlagInput };
    const userIdNum = parseInt(userId);

    const result = await flagController.updateUserFlags(userIdNum, flags);
    return reply.send({ success: true, data: result });
  });
}
