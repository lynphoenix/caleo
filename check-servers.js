const http = require('http');

async function checkPort(port, name) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/`, (res) => {
      console.log(`✅ ${name} on port ${port}: Status ${res.statusCode}`);
      res.on('data', () => {}); // Drain response
      res.on('end', () => resolve(true));
    });

    req.on('error', (error) => {
      console.log(`❌ ${name} on port ${port}: ${error.message}`);
      resolve(false);
    });

    req.setTimeout(3000, () => {
      console.log(`⏱️  ${name} on port ${port}: Timeout`);
      req.destroy();
      resolve(false);
    });
  });
}

async function checkBackendHealth() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3001/health', (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          console.log('✅ Backend health check:', json.status);
          console.log('   Redis:', json.redis?.status || 'unknown');
          console.log('   Cache:', json.cache?.enabled ? 'enabled' : 'disabled');
          resolve(true);
        } catch (e) {
          console.log('⚠️  Backend health check: Invalid JSON');
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      console.log(`❌ Backend health check: ${error.message}`);
      resolve(false);
    });

    req.setTimeout(3000, () => {
      console.log(`⏱️  Backend health check: Timeout`);
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  console.log('🔍 Checking Caleo servers...\n');

  const frontendOk = await checkPort(8085, 'Frontend');
  const backendOk = await checkPort(3001, 'Backend');

  console.log('');

  if (backendOk) {
    await checkBackendHealth();
  }

  console.log('');
  console.log('Summary:');
  console.log(`  Frontend (8085): ${frontendOk ? '✅ Running' : '❌ Not responding'}`);
  console.log(`  Backend (3001): ${backendOk ? '✅ Running' : '❌ Not responding'}`);

  if (!frontendOk || !backendOk) {
    console.log('\n⚠️  Some servers are not responding properly.');
    console.log('You may need to restart the servers using init.sh');
    process.exit(1);
  } else {
    console.log('\n✅ All servers running!');
    process.exit(0);
  }
}

main();
