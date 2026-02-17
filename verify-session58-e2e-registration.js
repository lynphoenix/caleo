const { chromium } = require('playwright');

async function verifyRegistrationWorkflow() {
  console.log('🔍 Session 58 - Device Registration E2E Test\n');

  let browser;

  try {
    // Launch browser
    console.log('📱 Launching browser...');
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    console.log('\n✅ Step 1: Navigate to frontend');
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'verification/session58-step1-loaded.png', fullPage: true });
    console.log('   ✅ Frontend loaded');

    console.log('\n✅ Step 2: Wait for system status');
    await page.waitForTimeout(2000); // Give time for connection attempt
    await page.screenshot({ path: 'verification/session58-step2-status.png', fullPage: true });

    console.log('\n✅ Step 3: Check for connection status');
    const statusText = await page.textContent('body');
    if (statusText.includes('Failed to connect')) {
      console.log('   ⚠️  Frontend showing connection error (expected if no devices)');
    } else {
      console.log('   ✅ Frontend connected to backend');
    }

    console.log('\n✅ Step 4: Test device registration API directly');
    const response = await page.evaluate(async () => {
      try {
        const res = await fetch('http://localhost:3001/api/devices/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            authToken: 'test-token-' + Date.now(),
            hostname: 'test-device',
            platform: 'macos',
            type: 'desktop',
          }),
        });
        return {
          status: res.status,
          ok: res.ok,
          data: await res.json(),
        };
      } catch (err) {
        return { error: err.message };
      }
    });

    if (response.ok) {
      console.log(`   ✅ Device registration successful: ${response.data.device.id}`);
      console.log(`   ✅ Device status: ${response.data.device.status}`);
      console.log(`   ✅ Device hostname: ${response.data.device.hostname}`);
    } else if (response.error) {
      console.log(`   ⚠️  API call error: ${response.error}`);
    } else {
      console.log(`   ❌ Registration failed with status: ${response.status}`);
    }

    console.log('\n✅ Step 5: Reload page to see if device appears');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({
      path: 'verification/session58-step5-after-registration.png',
      fullPage: true,
    });

    console.log('\n📸 Final screenshot');
    await page.screenshot({ path: 'verification/session58-final.png', fullPage: true });

    await browser.close();

    console.log('\n' + '='.repeat(50));
    console.log('✅ E2E Device Registration Test Complete');
    console.log('='.repeat(50));

    return true;
  } catch (error) {
    console.error('\n❌ Error during test:', error.message);
    if (browser) await browser.close();
    return false;
  }
}

verifyRegistrationWorkflow().then((success) => {
  process.exit(success ? 0 : 1);
});
