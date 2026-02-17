import { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import {
  authorizeDeviceOwnership,
  authorizeSessionOwnership,
  authorizeDeviceList,
  authorizeSessionList,
} from '../auth/authorization';
import { generateToken } from '../auth/jwt';

const prisma = new PrismaClient();

describe('Authorization Module', () => {
  let app: FastifyInstance;
  let testUserId: string;
  let otherUserId: string;
  let testDeviceId: string;
  let otherDeviceId: string;
  let testSessionId: string;
  let otherSessionId: string;
  let userToken: string;

  beforeAll(async () => {
    // Create test users
    const user1 = await prisma.user.create({
      data: {
        authToken: 'test-user-token-1',
        email: 'user1@example.com',
      },
    });
    testUserId = user1.id;

    const user2 = await prisma.user.create({
      data: {
        authToken: 'test-user-token-2',
        email: 'user2@example.com',
      },
    });
    otherUserId = user2.id;

    // Create test devices
    const device1 = await prisma.device.create({
      data: {
        hostname: 'test-device-1',
        platform: 'macos',
        userId: testUserId,
      },
    });
    testDeviceId = device1.id;

    const device2 = await prisma.device.create({
      data: {
        hostname: 'test-device-2',
        platform: 'linux',
        userId: otherUserId,
      },
    });
    otherDeviceId = device2.id;

    // Create test sessions
    const session1 = await prisma.session.create({
      data: {
        title: 'Test Session 1',
        deviceId: testDeviceId,
        workingDirectory: '/test/path',
      },
    });
    testSessionId = session1.id;

    const session2 = await prisma.session.create({
      data: {
        title: 'Test Session 2',
        deviceId: otherDeviceId,
        workingDirectory: '/other/path',
      },
    });
    otherSessionId = session2.id;

    userToken = generateToken(testUserId);
  });

  afterAll(async () => {
    // Cleanup
    await prisma.session.deleteMany();
    await prisma.device.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    app = Fastify();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('authorizeDeviceOwnership', () => {
    beforeEach(() => {
      app.get('/devices/:id', { preHandler: authorizeDeviceOwnership }, async (request) => {
        return { success: true, deviceId: (request.params as any).id };
      });
    });

    test('allows access to owned device', async () => {
      // Mock request.user
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: `/devices/${testDeviceId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    test('returns 403 for device owned by another user', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: `/devices/${otherDeviceId}`,
      });

      expect(response.statusCode).toBe(403);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Forbidden');
      expect(body.message).toContain('Insufficient permissions');
    });

    test('returns 401 if user not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/devices/${testDeviceId}`,
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Authentication required');
    });

    test('returns 404 if device does not exist', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/devices/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Not Found');
      expect(body.message).toContain('Device not found');
    });

    test('returns 400 if device ID missing', async () => {
      app.get('/devices-no-id', { preHandler: authorizeDeviceOwnership }, async () => {
        return { success: true };
      });

      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/devices-no-id',
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Bad Request');
      expect(body.message).toContain('Device ID required');
    });
  });

  describe('authorizeSessionOwnership', () => {
    beforeEach(() => {
      app.get('/sessions/:id', { preHandler: authorizeSessionOwnership }, async (request) => {
        return { success: true, sessionId: (request.params as any).id };
      });
    });

    test('allows access to session owned by user device', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: `/sessions/${testSessionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    test('returns 403 for session owned by another user device', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: `/sessions/${otherSessionId}`,
      });

      expect(response.statusCode).toBe(403);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Forbidden');
      expect(body.message).toContain('Insufficient permissions');
    });

    test('returns 401 if user not authenticated', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/sessions/${testSessionId}`,
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Authentication required');
    });

    test('returns 404 if session does not exist', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Not Found');
      expect(body.message).toContain('Session not found');
    });

    test('returns 400 if session ID missing', async () => {
      app.get('/sessions-no-id', { preHandler: authorizeSessionOwnership }, async () => {
        return { success: true };
      });

      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/sessions-no-id',
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Bad Request');
      expect(body.message).toContain('Session ID required');
    });
  });

  describe('authorizeDeviceList', () => {
    beforeEach(() => {
      app.get('/devices', { preHandler: authorizeDeviceList }, async (request) => {
        return { success: true, userId: request.user?.userId };
      });
    });

    test('allows authenticated user to list devices', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/devices',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.userId).toBe(testUserId);
    });

    test('returns 401 for unauthenticated user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/devices',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Authentication required');
    });

    test('continues to route handler after authorization check', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/devices',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });
  });

  describe('authorizeSessionList', () => {
    beforeEach(() => {
      app.get('/sessions', { preHandler: authorizeSessionList }, async (request) => {
        return { success: true, userId: request.user?.userId };
      });
    });

    test('allows authenticated user to list sessions', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/sessions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.userId).toBe(testUserId);
    });

    test('returns 401 for unauthenticated user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/sessions',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Unauthorized');
      expect(body.message).toContain('Authentication required');
    });

    test('continues to route handler after authorization check', async () => {
      app.addHook('preHandler', async (request) => {
        request.user = { userId: testUserId };
      });

      const response = await app.inject({
        method: 'GET',
        url: '/sessions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });
  });
});
