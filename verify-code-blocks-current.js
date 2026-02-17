const { chromium } = require('playwright');

async function verifyCodeBlocks() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    // Navigate to the app
    console.log('Navigating to http://localhost:8085...');
    await page.goto('http://localhost:8085');
    await page.waitForTimeout(2000);

    // Take a screenshot of the home page
    await page.screenshot({ path: 'verification/homepage-before-code-blocks.png', fullPage: true });
    console.log('✓ Screenshot saved: homepage-before-code-blocks.png');

    // Check if there are any sessions
    const sessions = await page.locator('[data-testid="session-card"]').count();
    console.log(`Found ${sessions} sessions`);

    if (sessions > 0) {
      // Click the first session
      await page.locator('[data-testid="session-card"]').first().click();
      await page.waitForTimeout(2000);

      // Take a screenshot
      await page.screenshot({
        path: 'verification/session-detail-before-code-blocks.png',
        fullPage: true,
      });
      console.log('✓ Screenshot saved: session-detail-before-code-blocks.png');

      // Check if there are any code blocks
      const codeBlocks = await page.locator('pre code').count();
      console.log(`Found ${codeBlocks} code blocks`);

      if (codeBlocks > 0) {
        // Check copy button
        const copyButtons = await page.locator('[data-testid="copy-code-button"]').count();
        console.log(`Found ${copyButtons} copy buttons`);

        // Take a focused screenshot of a code block
        const firstCodeBlock = page.locator('pre code').first();
        await firstCodeBlock.scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);

        const codeBlockParent = page.locator('.bg-gray-900').first();
        await codeBlockParent.screenshot({ path: 'verification/code-block-closeup.png' });
        console.log('✓ Screenshot saved: code-block-closeup.png');
      }
    }

    console.log('\n✅ Verification complete! Check the verification/ folder for screenshots.');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

verifyCodeBlocks();
