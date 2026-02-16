const http = require('http');

function checkServer(port, name) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/health`, (res) => {
      if (res.statusCode === 200) {
        console.log(`✅ ${name} (port ${port}): OK`);
        resolve(true);
      } else {
        console.log(`❌ ${name} (port ${port}): Status ${res.statusCode}`);
        resolve(false);
      }
    });
    req.on('error', () => {
      console.log(`❌ ${name} (port ${port}): Not responding`);
      resolve(false);
    });
    req.setTimeout(5000, () => {
      req.destroy();
      console.log(`❌ ${name} (port ${port}): Timeout`);
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Testing servers...\n');
  const backend = await checkServer(3001, 'Backend');
  const frontend = await checkServer(8085, 'Frontend');

  if (backend && frontend) {
    console.log('\n✅ All servers running');
    process.exit(0);
  } else {
    console.log('\n❌ Some servers not responding');
    process.exit(1);
  }
}

main();
