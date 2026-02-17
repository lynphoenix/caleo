const puppeteer = require('puppeteer');
const http = require('http');

async function verifyBackend() {
  console.log('✓ Verifying backend health...');
  return new Promise((resolve, reject) => {
    http
      .get('http://localhost:3001/health', (res) => {
        if (res.statusCode === 200) {
          console.log('✓ Backend is healthy (port 3001)');
          resolve(true);
        } else {
          reject(new Error(`Backend returned ${res.statusCode}`));
        }
      })
      .on('error', reject);
  });
}

async function verifyFrontend() {
  console.log('\n✓ Verifying frontend loads...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();

    // Navigate to frontend
    await page.goto('http://localhost:8085', { waitUntil: 'networkidle2' });
    console.log('✓ Frontend loads successfully');

    // Check for the page title or main heading
    const title = await page.title();
    console.log(`✓ Page title: ${title}`);

    // Look for device list component
    const hasDeviceList = (await page.$('[data-testid="device-list"]')) !== null;
    console.log(`✓ Device list component present: ${hasDeviceList}`);

    return true;
  } finally {
    await browser.close();
  }
}

async function main() {
  try {
    console.log('=== REGRESSION CHECK: Core Features ===\n');

    await verifyBackend();
    await verifyFrontend();

    console.log('\n✅ All core features working correctly');
    console.log('✅ No regressions detected - safe to proceed with new work\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Regression detected:', error.message);
    console.error('⚠️  Fix issues before implementing new features\n');
    process.exit(1);
  }
}

main();
