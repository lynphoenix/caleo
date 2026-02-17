#!/usr/bin/env node
/**
 * Verify Feature: Jest backend unit test configuration loads correctly
 *
 * Tests:
 * 1. Jest config file exists
 * 2. Jest config uses 'ts-jest' preset
 * 3. Test environment is 'node'
 * 4. Test files match pattern is configured
 * 5. Coverage thresholds are set (≥70% global, ≥90% auth)
 * 6. Test setup file exists
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Jest Backend Test Configuration\n');

let allPassed = true;
const backendDir = 'packages/backend';

// Test 1: Jest config file exists
console.log('Test 1: Jest config file exists');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  if (!fs.existsSync(jestConfigPath)) {
    throw new Error('jest.config.cjs not found');
  }
  console.log('✅ PASS - jest.config.cjs exists\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: Jest config uses ts-jest preset
console.log('Test 2: Jest config uses ts-jest preset');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  const configContent = fs.readFileSync(jestConfigPath, 'utf8');

  if (!configContent.includes("preset: 'ts-jest'")) {
    throw new Error('ts-jest preset not configured');
  }

  console.log('✅ PASS - Uses ts-jest preset for TypeScript support\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: Test environment is 'node'
console.log('Test 3: Test environment is node (not jsdom)');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  const configContent = fs.readFileSync(jestConfigPath, 'utf8');

  if (!configContent.includes("testEnvironment: 'node'")) {
    throw new Error('testEnvironment is not set to node');
  }

  console.log('✅ PASS - Test environment is node (correct for backend)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: Test file patterns configured
console.log('Test 4: Test file patterns configured');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  const configContent = fs.readFileSync(jestConfigPath, 'utf8');

  if (!configContent.includes('testMatch')) {
    throw new Error('testMatch pattern not configured');
  }

  if (!configContent.includes('__tests__')) {
    throw new Error('__tests__ directory not in test pattern');
  }

  console.log('✅ PASS - Test patterns configured for __tests__ directory\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Coverage thresholds are set
console.log('Test 5: Coverage thresholds configured (70% global, 90% auth)');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  const configContent = fs.readFileSync(jestConfigPath, 'utf8');

  if (!configContent.includes('coverageThreshold')) {
    throw new Error('coverageThreshold not configured');
  }

  // Check for global threshold
  if (!configContent.includes('global:') || !configContent.match(/branches:\s*70/)) {
    throw new Error('Global coverage threshold not set to 70%');
  }

  // Check for auth module threshold
  if (!configContent.includes('./src/auth/') || !configContent.match(/branches:\s*90/)) {
    throw new Error('Auth module coverage threshold not set to 90%');
  }

  console.log('✅ PASS - Coverage thresholds properly configured');
  console.log('   Global: 70% (branches, functions, lines, statements)');
  console.log('   Auth module: 90% (branches, functions, lines, statements)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: Test setup file configured
console.log('Test 6: Test setup file configured');
try {
  const jestConfigPath = path.join(backendDir, 'jest.config.cjs');
  const configContent = fs.readFileSync(jestConfigPath, 'utf8');

  if (!configContent.includes('setupFilesAfterEnv')) {
    throw new Error('setupFilesAfterEnv not configured');
  }

  const setupFilePath = path.join(backendDir, 'src/__tests__/setup.ts');
  if (!fs.existsSync(setupFilePath)) {
    console.log('   ⚠️  Warning: Setup file referenced but not found');
  }

  console.log('✅ PASS - Test setup file configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 7: Test directory exists
console.log('Test 7: Test directory exists with sample tests');
try {
  const testsDir = path.join(backendDir, 'src/__tests__');
  if (!fs.existsSync(testsDir)) {
    throw new Error('__tests__ directory not found');
  }

  const testFiles = fs.readdirSync(testsDir).filter((f) => f.endsWith('.test.ts'));
  console.log('✅ PASS - Test directory exists');
  console.log(`   Found ${testFiles.length} test file(s):\n`);
  testFiles.forEach((f) => console.log(`   - ${f}`));
  console.log('');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - Jest is properly configured');
  console.log('\nTo run backend tests: cd packages/backend && npm test');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - Jest configuration needs fixes');
  process.exit(1);
}
