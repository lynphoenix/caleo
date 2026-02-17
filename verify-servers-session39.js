const http = require('http');

async function checkEndpoint(host, port, path, name) {
  return new Promise((resolve) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      timeout: 5000,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        console.log(`✅ ${name}: HTTP ${res.statusCode}`);
        resolve(true);
      });
    });

    req.on('error', (err) => {
      console.log(`❌ ${name}: ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`❌ ${name}: Timeout`);
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

async function main() {
  console.log('🔍 Verifying servers...\n');

  const backend = await checkEndpoint('localhost', 3001, '/health', 'Backend');
  const frontend = await checkEndpoint('localhost', 8085, '/', 'Frontend');

  console.log('\n' + (backend && frontend ? '✅ All servers running!' : '❌ Some servers failed'));
  process.exit(backend && frontend ? 0 : 1);
}

main();
