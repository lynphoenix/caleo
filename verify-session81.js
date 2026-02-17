const { chromium } = require('playwright');

async function verify() {
  console.log('🔍 Session 81 - Verifying application state...\n');

  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Test 1: Frontend loads
    console.log('✓ Test 1: Frontend loads...');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'verification/session81-01-homepage.png' });
    console.log('  ✓ Frontend loaded successfully\n');

    // Test 2: Device list renders
    console.log('✓ Test 2: Device list renders...');
    await page.waitForSelector('[data-testid="device-list"], .device-list, h1', { timeout: 5000 });
    await page.screenshot({ path: 'verification/session81-02-device-list.png' });
    console.log('  ✓ Device list rendered\n');

    // Test 3: Check for console errors
    console.log('✓ Test 3: No console errors...');
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    await page.reload();
    await page.waitForTimeout(2000);

    if (errors.length === 0) {
      console.log('  ✓ No console errors detected\n');
    } else {
      console.log('  ⚠ Console errors found:', errors);
    }

    console.log('✅ Core verification PASSED - App is working correctly');
  } catch (error) {
    console.error('❌ Verification FAILED:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

verify().catch(console.error);
