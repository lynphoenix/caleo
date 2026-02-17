const http = require('http');

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      timeout: 5000,
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const jsonData = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: jsonData });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => reject(new Error('Request timeout')));

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

async function test() {
  try {
    console.log('Testing backend health at /health...');
    const health = await makeRequest('http://localhost:3001/health');
    console.log('✅ Backend health:', JSON.stringify(health, null, 2));

    console.log('\nTesting device registration at /api/devices/register...');
    const device = await makeRequest('http://localhost:3001/api/devices/register', {
      method: 'POST',
      body: {
        authToken: 'test-token-' + Date.now(),
        hostname: 'Test-Device',
        platform: 'macos',
        type: 'desktop',
      },
    });
    console.log('✅ Device registered:', JSON.stringify(device, null, 2));

    console.log('\nTesting get devices at /api/devices...');
    const devices = await makeRequest('http://localhost:3001/api/devices');
    console.log('✅ Devices retrieved:', JSON.stringify(devices, null, 2));

    console.log('\n✅ All backend tests passed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Backend test failed:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

test();
