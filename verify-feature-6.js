const path = require('path');

// Change to backend directory for correct .env and Prisma client loading
const backendDir = path.join(__dirname, 'packages', 'backend');
process.chdir(backendDir);

// Import Prisma client from backend node_modules
const { PrismaClient } = require(path.join(backendDir, 'node_modules', '@prisma', 'client'));

console.log('=== Feature 6: Database connection establishment ===\n');

async function verifyDatabaseConnection() {
  let allPassed = true;

  // Step 1: Start database service (SQLite doesn't need a separate service)
  console.log('Step 1: Start database service');
  console.log('  ✅ SQLite database (no separate service needed)');

  // Step 2: Backend connects to database
  console.log('\nStep 2: Backend connects to database');

  const prisma = new PrismaClient();

  try {
    // Try to connect
    await prisma.$connect();
    console.log('  ✅ Prisma client connected successfully');

    // Step 3: Run migration status check
    console.log('\nStep 3: Verify database migrations');

    // Query the database to verify tables exist
    const result =
      await prisma.$queryRaw`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;`;
    console.log('  ✅ Database tables found:', result.length);

    const tableNames = result.map((r) => r.name);
    const expectedTables = ['users', 'devices', 'sessions', 'messages', 'permissions'];

    console.log('\nStep 4: Verify all tables created correctly');
    for (const table of expectedTables) {
      if (tableNames.includes(table)) {
        console.log(`  ✅ Table "${table}" exists`);
      } else {
        console.log(`  ❌ Table "${table}" is missing`);
        allPassed = false;
      }
    }

    await prisma.$disconnect();

    if (allPassed) {
      console.log('\n=== Feature 6 Test Results ===');
      console.log('✅ PASSED: Database connection establishment\n');
      console.log('All verification steps completed:');
      console.log('  ✅ Step 1: Database service ready (SQLite)');
      console.log('  ✅ Step 2: Backend connects to database');
      console.log('  ✅ Step 3: Database migrations verified');
      console.log('  ✅ Step 4: All tables created correctly\n');
      process.exit(0);
    } else {
      console.log('\n=== Feature 6 Test Results ===');
      console.log('❌ FAILED: Some verification steps failed\n');
      process.exit(1);
    }
  } catch (error) {
    console.log('  ❌ Database connection failed:', error.message);
    console.log('\n=== Feature 6 Test Results ===');
    console.log('❌ FAILED: Database connection establishment\n');
    process.exit(1);
  }
}

verifyDatabaseConnection();
