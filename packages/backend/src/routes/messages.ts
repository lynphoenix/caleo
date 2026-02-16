import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Validation schemas
const createMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1),
  timestamp: z.string().datetime().optional(),
});

const listMessagesSchema = z.object({
  limit: z.coerce.number().int().positive().max(1000).optional().default(50),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
  role: z.enum(['user', 'assistant', 'system']).optional(),
});

export async function messagesRoutes(fastify: FastifyInstance) {
  // POST /api/sessions/:sessionId/messages - Create a message
  fastify.post<{
    Params: { sessionId: string };
    Body: z.infer<typeof createMessageSchema>;
  }>('/api/sessions/:sessionId/messages', async (request, reply) => {
    try {
      const { sessionId } = request.params;
      const body = createMessageSchema.parse(request.body);

      // Verify session exists
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        return reply.status(404).send({
          success: false,
          error: `Session with id ${sessionId} does not exist`,
        });
      }

      // Create message
      const message = await prisma.message.create({
        data: {
          sessionId,
          role: body.role,
          content: body.content,
          timestamp: body.timestamp ? new Date(body.timestamp) : new Date(),
        },
      });

      fastify.log.info(`Message created: ${message.id} for session ${sessionId}`);

      return reply.status(201).send({
        success: true,
        message,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }
      fastify.log.error('Error creating message');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // GET /api/sessions/:sessionId/messages - List messages for a session
  fastify.get<{
    Params: { sessionId: string };
    Querystring: z.infer<typeof listMessagesSchema>;
  }>('/api/sessions/:sessionId/messages', async (request, reply) => {
    try {
      const { sessionId } = request.params;
      const query = listMessagesSchema.parse(request.query);

      // Verify session exists
      const session = await prisma.session.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        return reply.status(404).send({
          success: false,
          error: `Session with id ${sessionId} does not exist`,
        });
      }

      // Build where clause
      const where: any = { sessionId };
      if (query.role) {
        where.role = query.role;
      }

      // Get total count
      const total = await prisma.message.count({ where });

      // Get messages
      const messages = await prisma.message.findMany({
        where,
        orderBy: { timestamp: 'asc' },
        skip: query.offset,
        take: query.limit,
      });

      return reply.status(200).send({
        success: true,
        messages,
        total,
        limit: query.limit,
        offset: query.offset,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }
      fastify.log.error('Error listing messages');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // GET /api/messages/:id - Get a single message
  fastify.get<{
    Params: { id: string };
  }>('/api/messages/:id', async (request, reply) => {
    try {
      const { id } = request.params;

      const message = await prisma.message.findUnique({
        where: { id },
        include: {
          session: {
            include: {
              device: true,
            },
          },
        },
      });

      if (!message) {
        return reply.status(404).send({
          success: false,
          error: 'Message not found',
        });
      }

      return reply.status(200).send({
        success: true,
        message,
      });
    } catch (error) {
      fastify.log.error('Error getting message');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // DELETE /api/messages/:id - Delete a message
  fastify.delete<{
    Params: { id: string };
  }>('/api/messages/:id', async (request, reply) => {
    try {
      const { id } = request.params;

      // Check if message exists
      const message = await prisma.message.findUnique({
        where: { id },
      });

      if (!message) {
        return reply.status(404).send({
          success: false,
          error: 'Message not found',
        });
      }

      // Delete message
      await prisma.message.delete({
        where: { id },
      });

      fastify.log.info(`Message deleted: ${id}`);

      return reply.status(200).send({
        success: true,
        message: 'Message deleted successfully',
      });
    } catch (error) {
      fastify.log.error('Error deleting message');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });
}
