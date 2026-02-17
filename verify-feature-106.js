const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Helper to make HTTP requests
function apiRequest(method, path, body = null) {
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
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

(async () => {
  let browser;

  try {
    console.log('🧪 Feature #106 Verification: Empty State When Device Has No Sessions\n');

    // Step 1: Create device without sessions
    console.log('Step 1: Creating device without sessions...');
    const deviceResponse = await apiRequest('POST', '/api/devices/register', {
      authToken: 'test-token-empty-sessions-' + Date.now(),
      hostname: 'TestDevice-NoSessions',
      platform: 'macos',
      type: 'desktop',
    });

    if (deviceResponse.statusCode !== 200) {
      throw new Error(`Failed to create device: ${deviceResponse.statusCode}`);
    }

    const deviceId = deviceResponse.data.device.id;
    console.log(`  ✅ Device created: ${deviceId}`);

    // Wait for frontend to potentially receive the update
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Step 2: Navigate to device detail page
    console.log('\nStep 2: Opening browser and navigating to device detail page...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      userDataDir: `/tmp/claude/puppeteer-feature-106-${Date.now()}`,
    });

    const page = await browser.newPage();

    // Track console errors
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto(`http://localhost:8085/devices/${deviceId}`, {
      waitUntil: 'networkidle0',
      timeout: 15000,
    });

    console.log('  ✅ Navigated to device detail page');

    // Step 3: Verify empty state for sessions displayed
    console.log('\nStep 3: Verifying empty state is displayed...');

    const emptyState = await page.$('[data-testid="no-sessions"]');
    if (!emptyState) {
      throw new Error('Empty state element not found');
    }
    console.log('  ✅ Empty state container found');

    // Check for emoji illustration
    const emojiText = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="no-sessions"]');
      return el ? el.textContent : '';
    });

    if (!emojiText.includes('📝')) {
      throw new Error('Emoji illustration (📝) not found');
    }
    console.log('  ✅ Emoji illustration (📝) present');

    // Check for enhanced message
    if (!emojiText.includes('No sessions yet')) {
      throw new Error('Title "No sessions yet" not found');
    }
    console.log('  ✅ Title "No sessions yet" present');

    // Step 4: Verify message explains how to create session
    console.log('\nStep 4: Verifying instructions are present...');

    if (!emojiText.includes('Sessions will appear here when you start Claude Code')) {
      throw new Error('Explanation message not found');
    }
    console.log('  ✅ Explanation message present');

    // Check for CLI commands
    if (!emojiText.includes('claude-code')) {
      throw new Error('CLI command "claude-code" not found');
    }
    console.log('  ✅ CLI command example present');

    if (!emojiText.includes('cd /path/to/project')) {
      throw new Error('Project path example not found');
    }
    console.log('  ✅ Project path example present');

    // Take screenshot
    const screenshotDir = path.join(__dirname, 'verification');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const screenshotPath = path.join(screenshotDir, 'feature-106-empty-sessions.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`\n📸 Screenshot saved: ${screenshotPath}`);

    // Check for console errors
    if (errors.length > 0) {
      console.log('\n⚠️  Console errors detected:');
      errors.forEach((err) => console.log(`  - ${err}`));
    } else {
      console.log('\n✅ No console errors detected');
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ FEATURE #106 VERIFICATION PASSED');
    console.log('='.repeat(70));
    console.log('\nAll test steps completed successfully:');
    console.log('  ✓ Device created without sessions');
    console.log('  ✓ Device detail page rendered');
    console.log('  ✓ Empty state displayed with emoji illustration');
    console.log('  ✓ Instructions and CLI commands present');
    console.log('\n🎉 Feature #106 is working correctly!\n');

    await browser.close();
    process.exit(0);
  } catch (error) {
    console.error('\n' + '='.repeat(70));
    console.error('❌ VERIFICATION FAILED');
    console.error('='.repeat(70));
    console.error('\nError:', error.message);
    console.error('\nStack:', error.stack);

    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
})();
