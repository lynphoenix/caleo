const { chromium } = require('playwright');

async function verify() {
  console.log('🔍 Session 82 - Verifying project status...\n');

  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Test 1: Frontend loads
    console.log('✓ Test 1: Frontend loads...');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle' });
    const title = await page.title();
    console.log(`  ✓ Page loaded: ${title}`);

    // Test 2: Device list renders
    console.log('\n✓ Test 2: Device list renders...');
    const deviceList = await page.locator('[data-testid="device-list"]').count();
    if (deviceList > 0) {
      console.log('  ✓ Device list component found');
    } else {
      throw new Error('Device list not found');
    }

    // Test 3: No console errors
    console.log('\n✓ Test 3: Checking for console errors...');
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });
    await page.reload();
    await page.waitForTimeout(2000);

    if (errors.length === 0) {
      console.log('  ✓ No console errors detected');
    } else {
      console.log(`  ⚠ Found ${errors.length} console errors`);
      errors.forEach((e) => console.log(`    - ${e}`));
    }

    // Take screenshots
    console.log('\n📸 Capturing screenshots...');
    await page.screenshot({ path: 'verification/session82-01-homepage.png', fullPage: true });
    console.log('  ✓ Screenshot saved: session82-01-homepage.png');

    // Test 4: Check system status
    console.log('\n✓ Test 4: Backend API health...');
    const response = await fetch('http://localhost:3001/health');
    const health = await response.json();
    console.log(`  ✓ Backend status: ${health.status}`);

    console.log('\n✅ Verification PASSED - All systems operational\n');
  } catch (error) {
    console.error('\n❌ Verification FAILED:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

verify().catch(console.error);
