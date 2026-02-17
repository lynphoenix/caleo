const http = require('http');

async function testDeviceRegistration() {
  console.log('🧪 Testing Feature 9: Device registration with valid data returns 200\n');

  const payload = JSON.stringify({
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
      'Content-Length': Buffer.byteLength(payload),
    },
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);

          console.log('✅ Response Status:', res.statusCode);
          console.log('✅ Response Body:', JSON.stringify(response, null, 2));

          // Verify response
          if (res.statusCode === 200) {
            console.log('\n✅ Status code is 200 ✓');
          } else {
            console.log('\n❌ Status code is', res.statusCode, 'expected 200');
            reject(new Error('Wrong status code'));
            return;
          }

          if (response.device && response.device.id) {
            console.log('✅ Response contains device.id ✓');
          } else {
            console.log('❌ Response missing device.id');
            reject(new Error('Missing device.id'));
            return;
          }

          if (response.device.status === 'online') {
            console.log('✅ Device status is "online" ✓');
          } else {
            console.log('❌ Device status is', response.device.status, 'expected "online"');
            reject(new Error('Wrong device status'));
            return;
          }

          console.log('\n✅ Feature 9 TEST PASSED - Device registration works correctly');
          resolve();
        } catch (err) {
          console.log('❌ Failed to parse response:', err.message);
          console.log('Raw response:', data);
          reject(err);
        }
      });
    });

    req.on('error', (err) => {
      console.log('❌ Request failed:', err.message);
      reject(err);
    });

    req.write(payload);
    req.end();
  });
}

testDeviceRegistration()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('\n❌ Test failed:', err.message);
    process.exit(1);
  });
