const { spawn } = require('child_process');
const path = require('path');

console.log('🔄 Restarting servers for Session 47...\n');

// Kill existing processes on ports
const { execSync } = require('child_process');
try {
  const pids = execSync('lsof -ti:3001,8085').toString().trim().split('\n');
  pids.forEach((pid) => {
    if (pid) {
      try {
        process.kill(parseInt(pid), 'SIGTERM');
        console.log(`✓ Killed process ${pid}`);
      } catch (e) {
        console.log(`⚠️  Could not kill process ${pid}`);
      }
    }
  });
} catch (e) {
  console.log('✓ Ports are free');
}

console.log('\nWaiting 3 seconds...');
setTimeout(() => {
  console.log('\n🚀 Starting backend server...');
  const backend = spawn('npm', ['start'], {
    cwd: path.join(__dirname, 'packages/backend'),
    stdio: 'inherit',
    detached: true,
    shell: true,
  });
  backend.unref();

  console.log('🚀 Starting frontend server...');
  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, 'packages/app'),
    stdio: 'inherit',
    detached: true,
    shell: true,
  });
  frontend.unref();

  console.log('\n✅ Servers starting in background...');
  console.log('⏳ Wait 10 seconds for servers to be ready');

  setTimeout(() => {
    process.exit(0);
  }, 2000);
}, 3000);
