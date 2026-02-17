const http = require('http');

console.log('🧪 Verifying Core Features...\n');

// Test 1: Backend health check
function testBackendHealth() {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/health',
        method: 'GET',
        timeout: 5000,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 200) {
            console.log('✅ Backend health check PASSED');
            resolve();
          } else {
            reject(new Error(`Backend returned status: ${res.statusCode}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
    req.end();
  });
}

// Test 2: Frontend serving
function testFrontend() {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 8085,
        path: '/',
        method: 'GET',
        timeout: 5000,
      },
      (res) => {
        if (res.statusCode === 200) {
          console.log('✅ Frontend serving PASSED');
          resolve();
        } else {
          reject(new Error(`Frontend returned status: ${res.statusCode}`));
        }
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
    req.end();
  });
}

// Run tests
(async () => {
  try {
    await testBackendHealth();
    await testFrontend();
    console.log('\n✅ All core server checks PASSED\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Verification FAILED:', error.message);
    process.exit(1);
  }
})();
