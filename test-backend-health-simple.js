const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/health',
  method: 'GET',
  timeout: 5000,
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log('✅ Backend health check PASSED');
      console.log('Response:', data);
      process.exit(0);
    } else {
      console.log('❌ Backend returned status:', res.statusCode);
      console.log('Response:', data);
      process.exit(1);
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Backend health check FAILED:', e.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('❌ Backend health check TIMEOUT');
  req.destroy();
  process.exit(1);
});

req.end();
