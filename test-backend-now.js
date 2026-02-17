const http = require('http');

// Test backend health
const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/health',
  method: 'GET',
  timeout: 5000,
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('✅ Backend is running');
    console.log('Status:', res.statusCode);
    console.log('Response:', data);
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('❌ Backend error:', error.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('❌ Backend timeout');
  req.destroy();
  process.exit(1);
});

req.end();
