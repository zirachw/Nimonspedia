import { FastifyInstance } from "fastify";
import { Review } from "../../models/Review.js";
import { authMiddleware, adminOnly } from "../../middleware/auth.js";
import { BadRequestError, NotFoundError } from "../../utils/errors.js";

export default async function adminReviewsRoutes(fastify: FastifyInstance) {
  const reviewModel = new Review();

  fastify.get(
    "/admin/reviews",
    { preHandler: [authMiddleware, adminOnly] },
    async (request, reply) => {
      const { page = 1, limit = 10, search = "" } = request.query as {
        page?: number;
        limit?: number;
        search?: string;
      };

      const pageNum = parseInt(String(page));
      const limitNum = parseInt(String(limit));

      if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
        throw new BadRequestError("Invalid pagination parameters");
      }

      const result = await reviewModel.findAllForAdmin(pageNum, limitNum, String(search));

      return reply.send({
        success: true,
        data: {
          reviews: result.data,
          pagination: result.pagination,
        },
      });
    }
  );

  fastify.post(
    "/admin/reviews/:id/hide",
    { preHandler: [authMiddleware, adminOnly] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const reviewId = parseInt(id);

      if (isNaN(reviewId)) {
        throw new BadRequestError("Invalid review ID");
      }

      const success = await reviewModel.hideReview(reviewId);

      if (!success) {
        throw new NotFoundError("Review not found");
      }

      return reply.send({
        success: true,
        message: "Review hidden successfully",
      });
    }
  );

  fastify.post(
    "/admin/reviews/:id/show",
    { preHandler: [authMiddleware, adminOnly] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const reviewId = parseInt(id);

      if (isNaN(reviewId)) {
        throw new BadRequestError("Invalid review ID");
      }

      const success = await reviewModel.showReview(reviewId);

      if (!success) {
        throw new NotFoundError("Review not found");
      }

      return reply.send({
        success: true,
        message: "Review shown successfully",
      });
    }
  );

  fastify.post(
    "/admin/reviews/:id/response",
    { preHandler: [authMiddleware, adminOnly] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const { response } = request.body as { response: string };

      const reviewId = parseInt(id);

      if (isNaN(reviewId)) {
        throw new BadRequestError("Invalid review ID");
      }

      if (!response || typeof response !== "string") {
        throw new BadRequestError("Response is required");
      }

      if (response.trim().length === 0) {
        throw new BadRequestError("Response cannot be empty");
      }

      if (response.length > 500) {
        throw new BadRequestError("Response must not exceed 500 characters");
      }

      const success = await reviewModel.addAdminResponse(reviewId, response.trim());

      if (!success) {
        throw new NotFoundError("Review not found");
      }

      return reply.send({
        success: true,
        message: "Response submitted successfully",
      });
    }
  );
}
