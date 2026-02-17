const http = require('http');

// Test frontend server
http
  .get('http://localhost:8085', (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      if (res.statusCode === 200 && data.includes('<!doctype html>')) {
        console.log('✅ Frontend is serving on port 8085');
        console.log('Response status:', res.statusCode);
        process.exit(0);
      } else {
        console.log('❌ Frontend returned unexpected response');
        console.log('Status:', res.statusCode);
        process.exit(1);
      }
    });
  })
  .on('error', (e) => {
    console.error('❌ Frontend connection error:', e.message);
    process.exit(1);
  });
