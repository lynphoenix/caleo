const { execSync } = require('child_process');
const path = require('path');

console.log('🔨 Rebuilding backend...\n');

try {
  const backendPath = path.join(__dirname, 'packages/backend');

  // Build
  console.log('Running tsc...');
  execSync('npm run build', {
    cwd: backendPath,
    encoding: 'utf8',
    stdio: 'inherit',
  });

  console.log('\n✅ Backend built successfully!');
} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  process.exit(1);
}
