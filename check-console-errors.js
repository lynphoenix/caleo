const { chromium } = require('playwright');

async function checkErrors() {
  console.log('🔍 Checking console errors in detail...\n');

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const consoleMessages = [];
  const networkErrors = [];

  page.on('console', (msg) => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
    });
  });

  page.on('requestfailed', (request) => {
    networkErrors.push({
      url: request.url(),
      failure: request.failure(),
    });
  });

  page.on('response', (response) => {
    if (response.status() >= 400) {
      networkErrors.push({
        url: response.url(),
        status: response.status(),
        statusText: response.statusText(),
      });
    }
  });

  try {
    await page.goto('http://localhost:8085', { timeout: 10000 });
    await page.waitForTimeout(3000);

    console.log('=== CONSOLE MESSAGES ===');
    consoleMessages.forEach((msg) => {
      console.log(`[${msg.type.toUpperCase()}] ${msg.text}`);
    });

    console.log('\n=== NETWORK ERRORS ===');
    networkErrors.forEach((err) => {
      console.log(`URL: ${err.url}`);
      if (err.status) {
        console.log(`Status: ${err.status} ${err.statusText}`);
      }
      if (err.failure) {
        console.log(`Failure: ${err.failure.errorText}`);
      }
      console.log('');
    });

    if (
      consoleMessages.filter((m) => m.type === 'error').length === 0 &&
      networkErrors.length === 0
    ) {
      console.log('✅ No errors found!');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

checkErrors().catch(console.error);
