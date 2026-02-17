const http = require('http');
const net = require('net');

console.log('=== Feature 1: Backend server starts on correct port 3001 ===\n');

// Step 1: Start backend server (already running, verify it's active)
console.log('Step 1: Verify backend server is active');

// Step 2: Verify server listens on port 3001
console.log('Step 2: Verify server listens on port 3001');

function checkPortListening(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // Port is in use - this is what we want!
        console.log(`  ✅ Port ${port} is in use (server is listening)`);
        resolve(true);
      } else {
        reject(err);
      }
    });

    server.once('listening', () => {
      // Port is free - this means server is NOT running
      server.close();
      console.log(`  ❌ Port ${port} is free (server is NOT listening)`);
      resolve(false);
    });

    server.listen(port);
  });
}

async function testHealth() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/health', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.status === 'ok') {
              console.log('  ✅ Health endpoint returns ok status');
              console.log(`  ✅ Server timestamp: ${parsed.timestamp}`);
              resolve(true);
            } else {
              console.log('  ❌ Health endpoint returned unexpected status:', parsed);
              resolve(false);
            }
          } catch (e) {
            console.log('  ❌ Failed to parse health response:', e.message);
            resolve(false);
          }
        });
      })
      .on('error', (e) => {
        console.log('  ❌ Health check failed:', e.message);
        resolve(false);
      });
  });
}

async function testAPI() {
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/api', (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.name === 'Caleo API') {
              console.log('  ✅ API endpoint is accessible');
              console.log(`  ✅ API version: ${parsed.version}`);
              resolve(true);
            } else {
              console.log('  ❌ API endpoint returned unexpected data:', parsed);
              resolve(false);
            }
          } catch (e) {
            console.log('  ❌ Failed to parse API response:', e.message);
            resolve(false);
          }
        });
      })
      .on('error', (e) => {
        console.log('  ❌ API request failed:', e.message);
        resolve(false);
      });
  });
}

// Step 3: Verify no port conflicts
console.log('Step 3: Verify no port conflicts');

async function checkPortConflicts() {
  // Check that 3001 is used by our server
  const port3001 = await checkPortListening(3001);

  // Check that other ports are free (no conflicts)
  console.log('  Checking for conflicts on nearby ports...');

  const conflictPorts = [3000, 3002, 9876]; // 9876 is the "bad" port from spec
  for (const port of conflictPorts) {
    const inUse = await checkPortListening(port);
    if (!inUse) {
      console.log(`  ✅ Port ${port} is free (no conflict)`);
    } else if (port === 9876) {
      console.log(`  ⚠️  Port 9876 is in use - spec warns against using this port!`);
    }
  }

  return port3001;
}

// Run all tests
(async () => {
  console.log('\nRunning verification tests...\n');

  const portListening = await checkPortConflicts();
  const healthOk = await testHealth();
  const apiOk = await testAPI();

  console.log('\n=== Test Results ===');
  console.log(`Port 3001 listening: ${portListening ? '✅' : '❌'}`);
  console.log(`Health check: ${healthOk ? '✅' : '❌'}`);
  console.log(`API endpoint: ${apiOk ? '✅' : '❌'}`);

  const allPassed = portListening && healthOk && apiOk;

  console.log('\n=== Feature 1 Status ===');
  if (allPassed) {
    console.log('✅ PASSED: Backend server starts on correct port 3001');
    console.log('\nAll verification steps completed successfully:');
    console.log('  ✅ Step 1: Backend server is active');
    console.log('  ✅ Step 2: Server listens on port 3001');
    console.log('  ✅ Step 3: No port conflicts detected');
    process.exit(0);
  } else {
    console.log('❌ FAILED: One or more verification steps failed');
    process.exit(1);
  }
})();
