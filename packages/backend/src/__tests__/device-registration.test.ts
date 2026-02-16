import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import deviceRoutes from '../routes/devices';

const prisma = new PrismaClient();

describe('Device Registration API', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Create Fastify app instance
    app = Fastify({ logger: false });

    // Register routes
    await app.register(deviceRoutes);

    // Wait for app to be ready
    await app.ready();
  });

  afterAll(async () => {
    // Clean up test database
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    // Clean database before each test
    await prisma.device.deleteMany({});
    await prisma.user.deleteMany({});
  });

  describe('POST /api/devices/register', () => {
    test('registers device automatically with valid data', async () => {
      const payload = {
        authToken: 'test-token-123',
        hostname: 'MacBook-Pro',
        platform: 'macos',
        type: 'desktop',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.device).toHaveProperty('id');
      expect(body.device.hostname).toBe('MacBook-Pro');
      expect(body.device.platform).toBe('macos');
      expect(body.device.type).toBe('desktop');
      expect(body.device.status).toBe('online');
      expect(body.device.authToken).toBe('test-token-123');
    });

    test('associates device with user automatically', async () => {
      const payload = {
        authToken: 'user-token-456',
        hostname: 'Device-1',
        platform: 'linux',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);

      // Verify user was created
      const user = await prisma.user.findUnique({
        where: { authToken: 'user-token-456' },
      });
      expect(user).toBeTruthy();
      expect(body.device.userId).toBe(user!.id);
    });

    test('rejects invalid platform', async () => {
      const payload = {
        authToken: 'test-token',
        hostname: 'test',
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
      expect(body.details).toBeDefined();
      expect(body.message).toContain('platform');
    });

    test('rejects missing authToken', async () => {
      const payload = {
        hostname: 'test-device',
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
    });

    test('rejects missing hostname', async () => {
      const payload = {
        authToken: 'test-token',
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
    });

    test('updates existing device status on reconnection', async () => {
      const payload = {
        authToken: 'reconnect-token',
        hostname: 'Reconnect-Device',
        platform: 'macos',
      };

      // First registration
      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });
      expect(firstResponse.statusCode).toBe(200);
      const firstBody = JSON.parse(firstResponse.body);
      const deviceId = firstBody.device.id;

      // Mark device as offline manually
      await prisma.device.update({
        where: { id: deviceId },
        data: { status: 'offline' },
      });

      // Second registration (reconnection)
      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(secondResponse.statusCode).toBe(200);
      const secondBody = JSON.parse(secondResponse.body);
      expect(secondBody.device.id).toBe(deviceId); // Same device ID
      expect(secondBody.device.status).toBe('online'); // Status updated to online
    });

    test('defaults type to desktop if not provided', async () => {
      const payload = {
        authToken: 'test-token',
        hostname: 'test-device',
        platform: 'linux',
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.device.type).toBe('desktop');
    });

    test('creates multiple devices for same user with different hostnames', async () => {
      const authToken = 'multi-device-token';

      // Register first device
      const device1 = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload: {
          authToken,
          hostname: 'Device-1',
          platform: 'macos',
        },
      });

      // Register second device
      const device2 = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload: {
          authToken,
          hostname: 'Device-2',
          platform: 'linux',
        },
      });

      expect(device1.statusCode).toBe(200);
      expect(device2.statusCode).toBe(200);

      const body1 = JSON.parse(device1.body);
      const body2 = JSON.parse(device2.body);

      expect(body1.device.id).not.toBe(body2.device.id);
      expect(body1.device.userId).toBe(body2.device.userId);
    });

    test('updates lastSeenAt timestamp on each registration', async () => {
      const payload = {
        authToken: 'timestamp-token',
        hostname: 'timestamp-device',
        platform: 'windows',
      };

      // First registration
      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });
      const firstBody = JSON.parse(firstResponse.body);
      const firstTimestamp = new Date(firstBody.device.lastSeenAt);

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Second registration
      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/devices/register',
        payload,
      });
      const secondBody = JSON.parse(secondResponse.body);
      const secondTimestamp = new Date(secondBody.device.lastSeenAt);

      expect(secondTimestamp.getTime()).toBeGreaterThan(firstTimestamp.getTime());
    });
  });
});
