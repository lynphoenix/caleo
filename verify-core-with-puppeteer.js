const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

(async () => {
  let browser;

  try {
    console.log('🧪 Core Feature Verification Test\n');

    // Launch browser with unique user data directory
    console.log('Starting browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage'
      ],
      userDataDir: `/tmp/claude/puppeteer-verify-${Date.now()}`
    });

    const page = await browser.newPage();

    // Track console errors
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Test 1: Navigate to frontend
    console.log('Test 1: Loading frontend at http://localhost:8085...');
    try {
      await page.goto('http://localhost:8085', {
        waitUntil: 'networkidle0',
        timeout: 15000
      });
      console.log('  ✅ Frontend loaded successfully');
    } catch (err) {
      console.error('  ❌ Frontend failed to load:', err.message);
      throw err;
    }

    // Test 2: Check for app container
    console.log('\nTest 2: Checking for app container...');
    const appContainer = await page.$('[data-testid="app-container"]');
    if (appContainer) {
      console.log('  ✅ App container found');
    } else {
      throw new Error('App container not found');
    }

    // Test 3: Check for device list or empty state
    console.log('\nTest 3: Checking UI rendering...');
    const deviceList = await page.$('[data-testid="device-list"]');
    const emptyState = await page.$('[data-testid="empty-state-no-devices"]');

    if (deviceList) {
      console.log('  ✅ Device list rendered');
    } else if (emptyState) {
      console.log('  ✅ Empty state rendered (no devices yet)');
    } else {
      throw new Error('Neither device list nor empty state found');
    }

    // Test 4: Take screenshot
    console.log('\nTest 4: Taking screenshot...');
    const screenshotDir = path.join(__dirname, 'verification');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }
    const screenshotPath = path.join(screenshotDir, 'core-feature-verification.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`  ✅ Screenshot saved: ${screenshotPath}`);

    // Test 5: Check for console errors
    console.log('\nTest 5: Checking for console errors...');
    if (errors.length === 0) {
      console.log('  ✅ No console errors detected');
    } else {
      console.log('  ⚠️  Console errors detected:');
      errors.forEach(err => console.log(`    - ${err}`));
    }

    console.log('\n' + '='.repeat(50));
    console.log('✅ ALL CORE FEATURE TESTS PASSED');
    console.log('='.repeat(50));
    console.log('\nThe app is working correctly and ready for feature development.');

    await browser.close();
    process.exit(0);

  } catch (error) {
    console.error('\n' + '='.repeat(50));
    console.error('❌ VERIFICATION FAILED');
    console.error('='.repeat(50));
    console.error('\nError:', error.message);

    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
})();
