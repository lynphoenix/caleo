#!/usr/bin/env node

try {
  process.kill(11010, 'SIGKILL');
  console.log('✅ Killed process 11010');
} catch (err) {
  console.error('❌ Failed to kill process:', err.message);
  process.exit(1);
}
