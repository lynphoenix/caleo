const puppeteer = require('puppeteer');
const fs = require('fs');

const viewports = {
  desktop: { width: 1920, height: 1080, name: 'Desktop' },
  tablet: { width: 768, height: 1024, name: 'Tablet' },
  mobile: { width: 375, height: 667, name: 'Mobile' },
};

async function testResponsiveLayout() {
  console.log('🧪 Testing responsive layouts...\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const results = {};

  for (const [key, viewport] of Object.entries(viewports)) {
    console.log(`📱 Testing ${viewport.name} (${viewport.width}x${viewport.height})`);

    const page = await browser.newPage();
    await page.setViewport({ width: viewport.width, height: viewport.height });

    try {
      // Navigate to the app
      await page.goto('http://localhost:8085', {
        waitUntil: 'networkidle0',
        timeout: 10000,
      });

      // Wait a moment for React to render
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check for horizontal scrolling
      const hasHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });

      // Take screenshot
      const screenshotPath = `verification/responsive-${key}.png`;
      await page.screenshot({ path: screenshotPath, fullPage: true });
      console.log(`   📸 Screenshot: ${screenshotPath}`);

      // Check viewport dimensions
      const dimensions = await page.evaluate(() => ({
        bodyWidth: document.body.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        bodyHeight: document.body.scrollHeight,
        viewportHeight: document.documentElement.clientHeight,
      }));

      // Check for any console errors
      const errors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });

      // Get page title to verify page loaded
      const title = await page.title();

      results[key] = {
        passed: !hasHorizontalScroll && dimensions.bodyWidth <= viewport.width + 20, // 20px tolerance
        hasHorizontalScroll,
        dimensions,
        title,
        errors: errors.slice(0, 3), // Only first 3 errors
      };

      console.log(
        `   ${results[key].passed ? '✅' : '❌'} Horizontal scroll: ${hasHorizontalScroll ? 'YES (FAIL)' : 'NO (PASS)'}`
      );
      console.log(`   Body width: ${dimensions.bodyWidth}px (viewport: ${viewport.width}px)`);
      console.log(`   Title: ${title}`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      results[key] = { passed: false, error: error.message };
    }

    await page.close();
    console.log('');
  }

  await browser.close();

  // Summary
  console.log('='.repeat(60));
  console.log('📊 Summary:\n');

  const allPassed = Object.values(results).every((r) => r.passed);

  for (const [key, result] of Object.entries(results)) {
    const icon = result.passed ? '✅' : '❌';
    console.log(`${icon} ${viewports[key].name}: ${result.passed ? 'PASSED' : 'FAILED'}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
  }

  console.log('\n' + '='.repeat(60));

  if (allPassed) {
    console.log('✅ All responsive layout tests PASSED!');
    return 0;
  } else {
    console.log('❌ Some responsive layout tests FAILED');
    return 1;
  }
}

testResponsiveLayout()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
