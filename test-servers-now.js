#!/usr/bin/env node

const http = require('http');

console.log('🔍 Testing servers...\n');

function testEndpoint(name, options) {
  return new Promise((resolve) => {
    const req = http.get(options, (res) => {
      console.log(`✅ ${name}: Status ${res.statusCode}`);
      resolve(true);
    });

    req.on('error', (err) => {
      console.log(`❌ ${name}: ${err.message}`);
      resolve(false);
    });

    req.setTimeout(2000, () => {
      req.destroy();
      console.log(`❌ ${name}: Timeout`);
      resolve(false);
    });
  });
}

async function main() {
  const results = await Promise.all([
    testEndpoint('Backend /health', {
      hostname: 'localhost',
      port: 3001,
      path: '/health',
      method: 'GET',
    }),
    testEndpoint('Frontend', {
      hostname: 'localhost',
      port: 8085,
      path: '/',
      method: 'GET',
    }),
  ]);

  const allPassed = results.every((r) => r);
  console.log(allPassed ? '\n✅ All servers responding' : '\n❌ Some servers failed');
  process.exit(allPassed ? 0 : 1);
}

main();
