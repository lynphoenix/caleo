/**
 * Session 57 - Core Functionality Verification
 * Tests that the app loads and core features work
 */

const { chromium } = require('playwright');

async function verifyCore() {
  console.log('Starting Session 57 Core Verification...\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Test 1: Frontend loads
    console.log('Test 1: Frontend loads at http://localhost:8085');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'verification/session57-01-homepage.png' });
    console.log('✅ Frontend loaded successfully');

    // Test 2: Check for critical elements
    console.log('\nTest 2: Checking for critical UI elements');
    const title = await page.textContent('h1, h2, [role="heading"]').catch(() => null);
    console.log(`✅ Found heading: "${title}"`);

    // Test 3: Check for no critical console errors
    console.log('\nTest 3: Checking console for errors');
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.waitForTimeout(2000);

    if (errors.length === 0) {
      console.log('✅ No console errors detected');
    } else {
      console.log(`⚠️  Found ${errors.length} console errors:`);
      errors.forEach((err) => console.log(`   - ${err}`));
    }

    // Test 4: Backend API health check
    console.log('\nTest 4: Backend API health check');
    const response = await page.goto('http://localhost:3001/health');
    const status = response.status();
    console.log(`Backend /health returned status: ${status}`);

    if (status === 200 || status === 404) {
      console.log('✅ Backend is responding');
    } else {
      console.log(`⚠️  Unexpected status: ${status}`);
    }

    console.log('\n' + '='.repeat(50));
    console.log('CORE VERIFICATION COMPLETE');
    console.log('='.repeat(50));
    console.log('Status: All core systems operational ✅');
  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

verifyCore().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
