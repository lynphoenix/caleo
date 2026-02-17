const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

async function killZombieServers() {
  console.log('🔫 Attempting to kill zombie server processes...\n');

  const pidsToKill = [2425, 58093];

  for (const pid of pidsToKill) {
    try {
      console.log(`Killing PID ${pid}...`);
      process.kill(pid, 'SIGTERM');
      console.log(`✅ Sent SIGTERM to ${pid}`);

      // Wait a moment
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Force kill if still alive
      try {
        process.kill(pid, 'SIGKILL');
        console.log(`✅ Sent SIGKILL to ${pid}`);
      } catch (e) {
        console.log(`   (Process ${pid} already terminated)`);
      }
    } catch (error) {
      if (error.code === 'ESRCH') {
        console.log(`   Process ${pid} not found (already dead)`);
      } else {
        console.log(`❌ Error killing ${pid}:`, error.message);
      }
    }
  }

  // Wait for ports to be released
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Check if ports are now free
  console.log('\n🔍 Checking if ports are now free...');
  try {
    const { stdout } = await execAsync('lsof -i :3001 -i :8085 | grep LISTEN');
    console.log('⚠️  Ports still in use:');
    console.log(stdout);
  } catch (error) {
    if (error.code === 1) {
      console.log('✅ Ports 3001 and 8085 are now free!');
    } else {
      console.log('❌ Error checking ports:', error.message);
    }
  }
}

killZombieServers().catch(console.error);
