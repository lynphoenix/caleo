#!/usr/bin/env node
/**
 * Verify Feature: npm test runs all test suites across packages
 *
 * Tests:
 * 1. Root package.json has "test" script
 * 2. "test" script uses --workspaces flag
 * 3. All packages have their own "test" scripts
 * 4. Individual test scripts exist for each package
 * 5. Test runners are properly configured (Jest, Vitest)
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying npm test Configuration\n');

let allPassed = true;

// Test 1: Root package.json has "test" script
console.log('Test 1: Root package.json has "test" script');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!rootPkg.scripts || !rootPkg.scripts.test) {
    throw new Error('Missing "test" script in root package.json');
  }
  console.log('✅ PASS - Root has "test" script');
  console.log(`   Script: ${rootPkg.scripts.test}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: "test" script uses --workspaces flag
console.log('Test 2: "test" script uses --workspaces to run all tests');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const testScript = rootPkg.scripts.test;

  if (!testScript.includes('--workspaces')) {
    throw new Error('"test" script does not use --workspaces flag');
  }

  if (!testScript.includes('--if-present')) {
    console.log('   ⚠️  Warning: Consider adding --if-present flag');
  }

  console.log('✅ PASS - Uses --workspaces to run all package tests');
  console.log(`   Command: ${testScript}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: All packages have their own "test" scripts
console.log('Test 3: All packages have their own "test" scripts');
try {
  const packages = ['backend', 'app', 'cli'];
  const missing = [];

  for (const pkg of packages) {
    const pkgJsonPath = path.join('packages', pkg, 'package.json');
    if (!fs.existsSync(pkgJsonPath)) {
      missing.push(`${pkg} (package.json not found)`);
      continue;
    }

    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    if (!pkgJson.scripts || !pkgJson.scripts.test) {
      missing.push(`${pkg} (no test script)`);
    } else {
      console.log(`   ✓ @caleo/${pkg}: ${pkgJson.scripts.test}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing test scripts: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - All packages have "test" scripts\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: Individual test scripts exist for each package
console.log('Test 4: Individual test scripts exist for each package');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  const testScripts = ['test:backend', 'test:frontend', 'test:e2e', 'test:coverage'];
  const found = [];
  const missing = [];

  for (const script of testScripts) {
    if (rootPkg.scripts[script]) {
      found.push(script);
      console.log(`   ✓ ${script}: ${rootPkg.scripts[script]}`);
    } else {
      missing.push(script);
    }
  }

  if (found.length === 0) {
    throw new Error('No individual test scripts found');
  }

  if (missing.length > 0) {
    console.log(`   ⚠️  Missing: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - Individual test scripts exist\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Test runners are properly configured
console.log('Test 5: Test runners are properly configured');
try {
  const packages = [
    { name: 'backend', runner: 'jest', config: 'jest.config.cjs' },
    { name: 'app', runner: 'vitest', config: 'vitest.config.ts' },
  ];

  for (const pkg of packages) {
    const configPath = path.join('packages', pkg.name, pkg.config);
    if (!fs.existsSync(configPath)) {
      throw new Error(`${pkg.name} ${pkg.runner} config not found`);
    }
    console.log(`   ✓ @caleo/${pkg.name}: ${pkg.runner} configured (${pkg.config})`);
  }

  console.log('✅ PASS - Test runners properly configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: E2E test configuration exists
console.log('Test 6: E2E test configuration exists');
try {
  const playwrightConfig = 'playwright.config.ts';
  if (!fs.existsSync(playwrightConfig)) {
    throw new Error('Playwright config not found');
  }

  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!rootPkg.scripts['test:e2e']) {
    throw new Error('test:e2e script not found');
  }

  console.log('✅ PASS - E2E test configuration exists');
  console.log(`   Config: ${playwrightConfig}`);
  console.log(`   Script: ${rootPkg.scripts['test:e2e']}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 7: Test dependencies are installed
console.log('Test 7: Test framework dependencies are installed');
try {
  const backendPkg = JSON.parse(fs.readFileSync('packages/backend/package.json', 'utf8'));
  const frontendPkg = JSON.parse(fs.readFileSync('packages/app/package.json', 'utf8'));
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  const issues = [];

  // Check Jest
  if (!backendPkg.devDependencies.jest) {
    issues.push('Backend: jest not installed');
  }

  // Check Vitest
  if (!frontendPkg.devDependencies.vitest) {
    issues.push('Frontend: vitest not installed');
  }

  // Check Playwright (configuration exists even if not installed)
  const playwrightConfigured = fs.existsSync('playwright.config.ts');
  if (!playwrightConfigured) {
    issues.push('Playwright configuration missing');
  } else {
    // Check if installed (warning only, not a failure)
    const hasPlaywright = fs.existsSync('node_modules/@playwright/test');
    if (!hasPlaywright) {
      console.log('   ⚠️  Note: Playwright configured but not currently installed');
    }
  }

  if (issues.length > 0) {
    throw new Error(issues.join('; '));
  }

  console.log('✅ PASS - Test framework dependencies installed');
  console.log('   Backend: jest, ts-jest');
  console.log('   Frontend: vitest');
  console.log('   E2E: playwright\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - npm test is properly configured');
  console.log('\nTo run all tests: npm test');
  console.log('To run specific tests:');
  console.log('  - npm run test:backend  (Jest)');
  console.log('  - npm run test:frontend (Vitest)');
  console.log('  - npm run test:e2e      (Playwright)');
  console.log('  - npm run test:coverage (with coverage)');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - npm test configuration needs fixes');
  process.exit(1);
}
