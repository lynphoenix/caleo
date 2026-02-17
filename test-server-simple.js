const http = require('http');

function testServer() {
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/health',
    method: 'GET',
    timeout: 5000,
  };

  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        console.log('✅ Backend is responding!');
        console.log('Status:', res.statusCode);
        console.log('Response:', data);
        resolve(true);
      });
    });

    req.on('error', (error) => {
      console.log('❌ Connection error:', error.message);
      reject(error);
    });

    req.on('timeout', () => {
      console.log('❌ Request timeout');
      req.destroy();
      reject(new Error('timeout'));
    });

    req.end();
  });
}

testServer().catch(() => process.exit(1));
