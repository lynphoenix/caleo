#!/usr/bin/env node
/**
 * Test frontend session subscription and message reception
 *
 * This test simulates:
 * 1. A device authenticating and streaming a message
 * 2. A frontend client subscribing to the session
 * 3. Verifying the frontend receives the message in real-time
 */

const { io } = require('socket.io-client');
const http = require('http');

const API_URL = 'http://localhost:3001';
const SOCKET_URL = 'http://localhost:3001';

async function apiRequest(method, path, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };

    const req = http.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (res.statusCode >= 400) reject(new Error(`HTTP ${res.statusCode}`));
          else resolve(json);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function testFrontendMessageReception() {
  console.log('🧪 Testing Frontend Message Reception\n');

  // Setup: Create device and session
  console.log('📋 Setup: Creating device and session...');
  const authToken = 'frontend-test-' + Date.now();
  const device = await apiRequest('POST', '/api/devices/register', {
    authToken,
    hostname: 'Frontend-Test',
    platform: 'macos',
    type: 'desktop',
  });
  const session = await apiRequest('POST', '/api/sessions', {
    deviceId: device.device.id,
    title: 'Frontend Test',
    workingDirectory: '/test',
  });
  console.log(`   ✅ Device: ${device.device.id}`);
  console.log(`   ✅ Session: ${session.session.id}\n`);

  // Step 1: Create frontend socket client (simulating web browser)
  console.log('1️⃣  Creating frontend socket client...');
  const frontendSocket = await new Promise((resolve, reject) => {
    const s = io(SOCKET_URL, { transports: ['websocket'] });
    s.on('connect', () => {
      console.log(`   ✅ Frontend connected: ${s.id}`);
      resolve(s);
    });
    s.on('connect_error', reject);
    setTimeout(() => reject(new Error('Timeout')), 10000);
  });

  // Step 2: Subscribe frontend to session room (THIS IS THE FIX!)
  console.log('2️⃣  Subscribing frontend to session room...');
  await new Promise((resolve, reject) => {
    frontendSocket.emit('session:subscribe', { sessionId: session.session.id }, (response) => {
      if (response?.success) {
        console.log(`   ✅ Subscribed to session: ${session.session.id}\n`);
        resolve();
      } else {
        reject(new Error('Subscribe failed: ' + response?.error));
      }
    });
    setTimeout(() => reject(new Error('Subscribe timeout')), 5000);
  });

  // Step 3: Set up listener for message:received
  console.log('3️⃣  Setting up message listener...');
  const receivedMessages = [];
  frontendSocket.on('message:received', ({ message }) => {
    console.log(`   📨 Frontend received message: "${message.content}"`);
    receivedMessages.push(message);
  });
  console.log(`   ✅ Listening for messages\n`);

  // Step 4: Create device socket and authenticate
  console.log('4️⃣  Creating device socket...');
  const deviceSocket = await new Promise((resolve, reject) => {
    const s = io(SOCKET_URL, { transports: ['websocket'] });
    s.on('connect', () => {
      s.emit('device:auth', { authToken }, (response) => {
        if (response?.success) {
          console.log(`   ✅ Device authenticated\n`);
          resolve(s);
        } else {
          reject(new Error('Auth failed'));
        }
      });
    });
    s.on('connect_error', reject);
    setTimeout(() => reject(new Error('Timeout')), 10000);
  });

  // Step 5: Stream message from device
  console.log('5️⃣  Streaming message from device...');
  const messageContent = '🎉 Test message from device at ' + new Date().toISOString();

  await new Promise((resolve, reject) => {
    deviceSocket.emit(
      'message:stream',
      {
        sessionId: session.session.id,
        role: 'user',
        content: messageContent,
        timestamp: new Date().toISOString(),
      },
      (response) => {
        if (response?.success) {
          console.log(`   ✅ Message sent: ${response.message.id}\n`);
          resolve();
        } else {
          reject(new Error('Failed: ' + response?.error));
        }
      }
    );
    setTimeout(() => reject(new Error('Timeout')), 5000);
  });

  // Step 6: Wait and verify frontend received the message
  console.log('6️⃣  Waiting for frontend to receive message...');
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (receivedMessages.length === 0) {
    throw new Error('❌ Frontend did NOT receive any messages!');
  }

  const received = receivedMessages.find((m) => m.content === messageContent);
  if (!received) {
    throw new Error('❌ Frontend did not receive the correct message!');
  }

  console.log(`   ✅ Frontend received message!`);
  console.log(`   📊 Message ID: ${received.id}`);
  console.log(`   👤 Role: ${received.role}`);
  console.log(`   ✍️  Content: "${received.content}"\n`);

  // Cleanup
  frontendSocket.disconnect();
  deviceSocket.disconnect();

  console.log('✅ SUCCESS! Frontend message reception works!\n');
  console.log('🎉 The fix is working correctly:\n');
  console.log('   1. Frontend subscribes to session room ✅');
  console.log('   2. Device streams message ✅');
  console.log('   3. Backend broadcasts to room ✅');
  console.log('   4. Frontend receives message in real-time ✅\n');
}

testFrontendMessageReception().catch((err) => {
  console.error('\n❌ Test failed:', err.message);
  process.exit(1);
});
