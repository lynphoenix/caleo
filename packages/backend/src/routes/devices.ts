import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticateJWT } from '../auth/middleware';
import { authorizeDeviceOwnership, authorizeDeviceList } from '../auth/authorization';

const prisma = new PrismaClient();

// Validation schemas
const DeviceRegistrationSchema = z.object({
  authToken: z.string().min(1, 'authToken is required'),
  hostname: z.string().min(1, 'hostname is required'),
  platform: z.enum(['macos', 'linux', 'windows'], {
    errorMap: () => ({ message: 'platform must be one of: macos, linux, windows' }),
  }),
  type: z.enum(['desktop', 'laptop', 'server']).optional().default('desktop'),
});

type DeviceRegistrationBody = z.infer<typeof DeviceRegistrationSchema>;

export default async function deviceRoutes(fastify: FastifyInstance) {
  // POST /api/devices/register
  // Register a new device or update existing device status
  fastify.post(
    '/api/devices/register',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Validate request body
        const validatedData = DeviceRegistrationSchema.parse(request.body) as DeviceRegistrationBody;
        const { authToken, hostname, platform, type } = validatedData;

        fastify.log.info({ authToken, hostname, platform, type }, 'Device registration request');

        // Find or create user by authToken
        let user = await prisma.user.findUnique({
          where: { authToken },
        });

        if (!user) {
          fastify.log.info({ authToken }, 'Creating new user for authToken');
          user = await prisma.user.create({
            data: { authToken },
          });
        }

        // Check if device already exists for this user and hostname
        let device = await prisma.device.findFirst({
          where: {
            userId: user.id,
            hostname,
          },
        });

        if (device) {
          // Device exists - update lastSeenAt and status
          fastify.log.info({ deviceId: device.id }, 'Updating existing device');
          device = await prisma.device.update({
            where: { id: device.id },
            data: {
              status: 'online',
              lastSeenAt: new Date(),
              platform, // Update platform in case it changed
              type, // Update type in case it changed
            },
          });
        } else {
          // Create new device
          fastify.log.info({ userId: user.id, hostname }, 'Creating new device');
          device = await prisma.device.create({
            data: {
              userId: user.id,
              hostname,
              platform,
              type,
              status: 'online',
              lastSeenAt: new Date(),
            },
          });
        }

        fastify.log.info({ deviceId: device.id }, 'Device registered successfully');

        return reply.status(200).send({
          success: true,
          device: {
            id: device.id,
            userId: device.userId,
            hostname: device.hostname,
            platform: device.platform,
            type: device.type,
            status: device.status,
            lastSeenAt: device.lastSeenAt,
            createdAt: device.createdAt,
            updatedAt: device.updatedAt,
            authToken: authToken, // Include authToken for Socket.io authentication
          },
        });
      } catch (error) {
        // Handle validation errors
        if (error instanceof z.ZodError) {
          const firstError = error.errors[0];
          fastify.log.warn({ error: error.errors }, 'Validation error');
          return reply.status(400).send({
            success: false,
            error: 'Validation error',
            message: firstError.message,
            details: error.errors,
          });
        }

        // Handle other errors
        fastify.log.error({ error }, 'Device registration error');
        return reply.status(500).send({
          success: false,
          error: 'Internal server error',
          message: 'Failed to register device',
        });
      }
    }
  );

  // GET /api/devices
  // List all devices (optionally filtered by authToken)
  fastify.get('/api/devices', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { authToken } = request.query as { authToken?: string };

      if (authToken) {
        // Find user by authToken
        const user = await prisma.user.findUnique({
          where: { authToken },
          include: {
            devices: {
              orderBy: { lastSeenAt: 'desc' },
            },
          },
        });

        if (!user) {
          return reply.status(404).send({
            success: false,
            error: 'User not found',
            devices: [],
          });
        }

        return reply.status(200).send({
          success: true,
          devices: user.devices,
        });
      }

      // Return all devices
      const devices = await prisma.device.findMany({
        orderBy: { lastSeenAt: 'desc' },
      });

      return reply.status(200).send({
        success: true,
        devices,
      });
    } catch (error) {
      fastify.log.error({ error }, 'Error fetching devices');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
        message: 'Failed to fetch devices',
      });
    }
  });

  // GET /api/devices/:id
  // Get a specific device by ID (requires authentication and ownership)
  fastify.get(
    '/api/devices/:id',
    { preHandler: [authenticateJWT, authorizeDeviceOwnership] },
    async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };

      const device = await prisma.device.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              authToken: true,
              email: true,
              name: true,
            },
          },
        },
      });

      if (!device) {
        return reply.status(404).send({
          success: false,
          error: 'Device not found',
        });
      }

      return reply.status(200).send({
        success: true,
        device,
      });
    } catch (error) {
      fastify.log.error({ error }, 'Error fetching device');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
        message: 'Failed to fetch device',
      });
    }
  });

  // PATCH /api/devices/:id
  // Update device status (requires authentication and ownership)
  fastify.patch(
    '/api/devices/:id',
    { preHandler: [authenticateJWT, authorizeDeviceOwnership] },
    async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const { status } = request.body as { status?: string };

      if (status && !['online', 'offline'].includes(status)) {
        return reply.status(400).send({
          success: false,
          error: 'Validation error',
          message: 'status must be one of: online, offline',
        });
      }

      const device = await prisma.device.update({
        where: { id },
        data: {
          ...(status && { status }),
          lastSeenAt: new Date(),
        },
      });

      return reply.status(200).send({
        success: true,
        device,
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        return reply.status(404).send({
          success: false,
          error: 'Device not found',
        });
      }

      fastify.log.error({ error }, 'Error updating device');
      return reply.status(500).send({
        success: false,
        error: 'Internal server error',
        message: 'Failed to update device',
      });
    }
  });
}
