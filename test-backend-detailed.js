const http = require('http');

async function testBackend() {
  return new Promise((resolve, reject) => {
    console.log('Attempting to connect to http://localhost:3001/health...');

    const req = http.get('http://localhost:3001/health', (res) => {
      console.log(`Status Code: ${res.statusCode}`);
      console.log(`Headers: ${JSON.stringify(res.headers, null, 2)}`);

      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log(`Response Body: ${data}`);
        if (res.statusCode === 200) {
          resolve(data);
        } else {
          reject(new Error(`Bad status: ${res.statusCode}`));
        }
      });
    });

    req.on('error', (err) => {
      console.error('Request error:', err);
      reject(err);
    });

    req.on('timeout', () => {
      console.error('Request timed out');
      req.destroy();
      reject(new Error('Timeout'));
    });

    req.setTimeout(10000);
  });
}

(async () => {
  try {
    const result = await testBackend();
    console.log('\n✅ Backend is responding!');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Backend test failed:', err.message);
    process.exit(1);
  }
})();
