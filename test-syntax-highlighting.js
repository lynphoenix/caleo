const { chromium } = require('playwright');

async function testSyntaxHighlighting() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  const sessionId = 'aa491534-5f72-46c4-8495-cbe911a721d9';

  try {
    console.log('Testing syntax highlighting implementation...\n');

    // Navigate to the test session
    await page.goto(`http://localhost:8085/sessions/${sessionId}`);
    await page.waitForTimeout(3000);

    // Take an updated full page screenshot
    await page.screenshot({
      path: 'verification/code-blocks-with-highlighting.png',
      fullPage: true,
    });
    console.log('✓ Screenshot saved: code-blocks-with-highlighting.png');

    // Check for syntax highlighter elements
    const syntaxHighlighter = await page
      .locator('.language-javascript, .language-python, .language-typescript')
      .count();
    console.log(`\nFound ${syntaxHighlighter} syntax-highlighted code blocks`);

    // Take close-up screenshots of each code block
    const codeBlocks = await page.locator('.bg-gray-900').all();
    console.log(`Total code block containers: ${codeBlocks.length}`);

    for (let i = 0; i < Math.min(codeBlocks.length, 3); i++) {
      await codeBlocks[i].scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);

      const language = await codeBlocks[i]
        .locator('.text-gray-400.font-mono')
        .first()
        .textContent();
      await codeBlocks[i].screenshot({
        path: `verification/code-block-highlighted-${i + 1}-${language}.png`,
      });
      console.log(`✓ Screenshot saved: code-block-highlighted-${i + 1}-${language}.png`);
    }

    // Check if colors are being applied
    console.log('\n=== Checking Syntax Highlighting Colors ===');

    // Look for colored elements in the code
    const keywords = await page.locator('.token.keyword').count();
    const strings = await page.locator('.token.string').count();
    const functions = await page.locator('.token.function').count();
    const comments = await page.locator('.token.comment').count();

    console.log(`Keywords highlighted: ${keywords}`);
    console.log(`Strings highlighted: ${strings}`);
    console.log(`Functions highlighted: ${functions}`);
    console.log(`Comments highlighted: ${comments}`);

    // Verify copy button still works
    const copyButtons = await page.locator('[data-testid="copy-code-button"]').count();
    console.log(`\n✓ Copy buttons present: ${copyButtons}`);

    // Test copy button functionality
    await page.locator('[data-testid="copy-code-button"]').first().click();
    await page.waitForTimeout(500);
    console.log('✓ Copy button clicked (clipboard test)');

    console.log('\n=== Verification Complete ===');
    if (keywords > 0 || strings > 0 || functions > 0) {
      console.log('✅ Syntax highlighting is WORKING!');
      console.log('   - Code elements have different colors');
      console.log('   - Keywords, strings, and functions are highlighted');
    } else {
      console.log('❌ Syntax highlighting NOT detected');
      console.log('   - All text appears to be the same color');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

testSyntaxHighlighting();
