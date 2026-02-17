/**
 * Comprehensive Device Registration Tests
 * Tests Features 9-15 from feature_list.json
 */

const http = require('http');
const { PrismaClient } = require('./packages/backend/node_modules/.prisma/client');

const prisma = new PrismaClient();
const API_URL = 'http://localhost:3001';

// Utility function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_URL);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

// Test Feature 9: Device registration with valid data returns 200
async function testFeature9() {
  console.log('\n=== Feature 9: Device registration with valid data returns 200 ===\n');

  const payload = {
    authToken: 'test-token-' + Date.now(),
    hostname: 'Test-MacBook-Pro',
    platform: 'macos',
    type: 'desktop',
  };

  console.log('Step 1: Send POST /api/devices/register with valid payload');
  const response = await makeRequest('POST', '/api/devices/register', payload);
  console.log(`  Response status: ${response.status}`);

  console.log('\nStep 2: Verify response status is 200');
  if (response.status === 200) {
    console.log('  ✅ Status is 200');
  } else {
    console.log(`  ❌ Expected 200, got ${response.status}`);
    console.log(`  Response: ${JSON.stringify(response.data, null, 2)}`);
    return false;
  }

  console.log('\nStep 3: Verify response contains device.id');
  if (response.data.device && response.data.device.id) {
    console.log(`  ✅ device.id exists: ${response.data.device.id}`);
  } else {
    console.log('  ❌ device.id not found in response');
    return false;
  }

  console.log('\nStep 4: Verify device.status is "online"');
  if (response.data.device.status === 'online') {
    console.log('  ✅ device.status is "online"');
  } else {
    console.log(`  ❌ Expected status "online", got "${response.data.device.status}"`);
    return false;
  }

  console.log('\n✅ PASSED: Feature 9');
  return { deviceId: response.data.device.id, authToken: payload.authToken };
}

// Test Feature 10: Device registration creates database record
async function testFeature10(deviceId) {
  console.log('\n=== Feature 10: Device registration creates database record ===\n');

  console.log('Step 1: Device registered via API (using previous test)');
  console.log(`  Device ID: ${deviceId}`);

  console.log('\nStep 2: Query database for device by ID');
  const device = await prisma.device.findUnique({
    where: { id: deviceId },
  });

  console.log('\nStep 3: Verify device record exists');
  if (device) {
    console.log('  ✅ Device record exists in database');
  } else {
    console.log('  ❌ Device record not found');
    return false;
  }

  console.log('\nStep 4: Verify all fields populated correctly');
  const requiredFields = ['id', 'userId', 'hostname', 'platform', 'type', 'status'];
  let allFieldsValid = true;

  for (const field of requiredFields) {
    if (device[field]) {
      console.log(`  ✅ ${field}: ${device[field]}`);
    } else {
      console.log(`  ❌ ${field} is missing or null`);
      allFieldsValid = false;
    }
  }

  if (!allFieldsValid) {
    return false;
  }

  console.log('\n✅ PASSED: Feature 10');
  return true;
}

// Test Feature 11: Device registration associates device with user
async function testFeature11() {
  console.log('\n=== Feature 11: Device registration associates device with user ===\n');

  const authToken = 'user-token-' + Date.now();

  console.log('Step 1: Create user with auth token (implicit via registration)');
  console.log(`  Auth token: ${authToken}`);

  console.log("\nStep 2: Register device with user's auth token");
  const payload = {
    authToken,
    hostname: 'User-Device',
    platform: 'linux',
  };
  const response = await makeRequest('POST', '/api/devices/register', payload);

  if (response.status !== 200) {
    console.log(`  ❌ Registration failed with status ${response.status}`);
    return false;
  }
  console.log(`  ✅ Device registered: ${response.data.device.id}`);

  console.log('\nStep 3: Verify device.userId matches user.id');
  const user = await prisma.user.findUnique({
    where: { authToken },
  });

  if (!user) {
    console.log('  ❌ User not found in database');
    return false;
  }

  if (response.data.device.userId === user.id) {
    console.log(`  ✅ device.userId matches user.id: ${user.id}`);
  } else {
    console.log(`  ❌ device.userId (${response.data.device.userId}) !== user.id (${user.id})`);
    return false;
  }

  console.log('\nStep 4: Verify user can query their devices');
  const userDevices = await prisma.device.findMany({
    where: { userId: user.id },
  });

  if (userDevices.length > 0) {
    console.log(`  ✅ User has ${userDevices.length} device(s)`);
  } else {
    console.log('  ❌ No devices found for user');
    return false;
  }

  console.log('\n✅ PASSED: Feature 11');
  return true;
}

// Test Feature 12: Device registration rejects missing auth token
async function testFeature12() {
  console.log('\n=== Feature 12: Device registration rejects missing auth token ===\n');

  console.log('Step 1: Send POST /api/devices/register without authToken');
  const payload = {
    hostname: 'Test-Device',
    platform: 'macos',
  };
  const response = await makeRequest('POST', '/api/devices/register', payload);

  console.log('\nStep 2: Verify response status is 400');
  if (response.status === 400) {
    console.log('  ✅ Status is 400 (Bad Request)');
  } else {
    console.log(`  ❌ Expected 400, got ${response.status}`);
    return false;
  }

  console.log('\nStep 3: Verify error message mentions authToken');
  const errorMessage = response.data.message || response.data.error || '';
  if (
    errorMessage.toLowerCase().includes('authtoken') ||
    errorMessage.toLowerCase().includes('required')
  ) {
    console.log(`  ✅ Error message mentions authToken: "${errorMessage}"`);
  } else {
    console.log(`  ❌ Error message doesn't mention authToken: "${errorMessage}"`);
    return false;
  }

  console.log('\n✅ PASSED: Feature 12');
  return true;
}

// Test Feature 13: Device registration rejects invalid platform
async function testFeature13() {
  console.log('\n=== Feature 13: Device registration rejects invalid platform ===\n');

  console.log('Step 1: Send POST /api/devices/register with invalid platform');
  const payload = {
    authToken: 'test-token-invalid-platform',
    hostname: 'Test-Device',
    platform: 'invalid-os',
  };
  const response = await makeRequest('POST', '/api/devices/register', payload);

  console.log('\nStep 2: Verify response status is 400');
  if (response.status === 400) {
    console.log('  ✅ Status is 400 (Bad Request)');
  } else {
    console.log(`  ❌ Expected 400, got ${response.status}`);
    return false;
  }

  console.log('\nStep 3: Verify error message mentions invalid platform');
  const errorMessage = response.data.message || response.data.error || '';
  if (errorMessage.toLowerCase().includes('platform')) {
    console.log(`  ✅ Error message mentions platform: "${errorMessage}"`);
  } else {
    console.log(`  ❌ Error message doesn't mention platform: "${errorMessage}"`);
    return false;
  }

  console.log('\n✅ PASSED: Feature 13');
  return true;
}

// Test Feature 14: Device registration supports macos platform
async function testFeature14() {
  console.log('\n=== Feature 14: Device registration supports macos platform ===\n');

  console.log('Step 1: Register device with platform="macos"');
  const payload = {
    authToken: 'test-token-macos-' + Date.now(),
    hostname: 'MacBook-Pro',
    platform: 'macos',
  };
  const response = await makeRequest('POST', '/api/devices/register', payload);

  console.log('\nStep 2: Verify response status is 200');
  if (response.status === 200) {
    console.log('  ✅ Status is 200');
  } else {
    console.log(`  ❌ Expected 200, got ${response.status}`);
    return false;
  }

  console.log('\nStep 3: Verify device.platform is "macos"');
  if (response.data.device.platform === 'macos') {
    console.log('  ✅ platform is "macos"');
  } else {
    console.log(`  ❌ Expected platform "macos", got "${response.data.device.platform}"`);
    return false;
  }

  console.log('\n✅ PASSED: Feature 14');
  return true;
}

// Test Feature 15: Device registration supports linux platform
async function testFeature15() {
  console.log('\n=== Feature 15: Device registration supports linux platform ===\n');

  console.log('Step 1: Register device with platform="linux"');
  const payload = {
    authToken: 'test-token-linux-' + Date.now(),
    hostname: 'Ubuntu-Server',
    platform: 'linux',
  };
  const response = await makeRequest('POST', '/api/devices/register', payload);

  console.log('\nStep 2: Verify response status is 200');
  if (response.status === 200) {
    console.log('  ✅ Status is 200');
  } else {
    console.log(`  ❌ Expected 200, got ${response.status}`);
    return false;
  }

  console.log('\nStep 3: Verify device.platform is "linux"');
  if (response.data.device.platform === 'linux') {
    console.log('  ✅ platform is "linux"');
  } else {
    console.log(`  ❌ Expected platform "linux", got "${response.data.device.platform}"`);
    return false;
  }

  console.log('\n✅ PASSED: Feature 15');
  return true;
}

// Main test runner
async function runAllTests() {
  console.log('========================================');
  console.log('Device Registration API Tests');
  console.log('Testing Features 9-15');
  console.log('========================================');

  const results = {
    9: false,
    10: false,
    11: false,
    12: false,
    13: false,
    14: false,
    15: false,
  };

  try {
    // Test Feature 9
    const feature9Result = await testFeature9();
    if (feature9Result) {
      results[9] = true;

      // Test Feature 10 (depends on Feature 9)
      const feature10Result = await testFeature10(feature9Result.deviceId);
      results[10] = feature10Result;
    }

    // Test Feature 11 (independent)
    results[11] = await testFeature11();

    // Test Feature 12 (independent)
    results[12] = await testFeature12();

    // Test Feature 13 (independent)
    results[13] = await testFeature13();

    // Test Feature 14 (independent)
    results[14] = await testFeature14();

    // Test Feature 15 (independent)
    results[15] = await testFeature15();
  } catch (error) {
    console.error('\n❌ Test error:', error);
  } finally {
    await prisma.$disconnect();
  }

  // Summary
  console.log('\n========================================');
  console.log('Test Summary');
  console.log('========================================');

  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;

  for (const [feature, passed] of Object.entries(results)) {
    console.log(`Feature ${feature}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  }

  console.log(`\nTotal: ${passedTests}/${totalTests} tests passed`);

  return results;
}

// Run tests
runAllTests().then((results) => {
  const allPassed = Object.values(results).every(Boolean);
  process.exit(allPassed ? 0 : 1);
});
