import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation schemas
const createPermissionSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID format'),
  action: z.string().min(1, 'Action is required'),
  prompt: z.string().min(1, 'Prompt is required'),
  timeout: z.number().int().positive().optional().default(30000),
});

const respondPermissionSchema = z.object({
  approved: z.boolean(),
});

const permissionQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'timeout']).optional(),
  sessionId: z.string().uuid().optional(),
  limit: z.coerce.number().int().positive().max(1000).optional().default(50),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
});

export async function permissionRoutes(fastify: FastifyInstance) {
  // POST /api/permissions - Create permission request
  fastify.post('/api/permissions', async (request, reply) => {
    try {
      fastify.log.info('Creating permission request');

      const body = createPermissionSchema.parse(request.body);

      // Verify session exists
      const session = await prisma.session.findUnique({
        where: { id: body.sessionId },
      });

      if (!session) {
        return reply.status(404).send({
          success: false,
          error: 'Session not found',
        });
      }

      // Create permission
      const permission = await prisma.permission.create({
        data: {
          sessionId: body.sessionId,
          action: body.action,
          prompt: body.prompt,
          timeout: body.timeout,
          status: 'pending',
        },
      });

      // Emit Socket.io event for new permission
      const io = (fastify as any).io;
      if (io) {
        io.emit('permission:created', {
          permission: {
            id: permission.id,
            sessionId: permission.sessionId,
            action: permission.action,
            prompt: permission.prompt,
            status: permission.status,
            timeout: permission.timeout,
            requestedAt: permission.requestedAt,
          },
        });
        fastify.log.info(`Emitted permission:created for ${permission.id}`);
      }

      // Start timeout timer (background task)
      if (body.timeout > 0) {
        setTimeout(async () => {
          try {
            const currentPermission = await prisma.permission.findUnique({
              where: { id: permission.id },
              include: { session: { include: { device: true } } },
            });

            // Only update to timeout if still pending
            if (currentPermission && currentPermission.status === 'pending') {
              const updatedPermission = await prisma.permission.update({
                where: { id: permission.id },
                data: {
                  status: 'timeout',
                  respondedAt: new Date(),
                },
              });

              // Emit Socket.io timeout event
              const io = (fastify as any).io;
              if (io) {
                const deviceId = currentPermission.session.deviceId;
                io.to(`device:${deviceId}`).emit('permission:timeout', {
                  permission: {
                    id: updatedPermission.id,
                    sessionId: updatedPermission.sessionId,
                    action: updatedPermission.action,
                    status: updatedPermission.status,
                    respondedAt: updatedPermission.respondedAt,
                  },
                });

                // Also broadcast to all connected clients
                io.emit('permission:timeout', {
                  permission: {
                    id: updatedPermission.id,
                    sessionId: updatedPermission.sessionId,
                    action: updatedPermission.action,
                    status: updatedPermission.status,
                    respondedAt: updatedPermission.respondedAt,
                  },
                });

                fastify.log.info(`Emitted permission:timeout for ${updatedPermission.id}`);
              }

              fastify.log.info(`Permission ${permission.id} timed out`);
            }
          } catch (error) {
            fastify.log.error({ error: String(error) }, 'Error handling permission timeout');
          }
        }, body.timeout);
      }

      fastify.log.info(`Permission created: ${permission.id}`);

      return reply.status(201).send({
        success: true,
        permission,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }

      fastify.log.error({ error: String(error) }, 'Error creating permission');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // POST /api/permissions/:id/respond - Approve or reject permission
  fastify.post('/api/permissions/:id/respond', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      fastify.log.info(`Responding to permission: ${id}`);

      const body = respondPermissionSchema.parse(request.body);

      // Find permission
      const permission = await prisma.permission.findUnique({
        where: { id },
        include: { session: { include: { device: true } } },
      });

      if (!permission) {
        return reply.status(404).send({
          success: false,
          error: 'Permission not found',
        });
      }

      // Check if already responded
      if (permission.status !== 'pending') {
        return reply.status(400).send({
          success: false,
          error: `Permission already ${permission.status}`,
        });
      }

      // Update permission
      const updatedPermission = await prisma.permission.update({
        where: { id },
        data: {
          status: body.approved ? 'approved' : 'rejected',
          approved: body.approved,
          respondedAt: new Date(),
        },
      });

      // Emit Socket.io event to notify device
      const io = (fastify as any).io;
      if (io) {
        const eventName = body.approved ? 'permission:approved' : 'permission:rejected';
        const deviceId = permission.session.deviceId;

        io.to(`device:${deviceId}`).emit(eventName, {
          permission: {
            id: updatedPermission.id,
            sessionId: updatedPermission.sessionId,
            action: updatedPermission.action,
            status: updatedPermission.status,
            approved: updatedPermission.approved,
            respondedAt: updatedPermission.respondedAt,
          },
        });

        fastify.log.info(`Emitted ${eventName} to device ${deviceId}`);
      }

      fastify.log.info(`Permission ${id} ${body.approved ? 'approved' : 'rejected'}`);

      return reply.status(200).send({
        success: true,
        permission: updatedPermission,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
      }

      fastify.log.error({ error: String(error) }, 'Error responding to permission');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // GET /api/permissions - List permissions with filters
  fastify.get('/api/permissions', async (request, reply) => {
    try {
      const query = permissionQuerySchema.parse(request.query);
      fastify.log.info('Fetching permissions with filters');

      const where: any = {};

      if (query.status) {
        where.status = query.status;
      }

      if (query.sessionId) {
        where.sessionId = query.sessionId;
      }

      const [permissions, total] = await Promise.all([
        prisma.permission.findMany({
          where,
          skip: query.offset,
          take: query.limit,
          orderBy: { requestedAt: 'desc' },
          include: {
            session: {
              include: {
                device: true,
              },
            },
          },
        }),
        prisma.permission.count({ where }),
      ]);

      return reply.status(200).send({
        success: true,
        permissions,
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

      fastify.log.error({ error: String(error) }, 'Error fetching permissions');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // GET /api/permissions/:id - Get single permission
  fastify.get('/api/permissions/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      fastify.log.info(`Fetching permission: ${id}`);

      const permission = await prisma.permission.findUnique({
        where: { id },
        include: {
          session: {
            include: {
              device: true,
            },
          },
        },
      });

      if (!permission) {
        return reply.status(404).send({
          success: false,
          error: 'Permission not found',
        });
      }

      return reply.status(200).send({
        success: true,
        permission,
      });
    } catch (error) {
      fastify.log.error({ error: String(error) }, 'Error fetching permission');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });

  // DELETE /api/permissions/:id - Delete permission
  fastify.delete('/api/permissions/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      fastify.log.info(`Deleting permission: ${id}`);

      const permission = await prisma.permission.findUnique({
        where: { id },
      });

      if (!permission) {
        return reply.status(404).send({
          success: false,
          error: 'Permission not found',
        });
      }

      await prisma.permission.delete({
        where: { id },
      });

      return reply.status(200).send({
        success: true,
        message: 'Permission deleted successfully',
      });
    } catch (error) {
      fastify.log.error({ error: String(error) }, 'Error deleting permission');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
      });
    }
  });
}
