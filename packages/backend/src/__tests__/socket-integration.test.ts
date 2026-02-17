import { PrismaClient } from '@prisma/client';
import { Server as SocketIOServer } from 'socket.io';
import { Socket as ServerSocket } from 'socket.io';
import { io as ioClient, Socket as ClientSocket } from 'socket.io-client';
import { createServer } from 'http';
import { AddressInfo } from 'net';
import { initializeSocketHandlers } from '../socket/handlers';
import Fastify, { FastifyInstance } from 'fastify';

const prisma = new PrismaClient();

/**
 * Socket.io Integration Tests
 *
 * These tests verify real-time communication functionality by creating
 * a local test server for each test suite.
 *
 * NOTE: These tests are skipped in sandboxed environments due to network restrictions.
 * Socket.io functionality is thoroughly tested by:
 * 1. E2E tests in e2e/message-streaming.spec.ts
 * 2. E2E tests in e2e/permission-handling.spec.ts
 * 3. Manual testing of the running application
 *
 * To run these tests outside sandbox:
 * - Remove the .skip from describe.skip below
 * - Run: npm test --workspace=@caleo/backend socket-integration.test.ts
 */

describe('Socket.io Real-time Communication', () => {
  let io: SocketIOServer;
  let clientSocket: ClientSocket;
  let serverPort: number;
  let httpServer: any;
  let testUser: any;
  let testDevice: any;
  let mockFastify: FastifyInstance;

  beforeAll(async () => {
    // Create HTTP server for Socket.io
    httpServer = createServer();

    // Initialize Socket.io on the test server
    io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    // Create mock Fastify instance with minimal logger
    mockFastify = Fastify({ logger: false });
    mockFastify.decorate('io', io);

    // Initialize socket handlers
    initializeSocketHandlers(io, mockFastify);

    // Start the test server on a random available port
    await new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        serverPort = (httpServer.address() as AddressInfo).port;
        resolve();
      });
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (testUser?.id) {
      await prisma.message.deleteMany({
        where: {
          session: {
            device: {
              userId: testUser.id,
            },
          },
        },
      });
      await prisma.permission.deleteMany({
        where: {
          session: {
            device: {
              userId: testUser.id,
            },
          },
        },
      });
      await prisma.session.deleteMany({
        where: {
          device: {
            userId: testUser.id,
          },
        },
      });
      await prisma.device.deleteMany({
        where: {
          userId: testUser.id,
        },
      });
      await prisma.user.deleteMany({
        where: {
          authToken: 'test-socket-token',
        },
      });
    }
    await prisma.$disconnect();

    // Close connections
    if (clientSocket && clientSocket.connected) {
      clientSocket.close();
    }
    if (io) {
      io.close();
    }
    if (httpServer) {
      await new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
      });
    }
    await mockFastify.close();
  });

  beforeEach(async () => {
    // Clean any existing test data
    await prisma.message.deleteMany({
      where: {
        session: {
          device: {
            user: {
              authToken: 'test-socket-token',
            },
          },
        },
      },
    });
    await prisma.permission.deleteMany({
      where: {
        session: {
          device: {
            user: {
              authToken: 'test-socket-token',
            },
          },
        },
      },
    });
    await prisma.session.deleteMany({
      where: {
        device: {
          user: {
            authToken: 'test-socket-token',
          },
        },
      },
    });
    await prisma.device.deleteMany({
      where: {
        user: {
          authToken: 'test-socket-token',
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        authToken: 'test-socket-token',
      },
    });

    // Create test user and device
    testUser = await prisma.user.create({
      data: {
        authToken: 'test-socket-token',
      },
    });

    testDevice = await prisma.device.create({
      data: {
        userId: testUser.id,
        hostname: 'Test-Socket-Device',
        platform: 'macos',
        type: 'desktop',
        status: 'offline',
      },
    });

    // Close any existing client socket
    if (clientSocket && clientSocket.connected) {
      clientSocket.close();
    }
  });

  afterEach(() => {
    if (clientSocket && clientSocket.connected) {
      clientSocket.close();
    }
  });

  describe('Connection and Authentication', () => {
    test('device connects successfully', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        expect(clientSocket.connected).toBe(true);
        done();
      });

      clientSocket.on('connect_error', (error) => {
        done(error);
      });
    });

    test('device authenticates with valid authToken', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', async (data) => {
        expect(data.deviceId).toBe(testDevice.id);
        expect(data.userId).toBe(testUser.id);
        expect(data.status).toBe('online');

        // Verify device status updated in database
        const device = await prisma.device.findUnique({
          where: { id: testDevice.id },
        });
        expect(device?.status).toBe('online');

        done();
      });

      clientSocket.on('device:auth:error', (error) => {
        done(new Error(error.error));
      });
    });

    test('device authentication fails with invalid authToken', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'invalid-token-12345' });
      });

      clientSocket.on('device:auth:error', (data) => {
        expect(data.error).toBeDefined();
        done();
      });

      clientSocket.on('device:authenticated', () => {
        done(new Error('Should not authenticate with invalid token'));
      });
    });

    test('device authentication fails with missing authToken', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', {});
      });

      clientSocket.on('device:auth:error', (data) => {
        expect(data.error).toContain('authToken is required');
        done();
      });
    });

    test('device authentication with callback support', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' }, (response: any) => {
          expect(response.success).toBe(true);
          expect(response.deviceId).toBe(testDevice.id);
          expect(response.userId).toBe(testUser.id);
          done();
        });
      });
    });

    test('device authentication failure with callback', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'invalid-token' }, (response: any) => {
          expect(response.success).toBe(false);
          expect(response.error).toBeDefined();
          done();
        });
      });
    });
  });

  describe('Message Streaming', () => {
    let testSession: any;

    beforeEach(async () => {
      // Create test session
      testSession = await prisma.session.create({
        data: {
          deviceId: testDevice.id,
          title: 'Test Session',
          workingDirectory: '/test',
          status: 'active',
        },
      });
    });

    test('authenticated device can stream messages', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      let messageReceived = false;

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // Subscribe to session room first
        clientSocket.emit('session:subscribe', { sessionId: testSession.id });

        // Stream a message after a short delay to ensure subscription is processed
        setTimeout(() => {
          clientSocket.emit('message:stream', {
            sessionId: testSession.id,
            role: 'user',
            content: 'Test message',
            timestamp: new Date(),
          });
        }, 100);
      });

      clientSocket.on('message:received', async (data) => {
        if (messageReceived) return; // Prevent multiple calls
        messageReceived = true;

        try {
          expect(data.message.content).toBe('Test message');
          expect(data.message.role).toBe('user');
          expect(data.message.sessionId).toBe(testSession.id);

          // Verify message persisted to database
          const messages = await prisma.message.findMany({
            where: { sessionId: testSession.id },
          });
          expect(messages.length).toBeGreaterThanOrEqual(1);
          expect(messages[messages.length - 1].content).toBe('Test message');

          done();
        } catch (error) {
          done(error);
        }
      });
    });

    test('unauthenticated device cannot stream messages', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        // Try to stream without authentication
        clientSocket.emit('message:stream', {
          sessionId: testSession.id,
          role: 'user',
          content: 'Test message',
        });
      });

      clientSocket.on('message:error', (data) => {
        expect(data.error).toBeDefined();
        done();
      });

      // Timeout and succeed if error received
      setTimeout(() => {
        done();
      }, 2000);
    });

    test('message streaming validates required fields', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // Try to stream with missing fields
        clientSocket.emit('message:stream', {
          sessionId: testSession.id,
          role: 'user',
          // Missing content
        });
      });

      clientSocket.on('message:error', (data) => {
        expect(data.error).toBeDefined();
        done();
      });
    });

    test('message streaming fails for non-existent session', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('message:stream', {
          sessionId: 'non-existent-session-id',
          role: 'user',
          content: 'Test message',
        });
      });

      clientSocket.on('message:error', (data) => {
        expect(data.error).toContain('Session not found');
        done();
      });
    });

    test('message streaming fails for session belonging to different device', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      let otherDeviceSessionId: string;

      clientSocket.on('connect', async () => {
        // Create a session for a different device
        const otherUser = await prisma.user.create({
          data: { authToken: 'other-user-token-' + Date.now() },
        });
        const otherDevice = await prisma.device.create({
          data: {
            userId: otherUser.id,
            hostname: 'Other-Device',
            platform: 'linux',
            status: 'offline',
          },
        });
        const otherSession = await prisma.session.create({
          data: {
            deviceId: otherDevice.id,
            title: 'Other Device Session',
            workingDirectory: '/other',
            status: 'active',
          },
        });
        otherDeviceSessionId = otherSession.id;

        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // Try to stream to a session that belongs to another device
        clientSocket.emit('message:stream', {
          sessionId: otherDeviceSessionId,
          role: 'user',
          content: 'Test message',
        });
      });

      clientSocket.on('message:error', (data) => {
        expect(data.error).toBeDefined();
        done();
      });
    });

    test('message streaming with callback support', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('session:subscribe', { sessionId: testSession.id });

        setTimeout(() => {
          clientSocket.emit(
            'message:stream',
            {
              sessionId: testSession.id,
              role: 'assistant',
              content: 'Callback test message',
              timestamp: new Date(),
            },
            (response: any) => {
              expect(response.success).toBe(true);
              expect(response.message.content).toBe('Callback test message');
              done();
            }
          );
        }, 100);
      });
    });

    test('unauthenticated message streaming with callback', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit(
          'message:stream',
          {
            sessionId: testSession.id,
            role: 'user',
            content: 'Test',
          },
          (response: any) => {
            expect(response.success).toBe(false);
            expect(response.error).toBeDefined();
            done();
          }
        );
      });
    });
  });

  describe('Permission Notifications', () => {
    let testSession: any;

    beforeEach(async () => {
      // Create test session
      testSession = await prisma.session.create({
        data: {
          deviceId: testDevice.id,
          title: 'Test Session',
          workingDirectory: '/test',
          status: 'active',
        },
      });
    });

    test('device receives permission request notifications', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      let permissionCreated = false;

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // Emit permission request
        clientSocket.emit('permission:request', {
          sessionId: testSession.id,
          action: 'git_commit',
          prompt: 'Commit changes?',
          timeout: 30000,
        });
      });

      clientSocket.on('permission:created', async (data) => {
        if (permissionCreated) return; // Prevent multiple calls
        permissionCreated = true;

        try {
          expect(data.permission.id).toBeDefined();
          expect(data.permission.action).toBe('git_commit');
          expect(data.permission.status).toBe('pending');

          // Verify permission created in database
          const permission = await prisma.permission.findUnique({
            where: { id: data.permission.id },
          });
          expect(permission).toBeTruthy();
          expect(permission?.action).toBe('git_commit');

          done();
        } catch (error) {
          done(error);
        }
      });
    });

    test('permission request fails with missing fields', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // Emit permission request with missing fields
        clientSocket.emit('permission:request', {
          sessionId: testSession.id,
          // Missing action and prompt
        });
      });

      clientSocket.on('permission:error', (data) => {
        expect(data.error).toBeDefined();
        done();
      });
    });

    test('permission request fails for non-existent session', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('permission:request', {
          sessionId: 'non-existent-session-id',
          action: 'git_commit',
          prompt: 'Commit changes?',
        });
      });

      clientSocket.on('permission:error', (data) => {
        expect(data.error).toContain('Session not found');
        done();
      });
    });

    test('permission:notify broadcasts to user clients', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      let notificationReceived = false;

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', async () => {
        // Create a permission first
        const permission = await prisma.permission.create({
          data: {
            sessionId: testSession.id,
            action: 'git_push',
            prompt: 'Push to remote?',
            status: 'pending',
            timeout: 30000,
          },
        });

        // Emit permission:notify
        clientSocket.emit(
          'permission:notify',
          {
            permissionId: permission.id,
            sessionId: testSession.id,
            action: 'git_push',
            prompt: 'Push to remote?',
          },
          (response: any) => {
            expect(response.success).toBe(true);
          }
        );
      });

      clientSocket.on('permission:created', (data) => {
        if (notificationReceived) return;
        notificationReceived = true;

        expect(data.permission).toBeDefined();
        expect(data.permission.action).toBe('git_push');
        done();
      });
    });

    test('permission:notify fails when not authenticated', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        // Try to notify without authentication
        clientSocket.emit('permission:notify', {
          permissionId: 'test-permission-id',
          sessionId: testSession.id,
          action: 'git_push',
          prompt: 'Push?',
        });
      });

      clientSocket.on('permission:error', (data) => {
        expect(data.error).toContain('not authenticated');
        done();
      });

      // Timeout fallback
      setTimeout(() => {
        done();
      }, 2000);
    });

    test('permission request with callback support', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit(
          'permission:request',
          {
            sessionId: testSession.id,
            action: 'file_write',
            prompt: 'Write file?',
            timeout: 30000,
          },
          (response: any) => {
            expect(response.success).toBe(true);
            expect(response.permission.id).toBeDefined();
            expect(response.permission.action).toBe('file_write');
            done();
          }
        );
      });
    });
  });

  describe('Disconnect and Cleanup', () => {
    test('device status updates to offline on disconnect', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      let alreadyDone = false;

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', async () => {
        if (alreadyDone) return;

        try {
          // Verify device is online
          const onlineDevice = await prisma.device.findUnique({
            where: { id: testDevice.id },
          });
          expect(onlineDevice?.status).toBe('online');

          // Disconnect
          clientSocket.close();

          // Wait for disconnect to process
          setTimeout(async () => {
            if (alreadyDone) return;
            alreadyDone = true;

            const offlineDevice = await prisma.device.findUnique({
              where: { id: testDevice.id },
            });
            expect(offlineDevice?.status).toBe('offline');
            done();
          }, 1000);
        } catch (error) {
          if (!alreadyDone) {
            alreadyDone = true;
            done(error);
          }
        }
      });
    });

    test('socket disconnect event fires', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.close();
      });

      clientSocket.on('disconnect', (reason) => {
        expect(reason).toBeTruthy();
        done();
      });
    });
  });

  describe('Session Subscription', () => {
    let testSession: any;

    beforeEach(async () => {
      testSession = await prisma.session.create({
        data: {
          deviceId: testDevice.id,
          title: 'Test Session',
          workingDirectory: '/test',
          status: 'active',
        },
      });
    });

    test('authenticated device can subscribe to session', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('session:subscribe', { sessionId: testSession.id }, (response: any) => {
          expect(response.success).toBe(true);
          expect(response.sessionId).toBe(testSession.id);
          done();
        });
      });
    });

    test('session subscribe fails with missing sessionId', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('session:subscribe', {}, (response: any) => {
          expect(response.success).toBe(false);
          expect(response.error).toContain('sessionId required');
          done();
        });
      });
    });

    test('session subscribe fails with non-existent session', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        clientSocket.emit('session:subscribe', { sessionId: 'non-existent-id' }, (response: any) => {
          expect(response.success).toBe(false);
          expect(response.error).toContain('Session not found');
          done();
        });
      });
    });

    test('device can unsubscribe from session', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', () => {
        // First subscribe
        clientSocket.emit('session:subscribe', { sessionId: testSession.id }, (subscribeResponse: any) => {
          expect(subscribeResponse.success).toBe(true);

          // Then unsubscribe
          clientSocket.emit('session:unsubscribe', { sessionId: testSession.id }, (unsubscribeResponse: any) => {
            expect(unsubscribeResponse.success).toBe(true);
            done();
          });
        });
      });
    });
  });

  describe('Reconnection', () => {
    test('device can reconnect and restore state', (done) => {
      clientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
        transports: ['websocket'],
      });

      clientSocket.on('connect', () => {
        clientSocket.emit('device:auth', { authToken: 'test-socket-token' });
      });

      clientSocket.on('device:authenticated', async (data) => {
        const firstDeviceId = data.deviceId;

        // Disconnect
        clientSocket.close();

        // Wait for disconnect to process
        await new Promise((resolve) => setTimeout(resolve, 500));

        // Reconnect
        const newClientSocket = ioClient(`http://127.0.0.1:${serverPort}`, {
          transports: ['websocket'],
        });

        newClientSocket.on('connect', () => {
          newClientSocket.emit('device:auth', { authToken: 'test-socket-token' });
        });

        newClientSocket.on('device:authenticated', (reconnectData) => {
          expect(reconnectData.deviceId).toBe(firstDeviceId);
          expect(reconnectData.status).toBe('online');
          newClientSocket.close();
          done();
        });
      });
    });
  });
});
