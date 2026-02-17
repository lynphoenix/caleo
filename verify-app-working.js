const http = require('http');

console.log('=== Verifying Caleo Application ===\n');

// Test 1: Backend Health
function testBackend() {
  return new Promise((resolve, reject) => {
    console.log('Test 1: Backend Health Check...');
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/health',
        method: 'GET',
        timeout: 5000,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 200) {
            console.log('✅ Backend is responding on port 3001');
            console.log(`   Response: ${data}\n`);
            resolve(true);
          } else {
            console.log(`❌ Backend returned status ${res.statusCode}\n`);
            resolve(false);
          }
        });
      }
    );

    req.on('error', (err) => {
      console.log(`❌ Backend connection failed: ${err.message}\n`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log('❌ Backend request timed out\n');
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// Test 2: Frontend Server
function testFrontend() {
  return new Promise((resolve, reject) => {
    console.log('Test 2: Frontend Server Check...');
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
          console.log('✅ Frontend is serving on port 8085');
          console.log(`   Content-Type: ${res.headers['content-type']}\n`);
          resolve(true);
        } else {
          console.log(`❌ Frontend returned status ${res.statusCode}\n`);
          resolve(false);
        }
        // Consume response
        res.on('data', () => {});
      }
    );

    req.on('error', (err) => {
      console.log(`❌ Frontend connection failed: ${err.message}\n`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log('❌ Frontend request timed out\n');
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

// Run tests
(async () => {
  const backendOk = await testBackend();
  const frontendOk = await testFrontend();

  console.log('=== Summary ===');
  console.log(`Backend:  ${backendOk ? '✅ OK' : '❌ FAILED'}`);
  console.log(`Frontend: ${frontendOk ? '✅ OK' : '❌ FAILED'}`);

  if (backendOk && frontendOk) {
    console.log('\n✅ Application is running correctly!');
    process.exit(0);
  } else {
    console.log('\n❌ Some services are not working!');
    process.exit(1);
  }
})();
