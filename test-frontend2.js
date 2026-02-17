const http = require('http');

// Test frontend server
http
  .get('http://localhost:8085', (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      console.log('Frontend Response Status:', res.statusCode);
      console.log('First 500 characters:', data.substring(0, 500));
      console.log('Contains DOCTYPE?', data.toLowerCase().includes('<!doctype'));
      console.log('Contains html tag?', data.toLowerCase().includes('<html'));

      if (res.statusCode === 200) {
        console.log('✅ Frontend is serving on port 8085');
        process.exit(0);
      } else {
        console.log('❌ Frontend returned error status');
        process.exit(1);
      }
    });
  })
  .on('error', (e) => {
    console.error('❌ Frontend connection error:', e.message);
    process.exit(1);
  });
