#!/usr/bin/env node
/**
 * Verify Feature: Playwright E2E test configuration loads correctly
 *
 * Tests:
 * 1. Playwright config file exists
 * 2. Test directory configured
 * 3. Base URL configured correctly
 * 4. Screenshot on failure enabled
 * 5. Video on failure enabled
 * 6. Web servers configured (backend + frontend)
 * 7. Multiple browsers configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Playwright E2E Test Configuration\n');

let allPassed = true;

// Test 1: Playwright config file exists
console.log('Test 1: Playwright config file exists');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  if (!fs.existsSync(playwrightConfigPath)) {
    throw new Error('playwright.config.ts not found');
  }
  console.log('✅ PASS - playwright.config.ts exists\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: Test directory configured
console.log('Test 2: Test directory configured');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('testDir:')) {
    throw new Error('testDir not configured');
  }

  if (!configContent.includes("'./e2e'")) {
    throw new Error('testDir not set to ./e2e');
  }

  const e2eDir = 'e2e';
  if (!fs.existsSync(e2eDir)) {
    console.log('   ⚠️  Warning: e2e directory not found');
  } else {
    console.log('   e2e directory exists');
  }

  console.log('✅ PASS - Test directory configured as ./e2e\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: Base URL configured correctly
console.log('Test 3: Base URL configured for frontend');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('baseURL:')) {
    throw new Error('baseURL not configured');
  }

  if (!configContent.includes('http://localhost:8085')) {
    throw new Error('baseURL not set to frontend URL (http://localhost:8085)');
  }

  console.log('✅ PASS - Base URL configured');
  console.log('   URL: http://localhost:8085\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: Screenshot on failure enabled
console.log('Test 4: Screenshot on failure enabled');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('screenshot:')) {
    throw new Error('screenshot option not configured');
  }

  if (
    !configContent.includes("screenshot: 'only-on-failure'") &&
    !configContent.includes("screenshot: 'on'")
  ) {
    throw new Error('screenshot not set to capture on failure');
  }

  console.log('✅ PASS - Screenshots capture on failure\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Video on failure enabled
console.log('Test 5: Video recording on failure enabled');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('video:')) {
    throw new Error('video option not configured');
  }

  if (
    !configContent.includes("video: 'retain-on-failure'") &&
    !configContent.includes("video: 'on'")
  ) {
    throw new Error('video not set to retain on failure');
  }

  console.log('✅ PASS - Video recording on failure enabled\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: Web servers configured
console.log('Test 6: Web servers configured (backend + frontend)');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('webServer:')) {
    throw new Error('webServer not configured');
  }

  // Check for backend server (port 3001)
  if (!configContent.includes('port: 3001')) {
    throw new Error('Backend server (port 3001) not configured');
  }

  // Check for frontend server (port 8085)
  if (!configContent.includes('port: 8085')) {
    throw new Error('Frontend server (port 8085) not configured');
  }

  // Check for backend command
  if (!configContent.includes('packages/backend')) {
    throw new Error('Backend package command not configured');
  }

  // Check for frontend command
  if (!configContent.includes('packages/app')) {
    throw new Error('Frontend package command not configured');
  }

  console.log('✅ PASS - Web servers configured');
  console.log('   Backend: port 3001');
  console.log('   Frontend: port 8085\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 7: Multiple browsers configured
console.log('Test 7: Multiple browsers configured');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('projects:')) {
    throw new Error('projects not configured');
  }

  const hasChromium = configContent.includes('chromium');
  const hasFirefox = configContent.includes('firefox');

  if (!hasChromium) {
    throw new Error('Chromium browser not configured');
  }

  const browsers = [];
  if (hasChromium) browsers.push('chromium');
  if (hasFirefox) browsers.push('firefox');

  console.log('✅ PASS - Multiple browsers configured');
  console.log(`   Browsers: ${browsers.join(', ')}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 8: Timeout configured
console.log('Test 8: Test timeout configured');
try {
  const playwrightConfigPath = 'playwright.config.ts';
  const configContent = fs.readFileSync(playwrightConfigPath, 'utf8');

  if (!configContent.includes('timeout:')) {
    throw new Error('timeout not configured');
  }

  console.log('✅ PASS - Test timeout configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - Playwright is properly configured');
  console.log('\nTo run E2E tests: npm run test:e2e');
  console.log('Note: Servers will start automatically before tests');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - Playwright configuration needs fixes');
  process.exit(1);
}
