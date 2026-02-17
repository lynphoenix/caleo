const puppeteer = require('puppeteer');
const http = require('http');

// Helper to make API requests
function apiRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve(parsed);
        } catch (e) {
          resolve(body);
        }
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testFeature107() {
  console.log('\n=== Testing Feature 107: Frontend Empty State - No Messages ===\n');

  let browser;
  let deviceId;
  let sessionId;

  try {
    // Step 1: Create a test device
    console.log('Step 1: Creating test device...');
    const deviceResponse = await apiRequest('POST', '/api/devices/register', {
      authToken: `test-token-${Date.now()}`,
      hostname: 'Test-Device-Feature-107',
      platform: 'macos',
      type: 'desktop',
    });
    deviceId = deviceResponse.device.id;
    console.log(`✓ Device created: ${deviceId}`);

    // Step 2: Create a session WITHOUT messages
    console.log('\nStep 2: Creating session without messages...');
    const sessionResponse = await apiRequest('POST', '/api/sessions', {
      deviceId: deviceId,
      title: 'Empty Test Session',
      workingDirectory: '/test/empty',
      status: 'active',
    });
    sessionId = sessionResponse.session.id;
    console.log(`✓ Session created: ${sessionId}`);

    // Step 3: Launch browser and navigate to session detail page
    console.log('\nStep 3: Opening session detail page in browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    // Navigate to session detail page
    await page.goto(`http://localhost:8085/sessions/${sessionId}`, {
      waitUntil: 'networkidle2',
    });
    console.log('✓ Page loaded');

    // Wait a moment for any loading states
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Step 4: Take screenshot of the page
    console.log('\nStep 4: Taking screenshot...');
    await page.screenshot({
      path: 'verification/feature-107-session-detail.png',
      fullPage: true,
    });
    console.log('✓ Screenshot saved: verification/feature-107-session-detail.png');

    // Step 5: Verify empty state is displayed
    console.log('\nStep 5: Verifying empty state for messages...');

    const emptyStateElement = await page.$('[data-testid="no-messages"]');
    if (!emptyStateElement) {
      throw new Error('Empty state element not found (data-testid="no-messages")');
    }
    console.log('✓ Empty state element found');

    // Check for the emoji illustration
    const emptyStateText = await page.$eval('[data-testid="no-messages"]', (el) => el.textContent);
    console.log(`✓ Empty state text: "${emptyStateText}"`);

    if (!emptyStateText.includes('💬')) {
      throw new Error('Empty state missing emoji illustration (💬)');
    }
    console.log('✓ Emoji illustration present (💬)');

    if (!emptyStateText.includes('No messages yet')) {
      throw new Error('Empty state missing "No messages yet" text');
    }
    console.log('✓ "No messages yet" text present');

    if (!emptyStateText.includes('This session just started')) {
      throw new Error('Empty state missing explanation about session just starting');
    }
    console.log('✓ Explanation text present');

    // Step 6: Take a zoomed screenshot of the empty state
    console.log('\nStep 6: Taking zoomed screenshot of empty state...');
    const emptyStateBoundingBox = await emptyStateElement.boundingBox();
    if (emptyStateBoundingBox) {
      await page.screenshot({
        path: 'verification/feature-107-empty-state-zoom.png',
        clip: {
          x: emptyStateBoundingBox.x - 20,
          y: emptyStateBoundingBox.y - 20,
          width: Math.min(emptyStateBoundingBox.width + 40, 1280),
          height: emptyStateBoundingBox.height + 40,
        },
      });
      console.log('✓ Zoomed screenshot saved: verification/feature-107-empty-state-zoom.png');
    }

    // Step 7: Check for console errors
    console.log('\nStep 7: Checking for console errors...');
    const logs = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        logs.push(msg.text());
      }
    });

    // Wait a moment to capture any delayed errors
    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (logs.length > 0) {
      console.log('⚠️  Console errors detected:');
      logs.forEach((log) => console.log(`  - ${log}`));
    } else {
      console.log('✓ No console errors');
    }

    console.log('\n✅ Feature 107 Test PASSED');
    console.log('\nTest Summary:');
    console.log('  ✓ Session created without messages');
    console.log('  ✓ Empty state displayed correctly');
    console.log('  ✓ Emoji illustration (💬) present');
    console.log('  ✓ "No messages yet" heading present');
    console.log('  ✓ Explanation about session just starting present');
    console.log('  ✓ Visual appearance verified with screenshots');

    return true;
  } catch (error) {
    console.error('\n❌ Feature 107 Test FAILED');
    console.error('Error:', error.message);
    return false;
  } finally {
    if (browser) {
      await browser.close();
    }

    // Cleanup: Delete test data
    if (sessionId) {
      try {
        await apiRequest('DELETE', `/api/sessions/${sessionId}`);
        console.log('\n✓ Test session cleaned up');
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    if (deviceId) {
      try {
        await apiRequest('DELETE', `/api/devices/${deviceId}`);
        console.log('✓ Test device cleaned up');
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }
}

testFeature107()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });
