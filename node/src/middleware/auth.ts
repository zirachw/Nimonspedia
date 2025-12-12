import { FastifyRequest, FastifyReply } from "fastify";
import { verifyToken } from "../utils/jwt.js";
import { UnauthorizedError, ForbiddenError } from "../utils/errors.js";

export async function authMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply
) {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("No token provided");
  }

  const token = authHeader.substring(7);

  try {
    const payload = verifyToken(token);
    request.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };
  } catch (error) {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

export async function adminOnly(
  request: FastifyRequest,
  _reply: FastifyReply
) {
  if (!request.user) {
    throw new UnauthorizedError("Authentication required");
  }

  if (request.user.role !== "ADMIN") {
    throw new ForbiddenError("Admin access required");
  }
}
