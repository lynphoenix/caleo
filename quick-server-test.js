#!/usr/bin/env node

const http = require('http');

async function testBackend() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3001/health', (res) => {
      console.log('✅ Backend responding:', res.statusCode);
      resolve(true);
    });
    req.on('error', (e) => {
      console.log('❌ Backend error:', e.message);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log('❌ Backend timeout');
      resolve(false);
    });
  });
}

async function testFrontend() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8085/', (res) => {
      console.log('✅ Frontend responding:', res.statusCode);
      resolve(true);
    });
    req.on('error', (e) => {
      console.log('❌ Frontend error:', e.message);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log('❌ Frontend timeout');
      resolve(false);
    });
  });
}

async function main() {
  console.log('Testing servers...\n');
  const backend = await testBackend();
  const frontend = await testFrontend();

  console.log('\n---');
  if (backend && frontend) {
    console.log('✅ Both servers operational');
    process.exit(0);
  } else {
    console.log('⚠️ Some servers not responding properly');
    process.exit(1);
  }
}

main();
