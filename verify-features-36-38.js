/**
 * Feature Verification Script: Features 36-38
 * Message API - Pagination Features
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const BASE_URL = 'http://localhost:3001';

async function makeRequest(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await response.json();
  return { status: response.status, data };
}

async function createTestDevice() {
  const deviceData = {
    authToken: `test-token-${Date.now()}-${Math.random()}`,
    hostname: `test-device-${Date.now()}`,
    platform: 'macos',
    type: 'desktop',
  };

  const { data } = await makeRequest('/api/devices/register', {
    method: 'POST',
    body: JSON.stringify(deviceData),
  });

  return data.device;
}

async function createTestSession(deviceId) {
  const sessionData = {
    deviceId,
    title: `Test Session ${Date.now()}`,
    workingDirectory: '/test/path',
  };

  const device = await prisma.device.findUnique({
    where: { id: deviceId },
  });

  const { data } = await makeRequest('/api/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${device.authToken}`,
    },
    body: JSON.stringify(sessionData),
  });

  return data.session;
}

async function createTestMessage(sessionId, role, content, timestampOffset = 0) {
  const device = await prisma.device.findFirst();

  const messageData = {
    role,
    content,
    timestamp: new Date(Date.now() + timestampOffset).toISOString(),
  };

  const { data } = await makeRequest(`/api/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${device.authToken}`,
    },
    body: JSON.stringify(messageData),
  });

  return data.message;
}

console.log('========================================');
console.log('Message API Pagination Tests');
console.log('Testing Features 36-38');
console.log('========================================\n');

// Feature 36: Message list API supports pagination with limit
async function testFeature36() {
  console.log('=== Feature 36: Message list API supports pagination with limit ===\n');

  try {
    // Step 1: Create session with 20 messages
    console.log('Step 1: Create session with 20 messages');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    for (let i = 0; i < 20; i++) {
      await createTestMessage(session.id, 'user', `Message ${i + 1}`, i * 1000);
    }
    console.log('  ✅ Created session with 20 messages\n');

    // Step 2: Send GET /api/sessions/:id/messages?limit=10
    console.log('Step 2: Send GET /api/sessions/:id/messages?limit=10');
    const { status, data } = await makeRequest(`/api/sessions/${session.id}/messages?limit=10`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
    });
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response contains exactly 10 messages
    console.log('Step 3: Verify response contains exactly 10 messages');
    if (data.messages.length !== 10) {
      throw new Error(`Expected 10 messages, got ${data.messages.length}`);
    }
    console.log(`  ✅ Response contains exactly 10 messages\n`);

    // Step 4: Verify response includes total count
    console.log('Step 4: Verify response includes total count');
    if (data.total !== 20) {
      throw new Error(`Expected total=20, got ${data.total}`);
    }
    console.log(`  ✅ Total count is 20\n`);

    console.log('✅ PASSED: Feature 36\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 36`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 37: Message list API supports pagination with offset
async function testFeature37() {
  console.log('=== Feature 37: Message list API supports pagination with offset ===\n');

  try {
    // Step 1: Create session with 20 messages
    console.log('Step 1: Create session with 20 messages');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    for (let i = 0; i < 20; i++) {
      await createTestMessage(session.id, 'user', `Message ${i + 1}`, i * 1000);
    }
    console.log('  ✅ Created session with 20 messages\n');

    // Step 2: Send GET /api/sessions/:id/messages?limit=10&offset=10
    console.log('Step 2: Send GET /api/sessions/:id/messages?limit=10&offset=10');
    const { status, data } = await makeRequest(
      `/api/sessions/${session.id}/messages?limit=10&offset=10`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
      }
    );
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response contains messages 11-20
    console.log('Step 3: Verify response contains messages 11-20');
    if (data.messages.length !== 10) {
      throw new Error(`Expected 10 messages, got ${data.messages.length}`);
    }
    console.log(`  ✅ Response contains 10 messages\n`);

    // Step 4: Verify correct messages returned (should be messages 11-20)
    console.log('Step 4: Verify correct messages returned');
    const firstMessage = data.messages[0];
    if (!firstMessage.content.includes('11')) {
      throw new Error(`Expected first message to be "Message 11", got "${firstMessage.content}"`);
    }
    console.log(`  ✅ First message is "${firstMessage.content}"\n`);

    console.log('✅ PASSED: Feature 37\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 37`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 38: Message list API returns empty array for no messages
async function testFeature38() {
  console.log('=== Feature 38: Message list API returns empty array for no messages ===\n');

  try {
    // Step 1: Create new session without messages
    console.log('Step 1: Create new session without messages');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);
    console.log('  ✅ Created empty session\n');

    // Step 2: Send GET /api/sessions/:id/messages
    console.log('Step 2: Send GET /api/sessions/:id/messages');
    const { status, data } = await makeRequest(`/api/sessions/${session.id}/messages`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
    });
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response status is 200
    console.log('Step 3: Verify response status is 200');
    if (status !== 200) {
      throw new Error(`Expected status 200, got ${status}`);
    }
    console.log('  ✅ Status is 200\n');

    // Step 4: Verify messages array is empty
    console.log('Step 4: Verify messages array is empty');
    if (data.messages.length !== 0) {
      throw new Error(`Expected empty array, got ${data.messages.length} messages`);
    }
    console.log('  ✅ Messages array is empty\n');

    // Step 5: Verify total count is 0
    console.log('Step 5: Verify total count is 0');
    if (data.total !== 0) {
      throw new Error(`Expected total=0, got ${data.total}`);
    }
    console.log('  ✅ Total count is 0\n');

    console.log('✅ PASSED: Feature 38\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 38`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

async function main() {
  try {
    const results = {
      36: await testFeature36(),
      37: await testFeature37(),
      38: await testFeature38(),
    };

    console.log('========================================');
    console.log('Test Summary');
    console.log('========================================');
    console.log(`Feature 36: ${results[36] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 37: ${results[37] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 38: ${results[38] ? '✅ PASS' : '❌ FAIL'}`);

    const passed = Object.values(results).filter(Boolean).length;
    const total = Object.values(results).length;
    console.log(`\nTotal: ${passed}/${total} tests passed`);

    process.exit(passed === total ? 0 : 1);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
