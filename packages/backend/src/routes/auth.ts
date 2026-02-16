import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { generateToken, verifyToken } from '../auth/jwt';
import { authenticateJWT } from '../auth/middleware';

const prisma = new PrismaClient();

// Request validation schemas
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6),
});

const verifyTokenSchema = z.object({
  token: z.string(),
});

/**
 * Auth routes for user authentication and token management
 */
export default async function authRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/auth/register
   * Register a new user and return a JWT token
   */
  fastify.post('/api/auth/register', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = registerSchema.parse(request.body);

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (existingUser) {
        return reply.code(400).send({
          error: 'Bad Request',
          message: 'User with this email already exists',
        });
      }

      // Create user (in production, hash the password!)
      const user = await prisma.user.create({
        data: {
          email: body.email,
          name: body.name,
          authToken: `auth-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        },
      });

      // Generate JWT token
      const token = generateToken(user.id, user.email ?? undefined);

      return reply.code(201).send({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        token,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: error.errors[0].message,
          field: error.errors[0].path[0],
        });
      }
      throw error;
    }
  });

  /**
   * POST /api/auth/login
   * Login user and return JWT token
   */
  fastify.post('/api/auth/login', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = loginSchema.parse(request.body);

      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });

      if (!user) {
        return reply.code(401).send({
          error: 'Unauthorized',
          message: 'Invalid email or password',
        });
      }

      // In production, verify password hash
      // For now, we'll accept any password for testing

      // Generate JWT token
      const token = generateToken(user.id, user.email ?? undefined);

      return reply.code(200).send({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        token,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: error.errors[0].message,
          field: error.errors[0].path[0],
        });
      }
      throw error;
    }
  });

  /**
   * POST /api/auth/verify
   * Verify a JWT token and return decoded payload
   */
  fastify.post('/api/auth/verify', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = verifyTokenSchema.parse(request.body);

      const decoded = verifyToken(body.token);

      return reply.code(200).send({
        valid: true,
        payload: decoded,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: 'Token is required',
        });
      }

      // Token verification failed
      return reply.code(401).send({
        valid: false,
        error: error instanceof Error ? error.message : 'Token verification failed',
      });
    }
  });

  /**
   * GET /api/auth/me
   * Get current user information (requires authentication)
   */
  fastify.get(
    '/api/auth/me',
    { preHandler: authenticateJWT },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        if (!request.user) {
          return reply.code(401).send({
            error: 'Unauthorized',
            message: 'User not authenticated',
          });
        }

        const user = await prisma.user.findUnique({
          where: { id: request.user.userId },
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
          },
        });

        if (!user) {
          return reply.code(404).send({
            error: 'Not Found',
            message: 'User not found',
          });
        }

        return reply.code(200).send({ user });
      } catch (error) {
        throw error;
      }
    }
  );
}
