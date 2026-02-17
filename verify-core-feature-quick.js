const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();

    // Enable console logging
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.log('❌ Console error:', msg.text());
      }
    });

    // Navigate to frontend
    console.log('✓ Navigating to http://localhost:8085...');
    await page.goto('http://localhost:8085', {
      waitUntil: 'networkidle0',
      timeout: 10000,
    });

    // Check for the app title
    const title = await page.title();
    console.log('✓ Page title:', title);

    // Wait for the main app content
    await page.waitForSelector('[data-testid="app-container"]', { timeout: 5000 });
    console.log('✓ App container loaded');

    // Check if device list or empty state is present
    const hasDeviceList = await page.$('[data-testid="device-list"]');
    const hasEmptyState = await page.$('[data-testid="empty-state-no-devices"]');

    if (hasDeviceList) {
      console.log('✓ Device list rendered');
    } else if (hasEmptyState) {
      console.log('✓ Empty state rendered (no devices)');
    } else {
      throw new Error('Neither device list nor empty state found');
    }

    console.log('\n✅ Core feature verification PASSED - App is working correctly!');
  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
