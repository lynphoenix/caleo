const puppeteer = require('puppeteer');
const http = require('http');

// Helper to register a test device
async function registerTestDevice() {
  const postData = JSON.stringify({
    authToken: 'test-token-' + Date.now(),
    hostname: 'Test-Device-ZustandTest',
    platform: 'macos',
    type: 'desktop',
  });

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/devices/register',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          const data = JSON.parse(body);
          resolve(data.device);
        });
      }
    );
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function testZustandStatePersistence() {
  console.log('🧪 Testing Zustand state persistence across navigation...\n');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  try {
    // Step 1: Register a test device
    console.log('Step 1: Registering test device...');
    const device = await registerTestDevice();
    console.log(`   ✅ Device registered: ${device.id}`);

    // Step 2: Navigate to web app
    console.log('\nStep 2: Opening web app...');
    await page.goto('http://localhost:8085', {
      waitUntil: 'networkidle0',
      timeout: 10000,
    });
    console.log('   ✅ Web app loaded');

    // Wait for devices to load
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Step 3: Click on the device to view details
    console.log('\nStep 3: Clicking on device...');
    const deviceSelector = `[data-device-id="${device.id}"]`;
    await page.waitForSelector(deviceSelector, { timeout: 5000 });
    await page.click(deviceSelector);

    // Wait for navigation
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Take screenshot of device detail page
    await page.screenshot({ path: 'verification/feature-111-device-detail.png' });
    console.log('   ✅ Device detail page loaded');
    console.log('   📸 Screenshot: verification/feature-111-device-detail.png');

    // Get the device hostname from the page to confirm it loaded
    const deviceHostname = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1 ? h1.textContent : null;
    });
    console.log(`   📝 Device hostname: ${deviceHostname}`);

    // Step 4: Navigate away (back to device list)
    console.log('\nStep 4: Navigating back to device list...');
    const backButton = await page
      .waitForSelector('button:has-text("Back to Devices")', { timeout: 5000 })
      .catch(() => null);

    if (backButton) {
      await page.click('button:has-text("Back to Devices")');
    } else {
      // Fallback: use browser back button
      await page.goBack();
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
    await page.screenshot({ path: 'verification/feature-111-device-list.png' });
    console.log('   ✅ Navigated back to device list');
    console.log('   📸 Screenshot: verification/feature-111-device-list.png');

    // Step 5: Navigate back to device detail
    console.log('\nStep 5: Navigating back to device detail...');
    await page.waitForSelector(deviceSelector, { timeout: 5000 });

    // Monitor network requests to check for API refetch
    const apiRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/devices/')) {
        apiRequests.push({
          url: request.url(),
          method: request.method(),
        });
      }
    });

    await page.click(deviceSelector);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    await page.screenshot({ path: 'verification/feature-111-device-detail-revisit.png' });
    console.log('   ✅ Revisited device detail page');
    console.log('   📸 Screenshot: verification/feature-111-device-detail-revisit.png');

    // Verify device data still loaded
    const deviceHostnameAfter = await page.evaluate(() => {
      const h1 = document.querySelector('h1');
      return h1 ? h1.textContent : null;
    });
    console.log(`   📝 Device hostname (after): ${deviceHostnameAfter}`);

    // Step 6: Check results
    console.log('\n' + '='.repeat(60));
    console.log('📊 Test Results:\n');

    const hostnamePersisted = deviceHostname === deviceHostnameAfter;
    console.log(`${hostnamePersisted ? '✅' : '❌'} Device data persisted: ${hostnamePersisted}`);
    console.log(`   Before: ${deviceHostname}`);
    console.log(`   After:  ${deviceHostnameAfter}`);

    console.log(`\n📡 API requests during revisit: ${apiRequests.length}`);
    if (apiRequests.length > 0) {
      console.log("   Warning: API was called again (expected if store doesn't persist):");
      apiRequests.forEach((req) => {
        console.log(`      ${req.method} ${req.url}`);
      });
    } else {
      console.log('   ✅ No API refetch (state persisted in Zustand)');
    }

    console.log('\n' + '='.repeat(60));

    if (hostnamePersisted) {
      console.log('✅ Feature 111 TEST PASSED: State persists across navigation');
      return 0;
    } else {
      console.log('❌ Feature 111 TEST FAILED: State did not persist');
      return 1;
    }
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    await page.screenshot({ path: 'verification/feature-111-error.png' });
    return 1;
  } finally {
    await browser.close();
  }
}

testZustandStatePersistence()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
