// Simple verification without browser automation
const http = require('http');

console.log('🧪 Simple Core Feature Verification\n');
console.log('Testing servers are responding...\n');

async function testEndpoint(port, path, name) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: port,
        path: path,
        method: 'GET',
        timeout: 5000,
      },
      (res) => {
        if (res.statusCode === 200 || res.statusCode === 304) {
          console.log(`✅ ${name} - Status: ${res.statusCode}`);
          resolve();
        } else {
          reject(new Error(`${name} returned status: ${res.statusCode}`));
        }
        res.resume(); // Consume response data
      }
    );

    req.on('error', (err) => {
      reject(new Error(`${name} error: ${err.message}`));
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`${name} timeout`));
    });

    req.end();
  });
}

(async () => {
  try {
    console.log('Test 1: Backend Health Check');
    await testEndpoint(3001, '/api/health', 'Backend /api/health');

    console.log('\nTest 2: Frontend Serving');
    await testEndpoint(8085, '/', 'Frontend /');

    console.log('\n' + '='.repeat(60));
    console.log('✅ CORE VERIFICATION PASSED');
    console.log('='.repeat(60));
    console.log('\nBoth servers are responding correctly.');
    console.log('✓ Backend API: http://localhost:3001');
    console.log('✓ Frontend: http://localhost:8085');
    console.log('\nReady to implement features!');

    process.exit(0);
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌ VERIFICATION FAILED');
    console.error('='.repeat(60));
    console.error('\nError:', error.message);
    console.error('\nServers may still be starting up. Please wait 10 seconds and try again.');
    process.exit(1);
  }
})();
