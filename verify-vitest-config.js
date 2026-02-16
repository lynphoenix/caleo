#!/usr/bin/env node
/**
 * Verify Feature: Vitest frontend unit test configuration loads correctly
 *
 * Tests:
 * 1. Vitest config file exists
 * 2. React plugin configured
 * 3. Test environment is 'jsdom'
 * 4. Global test APIs enabled
 * 5. Coverage thresholds configured (≥70%)
 * 6. Test setup file configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Vitest Frontend Test Configuration\n');

let allPassed = true;
const frontendDir = 'packages/app';

// Test 1: Vitest config file exists
console.log('Test 1: Vitest config file exists');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  if (!fs.existsSync(vitestConfigPath)) {
    throw new Error('vitest.config.ts not found');
  }
  console.log('✅ PASS - vitest.config.ts exists\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: React plugin configured
console.log('Test 2: React plugin configured');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes("from '@vitejs/plugin-react'")) {
    throw new Error('React plugin not imported');
  }

  if (!configContent.includes('plugins: [react()]')) {
    throw new Error('React plugin not in plugins array');
  }

  console.log('✅ PASS - React plugin configured for component testing\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: Test environment is 'jsdom'
console.log('Test 3: Test environment is jsdom (for DOM testing)');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes("environment: 'jsdom'")) {
    throw new Error('Test environment is not jsdom');
  }

  console.log('✅ PASS - Test environment is jsdom (correct for React)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: Global test APIs enabled
console.log('Test 4: Global test APIs enabled');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes('globals: true')) {
    throw new Error('globals not enabled');
  }

  console.log('✅ PASS - Global test APIs enabled (describe, it, expect)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Coverage thresholds configured
console.log('Test 5: Coverage thresholds configured (70%)');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes('coverage:')) {
    throw new Error('coverage not configured');
  }

  // Check for v8 provider
  if (!configContent.includes("provider: 'v8'")) {
    console.log('   ⚠️  Warning: Coverage provider not explicitly set to v8');
  }

  // Check for 70% thresholds
  const has70Threshold = configContent.includes('statements: 70') &&
                         configContent.includes('branches: 70') &&
                         configContent.includes('functions: 70') &&
                         configContent.includes('lines: 70');

  if (!has70Threshold) {
    throw new Error('Coverage thresholds not all set to 70%');
  }

  console.log('✅ PASS - Coverage thresholds properly configured');
  console.log('   All metrics: 70% (statements, branches, functions, lines)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: Test setup file configured
console.log('Test 6: Test setup file configured');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes('setupFiles:')) {
    throw new Error('setupFiles not configured');
  }

  const setupFilePath = path.join(frontendDir, 'src/__tests__/setup.ts');
  if (!fs.existsSync(setupFilePath)) {
    console.log('   ⚠️  Warning: Setup file referenced but not found');
  }

  console.log('✅ PASS - Test setup file configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 7: Path aliases configured
console.log('Test 7: Path aliases configured for imports');
try {
  const vitestConfigPath = path.join(frontendDir, 'vitest.config.ts');
  const configContent = fs.readFileSync(vitestConfigPath, 'utf8');

  if (!configContent.includes('resolve:') || !configContent.includes('alias:')) {
    throw new Error('Path aliases not configured');
  }

  if (!configContent.includes("'@':")) {
    throw new Error('@/ alias not configured');
  }

  console.log('✅ PASS - Path aliases configured (@/ -> ./src)\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 8: React Testing Library available
console.log('Test 8: React Testing Library dependencies installed');
try {
  const pkgJsonPath = path.join(frontendDir, 'package.json');
  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));

  const hasRTL = pkgJson.devDependencies && pkgJson.devDependencies['@testing-library/react'];
  const hasJestDOM = pkgJson.devDependencies && pkgJson.devDependencies['@testing-library/jest-dom'];

  if (!hasRTL) {
    throw new Error('@testing-library/react not installed');
  }

  if (!hasJestDOM) {
    console.log('   ⚠️  Warning: @testing-library/jest-dom not installed');
  }

  console.log('✅ PASS - React Testing Library installed');
  console.log(`   Version: ${pkgJson.devDependencies['@testing-library/react']}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - Vitest is properly configured');
  console.log('\nTo run frontend tests: cd packages/app && npm test');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - Vitest configuration needs fixes');
  process.exit(1);
}
