const http = require('http');

function testHTTP(url, label) {
  return new Promise((resolve) => {
    http
      .get(url, (res) => {
        console.log(`✅ ${label}: Status ${res.statusCode}`);
        resolve(true);
      })
      .on('error', (err) => {
        console.log(`❌ ${label}: ${err.message}`);
        resolve(false);
      });
  });
}

async function verify() {
  console.log('\n🔍 Quick Server Verification\n');

  const backend = await testHTTP('http://localhost:3001/health', 'Backend');
  const frontend = await testHTTP('http://localhost:8085', 'Frontend');

  console.log('\n' + (backend && frontend ? '✅ All servers OK' : '❌ Some servers failed'));
}

verify();
