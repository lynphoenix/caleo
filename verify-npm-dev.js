#!/usr/bin/env node
/**
 * Verify Feature: npm run dev starts all packages concurrently
 *
 * Tests:
 * 1. Verifies root package.json has "dev" script
 * 2. Verifies "dev" script uses concurrently
 * 3. Verifies "dev" script starts backend and frontend
 * 4. Verifies all packages have their own "dev" scripts
 * 5. Verifies scripts can be invoked via workspace commands
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying npm run dev Configuration\n');

let allPassed = true;

// Test 1: Root package.json has "dev" script
console.log('Test 1: Root package.json has "dev" script');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!rootPkg.scripts || !rootPkg.scripts.dev) {
    throw new Error('Missing "dev" script in root package.json');
  }
  console.log('✅ PASS - Root has "dev" script');
  console.log(`   Script: ${rootPkg.scripts.dev}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: "dev" script uses concurrently
console.log('Test 2: "dev" script uses concurrently for parallel execution');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const devScript = rootPkg.scripts.dev;

  if (!devScript.includes('concurrently')) {
    throw new Error('"dev" script does not use concurrently');
  }

  console.log('✅ PASS - Uses concurrently for parallel execution');
  console.log(`   Command: ${devScript}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: "dev" script starts backend and frontend
console.log('Test 3: "dev" script starts both backend and frontend');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const devScript = rootPkg.scripts.dev;

  if (!devScript.includes('dev:backend') || !devScript.includes('dev:frontend')) {
    throw new Error('"dev" script does not start both backend and frontend');
  }

  console.log('✅ PASS - Starts both backend and frontend');
  console.log(`   Backend: ${rootPkg.scripts['dev:backend']}`);
  console.log(`   Frontend: ${rootPkg.scripts['dev:frontend']}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: All packages have their own "dev" scripts
console.log('Test 4: All packages have their own "dev" scripts');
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
    if (!pkgJson.scripts || !pkgJson.scripts.dev) {
      missing.push(`${pkg} (no dev script)`);
    } else {
      console.log(`   ✓ @caleo/${pkg}: ${pkgJson.scripts.dev}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing dev scripts: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - All packages have "dev" scripts\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Workspace commands are properly configured
console.log('Test 5: Workspace commands properly use --workspace flag');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  const workspaceScripts = ['dev:backend', 'dev:frontend', 'dev:cli'];
  const issues = [];

  for (const script of workspaceScripts) {
    if (!rootPkg.scripts[script]) {
      issues.push(`Missing script: ${script}`);
      continue;
    }

    if (!rootPkg.scripts[script].includes('--workspace=packages/')) {
      issues.push(`${script} does not use --workspace flag`);
    }
  }

  if (issues.length > 0) {
    throw new Error(issues.join('; '));
  }

  console.log('✅ PASS - Workspace commands properly configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: concurrently dependency is installed
console.log('Test 6: concurrently dependency is installed');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  if (!rootPkg.devDependencies || !rootPkg.devDependencies.concurrently) {
    throw new Error('concurrently not in devDependencies');
  }

  console.log('✅ PASS - concurrently installed');
  console.log(`   Version: ${rootPkg.devDependencies.concurrently}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - npm run dev is properly configured');
  console.log('\nTo start all servers: npm run dev');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - npm run dev needs configuration');
  process.exit(1);
}
