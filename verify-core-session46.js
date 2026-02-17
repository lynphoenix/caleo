/**
 * Session 46 - Core Feature Verification Test
 * Verifies device registration and frontend loads properly
 */

const http = require('http');

async function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body ? JSON.parse(body) : null,
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body,
          });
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

async function verifyBackendHealth() {
  console.log('🔍 Test 1: Backend health check...');
  try {
    const result = await makeRequest({
      hostname: 'localhost',
      port: 3001,
      path: '/health',
      method: 'GET',
    });

    if (result.status === 200) {
      console.log('✅ Backend is healthy');
      return true;
    } else {
      console.log(`❌ Backend health check failed: ${result.status}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Backend health check error: ${error.message}`);
    return false;
  }
}

async function verifyDeviceRegistration() {
  console.log('\n🔍 Test 2: Device registration API...');
  try {
    const deviceData = {
      authToken: 'test-verification-token-' + Date.now(),
      hostname: 'Verification-Device',
      platform: 'macos',
      type: 'desktop',
    };

    const result = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/devices/register',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      },
      deviceData
    );

    if (result.status === 200 && result.body && result.body.device) {
      console.log('✅ Device registration successful');
      console.log(`   Device ID: ${result.body.device.id}`);
      console.log(`   Status: ${result.body.device.status}`);
      return true;
    } else {
      console.log(`❌ Device registration failed: ${result.status}`);
      console.log(`   Response:`, result.body);
      return false;
    }
  } catch (error) {
    console.log(`❌ Device registration error: ${error.message}`);
    return false;
  }
}

async function verifyFrontendLoads() {
  console.log('\n🔍 Test 3: Frontend server responds...');
  try {
    const result = await makeRequest({
      hostname: 'localhost',
      port: 8085,
      path: '/',
      method: 'GET',
    });

    if (result.status === 200) {
      console.log('✅ Frontend server responds');
      return true;
    } else {
      console.log(`❌ Frontend server error: ${result.status}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Frontend server error: ${error.message}`);
    return false;
  }
}

async function runVerification() {
  console.log('='.repeat(60));
  console.log('SESSION 46 - CORE FEATURE VERIFICATION');
  console.log('='.repeat(60));

  const results = {
    backendHealth: await verifyBackendHealth(),
    deviceRegistration: await verifyDeviceRegistration(),
    frontendLoads: await verifyFrontendLoads(),
  };

  console.log('\n' + '='.repeat(60));
  console.log('VERIFICATION RESULTS');
  console.log('='.repeat(60));

  const passed = Object.values(results).filter((r) => r).length;
  const total = Object.values(results).length;

  console.log(`\n${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('\n✅ ALL CORE FEATURES WORKING - Safe to proceed with new features');
    process.exit(0);
  } else {
    console.log('\n❌ SOME CORE FEATURES BROKEN - Must fix before new work');
    console.log('\nFailed tests:');
    Object.entries(results).forEach(([name, passed]) => {
      if (!passed) {
        console.log(`  - ${name}`);
      }
    });
    process.exit(1);
  }
}

runVerification();
