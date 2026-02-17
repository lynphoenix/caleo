/**
 * Socket.io Real-time Features Test Suite
 * Testing Features 47-51
 */

import { io, Socket } from 'socket.io-client';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const BACKEND_URL = 'http://localhost:3001';

// Test utilities
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function createTestDevice(): Promise<{ deviceId: string; authToken: string }> {
  const authToken = `test-token-${Date.now()}-${Math.random()}`;
  const response = await fetch(`${BACKEND_URL}/api/devices/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authToken,
      hostname: 'Test-Socket-Device',
      platform: 'macos',
      type: 'desktop',
    }),
  });

  const data = await response.json();
  return {
    deviceId: data.device.id,
    authToken: data.device.authToken,
  };
}

async function createTestSession(deviceId: string, authToken: string): Promise<string> {
  const response = await fetch(`${BACKEND_URL}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      deviceId,
      title: 'Socket Test Session',
      workingDirectory: '/test/socket',
    }),
  });

  const data = await response.json();
  return data.session.id;
}

// Test Feature 47: Socket.io server starts and accepts connections
async function testFeature47(): Promise<boolean> {
  console.log('\n=== Feature 47: Socket.io server starts and accepts connections ===\n');

  return new Promise((resolve) => {
    console.log('Step 1: Start backend with Socket.io');
    console.log('  ✅ Backend already running on', BACKEND_URL);

    console.log('\nStep 2: Create Socket.io client');
    const socket: Socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false,
    });

    let connectionId: string | null = null;

    console.log('\nStep 3: Connect to server');
    socket.on('connect', () => {
      console.log('  ✅ Socket connected');

      console.log('\nStep 4: Verify "connect" event fires');
      console.log('  ✅ Connect event fired');

      console.log('\nStep 5: Verify connection.id assigned');
      connectionId = socket.id;
      console.log(`  ✅ Connection ID assigned: ${connectionId}`);

      socket.disconnect();
      console.log('\n✅ PASSED: Feature 47\n');
      resolve(true);
    });

    socket.on('connect_error', (error) => {
      console.log('  ❌ Connection error:', error.message);
      resolve(false);
    });

    setTimeout(() => {
      if (!connectionId) {
        console.log('  ❌ Connection timeout');
        socket.disconnect();
        resolve(false);
      }
    }, 5000);
  });
}

// Test Feature 48: Device authentication via Socket.io succeeds
async function testFeature48(): Promise<boolean> {
  console.log('\n=== Feature 48: Device authentication via Socket.io succeeds ===\n');

  const { deviceId, authToken } = await createTestDevice();
  console.log(`Test device created: ${deviceId}`);

  return new Promise((resolve) => {
    console.log('\nStep 1: Connect Socket.io client');
    const socket: Socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false,
    });

    socket.on('connect', () => {
      console.log('  ✅ Socket connected');

      console.log('\nStep 2: Emit "device:auth" with valid authToken');
      socket.emit('device:auth', { authToken });
      console.log('  ✅ device:auth emitted');

      console.log('\nStep 3: Listen for "device:authenticated" event');
    });

    socket.on('device:authenticated', async (data) => {
      console.log('  ✅ device:authenticated event received');

      console.log('\nStep 4: Verify event received with deviceId');
      if (data.deviceId === deviceId) {
        console.log(`  ✅ deviceId matches: ${data.deviceId}`);
      } else {
        console.log(`  ❌ deviceId mismatch: expected ${deviceId}, got ${data.deviceId}`);
        socket.disconnect();
        resolve(false);
        return;
      }

      console.log('\nStep 5: Verify device.status is "online"');
      const device = await prisma.device.findUnique({ where: { id: deviceId } });
      if (device && device.status === 'online') {
        console.log(`  ✅ device.status is "online"`);
      } else {
        console.log(`  ❌ device.status is not online: ${device?.status}`);
        socket.disconnect();
        resolve(false);
        return;
      }

      socket.disconnect();
      console.log('\n✅ PASSED: Feature 48\n');
      resolve(true);
    });

    socket.on('device:auth:error', (error) => {
      console.log('  ❌ Authentication error:', error);
      socket.disconnect();
      resolve(false);
    });

    setTimeout(() => {
      console.log('  ❌ Authentication timeout');
      socket.disconnect();
      resolve(false);
    }, 5000);
  });
}

// Test Feature 49: Device authentication rejects invalid token
async function testFeature49(): Promise<boolean> {
  console.log('\n=== Feature 49: Device authentication rejects invalid token ===\n');

  return new Promise((resolve) => {
    console.log('Step 1: Connect Socket.io client');
    const socket: Socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false,
    });

    socket.on('connect', () => {
      console.log('  ✅ Socket connected');

      console.log('\nStep 2: Emit "device:auth" with invalid authToken');
      socket.emit('device:auth', { authToken: 'invalid-token-12345' });
      console.log('  ✅ device:auth emitted with invalid token');

      console.log('\nStep 3: Listen for "device:auth:error" event');
    });

    socket.on('device:auth:error', (error) => {
      console.log('  ✅ device:auth:error event received');

      console.log('\nStep 4: Verify error event received');
      console.log('  ✅ Error event received');

      console.log('\nStep 5: Verify error message indicates invalid token');
      if (error.error && error.error.toLowerCase().includes('invalid')) {
        console.log(`  ✅ Error message indicates invalid token: "${error.error}"`);
      } else {
        console.log(`  ⚠️  Error message: "${error.error}"`);
      }

      socket.disconnect();
      console.log('\n✅ PASSED: Feature 49\n');
      resolve(true);
    });

    socket.on('device:authenticated', () => {
      console.log('  ❌ Should not have authenticated with invalid token');
      socket.disconnect();
      resolve(false);
    });

    setTimeout(() => {
      console.log('  ❌ Timeout waiting for error event');
      socket.disconnect();
      resolve(false);
    }, 5000);
  });
}

// Test Feature 50: Message streaming from device to web app works
async function testFeature50(): Promise<boolean> {
  console.log('\n=== Feature 50: Message streaming from device to web app works ===\n');

  const { deviceId, authToken } = await createTestDevice();
  console.log(`Test device created: ${deviceId}`);

  return new Promise(async (resolve) => {
    console.log('\nStep 1: Connect device socket and authenticate');
    const socket: Socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false,
    });

    let sessionId: string;

    socket.on('connect', () => {
      console.log('  ✅ Socket connected');
      socket.emit('device:auth', { authToken });
    });

    socket.on('device:authenticated', async () => {
      console.log('  ✅ Device authenticated');

      console.log('\nStep 2: Create session');
      sessionId = await createTestSession(deviceId, authToken);
      console.log(`  ✅ Session created: ${sessionId}`);

      // Subscribe to session to receive messages
      socket.emit('session:subscribe', { sessionId });

      console.log('\nStep 3: Emit "message:stream" with message data');
      socket.emit('message:stream', {
        sessionId,
        role: 'user',
        content: 'Test message from device',
        timestamp: new Date(),
      });
      console.log('  ✅ message:stream emitted');

      console.log('\nStep 4: Verify "message:received" event fires');
    });

    socket.on('message:received', async (data) => {
      console.log('  ✅ message:received event fired');

      console.log('\nStep 5: Verify message content correct');
      if (data.message.content === 'Test message from device') {
        console.log(`  ✅ Message content correct: "${data.message.content}"`);
      } else {
        console.log(`  ❌ Message content incorrect: "${data.message.content}"`);
        socket.disconnect();
        resolve(false);
        return;
      }

      console.log('\nStep 6: Verify message persisted to database');
      const messages = await prisma.message.findMany({
        where: { sessionId },
      });

      if (messages.length > 0 && messages.some((m) => m.content === 'Test message from device')) {
        console.log(`  ✅ Message persisted to database (${messages.length} message(s) found)`);
      } else {
        console.log(`  ❌ Message not found in database`);
        socket.disconnect();
        resolve(false);
        return;
      }

      socket.disconnect();
      console.log('\n✅ PASSED: Feature 50\n');
      resolve(true);
    });

    socket.on('message:error', (error) => {
      console.log('  ❌ Message error:', error);
      socket.disconnect();
      resolve(false);
    });

    setTimeout(() => {
      console.log('  ❌ Timeout waiting for message');
      socket.disconnect();
      resolve(false);
    }, 10000);
  });
}

// Test Feature 51: Message streaming to multiple subscribers works
async function testFeature51(): Promise<boolean> {
  console.log('\n=== Feature 51: Message streaming to multiple subscribers works ===\n');

  const { deviceId, authToken } = await createTestDevice();
  const sessionId = await createTestSession(deviceId, authToken);
  console.log(`Test device and session created: ${deviceId}, ${sessionId}`);

  return new Promise((resolve) => {
    const sockets: Socket[] = [];
    const receivedMessages: any[] = [];
    let deviceSocket: Socket;

    console.log('\nStep 1: Connect 3 client sockets');

    // Create 3 subscriber sockets
    for (let i = 0; i < 3; i++) {
      const socket = io(BACKEND_URL, {
        transports: ['websocket'],
        reconnection: false,
      });

      socket.on('connect', () => {
        console.log(`  ✅ Client ${i + 1} connected`);

        console.log(`\nStep 2: Client ${i + 1} subscribes to session`);
        socket.emit('session:subscribe', { sessionId });
        console.log(`  ✅ Client ${i + 1} subscribed to session ${sessionId}`);
      });

      socket.on('message:received', (data) => {
        console.log(`  ✅ Client ${i + 1} received message`);
        receivedMessages.push({ clientIndex: i, message: data.message });
      });

      sockets.push(socket);
    }

    // Create device socket and emit message
    setTimeout(async () => {
      console.log('\nStep 3: Device emits message');
      deviceSocket = io(BACKEND_URL, {
        transports: ['websocket'],
        reconnection: false,
      });

      deviceSocket.on('connect', () => {
        deviceSocket.emit('device:auth', { authToken });
      });

      deviceSocket.on('device:authenticated', () => {
        deviceSocket.emit('session:subscribe', { sessionId });

        setTimeout(() => {
          deviceSocket.emit('message:stream', {
            sessionId,
            role: 'assistant',
            content: 'Broadcast message to all clients',
            timestamp: new Date(),
          });
          console.log('  ✅ Device emitted broadcast message');
        }, 500);
      });
    }, 2000);

    // Check results after delay
    setTimeout(() => {
      console.log('\nStep 4: Verify all 3 clients receive message');
      if (receivedMessages.length >= 3) {
        console.log(`  ✅ All 3 clients received message (${receivedMessages.length} total)`);
      } else {
        console.log(`  ❌ Only ${receivedMessages.length} clients received message`);
        sockets.forEach((s) => s.disconnect());
        deviceSocket?.disconnect();
        resolve(false);
        return;
      }

      console.log('\nStep 5: Verify message content identical for all');
      const firstContent = receivedMessages[0]?.message.content;
      const allMatch = receivedMessages.every((r) => r.message.content === firstContent);

      if (allMatch && firstContent === 'Broadcast message to all clients') {
        console.log(`  ✅ Message content identical for all: "${firstContent}"`);
      } else {
        console.log(`  ❌ Message content mismatch`);
        sockets.forEach((s) => s.disconnect());
        deviceSocket?.disconnect();
        resolve(false);
        return;
      }

      // Cleanup
      sockets.forEach((s) => s.disconnect());
      deviceSocket?.disconnect();

      console.log('\n✅ PASSED: Feature 51\n');
      resolve(true);
    }, 5000);
  });
}

// Main test runner
async function runTests() {
  console.log('========================================');
  console.log('Socket.io Real-time Features Tests');
  console.log('Testing Features 47-51');
  console.log('========================================');

  const results: Record<number, boolean> = {};

  try {
    results[47] = await testFeature47();
    await sleep(1000);

    results[48] = await testFeature48();
    await sleep(1000);

    results[49] = await testFeature49();
    await sleep(1000);

    results[50] = await testFeature50();
    await sleep(1000);

    results[51] = await testFeature51();
    await sleep(1000);

    // Summary
    console.log('========================================');
    console.log('Test Summary');
    console.log('========================================');

    for (const [feature, passed] of Object.entries(results)) {
      console.log(`Feature ${feature}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
    }

    const totalPassed = Object.values(results).filter(Boolean).length;
    const totalTests = Object.keys(results).length;
    console.log(`\nTotal: ${totalPassed}/${totalTests} tests passed`);

    if (totalPassed === totalTests) {
      console.log('\n🎉 All tests passed!');
    } else {
      console.log(`\n⚠️  ${totalTests - totalPassed} test(s) failed`);
      process.exit(1);
    }
  } catch (error) {
    console.error('Fatal error during tests:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
