const http = require('http');

http
  .get('http://localhost:3001/api', (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      console.log('Status Code:', res.statusCode);
      console.log('Response Body:', data);
    });
  })
  .on('error', (e) => {
    console.error('Error:', e.message);
  });
