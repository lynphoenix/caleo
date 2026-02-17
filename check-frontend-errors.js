const puppeteer = require('puppeteer');

async function checkFrontendErrors() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  // Capture console errors
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  // Capture page errors
  const pageErrors = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });

  try {
    await page.goto('http://localhost:8085', {
      waitUntil: 'networkidle0',
      timeout: 10000,
    });

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('Console Errors:');
    if (consoleErrors.length === 0) {
      console.log('  ✅ No console errors');
    } else {
      consoleErrors.forEach((err, i) => {
        console.log(`  ${i + 1}. ${err}`);
      });
    }

    console.log('\nPage Errors:');
    if (pageErrors.length === 0) {
      console.log('  ✅ No page errors');
    } else {
      pageErrors.forEach((err, i) => {
        console.log(`  ${i + 1}. ${err}`);
      });
    }

    await page.screenshot({ path: 'verification/frontend-errors-check.png' });
    console.log('\n📸 Screenshot: verification/frontend-errors-check.png');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

checkFrontendErrors();
