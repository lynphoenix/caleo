const { execSync } = require('child_process');
const path = require('path');

console.log('🧪 Running backend tests with coverage...\n');

try {
  const backendPath = path.join(__dirname, 'packages/backend');
  const result = execSync('npm run test:coverage', {
    cwd: backendPath,
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: 10 * 1024 * 1024,
  });

  console.log(result);
} catch (error) {
  console.log(error.stdout);
  console.error('\n❌ Tests failed or had errors:');
  console.error(error.stderr);
  process.exit(error.status || 1);
}
