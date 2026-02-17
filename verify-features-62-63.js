/**
 * Verification script for API Authorization Features (62-63)
 * Tests that users cannot access other users' devices and sessions
 */

const API_BASE = 'http://localhost:3001';

// Helper function to make HTTP requests
async function request(method, path, body = null, headers = {}) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, options);
  const data = await response.json().catch(() => ({}));

  return { status: response.status, data };
}

// Test results
const results = {
  62: false,
  63: false,
};

console.log('========================================');
console.log('API Authorization Tests');
console.log('Testing Features 62-63');
console.log('========================================\n');

// Feature 62: API authorization prevents access to other users' devices
console.log("=== Feature 62: API authorization prevents access to other users' devices ===\n");

try {
  console.log('Step 1: Create user A and user B');

  // Create user A
  const userAEmail = `user-a-${Date.now()}@example.com`;
  const registerARes = await request('POST', '/api/auth/register', {
    email: userAEmail,
    name: 'User A',
    password: 'password123',
  });

  if (registerARes.status !== 201) {
    throw new Error(`Failed to create user A: ${registerARes.status}`);
  }

  const userAToken = registerARes.data.token;
  const userAId = registerARes.data.user.id;
  console.log(`  ✅ User A created: ${userAId}`);

  // Create user B
  const userBEmail = `user-b-${Date.now()}@example.com`;
  const registerBRes = await request('POST', '/api/auth/register', {
    email: userBEmail,
    name: 'User B',
    password: 'password123',
  });

  if (registerBRes.status !== 201) {
    throw new Error(`Failed to create user B: ${registerBRes.status}`);
  }

  const userBToken = registerBRes.data.token;
  const userBId = registerBRes.data.user.id;
  console.log(`  ✅ User B created: ${userBId}\n`);

  console.log('Step 2: User A creates device');

  // Generate authToken for user A (in real app, this would be stored)
  const userAAuthToken = `auth-token-a-${Date.now()}`;

  const deviceRes = await request('POST', '/api/devices/register', {
    authToken: userAAuthToken,
    hostname: 'User-A-MacBook',
    platform: 'macos',
    type: 'laptop',
  });

  if (deviceRes.status !== 200) {
    throw new Error(`Failed to create device: ${deviceRes.status}`);
  }

  const deviceId = deviceRes.data.device.id;
  console.log(`  ✅ Device created: ${deviceId}\n`);

  console.log("Step 3: User B attempts to access user A's device");

  const accessAttempt = await request('GET', `/api/devices/${deviceId}`, null, {
    Authorization: `Bearer ${userBToken}`,
  });

  console.log(`  Response status: ${accessAttempt.status}`);

  console.log('Step 4: Verify request returns 403');

  if (accessAttempt.status !== 403) {
    throw new Error(`Expected 403, got ${accessAttempt.status}`);
  }
  console.log('  ✅ Status is 403 (Forbidden)\n');

  console.log('Step 5: Verify error indicates insufficient permissions');

  const errorMessage = accessAttempt.data.error || accessAttempt.data.message || '';
  if (
    !errorMessage.toLowerCase().includes('permission') &&
    !errorMessage.toLowerCase().includes('forbidden')
  ) {
    throw new Error(`Error message does not indicate insufficient permissions: ${errorMessage}`);
  }
  console.log(`  ✅ Error message: "${errorMessage}"\n`);

  console.log('✅ PASSED: Feature 62\n');
  results[62] = true;

  // Store for next test
  global.userAToken = userAToken;
  global.userBToken = userBToken;
  global.deviceId = deviceId;
} catch (error) {
  console.log(`❌ FAILED: Feature 62 - ${error.message}\n`);
}

// Feature 63: API authorization prevents access to other users' sessions
console.log("=== Feature 63: API authorization prevents access to other users' sessions ===\n");

try {
  console.log('Step 1: User A creates session');

  if (!global.deviceId || !global.userAToken) {
    throw new Error('Missing device or user A token from previous test');
  }

  const sessionRes = await request('POST', '/api/sessions', {
    deviceId: global.deviceId,
    title: 'User A Session',
    workingDirectory: '/home/usera/project',
  });

  if (sessionRes.status !== 201) {
    throw new Error(`Failed to create session: ${sessionRes.status}`);
  }

  const sessionId = sessionRes.data.session.id;
  console.log(`  ✅ Session created: ${sessionId}\n`);

  console.log("Step 2: User B attempts to access user A's session");

  const accessAttempt = await request('GET', `/api/sessions/${sessionId}`, null, {
    Authorization: `Bearer ${global.userBToken}`,
  });

  console.log(`  Response status: ${accessAttempt.status}`);

  console.log('Step 3: Verify request returns 403');

  if (accessAttempt.status !== 403) {
    throw new Error(`Expected 403, got ${accessAttempt.status}`);
  }
  console.log('  ✅ Status is 403 (Forbidden)\n');

  console.log('Step 4: Verify session data not exposed');

  // The response should not contain session data
  if (accessAttempt.data.session) {
    throw new Error('Session data was exposed to unauthorized user');
  }
  console.log('  ✅ Session data not exposed\n');

  console.log('✅ PASSED: Feature 63\n');
  results[63] = true;
} catch (error) {
  console.log(`❌ FAILED: Feature 63 - ${error.message}\n`);
}

// Summary
console.log('========================================');
console.log('Test Summary');
console.log('========================================');
console.log(`Feature 62: ${results[62] ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Feature 63: ${results[63] ? '✅ PASS' : '❌ FAIL'}`);
console.log('');

const passed = Object.values(results).filter(Boolean).length;
const total = Object.keys(results).length;
console.log(`Total: ${passed}/${total} tests passed`);

process.exit(passed === total ? 0 : 1);
