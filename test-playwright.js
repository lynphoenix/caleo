#!/usr/bin/env node

const { chromium } = require('@playwright/test');

async function testPlaywright() {
  console.log('Testing Playwright installation...\n');

  try {
    console.log('✅ Playwright package imported');
    console.log('✅ Chromium browser available');

    // Try to launch browser
    const browser = await chromium.launch({ headless: true });
    console.log('✅ Browser launched successfully');

    const page = await browser.newPage();
    console.log('✅ New page created');

    await page.goto('http://localhost:8085', { timeout: 5000 });
    console.log('✅ Navigated to frontend');

    const title = await page.title();
    console.log(`✅ Page title: "${title}"`);

    await browser.close();
    console.log('✅ Browser closed\n');

    console.log('🎉 Playwright is fully operational!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Playwright test failed:', err.message);
    process.exit(1);
  }
}

testPlaywright();
