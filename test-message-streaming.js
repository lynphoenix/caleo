#!/usr/bin/env node
/**
 * Simple test to verify message streaming fix
 *
 * This script:
 * 1. Registers a test device
 * 2. Creates a test session
 * 3. Connects a Socket.io client and authenticates
 * 4. Streams a message via Socket.io
 * 5. Verifies the message was saved to database
 */

const http = require('http');
const { io } = require('socket.io-client');

const API_URL = 'http://localhost:3001';
const SOCKET_URL = 'http://localhost:3001';

async function apiRequest(method, path, data) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (res.statusCode >= 400) {
            reject(new Error(`HTTP ${res.statusCode}: ${JSON.stringify(json)}`));
          } else {
            resolve(json);
          }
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

async function testMessageStreaming() {
  console.log('🧪 Testing Message Streaming Fix\n');

  // Step 1: Register device
  console.log('1️⃣  Registering test device...');
  const authToken = 'test-streaming-' + Date.now();
  const device = await apiRequest('POST', '/api/devices/register', {
    authToken,
    hostname: 'Test-Streaming-Device',
    platform: 'macos',
    type: 'desktop',
  });
  console.log(`   ✅ Device registered: ${device.device.id}\n`);

  // Step 2: Create session
  console.log('2️⃣  Creating test session...');
  const session = await apiRequest('POST', '/api/sessions', {
    deviceId: device.device.id,
    title: 'Message Streaming Test',
    workingDirectory: '/test',
  });
  console.log(`   ✅ Session created: ${session.session.id}\n`);

  // Step 3: Connect and authenticate Socket.io
  console.log('3️⃣  Connecting Socket.io client...');
  const socket = await new Promise((resolve, reject) => {
    const s = io(SOCKET_URL, { transports: ['websocket'] });

    s.on('connect', () => {
      console.log(`   ✅ Connected: ${s.id}`);

      // Authenticate
      console.log('   📡 Authenticating device...');
      s.emit('device:auth', { authToken }, (response) => {
        if (response?.success) {
          console.log(`   ✅ Authenticated: ${response.deviceId}\n`);
          resolve(s);
        } else {
          reject(new Error('Auth failed: ' + response?.error));
        }
      });
    });

    s.on('connect_error', reject);
    setTimeout(() => reject(new Error('Connection timeout')), 10000);
  });

  // Step 4: Stream a message
  console.log('4️⃣  Streaming message via Socket.io...');
  const messageContent = 'Test message at ' + new Date().toISOString();

  await new Promise((resolve, reject) => {
    socket.emit(
      'message:stream',
      {
        sessionId: session.session.id,
        role: 'user',
        content: messageContent,
        timestamp: new Date().toISOString(),
      },
      (response) => {
        if (response?.success) {
          console.log(`   ✅ Message streamed: ${response.message.id}`);
          console.log(`   📝 Content: "${messageContent}"\n`);
          resolve(response);
        } else {
          reject(new Error('Message streaming failed: ' + response?.error));
        }
      }
    );

    setTimeout(() => reject(new Error('Message streaming timeout')), 5000);
  });

  // Step 5: Verify message in database
  console.log('5️⃣  Verifying message persisted...');
  await new Promise((resolve) => setTimeout(resolve, 500)); // Wait for DB write

  const messages = await apiRequest('GET', `/api/sessions/${session.session.id}/messages?limit=10`);
  const foundMessage = messages.messages.find((m) => m.content === messageContent);

  if (foundMessage) {
    console.log(`   ✅ Message found in database!`);
    console.log(`   📊 Message ID: ${foundMessage.id}`);
    console.log(`   👤 Role: ${foundMessage.role}`);
    console.log(`   ✍️  Content: "${foundMessage.content}"\n`);
  } else {
    throw new Error('❌ Message not found in database!');
  }

  // Cleanup
  socket.disconnect();

  console.log('✅ All tests passed! Message streaming is working!\n');
}

testMessageStreaming().catch((err) => {
  console.error('\n❌ Test failed:', err.message);
  process.exit(1);
});
