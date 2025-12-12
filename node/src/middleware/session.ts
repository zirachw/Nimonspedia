import { FastifyRequest, FastifyReply } from "fastify";
import { RedisService } from "../services/RedisService.js";
import { UnauthorizedError } from "../utils/errors.js";

declare module "fastify" {
  interface FastifyRequest {
    user?: {
      id: number;
      email: string;
      role: string;
      name?: string;
    };
  }
}

export async function sessionMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply
) {
  const sessionId = request.cookies?.["nimonspedia_session"];

  if (!sessionId) {
    throw new UnauthorizedError("No session found");
  }

  const redis = RedisService.getInstance();
  const sessionData = await redis.validatePHPSession(sessionId);

  if (!sessionData || !sessionData.user_id) {
    throw new UnauthorizedError("Invalid or expired session");
  }

  request.user = {
    id: sessionData.user_id,
    email: sessionData.email,
    role: sessionData.user_role,
    name: sessionData.name,
  };
}
