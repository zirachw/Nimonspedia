/**
 * Custom HTTP error classes for consistent error handling across the application.
 * These errors are automatically caught by the errorHandler plugin and converted
 * to proper HTTP responses with the correct status codes.
 *
 * Usage:
 * ```typescript
 * throw new UnauthorizedError("Invalid email or password");
 * ```
 */

/**
 * 401 Unauthorized - Authentication required or failed
 * Use when: No valid credentials provided, invalid token, expired session
 */
export class UnauthorizedError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.statusCode = 401;
    this.name = "UnauthorizedError";
  }
}

/**
 * 403 Forbidden - Authenticated but not authorized to access resource
 * Use when: User doesn't have permission for the requested action
 */
export class ForbiddenError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.statusCode = 403;
    this.name = "ForbiddenError";
  }
}

/**
 * 400 Bad Request - Client sent invalid data
 * Use when: Invalid input, validation failures, malformed requests
 */
export class BadRequestError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.statusCode = 400;
    this.name = "BadRequestError";
  }
}

/**
 * 404 Not Found - Resource does not exist
 * Use when: Requested entity not found in database
 */
export class NotFoundError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.statusCode = 404;
    this.name = "NotFoundError";
  }
}
