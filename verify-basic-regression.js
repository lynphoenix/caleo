#!/usr/bin/env node

const http = require('http');

// Test 1: Backend health endpoint
function testBackendHealth() {
  return new Promise((resolve) => {
    http
      .get('http://localhost:3001/health', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          console.log('✅ Test 1: Backend health check');
          console.log(`   Status: ${res.statusCode}`);
          console.log(`   Response: ${data.substring(0, 100)}`);
          resolve(res.statusCode === 200);
        });
      })
      .on('error', (e) => {
        console.log('❌ Test 1 FAILED:', e.message);
        resolve(false);
      });
  });
}

// Test 2: Frontend loads
function testFrontendLoads() {
  return new Promise((resolve) => {
    http
      .get('http://localhost:8085/', (res) => {
        console.log('✅ Test 2: Frontend loads');
        console.log(`   Status: ${res.statusCode}`);
        resolve(res.statusCode === 200);
      })
      .on('error', (e) => {
        console.log('❌ Test 2 FAILED:', e.message);
        resolve(false);
      });
  });
}

async function main() {
  console.log('🔍 Running verification tests (basic HTTP checks)');
  console.log('Note: Full UI testing requires Playwright\n');

  const test1 = await testBackendHealth();
  const test2 = await testFrontendLoads();

  console.log('\n---');
  if (test1 && test2) {
    console.log('✅ Basic verification passed');
    console.log('⚠️  Full UI testing blocked by missing Playwright');
    process.exit(0);
  } else {
    console.log('❌ Verification failed - servers not responding correctly');
    process.exit(1);
  }
}

main();
