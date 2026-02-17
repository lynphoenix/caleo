import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import deviceRoutes from '../routes/devices';
import { generateToken } from '../auth/jwt';
import authRoutes from '../routes/auth';

const prisma = new PrismaClient();

describe('Devices API', () => {
  let app: FastifyInstance;
  let testUserId: string;
  let testAuthToken: string;
  let testDeviceId: string;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(authRoutes);
    await app.register(deviceRoutes);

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

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'device-test@example.com',
        name: 'Device Test User',
        authToken: 'device-auth-token-123',
      },
    });
    testUserId = user.id;
    testAuthToken = generateToken(user.id, user.email!);
  });

  describe('POST /api/devices/register', () => {
    test('registers new device successfully', async () => {
      const payload = {
        authToken: 'device-auth-token-123',
        hostname: 'Test-MacBook-Pro',
        platform: 'macos',
        type: 'laptop',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.device).toBeDefined();
      expect(body.device.hostname).toBe('Test-MacBook-Pro');
      expect(body.device.platform).toBe('macos');
      expect(body.device.type).toBe('laptop');
      expect(body.device.status).toBe('online');
      expect(body.device.authToken).toBe('device-auth-token-123');
    });

    test('creates new user for unknown authToken', async () => {
      const payload = {
        authToken: 'new-auth-token-456',
        hostname: 'New-Device',
        platform: 'linux',
        type: 'server',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);

      // Verify user was created
      const user = await prisma.user.findUnique({
        where: { authToken: 'new-auth-token-456' },
      });
      expect(user).toBeDefined();
      expect(user!.authToken).toBe('new-auth-token-456');
    });

    test('updates existing device when re-registering', async () => {
      // First registration
      const payload = {
        authToken: 'device-auth-token-123',
        hostname: 'Test-Device',
        platform: 'macos',
        type: 'desktop',
      };

      const response1 = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });
      const body1 = JSON.parse(response1.body);
      const deviceId = body1.device.id;

      // Second registration (same device)
      const response2 = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload: {
          ...payload,
          platform: 'linux', // Changed platform
          type: 'server', // Changed type
        },
      });

      expect(response2.statusCode).toBe(200);
      const body2 = JSON.parse(response2.body);
      expect(body2.device.id).toBe(deviceId); // Same device ID
      expect(body2.device.platform).toBe('linux'); // Updated
      expect(body2.device.type).toBe('server'); // Updated
      expect(body2.device.status).toBe('online');
    });

    test('rejects registration with missing authToken', async () => {
      const payload = {
        hostname: 'Test-Device',
        platform: 'macos',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
    });

    test('rejects registration with invalid platform', async () => {
      const payload = {
        authToken: 'device-auth-token-123',
        hostname: 'Test-Device',
        platform: 'invalid-platform',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
      expect(body.message).toContain('platform must be one of');
    });

    test('defaults type to desktop when not provided', async () => {
      const payload = {
        authToken: 'device-auth-token-123',
        hostname: 'Test-Device',
        platform: 'windows',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.device.type).toBe('desktop'); // Default value
    });
  });

  describe('GET /api/devices', () => {
    beforeEach(async () => {
      // Create test devices
      testDeviceId = (
        await prisma.device.create({
          data: {
            hostname: 'Device-1',
            platform: 'macos',
            type: 'laptop',
            status: 'online',
            userId: testUserId,
          },
        })
      ).id;

      await prisma.device.create({
        data: {
          hostname: 'Device-2',
          platform: 'linux',
          type: 'server',
          status: 'offline',
          userId: testUserId,
        },
      });
    });

    test('lists all devices without authToken filter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/devices',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.devices).toBeDefined();
      expect(body.devices.length).toBeGreaterThanOrEqual(2);
    });

    test('lists devices filtered by authToken', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/devices?authToken=device-auth-token-123',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.devices).toBeDefined();
      expect(body.devices.length).toBe(2);
      expect(body.devices.every((d: any) => d.userId === testUserId)).toBe(true);
    });

    test('returns 404 for unknown authToken', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/devices?authToken=unknown-token',
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('User not found');
      expect(body.devices).toEqual([]);
    });

    test('orders devices by lastSeenAt descending', async () => {
      // Update one device to have a newer lastSeenAt
      await prisma.device.update({
        where: { id: testDeviceId },
        data: { lastSeenAt: new Date(Date.now() + 1000) },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/devices?authToken=device-auth-token-123',
      });

      const body = JSON.parse(response.body);
      expect(body.devices[0].id).toBe(testDeviceId); // Most recent first
    });
  });

  describe('GET /api/devices/:id', () => {
    beforeEach(async () => {
      testDeviceId = (
        await prisma.device.create({
          data: {
            hostname: 'Test-Device',
            platform: 'macos',
            type: 'laptop',
            status: 'online',
            userId: testUserId,
          },
        })
      ).id;
    });

    test('retrieves device by ID successfully', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/devices/${testDeviceId}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.device).toBeDefined();
      expect(body.device.id).toBe(testDeviceId);
      expect(body.device.hostname).toBe('Test-Device');
      expect(body.device.user).toBeDefined();
      expect(body.device.user.id).toBe(testUserId);
    });

    test('returns 404 for non-existent device', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await app.inject({
        method: 'GET',
        url: `/api/devices/${fakeId}`,
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Device not found');
    });

    test('includes user information in response', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/devices/${testDeviceId}`,
      });

      const body = JSON.parse(response.body);
      expect(body.device.user).toBeDefined();
      expect(body.device.user.id).toBe(testUserId);
      expect(body.device.user.email).toBe('device-test@example.com');
      expect(body.device.user.name).toBe('Device Test User');
      expect(body.device.user.authToken).toBe('device-auth-token-123');
    });
  });

  describe('PATCH /api/devices/:id', () => {
    beforeEach(async () => {
      testDeviceId = (
        await prisma.device.create({
          data: {
            hostname: 'Test-Device',
            platform: 'macos',
            type: 'laptop',
            status: 'online',
            userId: testUserId,
          },
        })
      ).id;
    });

    test('updates device status successfully', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/devices/${testDeviceId}`,
        headers: {
          authorization: `Bearer ${testAuthToken}`,
        },
        payload: {
          status: 'offline',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.device.status).toBe('offline');
    });

    test('updates lastSeenAt when patching', async () => {
      const oldDevice = await prisma.device.findUnique({
        where: { id: testDeviceId },
      });
      const oldLastSeenAt = oldDevice!.lastSeenAt;

      // Wait a bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/devices/${testDeviceId}`,
        headers: {
          authorization: `Bearer ${testAuthToken}`,
        },
        payload: {
          status: 'online',
        },
      });

      const body = JSON.parse(response.body);
      expect(new Date(body.device.lastSeenAt).getTime()).toBeGreaterThan(oldLastSeenAt.getTime());
    });

    test('rejects invalid status value', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/devices/${testDeviceId}`,
        headers: {
          authorization: `Bearer ${testAuthToken}`,
        },
        payload: {
          status: 'invalid-status',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Validation error');
      expect(body.message).toContain('status must be one of');
    });

    test('requires authentication', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/devices/${testDeviceId}`,
        payload: {
          status: 'offline',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    test('requires device ownership', async () => {
      // Create another user and device
      const otherUser = await prisma.user.create({
        data: {
          email: 'other@example.com',
          name: 'Other User',
          authToken: 'other-token',
        },
      });
      const otherUserToken = generateToken(otherUser.id, otherUser.email!);

      const response = await app.inject({
        method: 'PATCH',
        url: `/api/devices/${testDeviceId}`,
        headers: {
          authorization: `Bearer ${otherUserToken}`,
        },
        payload: {
          status: 'offline',
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });
});
