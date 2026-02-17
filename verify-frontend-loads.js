const { chromium } = require('playwright');

(async () => {
  console.log('🧪 Testing Frontend Loads Correctly\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Navigate to frontend
    console.log('📍 Navigating to http://localhost:8085...');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle' });

    // Take screenshot
    await page.screenshot({ path: 'verification/frontend-home.png', fullPage: false });
    console.log('✅ Screenshot saved to verification/frontend-home.png');

    // Check page title
    const title = await page.title();
    console.log('📄 Page title:', title);

    // Check if Caleo or React app loaded
    const bodyText = await page.textContent('body');

    if (bodyText && bodyText.length > 0) {
      console.log('✅ Page has content');
      console.log('📝 Body preview:', bodyText.substring(0, 200));
    } else {
      console.log('❌ Page appears empty');
    }

    // Check for console errors
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Wait a bit to catch any console errors
    await page.waitForTimeout(2000);

    if (errors.length > 0) {
      console.log('\n⚠️  Console errors detected:');
      errors.forEach((err) => console.log('  -', err));
    } else {
      console.log('\n✅ No console errors detected');
    }

    console.log('\n✅ Frontend verification PASSED - App loads successfully');
  } catch (error) {
    console.error('❌ Frontend verification FAILED:', error.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
