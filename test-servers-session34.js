#!/usr/bin/env node

const http = require('http');

function testServer(port, name) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/health`, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        console.log(`✅ ${name} (port ${port}): Status ${res.statusCode}`);
        if (data) console.log(`   Response: ${data.substring(0, 100)}`);
        resolve(true);
      });
    });
    req.on('error', (e) => {
      console.log(`❌ ${name} (port ${port}): ${e.message}`);
      resolve(false);
    });
    req.setTimeout(3000, () => {
      req.destroy();
      console.log(`❌ ${name} (port ${port}): Timeout`);
      resolve(false);
    });
  });
}

async function main() {
  console.log('Testing servers...\n');
  const backend = await testServer(3001, 'Backend');
  const frontend = await testServer(8085, 'Frontend');

  console.log('\n---');
  if (backend && frontend) {
    console.log('✅ Both servers running');
    process.exit(0);
  } else {
    console.log('⚠️ Some servers not responding');
    process.exit(1);
  }
}

main();
