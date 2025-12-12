import { FastifyInstance } from "fastify";
import { User } from "../../models/User.js";
import { authMiddleware, adminOnly } from "../../middleware/auth.js";
import { BadRequestError } from "../../utils/errors.js";

export default async function adminUsersRoutes(fastify: FastifyInstance) {
  const userModel = new User();

  fastify.get(
    "/admin/users",
    { preHandler: [authMiddleware, adminOnly] },
    async (request, reply) => {
      const { page = 1, limit = 10, search = "", role } = request.query as {
        page?: number;
        limit?: number;
        search?: string;
        role?: string;
      };

      const pageNum = parseInt(String(page));
      const limitNum = parseInt(String(limit));

      if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
        throw new BadRequestError("Invalid pagination parameters");
      }

      const result = await userModel.findAll(pageNum, limitNum, String(search), role ? String(role) : undefined);

      return reply.send({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    }
  );
}
