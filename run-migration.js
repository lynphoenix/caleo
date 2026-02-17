const { execSync } = require('child_process');

process.chdir('packages/backend');

try {
  console.log('Running Prisma migration...');
  const output = execSync('npx prisma migrate dev --name init', {
    encoding: 'utf8',
    stdio: 'inherit',
  });
  console.log('Migration completed successfully!');
  process.exit(0);
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exit(1);
}
