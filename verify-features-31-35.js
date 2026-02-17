const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const BASE_URL = 'http://localhost:3001';

// Helper to make HTTP requests
async function makeRequest(method, path, body = null) {
  const url = `${BASE_URL}${path}`;
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  const data = await response.json();
  return { status: response.status, data };
}

// Test utilities
async function createTestDevice(hostname = 'test-device') {
  const result = await makeRequest('POST', '/api/devices/register', {
    authToken: `test-token-${Date.now()}`,
    hostname,
    platform: 'macos',
    type: 'desktop',
  });
  return result.data.device;
}

async function createTestSession(deviceId, overrides = {}) {
  const result = await makeRequest('POST', '/api/sessions', {
    deviceId,
    title: 'Test Session',
    workingDirectory: '/test',
    ...overrides,
  });
  return result.data.session;
}

async function createTestMessage(sessionId, overrides = {}) {
  const result = await makeRequest('POST', `/api/sessions/${sessionId}/messages`, {
    role: 'user',
    content: 'Test message',
    ...overrides,
  });
  return result.data.message;
}

// Test runner
async function runTests() {
  console.log('========================================');
  console.log('Message API Tests');
  console.log('Testing Features 31-35');
  console.log('========================================\n');

  const results = [];

  // Feature 31: Message creation API adds message to session
  try {
    console.log('=== Feature 31: Message creation API adds message to session ===\n');

    console.log('Step 1: Create test session');
    const device = await createTestDevice('device-31');
    const session = await createTestSession(device.id);
    console.log(`  ✅ Session created: ${session.id}`);

    console.log('\nStep 2: Send POST /api/sessions/:id/messages with message data');
    const createResult = await makeRequest('POST', `/api/sessions/${session.id}/messages`, {
      role: 'user',
      content: 'Hello, this is a test message',
    });
    console.log(`  Response status: ${createResult.status}`);

    console.log('\nStep 3: Verify response status is 201');
    if (createResult.status === 201) {
      console.log(`  ✅ Status is 201`);
    } else {
      throw new Error(`Expected status 201, got ${createResult.status}`);
    }

    console.log('\nStep 4: Verify response contains message.id');
    if (createResult.data.message && createResult.data.message.id) {
      console.log(`  ✅ message.id exists: ${createResult.data.message.id}`);
    } else {
      throw new Error('message.id not found in response');
    }

    console.log('\nStep 5: Verify message.content matches input');
    if (createResult.data.message.content === 'Hello, this is a test message') {
      console.log(`  ✅ message.content matches`);
    } else {
      throw new Error(`Content mismatch: "${createResult.data.message.content}"`);
    }

    results.push({ feature: 31, passed: true });
    console.log('\n✅ PASSED: Feature 31\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 31 - ${error.message}\n`);
    results.push({ feature: 31, passed: false });
  }

  // Feature 32: Message creation supports user role
  try {
    console.log('=== Feature 32: Message creation supports user role ===\n');

    const device = await createTestDevice('device-32');
    const session = await createTestSession(device.id);

    console.log('Step 1: Create message with role="user"');
    const createResult = await makeRequest('POST', `/api/sessions/${session.id}/messages`, {
      role: 'user',
      content: 'User message',
    });
    console.log(`  Response status: ${createResult.status}`);

    console.log('\nStep 2: Verify response status is 201');
    if (createResult.status === 201) {
      console.log(`  ✅ Status is 201`);
    } else {
      throw new Error(`Expected status 201, got ${createResult.status}`);
    }

    console.log('\nStep 3: Verify message.role is "user"');
    if (createResult.data.message.role === 'user') {
      console.log(`  ✅ message.role is "user"`);
    } else {
      throw new Error(`Expected role "user", got "${createResult.data.message.role}"`);
    }

    results.push({ feature: 32, passed: true });
    console.log('\n✅ PASSED: Feature 32\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 32 - ${error.message}\n`);
    results.push({ feature: 32, passed: false });
  }

  // Feature 33: Message creation supports assistant role
  try {
    console.log('=== Feature 33: Message creation supports assistant role ===\n');

    const device = await createTestDevice('device-33');
    const session = await createTestSession(device.id);

    console.log('Step 1: Create message with role="assistant"');
    const createResult = await makeRequest('POST', `/api/sessions/${session.id}/messages`, {
      role: 'assistant',
      content: 'Assistant message',
    });
    console.log(`  Response status: ${createResult.status}`);

    console.log('\nStep 2: Verify response status is 201');
    if (createResult.status === 201) {
      console.log(`  ✅ Status is 201`);
    } else {
      throw new Error(`Expected status 201, got ${createResult.status}`);
    }

    console.log('\nStep 3: Verify message.role is "assistant"');
    if (createResult.data.message.role === 'assistant') {
      console.log(`  ✅ message.role is "assistant"`);
    } else {
      throw new Error(`Expected role "assistant", got "${createResult.data.message.role}"`);
    }

    results.push({ feature: 33, passed: true });
    console.log('\n✅ PASSED: Feature 33\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 33 - ${error.message}\n`);
    results.push({ feature: 33, passed: false });
  }

  // Feature 34: Message creation supports system role
  try {
    console.log('=== Feature 34: Message creation supports system role ===\n');

    const device = await createTestDevice('device-34');
    const session = await createTestSession(device.id);

    console.log('Step 1: Create message with role="system"');
    const createResult = await makeRequest('POST', `/api/sessions/${session.id}/messages`, {
      role: 'system',
      content: 'System message',
    });
    console.log(`  Response status: ${createResult.status}`);

    console.log('\nStep 2: Verify response status is 201');
    if (createResult.status === 201) {
      console.log(`  ✅ Status is 201`);
    } else {
      throw new Error(`Expected status 201, got ${createResult.status}`);
    }

    console.log('\nStep 3: Verify message.role is "system"');
    if (createResult.data.message.role === 'system') {
      console.log(`  ✅ message.role is "system"`);
    } else {
      throw new Error(`Expected role "system", got "${createResult.data.message.role}"`);
    }

    results.push({ feature: 34, passed: true });
    console.log('\n✅ PASSED: Feature 34\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 34 - ${error.message}\n`);
    results.push({ feature: 34, passed: false });
  }

  // Feature 35: Message list API returns session messages
  try {
    console.log('=== Feature 35: Message list API returns session messages ===\n');

    console.log('Step 1: Create session');
    const device = await createTestDevice('device-35');
    const session = await createTestSession(device.id);
    console.log(`  ✅ Session created: ${session.id}`);

    console.log('\nStep 2: Add 5 messages to session');
    for (let i = 1; i <= 5; i++) {
      await createTestMessage(session.id, {
        role: i % 2 === 0 ? 'assistant' : 'user',
        content: `Message ${i}`,
      });
    }
    console.log(`  ✅ Added 5 messages`);

    console.log('\nStep 3: Send GET /api/sessions/:id/messages');
    const listResult = await makeRequest('GET', `/api/sessions/${session.id}/messages`);
    console.log(`  Response status: ${listResult.status}`);

    console.log('\nStep 4: Verify response contains all 5 messages');
    if (listResult.data.messages && listResult.data.messages.length === 5) {
      console.log(`  ✅ Response contains 5 messages`);
    } else {
      throw new Error(`Expected 5 messages, got ${listResult.data.messages?.length || 0}`);
    }

    console.log('\nStep 5: Verify messages ordered by timestamp');
    const messages = listResult.data.messages;
    let ordered = true;
    for (let i = 1; i < messages.length; i++) {
      if (new Date(messages[i].timestamp) < new Date(messages[i - 1].timestamp)) {
        ordered = false;
        break;
      }
    }
    if (ordered) {
      console.log(`  ✅ Messages ordered by timestamp (ascending)`);
    } else {
      throw new Error('Messages not ordered by timestamp');
    }

    results.push({ feature: 35, passed: true });
    console.log('\n✅ PASSED: Feature 35\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 35 - ${error.message}\n`);
    results.push({ feature: 35, passed: false });
  }

  // Summary
  console.log('========================================');
  console.log('Test Summary');
  console.log('========================================');
  results.forEach((r) => {
    console.log(`Feature ${r.feature}: ${r.passed ? '✅ PASS' : '❌ FAIL'}`);
  });
  console.log(`\nTotal: ${results.filter((r) => r.passed).length}/${results.length} tests passed`);

  await prisma.$disconnect();
  process.exit(results.every((r) => r.passed) ? 0 : 1);
}

runTests().catch((error) => {
  console.error('Test execution failed:', error);
  prisma.$disconnect();
  process.exit(1);
});
