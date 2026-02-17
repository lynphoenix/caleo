const http = require('http');

async function testBackend() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/health', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          console.log('✅ Backend Health Check:');
          console.log(data);
          resolve(true);
        });
      })
      .on('error', reject);
  });
}

async function testFrontend() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:8085', (res) => {
        console.log(`✅ Frontend Status: ${res.statusCode}`);
        resolve(true);
      })
      .on('error', reject);
  });
}

async function testDevicesAPI() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/api/devices', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          console.log('✅ Devices API Response:');
          console.log(data);
          resolve(true);
        });
      })
      .on('error', reject);
  });
}

async function main() {
  console.log('🧪 Testing Caleo Servers...\n');

  try {
    await testBackend();
    console.log();
    await testFrontend();
    console.log();
    await testDevicesAPI();
    console.log('\n✅ All servers working!');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();
