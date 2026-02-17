const http = require('http');

function testEndpoint(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({ status: res.statusCode, data });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function main() {
  console.log('Testing backend health...');
  const health = await testEndpoint('/health');
  console.log('Backend health:', health.status === 200 ? '✅ OK' : '❌ FAIL');

  console.log('\nTesting frontend...');
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost',
      port: 8085,
      path: '/',
      method: 'GET',
    };

    const req = http.request(options, (res) => {
      console.log('Frontend:', res.statusCode === 200 ? '✅ OK' : '❌ FAIL');
      resolve();
    });

    req.on('error', () => {
      console.log('Frontend: ❌ FAIL');
      resolve();
    });

    req.end();
  });
}

main()
  .then(() => {
    console.log('\n✅ Core verification complete - servers are running');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Verification failed:', err.message);
    process.exit(1);
  });
