const http = require('http');

console.log('Testing frontend on port 8085...');

const options = {
  hostname: 'localhost',
  port: 8085,
  path: '/',
  method: 'GET',
  timeout: 5000,
};

const req = http.request(options, (res) => {
  console.log('✅ Frontend is running');
  console.log('Status:', res.statusCode);

  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    if (data.includes('<!doctype html') || data.includes('<!DOCTYPE html')) {
      console.log('✅ HTML page loaded successfully');
    } else {
      console.log('⚠️  Unexpected response format');
      console.log('First 200 chars:', data.substring(0, 200));
    }
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error('❌ Frontend error:', error.message);
  process.exit(1);
});

req.on('timeout', () => {
  console.error('❌ Frontend timeout');
  req.destroy();
  process.exit(1);
});

req.end();
