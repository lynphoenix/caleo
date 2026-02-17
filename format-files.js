const { execSync } = require('child_process');

console.log('🎨 Formatting files with Prettier...\n');

try {
  execSync(
    'npx prettier --write packages/backend/src/routes/auth.ts packages/backend/src/routes/permissions.ts packages/backend/src/socket/handlers.ts',
    {
      encoding: 'utf8',
      stdio: 'inherit',
    }
  );

  console.log('\n✅ Files formatted successfully!');
} catch (error) {
  console.error('\n❌ Formatting failed:', error.message);
  process.exit(1);
}
