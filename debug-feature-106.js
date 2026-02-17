const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Helper to make HTTP requests
function apiRequest(method, apiPath, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: apiPath,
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
    console.log('🔍 Debugging Feature #106\n');

    // Create device
    console.log('Creating device...');
    const deviceResponse = await apiRequest('POST', '/api/devices/register', {
      authToken: 'test-token-debug-' + Date.now(),
      hostname: 'TestDevice-Debug',
      platform: 'macos',
      type: 'desktop',
    });

    const deviceId = deviceResponse.data.device.id;
    console.log(`Device created: ${deviceId}`);

    // Wait a moment
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Open browser
    console.log('\nOpening browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      userDataDir: `/tmp/claude/puppeteer-debug-106-${Date.now()}`,
    });

    const page = await browser.newPage();

    await page.goto(`http://localhost:8085/devices/${deviceId}`, {
      waitUntil: 'networkidle0',
      timeout: 15000,
    });

    console.log('Page loaded');

    // Take screenshot
    const screenshotDir = path.join(__dirname, 'verification');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const screenshotPath = path.join(screenshotDir, 'debug-feature-106.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`Screenshot saved: ${screenshotPath}`);

    // Get page content
    const content = await page.content();
    console.log('\n--- Page HTML (truncated) ---');
    console.log(content.substring(0, 2000));

    // Check for specific elements
    const hasNoSessions = await page.$('[data-testid="no-sessions"]');
    const hasLoading = await page.evaluate(() => {
      return document.body.textContent.includes('Loading');
    });
    const hasError = await page.evaluate(() => {
      return (
        document.body.textContent.includes('Error') || document.body.textContent.includes('failed')
      );
    });

    console.log('\n--- Element Check ---');
    console.log('Has [data-testid="no-sessions"]:', !!hasNoSessions);
    console.log('Has "Loading" text:', hasLoading);
    console.log('Has error text:', hasError);

    // Get all text content
    const bodyText = await page.evaluate(() => document.body.textContent);
    console.log('\n--- Body Text ---');
    console.log(bodyText.substring(0, 500));

    await browser.close();
    process.exit(0);
  } catch (error) {
    console.error('\nError:', error.message);
    if (browser) {
      await browser.close();
    }
    process.exit(1);
  }
})();
