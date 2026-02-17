const http = require('http');

async function testBackend() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/health', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 200) {
            console.log('✅ Backend health check passed');
            resolve(true);
          } else {
            console.log('❌ Backend health check failed:', res.statusCode);
            resolve(false);
          }
        });
      })
      .on('error', (err) => {
        console.log('❌ Backend connection error:', err.message);
        resolve(false);
      });
  });
}

async function testFrontend() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:8085/', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode === 200 && data.includes('<!DOCTYPE html>')) {
            console.log('✅ Frontend loading successfully');
            resolve(true);
          } else {
            console.log('❌ Frontend check failed');
            resolve(false);
          }
        });
      })
      .on('error', (err) => {
        console.log('❌ Frontend connection error:', err.message);
        resolve(false);
      });
  });
}

async function testDeviceAPI() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      authToken: 'test-verification-token',
      hostname: 'Test-Device-Session45',
      platform: 'macos',
      type: 'desktop',
    });

    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/devices/register',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': postData.length,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode === 200) {
          const json = JSON.parse(data);
          if (json.device && json.device.id) {
            console.log('✅ Device registration API working');
            console.log('   Device ID:', json.device.id);
            resolve(true);
          } else {
            console.log('❌ Device registration response invalid');
            resolve(false);
          }
        } else {
          console.log('❌ Device registration failed:', res.statusCode);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log('❌ Device registration error:', err.message);
      resolve(false);
    });

    req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('🔍 Running verification tests...\n');

  const backendOk = await testBackend();
  const frontendOk = await testFrontend();
  const apiOk = await testDeviceAPI();

  console.log('\n📊 Results:');
  console.log('   Backend:', backendOk ? '✅' : '❌');
  console.log('   Frontend:', frontendOk ? '✅' : '❌');
  console.log('   Device API:', apiOk ? '✅' : '❌');

  if (backendOk && frontendOk && apiOk) {
    console.log('\n✅ All verification tests passed!');
    process.exit(0);
  } else {
    console.log('\n❌ Some tests failed');
    process.exit(1);
  }
}

runTests();
