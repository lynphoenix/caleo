const http = require('http');

async function testBackend() {
  return new Promise((resolve, reject) => {
    const req = http.get('http://localhost:3001/health', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log('✅ Backend health:', json);
          resolve(json);
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => reject(new Error('Timeout')));
  });
}

async function testFrontend() {
  return new Promise((resolve, reject) => {
    const req = http.get('http://localhost:8085', (res) => {
      console.log('✅ Frontend status:', res.statusCode);
      resolve({ status: res.statusCode });
    });
    req.on('error', reject);
    req.setTimeout(5000, () => reject(new Error('Timeout')));
  });
}

async function main() {
  try {
    console.log('🧪 Testing servers...\n');

    await testBackend();
    await testFrontend();

    console.log('\n✅ Both servers are working!\n');
    console.log('Backend: http://localhost:3001');
    console.log('Frontend: http://localhost:8085');
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

main();
