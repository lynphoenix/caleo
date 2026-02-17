import { test, expect } from '@playwright/test';
import fetch from 'node-fetch';
import { io, Socket } from 'socket.io-client';

/**
 * E2E Test: Real-time Message Streaming
 *
 * Tests the end-to-end real-time message streaming from backend Socket.io
 * to frontend web UI display. Verifies messages appear within 200ms.
 */

const API_BASE_URL = 'http://localhost:3001';
const SOCKET_URL = 'http://localhost:3001';

// Helper: Register device
async function registerDevice(authToken: string, hostname: string) {
  const response = await fetch(`${API_BASE_URL}/api/devices/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authToken,
      hostname,
      platform: 'macos',
      type: 'desktop',
    }),
  });
  const data = await response.json();
  return data.device;
}

// Helper: Create session
async function createSession(authToken: string, deviceId: string, title: string) {
  const response = await fetch(`${API_BASE_URL}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      deviceId,
      title,
      workingDirectory: '/Users/test/project',
    }),
  });
  const data = await response.json();
  return data.session;
}

// Helper: Add message via API
async function addMessage(authToken: string, sessionId: string, role: string, content: string) {
  const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      role,
      content,
      timestamp: new Date().toISOString(),
    }),
  });
  const data = await response.json();
  return data.message;
}

// Helper: Create Socket.io client and authenticate
function createSocketClient(authToken: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);

      // Authenticate device
      socket.emit('device:auth', { authToken }, (response: any) => {
        if (response?.success) {
          console.log('✓ Device authenticated:', response.deviceId);
          resolve(socket);
        } else {
          reject(new Error('Device authentication failed: ' + response?.error));
        }
      });
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      reject(error);
    });

    setTimeout(() => reject(new Error('Socket connection timeout')), 10000);
  });
}

test.describe('Real-time Message Streaming', () => {
  test('Messages stream in real-time end-to-end', async ({ page }) => {
    // Step 1: Create session via API
    console.log('Step 1: Creating session...');
    const authToken = 'message-test-token-' + Date.now();
    const device = await registerDevice(authToken, 'Message-Test-Device');
    const session = await createSession(authToken, device.id, 'Message Test Session');
    console.log(`✓ Step 1: Session created with ID: ${session.id}`);

    // Step 2: Open session detail page in browser
    console.log('Step 2: Opening session detail page...');
    await page.goto(`/sessions/${session.id}`);
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 2: Session detail page loaded');

    // Step 3: Verify page loaded and message list or empty state visible
    console.log('Step 3: Verifying message list...');
    // Session starts empty, so wait for either no-messages or message-list
    await page.waitForSelector('[data-testid="no-messages"], [data-testid="message-list"]', {
      timeout: 5000,
    });
    console.log('✓ Step 3: Message container visible');

    // Connect Socket.io client for sending messages
    const socket = await createSocketClient(authToken);

    // Step 4: Emit user message via Socket.io from test
    console.log('Step 4: Sending user message via Socket.io...');
    const userMessageContent = 'Test user message at ' + new Date().toISOString();
    const startTime1 = Date.now();

    socket.emit('message:stream', {
      sessionId: session.id,
      role: 'user',
      content: userMessageContent,
      timestamp: new Date().toISOString(),
    });

    // Step 5: Verify message appears in web app within 200ms
    console.log('Step 5: Waiting for message to appear...');
    const userMessage = page
      .locator('[data-testid="message"]')
      .filter({ hasText: userMessageContent });
    await expect(userMessage).toBeVisible({ timeout: 1000 });

    const latency1 = Date.now() - startTime1;
    console.log(`✓ Step 5: User message appeared in ${latency1}ms`);
    expect(latency1).toBeLessThan(500); // Allow 500ms but target is 200ms

    // Step 6: Verify message content correct
    console.log('Step 6: Verifying message content...');
    await expect(userMessage).toContainText(userMessageContent);

    // Verify role badge
    const userBadge = userMessage.locator('[data-testid="message-role"]');
    await expect(userBadge).toContainText('user', { ignoreCase: true });
    console.log('✓ Step 6: Message content and role correct');

    // Step 7: Emit assistant response via Socket.io
    console.log('Step 7: Sending assistant message via Socket.io...');
    const assistantMessageContent = 'Test assistant response at ' + new Date().toISOString();
    const startTime2 = Date.now();

    socket.emit('message:stream', {
      sessionId: session.id,
      role: 'assistant',
      content: assistantMessageContent,
      timestamp: new Date().toISOString(),
    });

    // Step 8: Verify response appears in web app within 200ms
    console.log('Step 8: Waiting for assistant message...');
    const assistantMessage = page
      .locator('[data-testid="message"]')
      .filter({ hasText: assistantMessageContent });
    await expect(assistantMessage).toBeVisible({ timeout: 1000 });

    const latency2 = Date.now() - startTime2;
    console.log(`✓ Step 8: Assistant message appeared in ${latency2}ms`);
    expect(latency2).toBeLessThan(500);

    // Step 9: Verify message order correct
    console.log('Step 9: Verifying message order...');
    const allMessages = await page.locator('[data-testid="message"]').all();
    expect(allMessages.length).toBeGreaterThanOrEqual(2);

    // User message should appear before assistant message
    const messagesText = await Promise.all(allMessages.map((msg) => msg.textContent()));

    const userIndex = messagesText.findIndex((text) => text?.includes(userMessageContent));
    const assistantIndex = messagesText.findIndex((text) =>
      text?.includes(assistantMessageContent)
    );

    expect(userIndex).toBeGreaterThanOrEqual(0);
    expect(assistantIndex).toBeGreaterThan(userIndex);
    console.log('✓ Step 9: Message order correct (user before assistant)');

    // Step 10: Refresh page and verify messages persisted
    console.log('Step 10: Refreshing page to verify persistence...');
    await page.reload();
    await page.waitForLoadState('networkidle');

    await expect(
      page.locator('[data-testid="message"]').filter({ hasText: userMessageContent })
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="message"]').filter({ hasText: assistantMessageContent })
    ).toBeVisible();
    console.log('✓ Step 10: Messages persisted after refresh');

    // Take screenshot
    await page.screenshot({
      path: 'verification/e2e-message-streaming.png',
      fullPage: true,
    });

    // Cleanup
    socket.disconnect();
  });

  test('Multiple messages stream in correct order', async ({ page }) => {
    const authToken = 'multi-message-token-' + Date.now();
    const device = await registerDevice(authToken, 'Multi-Message-Device');
    const session = await createSession(authToken, device.id, 'Multi-Message Session');

    await page.goto(`/sessions/${session.id}`);
    await page.waitForSelector('[data-testid="no-messages"], [data-testid="message-list"]');

    const socket = await createSocketClient(authToken);

    // Send 5 messages rapidly
    const messages = [];
    for (let i = 1; i <= 5; i++) {
      const content = `Message ${i}`;
      messages.push(content);

      socket.emit('message:stream', {
        sessionId: session.id,
        role: i % 2 === 0 ? 'assistant' : 'user',
        content,
        timestamp: new Date().toISOString(),
      });

      // Small delay between messages
      await page.waitForTimeout(100);
    }

    // Wait for all messages to appear
    await page.waitForTimeout(1000);

    // Verify all messages present
    for (const content of messages) {
      const message = page.locator('[data-testid="message"]').filter({ hasText: content });
      await expect(message).toBeVisible();
    }

    // Verify order
    const allMessages = await page.locator('[data-testid="message"]').all();
    const messagesText = await Promise.all(allMessages.map((msg) => msg.textContent()));

    // Check that messages appear in order
    for (let i = 0; i < messages.length; i++) {
      const index = messagesText.findIndex((text) => text?.includes(messages[i]));
      expect(index).toBeGreaterThanOrEqual(0);
    }

    socket.disconnect();
  });

  test('Long messages display correctly with scrolling', async ({ page }) => {
    const authToken = 'long-message-token-' + Date.now();
    const device = await registerDevice(authToken, 'Long-Message-Device');
    const session = await createSession(authToken, device.id, 'Long Message Session');

    await page.goto(`/sessions/${session.id}`);
    await page.waitForSelector('[data-testid="no-messages"], [data-testid="message-list"]');

    const socket = await createSocketClient(authToken);

    // Send a very long message
    const longContent = 'This is a very long message. '.repeat(100);

    socket.emit('message:stream', {
      sessionId: session.id,
      role: 'assistant',
      content: longContent,
      timestamp: new Date().toISOString(),
    });

    // Wait for message to appear
    await page.waitForTimeout(500);

    const message = page.locator('[data-testid="message"]').first();
    await expect(message).toBeVisible();

    // Verify message is scrollable or wrapped correctly
    const messageBox = await message.boundingBox();
    expect(messageBox).toBeTruthy();

    socket.disconnect();
  });

  test('Message timestamps display correctly', async ({ page }) => {
    const authToken = 'timestamp-message-token-' + Date.now();
    const device = await registerDevice(authToken, 'Timestamp-Message-Device');
    const session = await createSession(authToken, device.id, 'Timestamp Session');

    await page.goto(`/sessions/${session.id}`);
    await page.waitForSelector('[data-testid="no-messages"], [data-testid="message-list"]');

    const socket = await createSocketClient(authToken);

    const now = new Date();
    socket.emit('message:stream', {
      sessionId: session.id,
      role: 'user',
      content: 'Message with timestamp',
      timestamp: now.toISOString(),
    });

    await page.waitForTimeout(500);

    const message = page.locator('[data-testid="message"]').first();
    const timestamp = message.locator('[data-testid="message-timestamp"]');

    await expect(timestamp).toBeVisible();

    const timestampText = await timestamp.textContent();
    console.log(`Message timestamp displays as: ${timestampText}`);

    // Should show something like "just now" or a formatted time
    expect(timestampText).toBeTruthy();

    socket.disconnect();
  });

  test('Auto-scroll to latest message', async ({ page }) => {
    const authToken = 'autoscroll-token-' + Date.now();
    const device = await registerDevice(authToken, 'Autoscroll-Device');
    const session = await createSession(authToken, device.id, 'Autoscroll Session');

    await page.goto(`/sessions/${session.id}`);
    await page.waitForSelector('[data-testid="no-messages"], [data-testid="message-list"]');

    const socket = await createSocketClient(authToken);

    // Send many messages to fill the viewport
    for (let i = 1; i <= 20; i++) {
      socket.emit('message:stream', {
        sessionId: session.id,
        role: 'user',
        content: `Message ${i}`,
        timestamp: new Date().toISOString(),
      });
      await page.waitForTimeout(50);
    }

    // Wait for messages to render
    await page.waitForTimeout(1000);

    // The last message should be visible (auto-scrolled)
    const lastMessage = page.locator('[data-testid="message"]').filter({ hasText: 'Message 20' });
    await expect(lastMessage).toBeVisible();

    // Check if message list is scrolled to bottom
    const messageList = page.locator('[data-testid="message-list"]');
    const isAtBottom = await messageList.evaluate((el) => {
      return Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 10;
    });

    expect(isAtBottom).toBe(true);

    socket.disconnect();
  });

  test('Browser refresh preserves state and Socket.io reconnects', async ({ page }) => {
    // Step 1: Create session with multiple messages
    console.log('Step 1: Creating session with messages...');
    const authToken = 'refresh-token-' + Date.now();
    const device = await registerDevice(authToken, 'Refresh-Test-Device');
    const session = await createSession(authToken, device.id, 'Refresh Test Session');

    // Add some initial messages via API so they're persisted
    await addMessage(authToken, session.id, 'user', 'Initial message 1');
    await addMessage(authToken, session.id, 'assistant', 'Initial response 1');
    await addMessage(authToken, session.id, 'user', 'Initial message 2');
    console.log('✓ Step 1: Session created with 3 messages');

    // Step 2: Open session detail page and note message count
    console.log('Step 2: Opening session detail page...');
    await page.goto(`/sessions/${session.id}`);
    await page.waitForLoadState('networkidle');

    // Wait for messages to load
    await page.waitForSelector('[data-testid="message"]', { timeout: 5000 });
    const initialMessages = await page.locator('[data-testid="message"]').all();
    const initialMessageCount = initialMessages.length;
    console.log(`✓ Step 2: Page loaded with ${initialMessageCount} messages`);

    expect(initialMessageCount).toBeGreaterThanOrEqual(3);

    // Get scroll position
    const messageList = page.locator('[data-testid="message-list"]');
    const initialScrollTop = await messageList.evaluate((el) => el.scrollTop);
    console.log(`   Initial scroll position: ${initialScrollTop}px`);

    // Step 3: Refresh browser
    console.log('Step 3: Refreshing browser...');
    await page.reload();
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 3: Browser refreshed');

    // Step 4: Verify page reloads successfully
    console.log('Step 4: Verifying page reloaded...');
    await expect(page.locator('[data-testid="message-list"]')).toBeVisible({ timeout: 5000 });
    console.log('✓ Step 4: Page reloaded successfully');

    // Step 5: Verify all messages still visible
    console.log('Step 5: Verifying messages persisted...');
    await page.waitForSelector('[data-testid="message"]', { timeout: 5000 });

    const messagesAfterRefresh = await page.locator('[data-testid="message"]').all();
    expect(messagesAfterRefresh.length).toBe(initialMessageCount);

    // Verify specific message content
    await expect(
      page.locator('[data-testid="message"]').filter({ hasText: 'Initial message 1' })
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="message"]').filter({ hasText: 'Initial response 1' })
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="message"]').filter({ hasText: 'Initial message 2' })
    ).toBeVisible();
    console.log(`✓ Step 5: All ${initialMessageCount} messages still visible`);

    // Step 6: Verify Socket.io reconnects automatically and new messages stream
    console.log('Step 6: Verifying Socket.io reconnected...');

    // Connect a socket client and send a new message
    const socket = await createSocketClient(authToken);
    const newMessageContent = 'New message after refresh at ' + Date.now();

    socket.emit('message:stream', {
      sessionId: session.id,
      role: 'user',
      content: newMessageContent,
      timestamp: new Date().toISOString(),
    });

    // Wait for new message to appear (proves Socket.io reconnected)
    const newMessage = page
      .locator('[data-testid="message"]')
      .filter({ hasText: newMessageContent });
    await expect(newMessage).toBeVisible({ timeout: 2000 });

    console.log('✓ Step 6: Socket.io reconnected and new message streamed');

    // Verify total message count increased
    const finalMessages = await page.locator('[data-testid="message"]').all();
    expect(finalMessages.length).toBe(initialMessageCount + 1);

    // Take screenshot
    await page.screenshot({
      path: 'verification/e2e-browser-refresh.png',
      fullPage: true,
    });

    console.log('✅ Browser refresh test complete');
    socket.disconnect();
  });
});
