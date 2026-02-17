const http = require('http');

function testBackend() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3001/health', (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        console.log('✅ Backend responding:', res.statusCode);
        console.log('Response:', data.substring(0, 100));
        resolve(true);
      });
    });
    req.on('error', (err) => {
      console.log('❌ Backend error:', err.message);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log('❌ Backend timeout');
      resolve(false);
    });
  });
}

function testFrontend() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8085', (res) => {
      console.log('✅ Frontend responding:', res.statusCode);
      resolve(true);
    });
    req.on('error', (err) => {
      console.log('❌ Frontend error:', err.message);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log('❌ Frontend timeout');
      resolve(false);
    });
  });
}

(async () => {
  console.log('Testing servers...\n');
  const backend = await testBackend();
  const frontend = await testFrontend();

  if (backend && frontend) {
    console.log('\n✅ Both servers are running!');
    process.exit(0);
  } else {
    console.log('\n❌ Some servers not responding');
    process.exit(1);
  }
})();
