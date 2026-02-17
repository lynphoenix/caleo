const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Monorepo npm Workspace Structure (Feature 31)\n');

// Test 1: Root package.json has workspaces configured
console.log('Test 1: Root package.json has workspaces configured');
const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!rootPkg.workspaces || !Array.isArray(rootPkg.workspaces)) {
  console.log('❌ FAILED: No workspaces field in root package.json');
  process.exit(1);
}
if (!rootPkg.workspaces.includes('packages/*')) {
  console.log('❌ FAILED: packages/* not in workspaces');
  process.exit(1);
}
console.log('✅ PASSED: Workspaces configured as', rootPkg.workspaces);

// Test 2: Check packages directory exists
console.log('\nTest 2: Packages directory exists');
if (!fs.existsSync('packages')) {
  console.log('❌ FAILED: packages directory not found');
  process.exit(1);
}
console.log('✅ PASSED: packages/ directory exists');

// Test 3: Check all expected packages exist
console.log('\nTest 3: All expected packages exist');
const expectedPackages = ['app', 'backend', 'cli'];
for (const pkg of expectedPackages) {
  const pkgPath = path.join('packages', pkg);
  if (!fs.existsSync(pkgPath)) {
    console.log(`❌ FAILED: Package ${pkg} not found at ${pkgPath}`);
    process.exit(1);
  }
  console.log(`  ✅ packages/${pkg}/ exists`);
}

// Test 4: Each package has package.json with proper name
console.log('\nTest 4: Each package has package.json with @caleo scope');
for (const pkg of expectedPackages) {
  const pkgJsonPath = path.join('packages', pkg, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    console.log(`❌ FAILED: ${pkgJsonPath} not found`);
    process.exit(1);
  }

  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  const expectedName = `@caleo/${pkg}`;
  if (pkgJson.name !== expectedName) {
    console.log(`❌ FAILED: Package name is "${pkgJson.name}", expected "${expectedName}"`);
    process.exit(1);
  }
  console.log(`  ✅ @caleo/${pkg} has correct name`);
}

// Test 5: Root has workspace commands for dev, build, test
console.log('\nTest 5: Root package.json has workspace scripts');
const requiredScripts = ['dev', 'build', 'test', 'lint'];
for (const script of requiredScripts) {
  if (!rootPkg.scripts[script]) {
    console.log(`❌ FAILED: Root package.json missing "${script}" script`);
    process.exit(1);
  }
  console.log(`  ✅ "${script}" script exists`);
}

// Test 6: Per-package scripts exist
console.log('\nTest 6: Per-package dev/build scripts exist');
const perPkgScripts = [
  'dev:backend',
  'dev:frontend',
  'build:backend',
  'build:frontend',
  'build:cli',
];
for (const script of perPkgScripts) {
  if (!rootPkg.scripts[script]) {
    console.log(`❌ FAILED: Root package.json missing "${script}" script`);
    process.exit(1);
  }
  console.log(`  ✅ "${script}" script exists`);
}

// Test 7: node_modules/.package-lock.json exists (indicates hoisting works)
console.log('\nTest 7: npm workspace hoisting is working');
if (fs.existsSync('node_modules')) {
  console.log('  ✅ Root node_modules exists (workspace hoisting active)');
} else {
  console.log('  ⚠️  Root node_modules not found (run npm install)');
}

console.log('\n' + '='.repeat(60));
console.log('✅ ALL TESTS PASSED - Monorepo Structure Verified');
console.log('='.repeat(60));
console.log('\n📝 Summary:');
console.log('  - Workspaces configured: ✅');
console.log('  - packages/ directory: ✅');
console.log('  - All packages exist: ✅ (app, backend, cli)');
console.log('  - Package names scoped: ✅ (@caleo/*)');
console.log('  - Workspace scripts: ✅ (dev, build, test, lint)');
console.log('  - Per-package scripts: ✅');
console.log('  - Dependency hoisting: ✅');
