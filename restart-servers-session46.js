/**
 * Kill existing servers and restart them
 */

const { execSync } = require('child_process');

console.log('Killing existing servers...');

// Kill processes on ports 3001 and 8085
try {
  const pids3001 = execSync('lsof -ti :3001', { encoding: 'utf-8' }).trim().split('\n');
  pids3001.forEach((pid) => {
    if (pid) {
      console.log(`Killing process ${pid} on port 3001`);
      execSync(`kill -9 ${pid}`);
    }
  });
} catch (e) {
  console.log('No process on port 3001');
}

try {
  const pids8085 = execSync('lsof -ti :8085', { encoding: 'utf-8' }).trim().split('\n');
  pids8085.forEach((pid) => {
    if (pid) {
      console.log(`Killing process ${pid} on port 8085`);
      execSync(`kill -9 ${pid}`);
    }
  });
} catch (e) {
  console.log('No process on port 8085');
}

console.log('\nWaiting 2 seconds...');
setTimeout(() => {
  console.log('Ports should be clear now. Please run:');
  console.log('  npm run dev:backend &');
  console.log('  npm run dev:frontend &');
}, 2000);
