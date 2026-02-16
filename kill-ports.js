const { execSync } = require('child_process');

function killPort(port) {
  try {
    const pid = execSync(`lsof -ti:${port}`, { encoding: 'utf8' }).trim();
    if (pid) {
      execSync(`kill -9 ${pid}`);
      console.log(`✓ Killed process on port ${port}: PID ${pid}`);
      return true;
    }
  } catch (error) {
    // No process on this port
    console.log(`✓ No process running on port ${port}`);
    return false;
  }
}

console.log('Cleaning up ports...');
killPort(3001);
killPort(8085);
console.log('Done!');
