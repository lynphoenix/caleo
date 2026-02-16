const { execSync } = require('child_process');

function killPort(port) {
  try {
    const pid = execSync(`lsof -ti:${port}`, { encoding: 'utf8' }).trim();
    if (pid) {
      console.log(`  Killing process ${pid} on port ${port}...`);
      execSync(`kill -9 ${pid}`);
      console.log(`  ✓ Killed process on port ${port}`);
    }
  } catch (e) {
    console.log(`  ℹ️  No process on port ${port}`);
  }
}

console.log('🔄 Killing existing processes...');
killPort(3001);
killPort(8085);

console.log('\n⏳ Waiting for ports to be released...');
setTimeout(() => {
  console.log('✓ Ports should be free now\n');
}, 2000);
