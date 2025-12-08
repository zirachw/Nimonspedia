import { FastifyRequest, FastifyReply } from "fastify";
import { RedisService } from "../services/RedisService.js";

export interface UserSession {
  id: number;
  email: string;
  full_name: string;
  role: string;
  balance?: number;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: UserSession;
  }
}

/**
 * Parse PHP serialized session data
 * Format: key|type:value
 * Example: id|i:1;email|s:15:"test@test.com";
 */
function parsePhpSession(sessionData: string): Record<string, any> {
  const result: Record<string, any> = {};
  
  // Match pattern: key|type:value
  const regex = /(\w+)\|([sibNaO]):([^;]*);/g;
  let match;

  while ((match = regex.exec(sessionData)) !== null) {
    const key = match[1];
    const type = match[2];
    const value = match[3];
    
    if (!key || !type) continue;
    
    switch (type) {
      case 'i': // integer
        result[key] = parseInt(value || '0', 10);
        break;
      case 's': // string
        // Extract string from quoted format: 15:"test@test.com"
        const stringMatch = value?.match(/\d+:"([^"]*)"/);
        result[key] = stringMatch ? stringMatch[1] : (value || '');
        break;
      case 'b': // boolean
        result[key] = value === '1';
        break;
      case 'd': // double/float
        result[key] = parseFloat(value || '0');
        break;
      default:
        result[key] = value || '';
    }
  }

  return result;
}

/**
 * Middleware to validate PHP session and attach user to request
 */
export async function sessionMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    // Extract session cookie
    const cookieHeader = request.headers.cookie;
    
    if (!cookieHeader) {
      return reply.status(401).send({ 
        success: false, 
        error: "Authentication required" 
      });
    }

    // Parse session cookie
    const sessionCookie = cookieHeader
      .split(";")
      .find((c) => c.trim().startsWith("nimonspedia_session="));

    if (!sessionCookie) {
      return reply.status(401).send({ 
        success: false, 
        error: "Session not found" 
      });
    }

    const sessionId = sessionCookie.split("=")[1]?.trim();

    if (!sessionId) {
      return reply.status(401).send({ 
        success: false, 
        error: "Invalid session" 
      });
    }

    // Fetch session from Redis
    const redisKey = `PHPREDIS_SESSION:${sessionId}`;
    const sessionData = await RedisService.getInstance().get(redisKey);

    if (!sessionData) {
      return reply.status(401).send({ 
        success: false, 
        error: "Session expired" 
      });
    }

    // Parse PHP session
    const session = parsePhpSession(sessionData);

    // Validate user data
    if (!session.user_id || !session.user_email || !session.user_role) {
      return reply.status(401).send({ 
        success: false, 
        error: "Invalid session data" 
      });
    }

    // Attach user to request
    request.user = {
      id: session.user_id,
      email: session.user_email,
      full_name: session.user_name || session.user_email,
      role: session.user_role,
      balance: session.user_balance,
    };

  } catch (error) {
    request.log.error({ error }, "Session middleware error");
    return reply.status(500).send({ 
      success: false, 
      error: "Authentication error" 
    });
  }
}

/**
 * Middleware to require specific role
 */
export function requireRole(...roles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({ 
        success: false, 
        error: "Authentication required" 
      });
    }

    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({ 
        success: false, 
        error: "Insufficient permissions" 
      });
    }
  };
}
