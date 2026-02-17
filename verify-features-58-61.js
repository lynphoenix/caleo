/**
 * Verification script for JWT Authentication Features (58-61)
 * Tests JWT token generation, validation, expiration, and malformed token handling
 */

import jwt from 'jsonwebtoken';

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
  58: false,
  59: false,
  60: false,
  61: false,
};

console.log('========================================');
console.log('JWT Authentication Tests');
console.log('Testing Features 58-61');
console.log('========================================\n');

// Feature 58: JWT token generation for authenticated users
console.log('=== Feature 58: JWT token generation for authenticated users ===\n');

try {
  const testEmail = `test-${Date.now()}@example.com`;
  const testName = 'Test User';
  const testPassword = 'password123';

  console.log('Step 1: Create user account');
  const registerRes = await request('POST', '/api/auth/register', {
    email: testEmail,
    name: testName,
    password: testPassword,
  });

  console.log(`  Response status: ${registerRes.status}`);
  if (registerRes.status !== 201) {
    throw new Error(`Expected 201, got ${registerRes.status}`);
  }
  console.log('  ✅ User created with status 201\n');

  console.log('Step 2: Generate JWT token for user');
  if (!registerRes.data.token) {
    throw new Error('No token in response');
  }
  const token = registerRes.data.token;
  console.log(`  ✅ Token generated: ${token.substring(0, 20)}...\n`);

  console.log('Step 3: Verify token contains user ID');
  // Decode token (base64 decode the payload)
  const [, payloadB64] = token.split('.');
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString());

  if (!payload.userId) {
    throw new Error('Token does not contain userId');
  }
  console.log(`  ✅ Token contains userId: ${payload.userId}\n`);

  console.log('Step 4: Verify token has expiration');
  if (!payload.exp) {
    throw new Error('Token does not have expiration');
  }
  const expiresIn = new Date(payload.exp * 1000);
  console.log(`  ✅ Token expires at: ${expiresIn.toISOString()}\n`);

  console.log('Step 5: Verify token can be decoded');
  const verifyRes = await request('POST', '/api/auth/verify', {
    token: token,
  });

  if (verifyRes.status !== 200 || !verifyRes.data.valid) {
    throw new Error('Token verification failed');
  }
  console.log(`  ✅ Token verified successfully\n`);

  console.log('✅ PASSED: Feature 58\n');
  results[58] = true;

  // Store token and userId for next tests
  global.testToken = token;
  global.testUserId = payload.userId;
  global.testEmail = testEmail;
} catch (error) {
  console.log(`❌ FAILED: Feature 58 - ${error.message}\n`);
}

// Feature 59: JWT token validation accepts valid tokens
console.log('=== Feature 59: JWT token validation accepts valid tokens ===\n');

try {
  console.log('Step 1: Use valid token from previous test');
  if (!global.testToken) {
    throw new Error('No test token available');
  }
  console.log(`  ✅ Token available: ${global.testToken.substring(0, 20)}...\n`);

  console.log('Step 2: Call /api/auth/verify with valid token');
  const verifyRes = await request('POST', '/api/auth/verify', {
    token: global.testToken,
  });
  console.log(`  Response status: ${verifyRes.status}`);

  console.log('Step 3: Verify response status is 200');
  if (verifyRes.status !== 200) {
    throw new Error(`Expected 200, got ${verifyRes.status}`);
  }
  console.log('  ✅ Status is 200\n');

  console.log('Step 4: Verify response contains valid=true and payload');
  if (!verifyRes.data.valid) {
    throw new Error('Response does not indicate token is valid');
  }
  if (!verifyRes.data.payload || !verifyRes.data.payload.userId) {
    throw new Error('Response does not contain valid payload');
  }
  console.log('  ✅ Token is valid and payload returned\n');

  console.log('✅ PASSED: Feature 59\n');
  results[59] = true;
} catch (error) {
  console.log(`❌ FAILED: Feature 59 - ${error.message}\n`);
}

// Feature 60: JWT token validation rejects expired tokens
console.log('=== Feature 60: JWT token validation rejects expired tokens ===\n');

try {
  console.log('Step 1: Generate token with 1 second expiration');

  // We need to create a special endpoint or modify config temporarily
  // For now, we'll create an expired token manually using jwt library
  const expiredToken = jwt.sign(
    { userId: global.testUserId || 'test-user-id' },
    'your-secret-key-change-this-in-production',
    { expiresIn: '1s' }
  );
  console.log(`  ✅ Expired token created: ${expiredToken.substring(0, 20)}...\n`);

  console.log('Step 2: Wait for token to expire (2 seconds)');
  await new Promise((resolve) => setTimeout(resolve, 2000));
  console.log('  ✅ Waited 2 seconds\n');

  console.log('Step 3: Call /api/auth/verify with expired token');
  const verifyRes = await request('POST', '/api/auth/verify', {
    token: expiredToken,
  });
  console.log(`  Response status: ${verifyRes.status}`);

  console.log('Step 4: Verify response status is 401');
  if (verifyRes.status !== 401) {
    throw new Error(`Expected 401, got ${verifyRes.status}`);
  }
  console.log('  ✅ Status is 401\n');

  console.log('Step 5: Verify error message mentions expiration');
  const errorMessage = verifyRes.data.error || verifyRes.data.message || '';
  if (!errorMessage.toLowerCase().includes('expire')) {
    throw new Error(`Error message does not mention expiration: ${errorMessage}`);
  }
  console.log(`  ✅ Error message: "${errorMessage}"\n`);

  console.log('✅ PASSED: Feature 60\n');
  results[60] = true;
} catch (error) {
  console.log(`❌ FAILED: Feature 60 - ${error.message}\n`);
}

// Feature 61: JWT token validation rejects malformed tokens
console.log('=== Feature 61: JWT token validation rejects malformed tokens ===\n');

try {
  console.log('Step 1: Create malformed token (invalid format)');
  const malformedToken = 'this-is-not-a-valid-jwt-token';
  console.log(`  Malformed token: ${malformedToken}\n`);

  console.log('Step 2: Call /api/auth/verify with malformed token');
  const verifyRes = await request('POST', '/api/auth/verify', {
    token: malformedToken,
  });
  console.log(`  Response status: ${verifyRes.status}`);

  console.log('Step 3: Verify response status is 401');
  if (verifyRes.status !== 401) {
    throw new Error(`Expected 401, got ${verifyRes.status}`);
  }
  console.log('  ✅ Status is 401\n');

  console.log('Step 4: Verify error message indicates invalid token');
  const errorMessage = verifyRes.data.error || verifyRes.data.message || '';
  if (
    !errorMessage.toLowerCase().includes('invalid') &&
    !errorMessage.toLowerCase().includes('malformed')
  ) {
    throw new Error(`Error message does not mention invalid/malformed: ${errorMessage}`);
  }
  console.log(`  ✅ Error message: "${errorMessage}"\n`);

  console.log('✅ PASSED: Feature 61\n');
  results[61] = true;
} catch (error) {
  console.log(`❌ FAILED: Feature 61 - ${error.message}\n`);
}

// Summary
console.log('========================================');
console.log('Test Summary');
console.log('========================================');
console.log(`Feature 58: ${results[58] ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Feature 59: ${results[59] ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Feature 60: ${results[60] ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Feature 61: ${results[61] ? '✅ PASS' : '❌ FAIL'}`);
console.log('');

const passed = Object.values(results).filter(Boolean).length;
const total = Object.keys(results).length;
console.log(`Total: ${passed}/${total} tests passed`);

process.exit(passed === total ? 0 : 1);
