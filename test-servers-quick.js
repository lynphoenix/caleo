const http = require('http');

function testServer(port, name) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/health`, (res) => {
      console.log(`✅ ${name} (port ${port}): Responding (${res.statusCode})`);
      resolve(true);
    });

    req.on('error', (err) => {
      console.log(`❌ ${name} (port ${port}): ${err.message}`);
      resolve(false);
    });

    req.setTimeout(2000, () => {
      req.destroy();
      console.log(`❌ ${name} (port ${port}): Timeout`);
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Testing servers...\n');

  const backend = await testServer(3001, 'Backend');
  const frontend = await testServer(8085, 'Frontend');

  if (backend && frontend) {
    console.log('\n✅ All servers responding');
    process.exit(0);
  } else {
    console.log('\n❌ Some servers not responding');
    process.exit(1);
  }
}

main();
