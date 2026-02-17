const http = require('http');

console.log('🔍 Testing backend server...\n');

http.get('http://localhost:3001/health', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('✅ Backend is responding!');
    console.log('Status:', res.statusCode);
    console.log('Response:', data);
  });
}).on('error', (e) => {
  console.error('❌ Backend error:', e.message);
  process.exit(1);
});
