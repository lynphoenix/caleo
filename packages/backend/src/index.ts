import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import config from './config';
import deviceRoutes from './routes/devices';
import sessionRoutes from './routes/sessions';
import { messagesRoutes } from './routes/messages';
import { permissionRoutes } from './routes/permissions';
import authRoutes from './routes/auth';
import { initializeSocketHandlers } from './socket/handlers';

async function start() {
  const fastify = Fastify({
    logger: {
      level: 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      },
    },
  });

  // Register CORS
  await fastify.register(cors, {
    origin: config.CORS_ORIGIN,
    credentials: true,
  });

  // Initialize Socket.io (before routes so it can be used in routes)
  const io = new SocketIOServer(fastify.server, {
    cors: {
      origin: config.CORS_ORIGIN,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Store io instance in fastify decorator for use in routes
  fastify.decorate('io', io);

  // Health check route
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Register API routes
  await fastify.register(authRoutes);
  await fastify.register(deviceRoutes);
  await fastify.register(sessionRoutes);
  await fastify.register(messagesRoutes);
  await fastify.register(permissionRoutes);

  // API info route
  fastify.get('/api', async () => {
    return {
      name: 'Caleo API',
      version: '1.0.0',
      endpoints: {
        health: '/health',
        auth: '/api/auth',
        devices: '/api/devices',
        sessions: '/api/sessions',
        messages: '/api/messages',
        permissions: '/api/permissions',
      },
    };
  });

  // Start server
  try {
    await fastify.listen({ port: config.PORT, host: '0.0.0.0' });
    fastify.log.info(`🚀 Backend API server listening on http://localhost:${config.PORT}`);

    // Initialize socket handlers (after server starts)
    initializeSocketHandlers(io, fastify);

    fastify.log.info(`🔌 Socket.io server initialized`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
