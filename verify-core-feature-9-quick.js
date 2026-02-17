const http = require('http');

async function testDeviceRegistration() {
  const postData = JSON.stringify({
    authToken: 'test-token-' + Date.now(),
    hostname: 'Test-MacBook-Pro',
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
      'Content-Length': Buffer.byteLength(postData),
    },
    timeout: 5000,
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          console.log('✅ Feature #9: Device registration');
          console.log('   Status:', res.statusCode);
          console.log('   Device ID:', data.device?.id);
          console.log('   Device Status:', data.device?.status);

          if (res.statusCode === 200 && data.device?.id && data.device?.status === 'online') {
            console.log('   ✅ TEST PASSED');
            resolve(true);
          } else {
            console.log('   ❌ TEST FAILED');
            resolve(false);
          }
        } catch (e) {
          console.log('   ❌ Invalid response:', e.message);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log('❌ Request error:', err.message);
      reject(err);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.write(postData);
    req.end();
  });
}

testDeviceRegistration()
  .then((passed) => process.exit(passed ? 0 : 1))
  .catch(() => process.exit(1));
