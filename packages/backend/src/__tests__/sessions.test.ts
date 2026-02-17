import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import sessionRoutes from '../routes/sessions';
import { generateToken } from '../auth/jwt';

const prisma = new PrismaClient();

describe('Sessions API', () => {
  let app: FastifyInstance;
  let testDeviceId: string;
  let testUserId: string;
  let testAuthToken: string;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(sessionRoutes);

    // Wait for app to be ready
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test database
    await prisma.message.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.message.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});

    // Create test user and device
    const user = await prisma.user.create({
      data: {
        email: 'session-test@example.com',
        name: 'Session Test User',
        authToken: 'session-auth-token-123',
      },
    });
    testUserId = user.id;

    const device = await prisma.device.create({
      data: {
        hostname: 'Test-Device',
        platform: 'macos',
        type: 'desktop',
        status: 'online',
        userId: user.id,
      },
    });
    testDeviceId = device.id;
    testAuthToken = generateToken(user.id, user.email!);
  });

  describe('POST /api/sessions', () => {
    test('creates session successfully', async () => {
      const payload = {
        deviceId: testDeviceId,
        title: 'Test Session',
        workingDirectory: '/Users/test/project',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session).toHaveProperty('id');
      expect(body.session.deviceId).toBe(testDeviceId);
      expect(body.session.title).toBe('Test Session');
      expect(body.session.workingDirectory).toBe('/Users/test/project');
      expect(body.session.status).toBe('active');
      expect(body.session).toHaveProperty('startedAt');
    });

    test('creates session with default title', async () => {
      const payload = {
        deviceId: testDeviceId,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.title).toContain('Session');
    });

    test('returns 404 for non-existent device', async () => {
      const payload = {
        deviceId: '00000000-0000-0000-0000-000000000000',
        title: 'Test Session',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Device not found');
    });

    test('returns 400 for invalid device ID format', async () => {
      const payload = {
        deviceId: 'invalid-uuid',
        title: 'Test Session',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('creates session without optional fields', async () => {
      const payload = {
        deviceId: testDeviceId,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.status).toBe('active');
    });
  });

  describe('GET /api/sessions', () => {
    beforeEach(async () => {
      // Create multiple test sessions
      await prisma.session.createMany({
        data: [
          {
            deviceId: testDeviceId,
            title: 'Session 1',
            status: 'active',
            startedAt: new Date(),
          },
          {
            deviceId: testDeviceId,
            title: 'Session 2',
            status: 'paused',
            startedAt: new Date(),
          },
          {
            deviceId: testDeviceId,
            title: 'Session 3',
            status: 'stopped',
            startedAt: new Date(),
            endedAt: new Date(),
          },
        ],
      });
    });

    test('lists all sessions', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.sessions).toHaveLength(3);
      expect(body.total).toBe(3);
      expect(body.limit).toBe(50);
      expect(body.offset).toBe(0);
    });

    test('filters sessions by device ID', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions?deviceId=${testDeviceId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.sessions).toHaveLength(3);
      expect(body.sessions.every((s: any) => s.deviceId === testDeviceId)).toBe(true);
    });

    test('filters sessions by status', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions?status=active',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.sessions).toHaveLength(1);
      expect(body.sessions[0].status).toBe('active');
    });

    test('supports pagination with limit and offset', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions?limit=2&offset=1',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.sessions).toHaveLength(2);
      expect(body.limit).toBe(2);
      expect(body.offset).toBe(1);
    });

    test('includes device information in response', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.sessions[0].device).toBeDefined();
      expect(body.sessions[0].device.hostname).toBe('Test-Device');
      expect(body.sessions[0].device.platform).toBe('macos');
    });

    test('orders sessions by creation date descending', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      const dates = body.sessions.map((s: any) => new Date(s.createdAt).getTime());
      const sortedDates = [...dates].sort((a, b) => b - a);
      expect(dates).toEqual(sortedDates);
    });
  });

  describe('GET /api/sessions/:id', () => {
    let testSessionId: string;

    beforeEach(async () => {
      const session = await prisma.session.create({
        data: {
          deviceId: testDeviceId,
          title: 'Test Session',
          status: 'active',
          startedAt: new Date(),
        },
      });
      testSessionId = session.id;
    });

    test('gets session by ID successfully', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.id).toBe(testSessionId);
      expect(body.session.title).toBe('Test Session');
    });

    test('includes device information', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.session.device).toBeDefined();
      expect(body.session.device.hostname).toBe('Test-Device');
    });

    test('returns 404 for non-existent session', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions/00000000-0000-0000-0000-000000000000',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Session not found');
    });
  });

  describe('PATCH /api/sessions/:id', () => {
    let testSessionId: string;

    beforeEach(async () => {
      const session = await prisma.session.create({
        data: {
          deviceId: testDeviceId,
          title: 'Test Session',
          status: 'active',
          startedAt: new Date(),
        },
      });
      testSessionId = session.id;
    });

    test('updates session status successfully', async () => {
      const payload = {
        status: 'paused',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/sessions/${testSessionId}`,
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.status).toBe('paused');
    });

    test('updates session title successfully', async () => {
      const payload = {
        title: 'Updated Title',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/sessions/${testSessionId}`,
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.title).toBe('Updated Title');
    });

    test('sets endedAt when status changes to stopped', async () => {
      const payload = {
        status: 'stopped',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/sessions/${testSessionId}`,
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.session.status).toBe('stopped');
      expect(body.session.endedAt).toBeTruthy();
    });

    test('returns 401 without authentication', async () => {
      const payload = {
        status: 'paused',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/sessions/${testSessionId}`,
        payload,
      });

      expect(response.statusCode).toBe(401);
    });

    test('returns 403/404 for non-existent session', async () => {
      const payload = {
        status: 'paused',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: '/api/sessions/00000000-0000-0000-0000-000000000000',
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
        payload,
      });

      // Authorization middleware may return 403 before session lookup
      expect([403, 404]).toContain(response.statusCode);
    });

    test('returns 400 for invalid status', async () => {
      const payload = {
        status: 'invalid-status',
      };

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/sessions/${testSessionId}`,
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });
  });

  describe('DELETE /api/sessions/:id', () => {
    let testSessionId: string;

    beforeEach(async () => {
      const session = await prisma.session.create({
        data: {
          deviceId: testDeviceId,
          title: 'Test Session',
          status: 'active',
          startedAt: new Date(),
        },
      });
      testSessionId = session.id;
    });

    test('deletes session successfully', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/sessions/${testSessionId}`,
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Session deleted successfully');

      // Verify session is deleted
      const deletedSession = await prisma.session.findUnique({
        where: { id: testSessionId },
      });
      expect(deletedSession).toBeNull();
    });

    test('returns 401 without authentication', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/sessions/${testSessionId}`,
      });

      expect(response.statusCode).toBe(401);
    });

    test('returns 403/404 for non-existent session', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/sessions/00000000-0000-0000-0000-000000000000',
        headers: {
          Authorization: `Bearer ${testAuthToken}`,
        },
      });

      // Authorization middleware may return 403 before session lookup
      expect([403, 404]).toContain(response.statusCode);
    });
  });
});
