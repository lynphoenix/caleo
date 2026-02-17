const http = require('http');

console.log('=== Session 37 Verification Test ===\n');

async function testEndpoint(host, port, path, description) {
  return new Promise((resolve) => {
    const req = http
      .get(`http://${host}:${port}${path}`, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 200) {
            console.log(`✅ ${description}`);
            console.log(`   Status: ${res.statusCode}`);
            console.log(`   Response: ${data.substring(0, 100)}...`);
            resolve(true);
          } else {
            console.log(`⚠️  ${description}`);
            console.log(`   Status: ${res.statusCode}`);
            resolve(false);
          }
        });
      })
      .on('error', (err) => {
        console.log(`❌ ${description}`);
        console.log(`   Error: ${err.message || err.code || JSON.stringify(err)}`);
        console.log(`   Full error:`, err);
        resolve(false);
      });

    req.setTimeout(5000, () => {
      req.destroy();
      console.log(`❌ ${description} - Timeout`);
      resolve(false);
    });
  });
}

async function runTests() {
  console.log('Testing Backend API (Port 3001):\n');

  // Test 1: Health endpoint
  await testEndpoint('localhost', 3001, '/health', 'Backend health check');

  console.log('\n');

  // Test 2: Frontend
  console.log('Testing Frontend (Port 8085):\n');
  await testEndpoint('localhost', 8085, '/', 'Frontend loads');

  console.log('\n=== Verification Complete ===');
}

runTests();
