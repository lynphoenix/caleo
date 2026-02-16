import { Server as SocketIOServer, Socket } from 'socket.io';
import { FastifyInstance } from 'fastify';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface DeviceAuthPayload {
  authToken: string;
}

interface MessageStreamPayload {
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

interface PermissionNotifyPayload {
  permissionId: string;
  sessionId: string;
  action: string;
  prompt: string;
}

interface PermissionRequestPayload {
  sessionId: string;
  action: string;
  prompt: string;
  timeout?: number;
}

// Store authenticated device sockets
const deviceSockets = new Map<string, Socket>(); // deviceId -> socket

export function initializeSocketHandlers(io: SocketIOServer, fastify: FastifyInstance) {
  io.on('connection', (socket: Socket) => {
    fastify.log.info(`Socket.io client connected: ${socket.id}`);

    // Device authentication handler
    socket.on('device:auth', async (payload: DeviceAuthPayload, callback) => {
      try {
        fastify.log.info(
          {
            payload,
            payloadType: typeof payload,
            payloadKeys: payload ? Object.keys(payload) : 'null',
            authTokenValue: payload?.authToken,
          },
          'device:auth event received'
        );

        const { authToken } = payload || {};

        if (!authToken) {
          fastify.log.warn({ payload }, 'device:auth failed: authToken missing');
          socket.emit('device:auth:error', {
            error: 'authToken is required',
          });
          if (callback) callback({ success: false, error: 'authToken is required' });
          return;
        }

        // Find user by authToken
        const user = await prisma.user.findUnique({
          where: { authToken },
          include: { devices: true },
        });

        if (!user || user.devices.length === 0) {
          socket.emit('device:auth:error', {
            error: 'Invalid authToken or no devices registered',
          });
          if (callback) callback({ success: false, error: 'Invalid authToken' });
          return;
        }

        // Use the first device for this user (or you could pass deviceId in payload)
        const device = user.devices[0];

        // Update device status to online
        await prisma.device.update({
          where: { id: device.id },
          data: {
            status: 'online',
            lastSeenAt: new Date(),
          },
        });

        // Store socket for this device
        deviceSockets.set(device.id, socket);

        // Join device-specific room
        socket.join(`device:${device.id}`);
        socket.join(`user:${user.id}`);

        // Store device info on socket
        (socket as any).deviceId = device.id;
        (socket as any).userId = user.id;

        // Emit success event
        socket.emit('device:authenticated', {
          deviceId: device.id,
          userId: user.id,
          status: 'online',
        });

        if (callback) {
          callback({
            success: true,
            deviceId: device.id,
            userId: user.id,
          });
        }

        fastify.log.info(`Device authenticated: ${device.id} (${device.hostname})`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in device:auth handler');
        socket.emit('device:auth:error', {
          error: 'Authentication failed',
        });
        if (callback) callback({ success: false, error: 'Authentication failed' });
      }
    });

    // Message streaming handler
    socket.on('message:stream', async (payload: MessageStreamPayload, callback) => {
      try {
        const { sessionId, role, content, timestamp } = payload;
        const deviceId = (socket as any).deviceId;

        if (!deviceId) {
          socket.emit('message:error', {
            error: 'Device not authenticated',
          });
          if (callback) callback({ success: false, error: 'Not authenticated' });
          return;
        }

        if (!sessionId || !role || !content) {
          socket.emit('message:error', {
            error: 'sessionId, role, and content are required',
          });
          if (callback) callback({ success: false, error: 'Missing required fields' });
          return;
        }

        // Verify session exists and belongs to this device
        const session = await prisma.session.findUnique({
          where: { id: sessionId },
        });

        if (!session) {
          socket.emit('message:error', {
            error: 'Session not found',
          });
          if (callback) callback({ success: false, error: 'Session not found' });
          return;
        }

        if (session.deviceId !== deviceId) {
          socket.emit('message:error', {
            error: 'Session does not belong to this device',
          });
          if (callback) callback({ success: false, error: 'Unauthorized' });
          return;
        }

        // Create message in database
        const message = await prisma.message.create({
          data: {
            sessionId,
            role,
            content,
            timestamp: timestamp ? new Date(timestamp) : new Date(),
          },
        });

        // Broadcast to all clients subscribed to this session
        io.to(`session:${sessionId}`).emit('message:received', {
          message: {
            id: message.id,
            sessionId: message.sessionId,
            role: message.role,
            content: message.content,
            timestamp: message.timestamp,
            createdAt: message.createdAt,
          },
        });

        if (callback) {
          callback({
            success: true,
            message: {
              id: message.id,
              sessionId: message.sessionId,
              role: message.role,
              content: message.content,
              timestamp: message.timestamp,
            },
          });
        }

        fastify.log.info(`Message streamed for session ${sessionId}: ${role}`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in message:stream handler');
        socket.emit('message:error', {
          error: 'Failed to stream message',
        });
        if (callback) callback({ success: false, error: 'Failed to stream message' });
      }
    });

    // Subscribe to session updates
    socket.on('session:subscribe', async (payload: { sessionId: string }, callback) => {
      try {
        const { sessionId } = payload;

        if (!sessionId) {
          if (callback) callback({ success: false, error: 'sessionId required' });
          return;
        }

        // Verify session exists
        const session = await prisma.session.findUnique({
          where: { id: sessionId },
        });

        if (!session) {
          if (callback) callback({ success: false, error: 'Session not found' });
          return;
        }

        // Join session room
        socket.join(`session:${sessionId}`);

        if (callback) {
          callback({ success: true, sessionId });
        }

        fastify.log.info(`Socket ${socket.id} subscribed to session ${sessionId}`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in session:subscribe handler');
        if (callback) callback({ success: false, error: 'Failed to subscribe' });
      }
    });

    // Unsubscribe from session
    socket.on('session:unsubscribe', (payload: { sessionId: string }, callback) => {
      try {
        const { sessionId } = payload;
        socket.leave(`session:${sessionId}`);

        if (callback) {
          callback({ success: true });
        }

        fastify.log.info(`Socket ${socket.id} unsubscribed from session ${sessionId}`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in session:unsubscribe handler');
        if (callback) callback({ success: false, error: 'Failed to unsubscribe' });
      }
    });

    // Permission notification handler (from device to web app)
    socket.on('permission:notify', async (payload: PermissionNotifyPayload, callback) => {
      try {
        const { permissionId, sessionId, action, prompt } = payload;
        const deviceId = (socket as any).deviceId;
        const userId = (socket as any).userId;

        if (!deviceId || !userId) {
          socket.emit('permission:error', {
            error: 'Device not authenticated',
          });
          if (callback) callback({ success: false, error: 'Not authenticated' });
          return;
        }

        // Broadcast permission to all user's connected clients
        io.to(`user:${userId}`).emit('permission:created', {
          permission: {
            id: permissionId,
            sessionId,
            action,
            prompt,
            status: 'pending',
            requestedAt: new Date(),
          },
        });

        if (callback) {
          callback({ success: true });
        }

        fastify.log.info(`Permission notification sent for ${permissionId}`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in permission:notify handler');
        socket.emit('permission:error', {
          error: 'Failed to notify permission',
        });
        if (callback) callback({ success: false, error: 'Failed to notify' });
      }
    });

    // Permission request handler (creates permission in database)
    socket.on('permission:request', async (payload: PermissionRequestPayload, callback) => {
      try {
        const { sessionId, action, prompt, timeout = 30000 } = payload;
        const deviceId = (socket as any).deviceId;
        const userId = (socket as any).userId;

        if (!deviceId || !userId) {
          socket.emit('permission:error', {
            error: 'Device not authenticated',
          });
          if (callback) callback({ success: false, error: 'Not authenticated' });
          return;
        }

        if (!sessionId || !action || !prompt) {
          socket.emit('permission:error', {
            error: 'sessionId, action, and prompt are required',
          });
          if (callback) callback({ success: false, error: 'Missing required fields' });
          return;
        }

        // Verify session exists
        const session = await prisma.session.findUnique({
          where: { id: sessionId },
        });

        if (!session) {
          socket.emit('permission:error', {
            error: 'Session not found',
          });
          if (callback) callback({ success: false, error: 'Session not found' });
          return;
        }

        // Create permission in database
        const permission = await prisma.permission.create({
          data: {
            sessionId,
            action,
            prompt,
            timeout,
            status: 'pending',
          },
        });

        // Emit permission:created event back to requester
        socket.emit('permission:created', {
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

        // Also broadcast to all user's connected clients (web app)
        io.to(`user:${userId}`).emit('permission:created', {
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

        if (callback) {
          callback({
            success: true,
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
        }

        // Start timeout timer
        if (timeout > 0) {
          setTimeout(async () => {
            try {
              const currentPermission = await prisma.permission.findUnique({
                where: { id: permission.id },
              });

              // Only update to timeout if still pending
              if (currentPermission && currentPermission.status === 'pending') {
                await prisma.permission.update({
                  where: { id: permission.id },
                  data: {
                    status: 'timeout',
                    respondedAt: new Date(),
                  },
                });

                // Notify device about timeout
                io.to(`device:${deviceId}`).emit('permission:timeout', {
                  permission: {
                    id: permission.id,
                    sessionId: permission.sessionId,
                  },
                });

                fastify.log.info(`Permission ${permission.id} timed out`);
              }
            } catch (error) {
              fastify.log.error({ error }, 'Error handling permission timeout');
            }
          }, timeout);
        }

        fastify.log.info(`Permission request created: ${permission.id}`);
      } catch (error) {
        fastify.log.error({ error }, 'Error in permission:request handler');
        socket.emit('permission:error', {
          error: 'Failed to create permission request',
        });
        if (callback) callback({ success: false, error: 'Failed to create permission' });
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      const deviceId = (socket as any).deviceId;

      if (deviceId) {
        // Remove from device sockets map
        deviceSockets.delete(deviceId);

        // Update device status to offline
        try {
          await prisma.device.update({
            where: { id: deviceId },
            data: {
              status: 'offline',
              lastSeenAt: new Date(),
            },
          });

          fastify.log.info(`Device ${deviceId} set to offline`);
        } catch (error) {
          fastify.log.error({ error }, 'Error updating device on disconnect');
        }

        fastify.log.info(`Device ${deviceId} disconnected`);
      } else {
        fastify.log.info(`Socket.io client disconnected: ${socket.id}`);
      }
    });
  });

  return { deviceSockets };
}
