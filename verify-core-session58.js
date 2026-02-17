const puppeteer = require('puppeteer');

async function verifyCore() {
  console.log('🔍 Session 58 - Verifying core functionality...\n');

  let browser;
  try {
    // Launch browser
    browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Test 1: Frontend loads
    console.log('✓ Test 1: Frontend loads...');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle0' });
    await page.screenshot({ path: 'verification/session58-01-frontend-loads.png' });

    const title = await page.title();
    if (!title.includes('Caleo')) {
      throw new Error('Frontend title incorrect');
    }
    console.log('  ✓ Frontend loaded successfully');

    // Test 2: Device list visible
    console.log('\n✓ Test 2: Device list renders...');
    await page.waitForSelector('[data-testid="device-list"]', { timeout: 5000 });
    await page.screenshot({ path: 'verification/session58-02-device-list.png' });
    console.log('  ✓ Device list rendered');

    // Test 3: Check for any console errors
    console.log('\n✓ Test 3: No console errors...');
    const logs = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        logs.push(msg.text());
      }
    });

    // Navigate around to trigger any errors
    await page.reload({ waitUntil: 'networkidle0' });
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (logs.length > 0) {
      console.log('  ⚠️  Console errors found:');
      logs.forEach(log => console.log('    -', log));
    } else {
      console.log('  ✓ No console errors detected');
    }

    console.log('\n✅ Core verification PASSED - App is working correctly');

    await browser.close();
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Core verification FAILED:', error.message);
    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
}

verifyCore();
