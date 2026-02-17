const puppeteer = require('puppeteer');

async function testZustandSimple() {
  console.log('🧪 Testing Zustand state persistence (simplified)...\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  // Capture errors
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('   Console error:', msg.text());
    }
  });

  page.on('pageerror', (error) => {
    console.log('   Page error:', error.message);
  });

  try {
    // Step 1: Load the app
    console.log('Step 1: Loading app...');
    await page.goto('http://localhost:8085', {
      waitUntil: 'networkidle0',
      timeout: 10000,
    });
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await page.screenshot({ path: 'verification/zustand-step1-home.png' });
    console.log('   ✅ App loaded');

    // Step 2: Find and click first device
    console.log('\nStep 2: Clicking first device...');
    const deviceCards = await page.$$('[data-device-id]');
    if (deviceCards.length === 0) {
      throw new Error('No devices found');
    }

    const firstDeviceId = await page.evaluate(
      (el) => el.getAttribute('data-device-id'),
      deviceCards[0]
    );
    console.log(`   📝 Device ID: ${firstDeviceId}`);

    await deviceCards[0].click();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await page.screenshot({ path: 'verification/zustand-step2-detail.png' });
    console.log('   ✅ Device detail page loaded');

    // Get device name
    const deviceName = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1 ? h1.textContent : 'NOT FOUND';
    });
    console.log(`   📝 Device name: ${deviceName}`);

    // Step 3: Go back
    console.log('\nStep 3: Going back to device list...');
    await page.goBack();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await page.screenshot({ path: 'verification/zustand-step3-back.png' });
    console.log('   ✅ Back at device list');

    // Step 4: Click same device again
    console.log('\nStep 4: Clicking same device again...');
    const deviceSelector = `[data-device-id="${firstDeviceId}"]`;
    await page.waitForSelector(deviceSelector, { timeout: 5000 });
    await page.click(deviceSelector);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await page.screenshot({ path: 'verification/zustand-step4-detail-again.png' });
    console.log('   ✅ Device detail page loaded again');

    // Get device name again
    const deviceNameAfter = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1 ? h1.textContent : 'NOT FOUND';
    });
    console.log(`   📝 Device name (after): ${deviceNameAfter}`);

    // Results
    console.log('\n' + '='.repeat(60));
    console.log('📊 Test Results:\n');

    const passed = deviceName !== 'NOT FOUND' && deviceName === deviceNameAfter;
    console.log(`${passed ? '✅' : '❌'} State persistence: ${passed ? 'PASSED' : 'FAILED'}`);
    console.log(`   First visit:  ${deviceName}`);
    console.log(`   Second visit: ${deviceNameAfter}`);
    console.log('\n' + '='.repeat(60));

    if (passed) {
      console.log('✅ Feature 111 TEST PASSED');
      return 0;
    } else {
      console.log('❌ Feature 111 TEST FAILED');
      return 1;
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    await page.screenshot({ path: 'verification/zustand-error.png' });
    return 1;
  } finally {
    await browser.close();
  }
}

testZustandSimple()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
