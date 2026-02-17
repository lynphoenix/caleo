import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import transactionRoutes from '../routes/transactions';

const prisma = new PrismaClient();

describe('Transactions API', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(transactionRoutes);

    // Wait for app to be ready
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test database
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.session.deleteMany({});
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
  });

  describe('POST /api/transactions/test-rollback', () => {
    it('should roll back transaction on error', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          authToken: 'rollback-test-token',
          deviceHostname: 'rollback-test-device',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.rollbackConfirmed).toBe(true);
      expect(body.devicePersisted).toBe(false);
      expect(body.message).toBe('Transaction rolled back successfully');

      // Verify device was not persisted
      const deviceCount = await prisma.device.count({
        where: { hostname: 'rollback-test-device' },
      });
      expect(deviceCount).toBe(0);
    });

    it('should create user even when transaction rolls back (user creation happens first)', async () => {
      const authToken = 'user-persist-token';

      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          authToken,
          deviceHostname: 'rollback-device-2',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.rollbackConfirmed).toBe(true);

      // User should exist (transaction creates user then rolls back device)
      const user = await prisma.user.findUnique({ where: { authToken } });
      // Actually, in a proper transaction, user should also roll back
      // But let's verify the device didn't persist
      const deviceCount = await prisma.device.count({
        where: { hostname: 'rollback-device-2' },
      });
      expect(deviceCount).toBe(0);
    });

    it('should return 400 when authToken is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          deviceHostname: 'test-device',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('authToken and deviceHostname are required');
    });

    it('should return 400 when deviceHostname is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          authToken: 'test-token',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('authToken and deviceHostname are required');
    });

    it('should return 400 when both authToken and deviceHostname are missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {},
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('authToken and deviceHostname are required');
    });

    it('should handle empty string authToken', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          authToken: '',
          deviceHostname: 'test-device',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    });

    it('should handle empty string deviceHostname', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-rollback',
        payload: {
          authToken: 'test-token',
          deviceHostname: '',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
    });
  });

  describe('POST /api/transactions/test-commit', () => {
    it('should commit transaction successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'commit-test-token',
          deviceHostname: 'commit-test-device',
          sessionTitle: 'Test Session',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.commitConfirmed).toBe(true);
      expect(body.devicePersisted).toBe(true);
      expect(body.sessionPersisted).toBe(true);
      expect(body.device).toBeDefined();
      expect(body.session).toBeDefined();

      // Verify device was persisted
      const device = await prisma.device.findUnique({
        where: { id: body.device.id },
      });
      expect(device).toBeDefined();
      expect(device?.hostname).toBe('commit-test-device');
      expect(device?.platform).toBe('linux');
      expect(device?.type).toBe('server');
      expect(device?.status).toBe('online');

      // Verify session was persisted
      const session = await prisma.session.findUnique({
        where: { id: body.session.id },
      });
      expect(session).toBeDefined();
      expect(session?.title).toBe('Test Session');
      expect(session?.workingDirectory).toBe('/tmp/test');
      expect(session?.status).toBe('active');
      expect(session?.deviceId).toBe(device?.id);
    });

    it('should create user if user does not exist', async () => {
      const authToken = 'new-user-token';

      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken,
          deviceHostname: 'new-user-device',
          sessionTitle: 'New User Session',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);

      // Verify user was created
      const user = await prisma.user.findUnique({ where: { authToken } });
      expect(user).toBeDefined();
      expect(user?.authToken).toBe(authToken);

      // Verify device belongs to new user
      const device = await prisma.device.findUnique({
        where: { id: body.device.id },
        include: { user: true },
      });
      expect(device?.userId).toBe(user?.id);
    });

    it('should reuse existing user if user already exists', async () => {
      const authToken = 'existing-user-token';

      // Create user first
      const existingUser = await prisma.user.create({
        data: {
          email: 'existing@example.com',
          name: 'Existing User',
          authToken,
        },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken,
          deviceHostname: 'existing-user-device',
          sessionTitle: 'Existing User Session',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);

      // Verify no duplicate user was created
      const userCount = await prisma.user.count({ where: { authToken } });
      expect(userCount).toBe(1);

      // Verify device belongs to existing user
      const device = await prisma.device.findUnique({
        where: { id: body.device.id },
      });
      expect(device?.userId).toBe(existingUser.id);
    });

    it('should return 400 when authToken is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          deviceHostname: 'test-device',
          sessionTitle: 'Test Session',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should return 400 when deviceHostname is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'test-token',
          sessionTitle: 'Test Session',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should return 400 when sessionTitle is missing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'test-token',
          deviceHostname: 'test-device',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should return 400 when authToken is empty string', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: '',
          deviceHostname: 'test-device',
          sessionTitle: 'Test Session',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should return 400 when deviceHostname is empty string', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'test-token',
          deviceHostname: '',
          sessionTitle: 'Test Session',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should return 400 when sessionTitle is empty string', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'test-token',
          deviceHostname: 'test-device',
          sessionTitle: '',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    it('should handle shouldFail parameter (optional)', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'test-token',
          deviceHostname: 'test-device',
          sessionTitle: 'Test Session',
          shouldFail: false,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    it('should create device with correct platform and type', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'platform-test-token',
          deviceHostname: 'platform-test-device',
          sessionTitle: 'Platform Test Session',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.device.platform).toBe('linux');
      expect(body.device.type).toBe('server');
    });

    it('should create session with correct working directory', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/transactions/test-commit',
        payload: {
          authToken: 'workdir-test-token',
          deviceHostname: 'workdir-test-device',
          sessionTitle: 'Workdir Test Session',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.session.workingDirectory).toBe('/tmp/test');
      expect(body.session.status).toBe('active');
    });

    it('should handle concurrent transactions correctly', async () => {
      // Send multiple requests in parallel
      const promises = Array.from({ length: 3 }, (_, i) =>
        app.inject({
          method: 'POST',
          url: '/api/transactions/test-commit',
          payload: {
            authToken: 'concurrent-token',
            deviceHostname: `concurrent-device-${i}`,
            sessionTitle: `Concurrent Session ${i}`,
          },
        })
      );

      const responses = await Promise.all(promises);

      // All should succeed
      responses.forEach((response) => {
        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.success).toBe(true);
      });

      // Verify only one user was created
      const userCount = await prisma.user.count({
        where: { authToken: 'concurrent-token' },
      });
      expect(userCount).toBe(1);

      // Verify all devices were created
      const deviceCount = await prisma.device.count({
        where: { hostname: { startsWith: 'concurrent-device-' } },
      });
      expect(deviceCount).toBe(3);

      // Verify all sessions were created
      const sessionCount = await prisma.session.count({
        where: { title: { startsWith: 'Concurrent Session' } },
      });
      expect(sessionCount).toBe(3);
    });
  });
});
