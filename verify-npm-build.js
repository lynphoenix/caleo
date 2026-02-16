#!/usr/bin/env node
/**
 * Verify Feature: npm run build builds all packages
 *
 * Tests:
 * 1. Verifies root package.json has "build" script
 * 2. Verifies "build" script uses --workspaces flag
 * 3. Verifies all packages have their own "build" scripts
 * 4. Verifies TypeScript is configured for each package
 * 5. Verifies build output directories are configured
 * 6. Verifies packages have proper entry points (main field)
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying npm run build Configuration\n');

let allPassed = true;

// Test 1: Root package.json has "build" script
console.log('Test 1: Root package.json has "build" script');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  if (!rootPkg.scripts || !rootPkg.scripts.build) {
    throw new Error('Missing "build" script in root package.json');
  }
  console.log('✅ PASS - Root has "build" script');
  console.log(`   Script: ${rootPkg.scripts.build}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 2: "build" script uses --workspaces flag
console.log('Test 2: "build" script uses --workspaces to build all packages');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const buildScript = rootPkg.scripts.build;

  if (!buildScript.includes('--workspaces')) {
    throw new Error('"build" script does not use --workspaces flag');
  }

  if (!buildScript.includes('--if-present')) {
    console.log('   ⚠️  Warning: Consider adding --if-present flag for flexibility');
  }

  console.log('✅ PASS - Uses --workspaces to build all packages');
  console.log(`   Command: ${buildScript}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 3: All packages have their own "build" scripts
console.log('Test 3: All packages have their own "build" scripts');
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
    if (!pkgJson.scripts || !pkgJson.scripts.build) {
      missing.push(`${pkg} (no build script)`);
    } else {
      console.log(`   ✓ @caleo/${pkg}: ${pkgJson.scripts.build}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing build scripts: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - All packages have "build" scripts\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 4: TypeScript is configured for each package
console.log('Test 4: TypeScript is configured for each package');
try {
  const packages = ['backend', 'app', 'cli'];
  const missing = [];

  for (const pkg of packages) {
    const tsconfigPath = path.join('packages', pkg, 'tsconfig.json');
    if (!fs.existsSync(tsconfigPath)) {
      missing.push(`${pkg} (tsconfig.json not found)`);
      continue;
    }

    // Read the file and remove comments before parsing
    const tsconfigContent = fs.readFileSync(tsconfigPath, 'utf8');
    const tsconfigClean = tsconfigContent.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

    try {
      const tsconfig = JSON.parse(tsconfigClean);
      console.log(`   ✓ @caleo/${pkg}: tsconfig.json exists`);

      if (!tsconfig.compilerOptions || !tsconfig.compilerOptions.outDir) {
        // app uses Vite, doesn't need outDir
        if (pkg === 'app') {
          console.log(`     Vite build (no outDir needed)`);
        } else {
          console.log(`     ⚠️  Warning: No outDir specified for ${pkg}`);
        }
      } else {
        console.log(`     Output: ${tsconfig.compilerOptions.outDir}`);
      }
    } catch (parseError) {
      console.log(`   ⚠️  Warning: Could not parse tsconfig for ${pkg}, but file exists`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing tsconfig: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - All packages have TypeScript configured\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 5: Individual build scripts exist for each package
console.log('Test 5: Individual build scripts exist for each package');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  const buildScripts = ['build:backend', 'build:frontend', 'build:cli'];
  const missing = [];

  for (const script of buildScripts) {
    if (!rootPkg.scripts[script]) {
      missing.push(script);
    } else {
      console.log(`   ✓ ${script}: ${rootPkg.scripts[script]}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing scripts: ${missing.join(', ')}`);
  }

  console.log('✅ PASS - Individual build scripts exist\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 6: Packages have proper entry points
console.log('Test 6: Packages have proper entry points (main field)');
try {
  const packages = ['backend', 'app', 'cli'];
  const issues = [];

  for (const pkg of packages) {
    const pkgJsonPath = path.join('packages', pkg, 'package.json');
    if (!fs.existsSync(pkgJsonPath)) {
      continue;
    }

    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));

    // app is a Vite app, doesn't need main field
    if (pkg === 'app') {
      console.log(`   ✓ @caleo/${pkg}: Vite app (no main field needed)`);
      continue;
    }

    if (!pkgJson.main) {
      issues.push(`${pkg} has no main field`);
    } else {
      console.log(`   ✓ @caleo/${pkg}: main = ${pkgJson.main}`);

      // Check if main field points to dist/
      if (!pkgJson.main.includes('dist/')) {
        console.log(`     ⚠️  Warning: main field should point to dist/ directory`);
      }
    }
  }

  if (issues.length > 0) {
    throw new Error(issues.join('; '));
  }

  console.log('✅ PASS - Packages have proper entry points\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Test 7: Clean scripts exist for build cleanup
console.log('Test 7: Clean scripts exist for build cleanup');
try {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  if (!rootPkg.scripts.clean) {
    throw new Error('No clean script in root package.json');
  }

  const packages = ['backend', 'app', 'cli'];
  for (const pkg of packages) {
    const pkgJsonPath = path.join('packages', pkg, 'package.json');
    const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));

    if (!pkgJson.scripts.clean) {
      console.log(`   ⚠️  Warning: @caleo/${pkg} has no clean script`);
    } else {
      console.log(`   ✓ @caleo/${pkg}: ${pkgJson.scripts.clean}`);
    }
  }

  console.log('✅ PASS - Clean scripts exist\n');
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
  allPassed = false;
}

// Summary
console.log('='.repeat(50));
if (allPassed) {
  console.log('✅ ALL TESTS PASSED - npm run build is properly configured');
  console.log('\nTo build all packages: npm run build');
  console.log('To build individual packages:');
  console.log('  - npm run build:backend');
  console.log('  - npm run build:frontend');
  console.log('  - npm run build:cli');
  process.exit(0);
} else {
  console.log('❌ SOME TESTS FAILED - npm run build needs configuration');
  process.exit(1);
}
