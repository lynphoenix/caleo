const http = require('http');

// Test backend health endpoint
http
  .get('http://localhost:3001/health', (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      console.log('Backend Health Response:', data);
      const parsed = JSON.parse(data);
      if (parsed.status === 'ok') {
        console.log('✅ Backend is healthy on port 3001');
        process.exit(0);
      } else {
        console.log('❌ Backend returned unexpected status');
        process.exit(1);
      }
    });
  })
  .on('error', (e) => {
    console.error('❌ Backend connection error:', e.message);
    process.exit(1);
  });
