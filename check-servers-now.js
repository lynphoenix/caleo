const http = require('http');

console.log('Checking servers...\n');

// Check backend
http
  .get('http://localhost:3001/health', (res) => {
    console.log('✅ Backend running on port 3001 (status:', res.statusCode + ')');
  })
  .on('error', (err) => {
    console.log('❌ Backend NOT running on port 3001');
  });

// Check frontend
http
  .get('http://localhost:8085', (res) => {
    console.log('✅ Frontend running on port 8085 (status:', res.statusCode + ')');
  })
  .on('error', (err) => {
    console.log('❌ Frontend NOT running on port 8085');
  });

setTimeout(() => {}, 1000);
