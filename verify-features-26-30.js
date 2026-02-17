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

// Test runner
async function runTests() {
  console.log('========================================');
  console.log('Session Management API Tests (Extended)');
  console.log('Testing Features 26-30');
  console.log('========================================\n');

  const results = [];

  // Feature 26: Session list API filters by device ID
  try {
    console.log('=== Feature 26: Session list API filters by device ID ===\n');

    console.log('Step 1: Create device A and device B');
    const deviceA = await createTestDevice('device-a');
    const deviceB = await createTestDevice('device-b');
    console.log(`  ✅ Device A created: ${deviceA.id}`);
    console.log(`  ✅ Device B created: ${deviceB.id}`);

    console.log('\nStep 2: Create sessions for both devices');
    const sessionA1 = await createTestSession(deviceA.id, { title: 'A Session 1' });
    const sessionA2 = await createTestSession(deviceA.id, { title: 'A Session 2' });
    const sessionB1 = await createTestSession(deviceB.id, { title: 'B Session 1' });
    console.log(`  ✅ Created 2 sessions for device A`);
    console.log(`  ✅ Created 1 session for device B`);

    console.log('\nStep 3: Query sessions for device A');
    const resultA = await makeRequest('GET', `/api/sessions?deviceId=${deviceA.id}`);
    console.log(`  Response status: ${resultA.status}`);

    console.log('\nStep 4: Verify only device A sessions returned');
    const deviceASessionIds = [sessionA1.id, sessionA2.id];
    const returnedIds = resultA.data.sessions.map((s) => s.id);
    const allASessionsPresent = deviceASessionIds.every((id) => returnedIds.includes(id));
    if (allASessionsPresent) {
      console.log(`  ✅ All device A sessions present`);
    } else {
      throw new Error('Not all device A sessions returned');
    }

    console.log('\nStep 5: Verify device B sessions not included');
    const hasBSession = resultA.data.sessions.some((s) => s.id === sessionB1.id);
    if (!hasBSession) {
      console.log(`  ✅ Device B sessions not included`);
    } else {
      throw new Error('Device B session incorrectly included');
    }

    results.push({ feature: 26, passed: true });
    console.log('\n✅ PASSED: Feature 26\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 26 - ${error.message}\n`);
    results.push({ feature: 26, passed: false });
  }

  // Feature 27: Session update API changes status to paused
  try {
    console.log('=== Feature 27: Session update API changes status to paused ===\n');

    console.log('Step 1: Create active session');
    const device = await createTestDevice('test-device-27');
    const session = await createTestSession(device.id);
    console.log(`  ✅ Active session created: ${session.id}`);

    console.log('\nStep 2: Send PATCH /api/sessions/:id with status="paused"');
    const updateResult = await makeRequest('PATCH', `/api/sessions/${session.id}`, {
      status: 'paused',
    });
    console.log(`  Response status: ${updateResult.status}`);

    console.log('\nStep 3: Verify response status is 200');
    if (updateResult.status === 200) {
      console.log(`  ✅ Status is 200`);
    } else {
      throw new Error(`Expected status 200, got ${updateResult.status}`);
    }

    console.log('\nStep 4: Verify session.status is "paused"');
    if (updateResult.data.session.status === 'paused') {
      console.log(`  ✅ session.status is "paused"`);
    } else {
      throw new Error(`Expected status "paused", got "${updateResult.data.session.status}"`);
    }

    console.log('\nStep 5: Query database, verify status persisted');
    const dbSession = await prisma.session.findUnique({
      where: { id: session.id },
    });
    if (dbSession.status === 'paused') {
      console.log(`  ✅ Database status is "paused"`);
    } else {
      throw new Error(`Database status is "${dbSession.status}", expected "paused"`);
    }

    results.push({ feature: 27, passed: true });
    console.log('\n✅ PASSED: Feature 27\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 27 - ${error.message}\n`);
    results.push({ feature: 27, passed: false });
  }

  // Feature 28: Session update API changes status to stopped
  try {
    console.log('=== Feature 28: Session update API changes status to stopped ===\n');

    console.log('Step 1: Create active session');
    const device = await createTestDevice('test-device-28');
    const session = await createTestSession(device.id);
    console.log(`  ✅ Active session created: ${session.id}`);

    console.log('\nStep 2: Send PATCH /api/sessions/:id with status="stopped"');
    const updateResult = await makeRequest('PATCH', `/api/sessions/${session.id}`, {
      status: 'stopped',
    });
    console.log(`  Response status: ${updateResult.status}`);

    console.log('\nStep 3: Verify response status is 200');
    if (updateResult.status === 200) {
      console.log(`  ✅ Status is 200`);
    } else {
      throw new Error(`Expected status 200, got ${updateResult.status}`);
    }

    console.log('\nStep 4: Verify session.status is "stopped"');
    if (updateResult.data.session.status === 'stopped') {
      console.log(`  ✅ session.status is "stopped"`);
    } else {
      throw new Error(`Expected status "stopped", got "${updateResult.data.session.status}"`);
    }

    console.log('\nStep 5: Verify session.endedAt timestamp set');
    if (updateResult.data.session.endedAt) {
      console.log(`  ✅ session.endedAt is set: ${updateResult.data.session.endedAt}`);
    } else {
      throw new Error('session.endedAt is not set');
    }

    results.push({ feature: 28, passed: true });
    console.log('\n✅ PASSED: Feature 28\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 28 - ${error.message}\n`);
    results.push({ feature: 28, passed: false });
  }

  // Feature 29: Session detail API returns full session data
  try {
    console.log('=== Feature 29: Session detail API returns full session data ===\n');

    console.log('Step 1: Create session with title and working directory');
    const device = await createTestDevice('test-device-29');
    const session = await createTestSession(device.id, {
      title: 'Detailed Test Session',
      workingDirectory: '/home/user/project',
    });
    console.log(`  ✅ Session created: ${session.id}`);

    console.log('\nStep 2: Send GET /api/sessions/:id');
    const detailResult = await makeRequest('GET', `/api/sessions/${session.id}`);
    console.log(`  Response status: ${detailResult.status}`);

    console.log('\nStep 3: Verify response contains all session fields');
    const requiredFields = [
      'id',
      'deviceId',
      'title',
      'workingDirectory',
      'status',
      'startedAt',
      'createdAt',
      'updatedAt',
    ];
    const missingFields = requiredFields.filter(
      (field) => !detailResult.data.session.hasOwnProperty(field)
    );
    if (missingFields.length === 0) {
      console.log(`  ✅ All required fields present`);
    } else {
      throw new Error(`Missing fields: ${missingFields.join(', ')}`);
    }

    console.log('\nStep 4: Verify title and workingDirectory correct');
    if (detailResult.data.session.title === 'Detailed Test Session') {
      console.log(`  ✅ Title is correct`);
    } else {
      throw new Error(
        `Title is "${detailResult.data.session.title}", expected "Detailed Test Session"`
      );
    }
    if (detailResult.data.session.workingDirectory === '/home/user/project') {
      console.log(`  ✅ workingDirectory is correct`);
    } else {
      throw new Error(`workingDirectory is "${detailResult.data.session.workingDirectory}"`);
    }

    console.log('\nStep 5: Verify timestamps present');
    if (detailResult.data.session.startedAt && detailResult.data.session.createdAt) {
      console.log(`  ✅ Timestamps present`);
    } else {
      throw new Error('Timestamps missing');
    }

    results.push({ feature: 29, passed: true });
    console.log('\n✅ PASSED: Feature 29\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 29 - ${error.message}\n`);
    results.push({ feature: 29, passed: false });
  }

  // Feature 30: Session detail API returns 404 for non-existent session
  try {
    console.log('=== Feature 30: Session detail API returns 404 for non-existent session ===\n');

    console.log('Step 1: Send GET /api/sessions/non-existent-id');
    const fakeId = '99999999-9999-9999-9999-999999999999';
    const detailResult = await makeRequest('GET', `/api/sessions/${fakeId}`);
    console.log(`  Response status: ${detailResult.status}`);

    console.log('\nStep 2: Verify response status is 404');
    if (detailResult.status === 404) {
      console.log(`  ✅ Status is 404`);
    } else {
      throw new Error(`Expected status 404, got ${detailResult.status}`);
    }

    console.log('\nStep 3: Verify error message indicates session not found');
    const errorMessage = detailResult.data.error || detailResult.data.message || '';
    if (
      errorMessage.toLowerCase().includes('session') &&
      errorMessage.toLowerCase().includes('not found')
    ) {
      console.log(`  ✅ Error message: "${errorMessage}"`);
    } else {
      throw new Error(`Error message doesn't indicate session not found: "${errorMessage}"`);
    }

    results.push({ feature: 30, passed: true });
    console.log('\n✅ PASSED: Feature 30\n');
  } catch (error) {
    console.log(`\n❌ FAILED: Feature 30 - ${error.message}\n`);
    results.push({ feature: 30, passed: false });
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
