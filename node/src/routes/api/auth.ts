import { FastifyInstance } from "fastify";
import { sessionMiddleware } from "../../middleware/session.js";
import { DatabaseService } from "../../services/DatabaseService.js";

export default async function authRoutes(fastify: FastifyInstance) {
  const db = DatabaseService.getInstance();

  fastify.get("/api/me", { preHandler: [sessionMiddleware] }, async (request, reply) => {
    const userId = request.user!.id;

    const result = await db.query(
      `SELECT u.id, u.email, u.role, u.full_name, u.balance, s.logo as store_logo
       FROM users u
       LEFT JOIN stores s ON u.id = s.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return reply.code(404).send({ success: false, error: "User not found" });
    }

    const user = result.rows[0];

    return reply.send({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: user.full_name,
        balance: user.balance,
        store_logo: user.store_logo || null,
      },
    });
  });
}
