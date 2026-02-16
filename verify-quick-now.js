const http = require('http');

function testEndpoint(url, name) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 400) {
          console.log(`✅ ${name}: OK (Status ${res.statusCode})`);
          resolve(true);
        } else {
          console.log(`❌ ${name}: Status ${res.statusCode}`);
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      console.log(`❌ ${name}: ${err.message}`);
      resolve(false);
    });

    req.setTimeout(5000, () => {
      req.destroy();
      console.log(`❌ ${name}: Timeout after 5 seconds`);
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Quick Server Verification\n');

  const backendOk = await testEndpoint('http://localhost:3001/health', 'Backend Health');
  const frontendOk = await testEndpoint('http://localhost:8085/', 'Frontend');

  console.log('\n' + '='.repeat(50));
  if (backendOk && frontendOk) {
    console.log('✅ VERIFICATION PASSED - All servers running!');
    process.exit(0);
  } else {
    console.log('❌ VERIFICATION FAILED - Some servers not responding');
    process.exit(1);
  }
}

main();
