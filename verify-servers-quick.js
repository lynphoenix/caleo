const http = require('http');

async function testEndpoint(url, name) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          console.log(`✅ ${name}: OK (${res.statusCode})`);
          resolve(true);
        } else {
          console.log(`❌ ${name}: Failed (${res.statusCode})`);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ ${name}: ${err.message}`);
      resolve(false);
    });

    req.setTimeout(3000, () => {
      req.destroy();
      console.log(`❌ ${name}: Timeout`);
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Verifying servers...\n');

  const backend = await testEndpoint('http://localhost:3001/health', 'Backend');
  const frontend = await testEndpoint('http://localhost:8085/', 'Frontend');

  console.log('\n' + '='.repeat(40));
  if (backend && frontend) {
    console.log('✅ All servers running!');
    process.exit(0);
  } else {
    console.log('❌ Some servers failed');
    process.exit(1);
  }
}

main();
