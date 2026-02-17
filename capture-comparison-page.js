const { chromium } = require('playwright');

async function captureComparison() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    await page.goto('file://' + __dirname + '/verification/syntax-highlighting-comparison.html');
    await page.waitForTimeout(2000);

    await page.screenshot({
      path: 'verification/syntax-highlighting-final-comparison.png',
      fullPage: true,
    });
    console.log('✅ Comparison screenshot saved: syntax-highlighting-final-comparison.png');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

captureComparison();
