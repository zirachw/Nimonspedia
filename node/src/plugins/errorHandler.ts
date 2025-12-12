/**
 * Global error handler plugin for Fastify
 *
 * This plugin automatically handles all errors thrown in the application and
 * converts them to consistent HTTP responses. It supports:
 * - Custom HTTP errors (UnauthorizedError, ForbiddenError, etc.)
 * - Fastify validation errors
 * - Generic server errors
 *
 * Usage:
 * ```typescript
 * import errorHandler from "./plugins/errorHandler.js";
 * await fastify.register(errorHandler);
 * ```
 *
 * Now you can throw errors in your routes/middleware:
 * ```typescript
 * throw new UnauthorizedError("Invalid email or password");
 * ```
 */

import { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";

interface CustomError extends FastifyError {
  statusCode?: number;
}

async function errorHandlerPlugin(fastify: FastifyInstance) {
  fastify.setErrorHandler((error: CustomError, request: FastifyRequest, reply: FastifyReply) => {
    // Log the error for debugging and monitoring
    request.log.error({
      err: error,
      url: request.url,
      method: request.method,
    });

    // Handle custom errors with statusCode (4xx client errors)
    // Examples: UnauthorizedError (401), ForbiddenError (403), NotFoundError (404)
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({
        success: false,
        error: error.message,
      });
    }

    // Handle Fastify validation errors (schema validation)
    if (error.validation) {
      return reply.code(400).send({
        success: false,
        error: "Validation error",
        details: error.validation,
      });
    }

    // Handle server errors (500+)
    // In production, hide implementation details for security
    return reply.code(error.statusCode || 500).send({
      success: false,
      error: process.env.NODE_ENV === "production"
        ? "Internal server error"
        : error.message,
    });
  });
}

export default fp(errorHandlerPlugin, {
  name: "error-handler",
});
