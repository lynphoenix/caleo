const { execSync } = require('child_process');

function killPort(port) {
  try {
    const pid = execSync(`lsof -ti:${port}`, { encoding: 'utf8' }).trim();
    if (pid) {
      execSync(`kill -9 ${pid}`);
      console.log(`✅ Killed process on port ${port} (PID: ${pid})`);
      return true;
    }
  } catch (err) {
    console.log(`ℹ️  No process on port ${port}`);
  }
  return false;
}

console.log('🔍 Checking ports...');
killPort(3001);
killPort(8085);
console.log('✅ Done');
