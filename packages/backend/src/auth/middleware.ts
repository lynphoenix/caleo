import { FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken, extractTokenFromHeader, JWTPayload } from './jwt';

// Extend FastifyRequest to include user property
declare module 'fastify' {
  interface FastifyRequest {
    user?: JWTPayload;
  }
}

/**
 * Middleware to authenticate JWT tokens
 * Adds the decoded user payload to request.user
 */
export async function authenticateJWT(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const authHeader = request.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return reply.code(401).send({
        error: 'Unauthorized',
        message: 'Missing or invalid Authorization header',
      });
    }

    const decoded = verifyToken(token);
    request.user = decoded;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Authentication failed';
    return reply.code(401).send({
      error: 'Unauthorized',
      message,
    });
  }
}

/**
 * Optional middleware to authenticate JWT tokens
 * Does not reject requests without valid tokens, but adds user if available
 */
export async function authenticateJWTOptional(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const authHeader = request.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (token) {
      const decoded = verifyToken(token);
      request.user = decoded;
    }
  } catch (error) {
    // Silently fail for optional authentication
    request.user = undefined;
  }
}
