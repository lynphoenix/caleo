import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import config from './config';
import deviceRoutes from './routes/devices';
import sessionRoutes from './routes/sessions';
import { messagesRoutes } from './routes/messages';
import { permissionRoutes } from './routes/permissions';
import authRoutes from './routes/auth';
import transactionRoutes from './routes/transactions';
import { initializeSocketHandlers } from './socket/handlers';
import redisService from './services/redis';
import cacheService from './services/cache';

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
    const redisHealth = await redisService.healthCheck();
    const cacheStatus = await cacheService.getStatus();
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      redis: redisHealth,
      cache: cacheStatus,
    };
  });

  // Register API routes
  await fastify.register(authRoutes);
  await fastify.register(deviceRoutes);
  await fastify.register(sessionRoutes);
  await fastify.register(messagesRoutes);
  await fastify.register(permissionRoutes);
  await fastify.register(transactionRoutes);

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
    // Initialize cache service (with Redis if available)
    await cacheService.initialize();

    await fastify.listen({ port: config.PORT, host: '0.0.0.0' });
    fastify.log.info(`🚀 Backend API server listening on http://localhost:${config.PORT}`);

    // Initialize socket handlers (after server starts)
    initializeSocketHandlers(io, fastify);

    fastify.log.info(`🔌 Socket.io server initialized`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown
  const shutdown = async () => {
    fastify.log.info('🛑 Shutting down gracefully...');
    await redisService.disconnect();
    await fastify.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
