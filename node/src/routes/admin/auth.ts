import { FastifyInstance } from "fastify";
import { AuthController } from "../../controllers/AuthController.js";
import { authMiddleware, adminOnly } from "../../middleware/auth.js";

export default async function adminAuthRoutes(fastify: FastifyInstance) {
  const authController = new AuthController();

  fastify.post("/admin/login", async (request, reply) => {
    const { email, password } = request.body as { email: string; password: string };

    const result = await authController.loginAdmin({ email, password });

    return reply.send({
      success: true,
      data: result,
    });
  });

  fastify.get("/admin/me", { preHandler: [authMiddleware, adminOnly] }, async (request, reply) => {
    const admin = await authController.getAdminById(request.user!.id);

    return reply.send({
      success: true,
      data: admin,
    });
  });
}
