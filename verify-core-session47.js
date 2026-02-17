const { chromium } = require('playwright');

async function verifyCore() {
  console.log('🔍 Session 47 - Core Verification Test\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Test 1: Frontend loads
    console.log('Test 1: Frontend loads at http://localhost:8085');
    await page.goto('http://localhost:8085', { timeout: 10000 });
    await page.waitForTimeout(2000);

    const title = await page.title();
    console.log(`✅ Page loaded: "${title}"\n`);

    // Test 2: Check for console errors
    console.log('Test 2: Check for console errors');
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.reload();
    await page.waitForTimeout(2000);

    if (errors.length === 0) {
      console.log('✅ No console errors\n');
    } else {
      console.log('⚠️  Console errors found:');
      errors.forEach((err) => console.log('   -', err));
      console.log('');
    }

    // Test 3: Check if device list renders
    console.log('Test 3: Device list renders');
    const deviceListVisible = await page
      .locator('[data-testid="device-list"]')
      .isVisible()
      .catch(() => false);
    const deviceListAlt = await page
      .locator('text=Devices')
      .isVisible()
      .catch(() => false);

    if (deviceListVisible || deviceListAlt) {
      console.log('✅ Device list is visible\n');
    } else {
      console.log('⚠️  Device list not found\n');
    }

    // Test 4: Take screenshot
    console.log('Test 4: Take screenshot');
    await page.screenshot({ path: 'verification/session47-core-check.png', fullPage: true });
    console.log('✅ Screenshot saved to verification/session47-core-check.png\n');

    // Test 5: Check dark mode toggle
    console.log('Test 5: Dark mode toggle');
    const themeToggle = await page
      .locator(
        'button[aria-label*="theme" i], button[aria-label*="dark" i], button[aria-label*="light" i]'
      )
      .count();
    if (themeToggle > 0) {
      console.log('✅ Dark mode toggle present\n');
    } else {
      console.log('⚠️  Dark mode toggle not found\n');
    }

    console.log('🎉 Core verification complete!\n');
    console.log('Summary:');
    console.log('- Frontend loads: ✅');
    console.log('- Console errors: ' + (errors.length === 0 ? '✅' : '⚠️'));
    console.log('- Device list renders: ' + (deviceListVisible || deviceListAlt ? '✅' : '⚠️'));
    console.log('- Screenshot captured: ✅');
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
  } finally {
    await browser.close();
  }
}

verifyCore().catch(console.error);
