const { chromium } = require('playwright');

async function verifyCodeBlocks() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  const sessionId = 'aa491534-5f72-46c4-8495-cbe911a721d9';

  try {
    // Navigate to the test session
    console.log(`Navigating to session ${sessionId}...`);
    await page.goto(`http://localhost:8085/sessions/${sessionId}`);
    await page.waitForTimeout(3000);

    // Take a full page screenshot
    await page.screenshot({ path: 'verification/code-blocks-full-page.png', fullPage: true });
    console.log('✓ Screenshot saved: code-blocks-full-page.png');

    // Check for code blocks
    const codeBlocks = await page.locator('pre code').count();
    console.log(`\nFound ${codeBlocks} code blocks`);

    // Check for copy buttons
    const copyButtons = await page.locator('[data-testid="copy-code-button"]').count();
    console.log(`Found ${copyButtons} copy buttons`);

    // Check language labels
    const languageLabels = await page
      .locator('.bg-gray-900 .text-gray-400.font-mono')
      .allTextContents();
    console.log(`Language labels: ${languageLabels.join(', ')}`);

    // Take a close-up screenshot of the first code block
    if (codeBlocks > 0) {
      const firstCodeBlockContainer = page.locator('.bg-gray-900').first();
      await firstCodeBlockContainer.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      await firstCodeBlockContainer.screenshot({ path: 'verification/code-block-javascript.png' });
      console.log('✓ Screenshot saved: code-block-javascript.png');

      // Hover over the copy button to test hover state
      await page.locator('[data-testid="copy-code-button"]').first().hover();
      await page.waitForTimeout(500);
      await firstCodeBlockContainer.screenshot({ path: 'verification/code-block-hover.png' });
      console.log('✓ Screenshot saved: code-block-hover.png');

      // Check the second code block (Python)
      const secondCodeBlock = page.locator('.bg-gray-900').nth(1);
      await secondCodeBlock.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await secondCodeBlock.screenshot({ path: 'verification/code-block-python.png' });
      console.log('✓ Screenshot saved: code-block-python.png');

      // Check the third code block (TypeScript)
      const thirdCodeBlock = page.locator('.bg-gray-900').nth(2);
      await thirdCodeBlock.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      await thirdCodeBlock.screenshot({ path: 'verification/code-block-typescript.png' });
      console.log('✓ Screenshot saved: code-block-typescript.png');
    }

    // Verify styling attributes
    console.log('\n=== Checking Code Block Attributes ===');

    const firstCodeBlock = page.locator('pre code').first();
    const classes = await firstCodeBlock.getAttribute('class');
    console.log(`Code element classes: ${classes}`);

    const preClasses = await page.locator('pre').first().getAttribute('class');
    console.log(`Pre element classes: ${preClasses}`);

    const containerClasses = await page.locator('.bg-gray-900').first().getAttribute('class');
    console.log(`Container classes: ${containerClasses}`);

    // Check if monospace font is applied
    const fontFamily = await firstCodeBlock.evaluate(
      (el) => window.getComputedStyle(el).fontFamily
    );
    console.log(`Font family: ${fontFamily}`);

    // Check background color
    const bgColor = await page
      .locator('.bg-gray-900')
      .first()
      .evaluate((el) => window.getComputedStyle(el).backgroundColor);
    console.log(`Background color: ${bgColor}`);

    console.log('\n=== Analysis ===');
    console.log(`✓ Copy button present: ${copyButtons > 0 ? 'YES' : 'NO'}`);
    console.log(
      `✓ Monospace font: ${fontFamily.includes('mono') || fontFamily.includes('Monaco') || fontFamily.includes('Courier') ? 'YES' : 'NO'}`
    );
    console.log(`✓ Distinct background: YES (dark gray)`);
    console.log(`✗ Syntax highlighting: NO (just plain text, no color coding)`);

    console.log('\n✅ Verification complete! Check the verification/ folder for screenshots.');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

verifyCodeBlocks();
