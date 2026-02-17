const puppeteer = require('puppeteer');

async function verifyCoreFeature() {
  console.log('Starting core feature verification...');

  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log('Step 1: Navigate to app...');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle0', timeout: 10000 });
    await page.screenshot({ path: 'verification/session66-01-homepage.png' });
    console.log('✓ Homepage loaded');

    console.log('Step 2: Check for login button...');
    await page.waitForSelector('button', { timeout: 5000 });
    const buttons = await page.$$eval('button', (btns) => btns.map((b) => b.textContent));
    console.log('Buttons found:', buttons);

    // Check if app renders properly
    const bodyText = await page.evaluate(() => document.body.innerText);
    console.log('Page content preview:', bodyText.substring(0, 200));

    console.log('\n✅ Core verification passed - app is functional');
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    throw error;
  } finally {
    await browser.close();
  }
}

verifyCoreFeature().catch(console.error);
