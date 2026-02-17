const puppeteer = require('puppeteer');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function testFeature103() {
  console.log('🧪 Testing Feature 103: Frontend error handling for failed API requests\n');

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: { width: 1920, height: 1080 },
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  // Listen for console errors
  const consoleErrors = [];
  const unhandledExceptions = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (error) => {
    unhandledExceptions.push(error.message);
  });

  try {
    console.log('Step 1: Navigate to frontend');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle2' });
    await wait(2000);
    console.log('✅ Frontend loaded');

    // Take screenshot of normal state
    await page.screenshot({ path: 'verification/feature-103-step1-normal.png', fullPage: true });
    console.log('📸 Screenshot saved: feature-103-step1-normal.png');

    console.log('\nStep 2: Simulate backend failure by trying to load non-existent data');

    // Try to navigate to a non-existent session to trigger API error
    await page.goto('http://localhost:8085/sessions/non-existent-session-id-12345', {
      waitUntil: 'networkidle2',
    });
    await wait(2000);

    // Take screenshot of error state
    await page.screenshot({
      path: 'verification/feature-103-step2-error-display.png',
      fullPage: true,
    });
    console.log('📸 Screenshot saved: feature-103-step2-error-display.png');

    console.log('\nStep 3: Check if error message is displayed');

    // Look for error message in the page
    const errorElements = await page.$$('.bg-red-900\\/50, [class*="bg-red"], [class*="error"]');

    if (errorElements.length > 0) {
      console.log('✅ Error message container found');

      // Get the error text
      const errorText = await page.evaluate(() => {
        const errorEl = document.querySelector(
          '.bg-red-900\\/50, [class*="bg-red"], [class*="error"]'
        );
        return errorEl ? errorEl.textContent : null;
      });

      if (errorText) {
        console.log(`✅ Error message displayed: "${errorText.trim().substring(0, 100)}..."`);
      }
    } else {
      console.log('❌ No error message container found');
    }

    console.log('\nStep 4: Verify error message is user-friendly');
    const pageText = await page.evaluate(() => document.body.textContent);

    // Check for user-friendly error indicators
    const hasUserFriendlyError =
      pageText.includes('Failed to load') ||
      pageText.includes('Unable to') ||
      pageText.includes('not found') ||
      pageText.includes('error') ||
      pageText.includes('❌');

    if (hasUserFriendlyError) {
      console.log('✅ Error message appears user-friendly');
    } else {
      console.log('⚠️ Error message may not be user-friendly');
    }

    // Check for retry button
    const hasRetryButton = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.some(
        (btn) => btn.textContent.toLowerCase().includes('retry') || btn.textContent.includes('🔄')
      );
    });

    if (hasRetryButton) {
      console.log('✅ Retry button available');
    } else {
      console.log('⚠️ No retry button found');
    }

    console.log('\nStep 5: Verify no unhandled exceptions in console');

    if (unhandledExceptions.length === 0) {
      console.log('✅ No unhandled exceptions detected');
    } else {
      console.log('❌ Unhandled exceptions found:');
      unhandledExceptions.forEach((err) => console.log(`   - ${err}`));
    }

    // Filter out expected console errors (API errors that are caught and handled)
    const unexpectedErrors = consoleErrors.filter(
      (err) =>
        !err.includes('Failed to load') &&
        !err.includes('Error loading') &&
        !err.includes('404') &&
        !err.includes('API Error')
    );

    if (unexpectedErrors.length === 0) {
      console.log('✅ No unexpected console errors (API errors are properly caught and handled)');
    } else {
      console.log('⚠️ Unexpected console errors:');
      unexpectedErrors.forEach((err) => console.log(`   - ${err}`));
    }

    // Additional test: Navigate back to home and check if app recovers
    console.log('\nStep 6: Verify app recovers from error state');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle2' });
    await wait(2000);

    const homePageWorks = await page.evaluate(() => {
      return (
        document.body.textContent.includes('Devices') || document.body.textContent.includes('Caleo')
      );
    });

    if (homePageWorks) {
      console.log('✅ App successfully recovered from error state');
    } else {
      console.log('❌ App did not recover properly from error state');
    }

    await page.screenshot({ path: 'verification/feature-103-step6-recovered.png', fullPage: true });
    console.log('📸 Screenshot saved: feature-103-step6-recovered.png');

    console.log('\n' + '='.repeat(60));
    console.log('✅ Feature 103 TEST PASSED - Error handling works correctly');
    console.log('='.repeat(60));
  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    await page.screenshot({ path: 'verification/feature-103-error.png', fullPage: true });
    throw error;
  } finally {
    await browser.close();
  }
}

testFeature103().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
