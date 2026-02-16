const { chromium } = require('playwright');

async function captureMessageContrast() {
  console.log('Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const sessionId = 'd1a6a170-c4ae-4727-9996-0bb86c96001d';
  const url = `http://localhost:8085/sessions/${sessionId}`;

  console.log(`Navigating to: ${url}`);
  await page.goto(url, { waitUntil: 'networkidle' });

  // Wait for messages to load
  await page.waitForSelector('[data-testid="message-list"]', { timeout: 10000 });
  console.log('✅ Message list loaded');

  // Take full page screenshot
  await page.screenshot({
    path: 'verification/message-contrast-before.png',
    fullPage: true,
  });
  console.log('✅ Screenshot saved: verification/message-contrast-before.png');

  // Also take a screenshot of just the message list
  const messageList = await page.$('[data-testid="message-list"]');
  if (messageList) {
    await messageList.screenshot({
      path: 'verification/message-list-before.png',
    });
    console.log('✅ Message list screenshot saved: verification/message-list-before.png');
  }

  // Get computed styles for contrast analysis
  const userMessage = await page.$('[data-message-role="user"]');
  const assistantMessage = await page.$('[data-message-role="assistant"]');
  const systemMessage = await page.$('[data-message-role="system"]');

  if (userMessage) {
    const userStyles = await userMessage.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      const textEl = el.querySelector('.whitespace-pre-wrap');
      const textStyles = textEl ? window.getComputedStyle(textEl) : null;
      return {
        backgroundColor: styles.backgroundColor,
        borderColor: styles.borderColor,
        textColor: textStyles ? textStyles.color : 'N/A',
      };
    });
    console.log('\n📊 User Message Colors:');
    console.log(`  Background: ${userStyles.backgroundColor}`);
    console.log(`  Text: ${userStyles.textColor}`);
    console.log(`  Border: ${userStyles.borderColor}`);
  }

  if (assistantMessage) {
    const assistantStyles = await assistantMessage.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      const textEl = el.querySelector('.whitespace-pre-wrap');
      const textStyles = textEl ? window.getComputedStyle(textEl) : null;
      return {
        backgroundColor: styles.backgroundColor,
        borderColor: styles.borderColor,
        textColor: textStyles ? textStyles.color : 'N/A',
      };
    });
    console.log('\n📊 Assistant Message Colors:');
    console.log(`  Background: ${assistantStyles.backgroundColor}`);
    console.log(`  Text: ${assistantStyles.textColor}`);
    console.log(`  Border: ${assistantStyles.borderColor}`);
  }

  if (systemMessage) {
    const systemStyles = await systemMessage.evaluate((el) => {
      const styles = window.getComputedStyle(el);
      const textEl = el.querySelector('.whitespace-pre-wrap');
      const textStyles = textEl ? window.getComputedStyle(textEl) : null;
      return {
        backgroundColor: styles.backgroundColor,
        borderColor: styles.borderColor,
        textColor: textStyles ? textStyles.color : 'N/A',
      };
    });
    console.log('\n📊 System Message Colors:');
    console.log(`  Background: ${systemStyles.backgroundColor}`);
    console.log(`  Text: ${systemStyles.textColor}`);
    console.log(`  Border: ${systemStyles.borderColor}`);
  }

  await browser.close();
  console.log('\n✅ Contrast analysis complete!');
}

captureMessageContrast().catch(console.error);
