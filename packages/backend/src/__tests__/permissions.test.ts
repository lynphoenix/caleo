import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import { permissionRoutes } from '../routes/permissions';
import deviceRoutes from '../routes/devices';
import sessionsRoutes from '../routes/sessions';

const prisma = new PrismaClient();

describe('Permissions API', () => {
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
    await app.register(permissionRoutes);

    // Wait for app to be ready
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test database
    await prisma.permission.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.permission.deleteMany({});
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@example.com`,
        authToken: 'test-token-permissions',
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

  describe('POST /api/permissions', () => {
    test('creates permission request with valid data', async () => {
      const payload = {
        sessionId: testSessionId,
        action: 'git_commit',
        prompt: 'Proceed with git commit? (y/n)',
        timeout: 30000,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permission).toHaveProperty('id');
      expect(body.permission.sessionId).toBe(testSessionId);
      expect(body.permission.action).toBe('git_commit');
      expect(body.permission.prompt).toBe('Proceed with git commit? (y/n)');
      expect(body.permission.status).toBe('pending');
      expect(body.permission.timeout).toBe(30000);
      expect(body.permission.requestedAt).toBeTruthy();
    });

    test('creates permission with default timeout', async () => {
      const payload = {
        sessionId: testSessionId,
        action: 'file_delete',
        prompt: 'Delete file?',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permission.timeout).toBe(30000); // Default
    });

    test('returns 404 for non-existent session', async () => {
      const payload = {
        sessionId: '00000000-0000-0000-0000-000000000000', // Valid UUID format
        action: 'git_commit',
        prompt: 'Test prompt',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Session not found');
    });

    test('validates sessionId is UUID', async () => {
      const payload = {
        sessionId: 'invalid-uuid',
        action: 'git_commit',
        prompt: 'Test prompt',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
      expect(body.details).toBeTruthy();
    });

    test('validates action is not empty', async () => {
      const payload = {
        sessionId: testSessionId,
        action: '',
        prompt: 'Test prompt',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates prompt is not empty', async () => {
      const payload = {
        sessionId: testSessionId,
        action: 'git_commit',
        prompt: '',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates timeout is positive integer', async () => {
      const payload = {
        sessionId: testSessionId,
        action: 'git_commit',
        prompt: 'Test prompt',
        timeout: -5000,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });
  });

  describe('POST /api/permissions/:id/respond', () => {
    let testPermissionId: string;

    beforeEach(async () => {
      const permission = await prisma.permission.create({
        data: {
          sessionId: testSessionId,
          action: 'git_commit',
          prompt: 'Proceed with commit?',
          status: 'pending',
          timeout: 30000,
        },
      });
      testPermissionId = permission.id;
    });

    test('approves permission successfully', async () => {
      const payload = {
        approved: true,
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permission.id).toBe(testPermissionId);
      expect(body.permission.status).toBe('approved');
      expect(body.permission.approved).toBe(true);
      expect(body.permission.respondedAt).toBeTruthy();
    });

    test('rejects permission successfully', async () => {
      const payload = {
        approved: false,
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permission.status).toBe('rejected');
      expect(body.permission.approved).toBe(false);
      expect(body.permission.respondedAt).toBeTruthy();
    });

    test('returns 404 for non-existent permission', async () => {
      const payload = {
        approved: true,
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/permissions/non-existent-id/respond',
        payload,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Permission not found');
    });

    test('prevents responding to already approved permission', async () => {
      // First approval
      await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload: { approved: true },
      });

      // Second approval attempt
      const response = await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload: { approved: true },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('already approved');
    });

    test('prevents responding to already rejected permission', async () => {
      // First rejection
      await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload: { approved: false },
      });

      // Second response attempt
      const response = await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload: { approved: true },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('already rejected');
    });

    test('validates approved is boolean', async () => {
      const payload = {
        approved: 'yes' as any,
      };

      const response = await app.inject({
        method: 'POST',
        url: `/api/permissions/${testPermissionId}/respond`,
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });
  });

  describe('GET /api/permissions', () => {
    beforeEach(async () => {
      // Create multiple permissions with different statuses
      await prisma.permission.createMany({
        data: [
          {
            sessionId: testSessionId,
            action: 'git_commit',
            prompt: 'Commit 1?',
            status: 'pending',
            timeout: 30000,
            requestedAt: new Date('2026-02-17T10:00:00Z'),
          },
          {
            sessionId: testSessionId,
            action: 'file_delete',
            prompt: 'Delete file?',
            status: 'approved',
            approved: true,
            timeout: 30000,
            requestedAt: new Date('2026-02-17T10:01:00Z'),
            respondedAt: new Date('2026-02-17T10:01:30Z'),
          },
          {
            sessionId: testSessionId,
            action: 'git_push',
            prompt: 'Push to remote?',
            status: 'rejected',
            approved: false,
            timeout: 30000,
            requestedAt: new Date('2026-02-17T10:02:00Z'),
            respondedAt: new Date('2026-02-17T10:02:15Z'),
          },
        ],
      });
    });

    test('lists all permissions', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permissions).toHaveLength(3);
      expect(body.total).toBe(3);
      expect(body.limit).toBe(50);
      expect(body.offset).toBe(0);
    });

    test('filters by status', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?status=pending',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permissions).toHaveLength(1);
      expect(body.total).toBe(1);
      expect(body.permissions[0].status).toBe('pending');
    });

    test('filters by sessionId', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/permissions?sessionId=${testSessionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permissions).toHaveLength(3);
      expect(body.permissions.every((p: any) => p.sessionId === testSessionId)).toBe(true);
    });

    test('supports pagination with limit and offset', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?limit=2&offset=1',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permissions).toHaveLength(2);
      expect(body.total).toBe(3);
      expect(body.limit).toBe(2);
      expect(body.offset).toBe(1);
    });

    test('returns empty array when no permissions match', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?status=timeout',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permissions).toHaveLength(0);
      expect(body.total).toBe(0);
    });

    test('validates status enum', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?status=invalid-status',
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates limit is positive', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?limit=-10',
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('validates limit max is 1000', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions?limit=2000',
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });
  });

  describe('GET /api/permissions/:id', () => {
    let testPermissionId: string;

    beforeEach(async () => {
      const permission = await prisma.permission.create({
        data: {
          sessionId: testSessionId,
          action: 'git_commit',
          prompt: 'Test permission',
          status: 'pending',
          timeout: 30000,
        },
      });
      testPermissionId = permission.id;
    });

    test('gets permission by id with session and device', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/permissions/${testPermissionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.permission.id).toBe(testPermissionId);
      expect(body.permission.action).toBe('git_commit');
      expect(body.permission.session).toBeTruthy();
      expect(body.permission.session.device).toBeTruthy();
      expect(body.permission.session.device.id).toBe(testDeviceId);
    });

    test('returns 404 for non-existent permission', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/permissions/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Permission not found');
    });
  });

  describe('DELETE /api/permissions/:id', () => {
    let testPermissionId: string;

    beforeEach(async () => {
      const permission = await prisma.permission.create({
        data: {
          sessionId: testSessionId,
          action: 'git_commit',
          prompt: 'Test permission',
          status: 'pending',
          timeout: 30000,
        },
      });
      testPermissionId = permission.id;
    });

    test('deletes permission successfully', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/permissions/${testPermissionId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toBe('Permission deleted successfully');

      // Verify permission is actually deleted
      const deleted = await prisma.permission.findUnique({
        where: { id: testPermissionId },
      });
      expect(deleted).toBeNull();
    });

    test('returns 404 for non-existent permission', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/permissions/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Permission not found');
    });

    test('cannot delete same permission twice', async () => {
      // First deletion
      await app.inject({
        method: 'DELETE',
        url: `/api/permissions/${testPermissionId}`,
      });

      // Second deletion should fail
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/permissions/${testPermissionId}`,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Permission not found');
    });
  });
});
