/**
 * Feature Verification Script: Features 39-46
 * Permission API Features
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

console.log('========================================');
console.log('Permission API Tests');
console.log('Testing Features 39-46');
console.log('========================================\n');

// Feature 39: Permission creation API creates pending permission
async function testFeature39() {
  console.log('=== Feature 39: Permission creation API creates pending permission ===\n');

  try {
    // Step 1: Create session
    console.log('Step 1: Create session');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);
    console.log('  ✅ Session created\n');

    // Step 2: Send POST /api/permissions with permission data
    console.log('Step 2: Send POST /api/permissions with permission data');
    const permissionData = {
      sessionId: session.id,
      action: 'git_commit',
      prompt: 'Proceed with git commit?',
      timeout: 30000,
    };

    const { status, data } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify(permissionData),
    });
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response status is 201
    console.log('Step 3: Verify response status is 201');
    if (status !== 201) {
      throw new Error(`Expected status 201, got ${status}`);
    }
    console.log('  ✅ Status is 201\n');

    // Step 4: Verify permission.status is 'pending'
    console.log('Step 4: Verify permission.status is "pending"');
    if (data.permission.status !== 'pending') {
      throw new Error(`Expected status "pending", got "${data.permission.status}"`);
    }
    console.log('  ✅ Permission status is "pending"\n');

    // Step 5: Verify permission.action stored correctly
    console.log('Step 5: Verify permission.action stored correctly');
    if (data.permission.action !== 'git_commit') {
      throw new Error(`Expected action "git_commit", got "${data.permission.action}"`);
    }
    console.log('  ✅ Permission action is "git_commit"\n');

    console.log('✅ PASSED: Feature 39\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 39`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 40: Permission creation requires session ID
async function testFeature40() {
  console.log('=== Feature 40: Permission creation requires session ID ===\n');

  try {
    // Step 1: Send POST /api/permissions without sessionId
    console.log('Step 1: Send POST /api/permissions without sessionId');
    const device = await createTestDevice();

    const { status, data } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({
        action: 'git_commit',
        prompt: 'Test prompt',
      }),
    });
    console.log(`  Response status: ${status}\n`);

    // Step 2: Verify response status is 400
    console.log('Step 2: Verify response status is 400');
    if (status !== 400) {
      throw new Error(`Expected status 400, got ${status}`);
    }
    console.log('  ✅ Status is 400\n');

    // Step 3: Verify error message indicates missing sessionId
    console.log('Step 3: Verify error message indicates missing sessionId');
    if (!data.error || !data.details) {
      throw new Error('Expected validation error with details');
    }
    console.log('  ✅ Validation error returned\n');

    console.log('✅ PASSED: Feature 40\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 40`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 41: Permission creation requires action field
async function testFeature41() {
  console.log('=== Feature 41: Permission creation requires action field ===\n');

  try {
    // Step 1: Send POST /api/permissions without action
    console.log('Step 1: Send POST /api/permissions without action');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    const { status, data } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({
        sessionId: session.id,
        prompt: 'Test prompt',
      }),
    });
    console.log(`  Response status: ${status}\n`);

    // Step 2: Verify response status is 400
    console.log('Step 2: Verify response status is 400');
    if (status !== 400) {
      throw new Error(`Expected status 400, got ${status}`);
    }
    console.log('  ✅ Status is 400\n');

    // Step 3: Verify error message indicates missing action
    console.log('Step 3: Verify error message indicates missing action');
    if (!data.error || !data.details) {
      throw new Error('Expected validation error with details');
    }
    console.log('  ✅ Validation error returned\n');

    console.log('✅ PASSED: Feature 41\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 41`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 42: Permission approval API updates status to approved
async function testFeature42() {
  console.log('=== Feature 42: Permission approval API updates status to approved ===\n');

  try {
    // Step 1: Create pending permission
    console.log('Step 1: Create pending permission');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    const { data: createData } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({
        sessionId: session.id,
        action: 'git_commit',
        prompt: 'Test prompt',
      }),
    });

    const permissionId = createData.permission.id;
    console.log('  ✅ Permission created\n');

    // Step 2: Send POST /api/permissions/:id/respond with approved=true
    console.log('Step 2: Send POST /api/permissions/:id/respond with approved=true');
    const { status, data } = await makeRequest(`/api/permissions/${permissionId}/respond`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({ approved: true }),
    });
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response status is 200
    console.log('Step 3: Verify response status is 200');
    if (status !== 200) {
      throw new Error(`Expected status 200, got ${status}`);
    }
    console.log('  ✅ Status is 200\n');

    // Step 4: Verify permission.status is 'approved'
    console.log('Step 4: Verify permission.status is "approved"');
    if (data.permission.status !== 'approved') {
      throw new Error(`Expected status "approved", got "${data.permission.status}"`);
    }
    console.log('  ✅ Permission status is "approved"\n');

    // Step 5: Verify permission.approved is true
    console.log('Step 5: Verify permission.approved is true');
    if (data.permission.approved !== true) {
      throw new Error(`Expected approved=true, got ${data.permission.approved}`);
    }
    console.log('  ✅ Permission.approved is true\n');

    console.log('✅ PASSED: Feature 42\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 42`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 43: Permission rejection API updates status to rejected
async function testFeature43() {
  console.log('=== Feature 43: Permission rejection API updates status to rejected ===\n');

  try {
    // Step 1: Create pending permission
    console.log('Step 1: Create pending permission');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    const { data: createData } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({
        sessionId: session.id,
        action: 'file_delete',
        prompt: 'Delete file?',
      }),
    });

    const permissionId = createData.permission.id;
    console.log('  ✅ Permission created\n');

    // Step 2: Send POST /api/permissions/:id/respond with approved=false
    console.log('Step 2: Send POST /api/permissions/:id/respond with approved=false');
    const { status, data } = await makeRequest(`/api/permissions/${permissionId}/respond`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({ approved: false }),
    });
    console.log(`  Response status: ${status}\n`);

    // Step 3: Verify response status is 200
    console.log('Step 3: Verify response status is 200');
    if (status !== 200) {
      throw new Error(`Expected status 200, got ${status}`);
    }
    console.log('  ✅ Status is 200\n');

    // Step 4: Verify permission.status is 'rejected'
    console.log('Step 4: Verify permission.status is "rejected"');
    if (data.permission.status !== 'rejected') {
      throw new Error(`Expected status "rejected", got "${data.permission.status}"`);
    }
    console.log('  ✅ Permission status is "rejected"\n');

    // Step 5: Verify permission.approved is false
    console.log('Step 5: Verify permission.approved is false');
    if (data.permission.approved !== false) {
      throw new Error(`Expected approved=false, got ${data.permission.approved}`);
    }
    console.log('  ✅ Permission.approved is false\n');

    console.log('✅ PASSED: Feature 43\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 43`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 44: Permission timeout after configured duration
async function testFeature44() {
  console.log('=== Feature 44: Permission timeout after configured duration ===\n');

  try {
    // Step 1: Create permission with timeout=100ms
    console.log('Step 1: Create permission with timeout=100ms');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    const { data: createData } = await makeRequest('/api/permissions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
      body: JSON.stringify({
        sessionId: session.id,
        action: 'test_action',
        prompt: 'Test timeout',
        timeout: 100,
      }),
    });

    const permissionId = createData.permission.id;
    console.log('  ✅ Permission created with 100ms timeout\n');

    // Step 2: Wait 150ms without responding
    console.log('Step 2: Wait 150ms without responding');
    await new Promise((resolve) => setTimeout(resolve, 150));
    console.log('  ✅ Waited 150ms\n');

    // Step 3: Query permission status
    console.log('Step 3: Query permission status');
    const { status, data } = await makeRequest(`/api/permissions/${permissionId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
    });
    console.log(`  Response status: ${status}\n`);

    // Step 4: Verify permission.status is 'timeout'
    console.log('Step 4: Verify permission.status is "timeout"');
    if (data.permission.status !== 'timeout') {
      throw new Error(`Expected status "timeout", got "${data.permission.status}"`);
    }
    console.log('  ✅ Permission status is "timeout"\n');

    // Step 5: Verify permission.approved is null
    console.log('Step 5: Verify permission.approved is null');
    if (data.permission.approved !== null) {
      throw new Error(`Expected approved=null, got ${data.permission.approved}`);
    }
    console.log('  ✅ Permission.approved is null\n');

    console.log('✅ PASSED: Feature 44\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 44`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 45: Permission list API returns pending permissions
async function testFeature45() {
  console.log('=== Feature 45: Permission list API returns pending permissions ===\n');

  try {
    // Step 1: Create 3 pending permissions
    console.log('Step 1: Create 3 pending permissions');
    const device = await createTestDevice();
    const session = await createTestSession(device.id);

    for (let i = 0; i < 3; i++) {
      await makeRequest('/api/permissions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
        body: JSON.stringify({
          sessionId: session.id,
          action: `action_${i}`,
          prompt: `Pending permission ${i}`,
        }),
      });
    }
    console.log('  ✅ Created 3 pending permissions\n');

    // Step 2: Create 2 approved permissions
    console.log('Step 2: Create 2 approved permissions');
    for (let i = 0; i < 2; i++) {
      const { data: createData } = await makeRequest('/api/permissions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
        body: JSON.stringify({
          sessionId: session.id,
          action: `approved_action_${i}`,
          prompt: `Approved permission ${i}`,
        }),
      });

      await makeRequest(`/api/permissions/${createData.permission.id}/respond`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
        body: JSON.stringify({ approved: true }),
      });
    }
    console.log('  ✅ Created 2 approved permissions\n');

    // Step 3: Send GET /api/permissions?status=pending
    console.log('Step 3: Send GET /api/permissions?status=pending');
    const { status, data } = await makeRequest(
      `/api/permissions?status=pending&sessionId=${session.id}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
      }
    );
    console.log(`  Response status: ${status}\n`);

    // Step 4: Verify response contains only 3 pending permissions
    console.log('Step 4: Verify response contains only 3 pending permissions');
    if (data.permissions.length !== 3) {
      throw new Error(`Expected 3 pending permissions, got ${data.permissions.length}`);
    }
    console.log('  ✅ Response contains 3 pending permissions\n');

    // Step 5: Verify approved permissions not included
    console.log('Step 5: Verify approved permissions not included');
    const hasApproved = data.permissions.some((p) => p.status === 'approved');
    if (hasApproved) {
      throw new Error('Approved permissions should not be included');
    }
    console.log('  ✅ No approved permissions in response\n');

    console.log('✅ PASSED: Feature 45\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 45`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

// Feature 46: Permission list API filters by session ID
async function testFeature46() {
  console.log('=== Feature 46: Permission list API filters by session ID ===\n');

  try {
    // Step 1: Create session A and session B
    console.log('Step 1: Create session A and session B');
    const device = await createTestDevice();
    const sessionA = await createTestSession(device.id);
    const sessionB = await createTestSession(device.id);
    console.log('  ✅ Created two sessions\n');

    // Step 2: Create permissions for both sessions
    console.log('Step 2: Create permissions for both sessions');
    // Session A: 3 permissions
    for (let i = 0; i < 3; i++) {
      await makeRequest('/api/permissions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
        body: JSON.stringify({
          sessionId: sessionA.id,
          action: `session_a_action_${i}`,
          prompt: `Session A permission ${i}`,
        }),
      });
    }

    // Session B: 2 permissions
    for (let i = 0; i < 2; i++) {
      await makeRequest('/api/permissions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${device.authToken}`,
        },
        body: JSON.stringify({
          sessionId: sessionB.id,
          action: `session_b_action_${i}`,
          prompt: `Session B permission ${i}`,
        }),
      });
    }
    console.log('  ✅ Created 3 permissions for session A, 2 for session B\n');

    // Step 3: Query permissions for session A
    console.log('Step 3: Query permissions for session A');
    const { status, data } = await makeRequest(`/api/permissions?sessionId=${sessionA.id}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${device.authToken}`,
      },
    });
    console.log(`  Response status: ${status}\n`);

    // Step 4: Verify only session A permissions returned
    console.log('Step 4: Verify only session A permissions returned');
    if (data.permissions.length !== 3) {
      throw new Error(`Expected 3 permissions, got ${data.permissions.length}`);
    }

    const allSessionA = data.permissions.every((p) => p.sessionId === sessionA.id);
    if (!allSessionA) {
      throw new Error('Some permissions do not belong to session A');
    }
    console.log('  ✅ All 3 permissions belong to session A\n');

    console.log('✅ PASSED: Feature 46\n');
    return true;
  } catch (error) {
    console.log(`❌ FAILED: Feature 46`);
    console.log(`Error: ${error.message}\n`);
    return false;
  }
}

async function main() {
  try {
    const results = {
      39: await testFeature39(),
      40: await testFeature40(),
      41: await testFeature41(),
      42: await testFeature42(),
      43: await testFeature43(),
      44: await testFeature44(),
      45: await testFeature45(),
      46: await testFeature46(),
    };

    console.log('========================================');
    console.log('Test Summary');
    console.log('========================================');
    console.log(`Feature 39: ${results[39] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 40: ${results[40] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 41: ${results[41] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 42: ${results[42] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 43: ${results[43] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 44: ${results[44] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 45: ${results[45] ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 46: ${results[46] ? '✅ PASS' : '❌ FAIL'}`);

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
