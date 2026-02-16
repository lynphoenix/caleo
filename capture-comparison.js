const { chromium } = require('playwright');
const path = require('path');

async function captureComparison() {
  console.log('Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const htmlPath = path.join(__dirname, 'verification', 'message-contrast-comparison.html');
  const url = `file://${htmlPath}`;

  console.log(`Opening: ${url}`);
  await page.goto(url, { waitUntil: 'networkidle' });

  // Wait a moment for rendering
  await page.waitForTimeout(1000);

  // Take screenshot
  await page.screenshot({
    path: 'verification/message-contrast-comparison.png',
    fullPage: true,
  });
  console.log('✅ Comparison screenshot saved: verification/message-contrast-comparison.png');

  await browser.close();
  console.log('✅ Screenshot capture complete!');
}

captureComparison().catch(console.error);
