#!/usr/bin/env node
const { execSync } = require('child_process');
const { spawn } = require('child_process');

console.log('🔄 Restarting development servers...\n');

// Step 1: Kill existing processes on ports 3001 and 8085
console.log('Step 1: Killing existing processes...');
try {
  const pids3001 = execSync('lsof -ti:3001', { encoding: 'utf-8' })
    .trim()
    .split('\n')
    .filter(Boolean);
  const pids8085 = execSync('lsof -ti:8085', { encoding: 'utf-8' })
    .trim()
    .split('\n')
    .filter(Boolean);

  [...pids3001, ...pids8085].forEach((pid) => {
    try {
      process.kill(pid, 'SIGKILL');
      console.log(`  ✓ Killed process ${pid}`);
    } catch (err) {
      console.log(`  ⚠️  Could not kill ${pid}: ${err.message}`);
    }
  });
} catch (err) {
  console.log('  ℹ️  No processes to kill or error occurred');
}

// Wait a moment for ports to be released
console.log('\nStep 2: Waiting for ports to be released...');
setTimeout(() => {
  console.log('  ✓ Ports should be free now\n');

  // Step 3: Start servers
  console.log('Step 3: Starting servers...');
  console.log('  Starting backend on port 3001...');
  console.log('  Starting frontend on port 8085...');
  console.log('\n📝 Note: Servers starting in background via npm run dev\n');

  const devProcess = spawn('npm', ['run', 'dev'], {
    stdio: 'inherit',
    detached: false,
  });

  devProcess.on('error', (err) => {
    console.error('❌ Failed to start servers:', err.message);
    process.exit(1);
  });
}, 2000);
