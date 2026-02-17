import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import { messagesRoutes } from '../routes/messages';
import deviceRoutes from '../routes/devices';
import sessionsRoutes from '../routes/sessions';

const prisma = new PrismaClient();

describe('Messages API', () => {
  let app: FastifyInstance;
  let testDeviceId: string;
  let testSessionId: string;
  let testUserId: string;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(deviceRoutes);
    await app.register(sessionsRoutes);
    await app.register(messagesRoutes);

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

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@example.com`,
        authToken: 'test-token-messages',
      },
    });
    testUserId = user.id;

    // Create test device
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

    // Create test session
    const session = await prisma.session.create({
      data: {
        deviceId: testDeviceId,
        title: 'Test Session',
        workingDirectory: '/test',
        status: 'active',
      },
    });
    testSessionId = session.id;
  });

  describe('POST /api/sessions/:sessionId/messages', () => {
    test('creates message with valid data', async () => {
      const payload = {
        role: 'user',
        content: 'Test message',
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/sessions/${testSessionId}/messages`,
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toHaveProperty('id');
      expect(body.message.role).toBe('user');
      expect(body.message.content).toBe('Test message');
      expect(body.message.sessionId).toBe(testSessionId);
      expect(body.message.timestamp).toBeTruthy();
    });

    test('creates message with custom timestamp', async () => {
      const timestamp = '2026-02-17T12:00:00.000Z';
      const payload = {
        role: 'assistant',
        content: 'Response message',
        timestamp,
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/sessions/${testSessionId}/messages`,
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(new Date(body.message.timestamp).toISOString()).toBe(timestamp);
    });

    test('returns 404 for non-existent session', async () => {
      const payload = {
        role: 'user',
        content: 'Test message',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/sessions/non-existent-id/messages',
        payload,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('does not exist');
    });

    test('validates role enum', async () => {
      const payload = {
        role: 'invalid-role',
        content: 'Test message',
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/sessions/${testSessionId}/messages`,
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
      expect(body.details).toBeTruthy();
    });

    test('validates content is not empty', async () => {
      const payload = {
        role: 'user',
        content: '',
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/sessions/${testSessionId}/messages`,
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('creates system message', async () => {
      const payload = {
        role: 'system',
        content: 'System notification',
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/sessions/${testSessionId}/messages`,
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message.role).toBe('system');
    });
  });

  describe('GET /api/sessions/:sessionId/messages', () => {
    beforeEach(async () => {
      // Create test messages
      await prisma.message.createMany({
        data: [
          {
            sessionId: testSessionId,
            role: 'user',
            content: 'First message',
            timestamp: new Date('2026-02-17T10:00:00Z'),
          },
          {
            sessionId: testSessionId,
            role: 'assistant',
            content: 'Second message',
            timestamp: new Date('2026-02-17T10:01:00Z'),
          },
          {
            sessionId: testSessionId,
            role: 'user',
            content: 'Third message',
            timestamp: new Date('2026-02-17T10:02:00Z'),
          },
        ],
      });
    });

    test('lists all messages for session', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.messages).toHaveLength(3);
      expect(body.total).toBe(3);
      expect(body.limit).toBe(50); // Default limit
      expect(body.offset).toBe(0); // Default offset

      // Check messages are ordered by timestamp ascending
      expect(body.messages[0].content).toBe('First message');
      expect(body.messages[1].content).toBe('Second message');
      expect(body.messages[2].content).toBe('Third message');
    });

    test('supports pagination with limit and offset', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages?limit=2&offset=1`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.messages).toHaveLength(2);
      expect(body.total).toBe(3);
      expect(body.limit).toBe(2);
      expect(body.offset).toBe(1);
      expect(body.messages[0].content).toBe('Second message');
    });

    test('filters by role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages?role=user`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.messages).toHaveLength(2);
      expect(body.total).toBe(2);
      expect(body.messages.every((m: any) => m.role === 'user')).toBe(true);
    });

    test('returns 404 for non-existent session', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/sessions/non-existent-id/messages',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('does not exist');
    });

    test('returns empty array for session with no messages', async () => {
      // Create new session without messages
      const newSession = await prisma.session.create({
        data: {
          deviceId: testDeviceId,
          title: 'Empty Session',
          workingDirectory: '/test2',
          status: 'active',
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${newSession.id}/messages`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.messages).toHaveLength(0);
      expect(body.total).toBe(0);
    });

    test('validates limit is positive integer', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages?limit=-5`,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates limit max is 1000', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages?limit=2000`,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates offset is non-negative', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/sessions/${testSessionId}/messages?offset=-5`,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });
  });

  describe('GET /api/messages/:id', () => {
    let testMessageId: string;

    beforeEach(async () => {
      const message = await prisma.message.create({
        data: {
          sessionId: testSessionId,
          role: 'user',
          content: 'Test message for GET',
          timestamp: new Date(),
        },
      });
      testMessageId = message.id;
    });

    test('gets message by id with session and device', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/messages/${testMessageId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message.id).toBe(testMessageId);
      expect(body.message.content).toBe('Test message for GET');
      expect(body.message.session).toBeTruthy();
      expect(body.message.session.device).toBeTruthy();
      expect(body.message.session.device.id).toBe(testDeviceId);
    });

    test('returns 404 for non-existent message', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/messages/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Message not found');
    });
  });

  describe('DELETE /api/messages/:id', () => {
    let testMessageId: string;

    beforeEach(async () => {
      const message = await prisma.message.create({
        data: {
          sessionId: testSessionId,
          role: 'user',
          content: 'Test message for DELETE',
          timestamp: new Date(),
        },
      });
      testMessageId = message.id;
    });

    test('deletes message successfully', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/messages/${testMessageId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Message deleted successfully');

      // Verify message is actually deleted
      const deleted = await prisma.message.findUnique({
        where: { id: testMessageId },
      });
      expect(deleted).toBeNull();
    });

    test('returns 404 for non-existent message', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/messages/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Message not found');
    });

    test('cannot delete same message twice', async () => {
      // First deletion
      await app.inject({
        method: 'DELETE',
        url: `/api/messages/${testMessageId}`,
      });

      // Second deletion should fail
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/messages/${testMessageId}`,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Message not found');
    });
  });
});
