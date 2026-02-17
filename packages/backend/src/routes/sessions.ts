import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { authenticateJWT } from '../auth/middleware';
import { authorizeSessionOwnership } from '../auth/authorization';
import cacheService from '../services/cache';

const prisma = new PrismaClient();

// Validation schemas
const createSessionSchema = z.object({
  deviceId: z.string().uuid(),
  title: z.string().optional(),
  workingDirectory: z.string().optional(),
});

const updateSessionSchema = z.object({
  status: z.enum(['active', 'paused', 'stopped']).optional(),
  title: z.string().optional(),
  endedAt: z.string().datetime().optional(),
});

const sessionQuerySchema = z.object({
  deviceId: z.string().uuid().optional(),
  status: z.enum(['active', 'paused', 'stopped']).optional(),
  limit: z.string().transform(Number).optional(),
  offset: z.string().transform(Number).optional(),
});

export default async function sessionRoutes(fastify: FastifyInstance) {
  // POST /api/sessions - Create new session
  fastify.post('/api/sessions', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Validate request body
      const body = createSessionSchema.parse(request.body);

      fastify.log.info(`Creating session for device: ${body.deviceId}`);

      // Verify device exists
      const device = await prisma.device.findUnique({
        where: { id: body.deviceId },
      });

      if (!device) {
        return reply.code(404).send({
          success: false,
          error: 'Device not found',
          message: `Device with id ${body.deviceId} does not exist`,
        });
      }

      // Create session
      const session = await prisma.session.create({
        data: {
          deviceId: body.deviceId,
          title: body.title || `Session ${new Date().toISOString()}`,
          workingDirectory: body.workingDirectory,
          status: 'active',
          startedAt: new Date(),
        },
      });

      fastify.log.info(`Session created: ${session.id}`);

      return reply.code(201).send({
        success: true,
        session,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        fastify.log.error('Validation error');
        return reply.code(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }

      fastify.log.error('Error creating session:', error);
      return reply.code(500).send({
        success: false,
        error: 'Internal server error',
        message: error.message,
      });
    }
  });

  // GET /api/sessions - List sessions with optional filters
  fastify.get('/api/sessions', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = sessionQuerySchema.parse(request.query);

      fastify.log.info('Listing sessions with filters');

      const where: any = {};

      if (query.deviceId) {
        where.deviceId = query.deviceId;
      }

      if (query.status) {
        where.status = query.status;
      }

      const sessions = await prisma.session.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: query.limit || 50,
        skip: query.offset || 0,
        include: {
          device: {
            select: {
              id: true,
              hostname: true,
              platform: true,
              status: true,
            },
          },
        },
      });

      const total = await prisma.session.count({ where });

      return reply.code(200).send({
        success: true,
        sessions,
        total,
        limit: query.limit || 50,
        offset: query.offset || 0,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        fastify.log.error('Validation error');
        return reply.code(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        });
      }

      fastify.log.error('Error listing sessions:', error);
      return reply.code(500).send({
        success: false,
        error: 'Internal server error',
        message: error.message,
      });
    }
  });

  // GET /api/sessions/:id - Get session details
  fastify.get('/api/sessions/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };

      fastify.log.info(`Getting session: ${id}`);

      // Try cache first
      const cachedSession = await cacheService.getSession(id);
      if (cachedSession) {
        fastify.log.info(`Cache hit for session: ${id}`);
        return reply.code(200).send({
          success: true,
          session: cachedSession,
          cached: true,
        });
      }

      // Cache miss - fetch from database
      fastify.log.info(`Cache miss for session: ${id}`);
      const session = await prisma.session.findUnique({
        where: { id },
        include: {
          device: {
            select: {
              id: true,
              hostname: true,
              platform: true,
              status: true,
            },
          },
        },
      });

      if (!session) {
        return reply.code(404).send({
          success: false,
          error: 'Session not found',
          message: `Session with id ${id} does not exist`,
        });
      }

      // Cache the result
      await cacheService.setSession(id, session);

      return reply.code(200).send({
        success: true,
        session,
      });
    } catch (error: any) {
      fastify.log.error('Error getting session:', error);
      return reply.code(500).send({
        success: false,
        error: 'Internal server error',
        message: error.message,
      });
    }
  });

  // PATCH /api/sessions/:id - Update session (requires authentication and ownership)
  fastify.patch(
    '/api/sessions/:id',
    { preHandler: [authenticateJWT, authorizeSessionOwnership] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = updateSessionSchema.parse(request.body);

        fastify.log.info(`Updating session: ${id}`);

        // Check if session exists
        const existingSession = await prisma.session.findUnique({
          where: { id },
        });

        if (!existingSession) {
          return reply.code(404).send({
            success: false,
            error: 'Session not found',
            message: `Session with id ${id} does not exist`,
          });
        }

        // Build update data
        const updateData: any = {};

        if (body.status) {
          updateData.status = body.status;

          // If stopping, set endedAt
          if (body.status === 'stopped' && !existingSession.endedAt) {
            updateData.endedAt = new Date();
          }
        }

        if (body.title) {
          updateData.title = body.title;
        }

        if (body.endedAt) {
          updateData.endedAt = new Date(body.endedAt);
        }

        // Update session
        const session = await prisma.session.update({
          where: { id },
          data: updateData,
        });

        // Invalidate cache
        await cacheService.invalidateSession(id);

        fastify.log.info(`Session updated: ${id}`);

        return reply.code(200).send({
          success: true,
          session,
        });
      } catch (error: any) {
        if (error instanceof z.ZodError) {
          fastify.log.error('Validation error');
          return reply.code(400).send({
            success: false,
            error: 'Validation error',
            details: error.errors.map((e) => ({
              field: e.path.join('.'),
              message: e.message,
            })),
          });
        }

        fastify.log.error('Error updating session:', error);
        return reply.code(500).send({
          success: false,
          error: 'Internal server error',
          message: error.message,
        });
      }
    }
  );

  // DELETE /api/sessions/:id - Delete session (requires authentication and ownership)
  fastify.delete(
    '/api/sessions/:id',
    { preHandler: [authenticateJWT, authorizeSessionOwnership] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        fastify.log.info(`Deleting session: ${id}`);

        const session = await prisma.session.findUnique({
          where: { id },
        });

        if (!session) {
          return reply.code(404).send({
            success: false,
            error: 'Session not found',
            message: `Session with id ${id} does not exist`,
          });
        }

        await prisma.session.delete({
          where: { id },
        });

        fastify.log.info(`Session deleted: ${id}`);

        return reply.code(200).send({
          success: true,
          message: 'Session deleted successfully',
        });
      } catch (error: any) {
        fastify.log.error('Error deleting session:', error);
        return reply.code(500).send({
          success: false,
          error: 'Internal server error',
          message: error.message,
        });
      }
    }
  );
}
