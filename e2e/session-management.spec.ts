import { test, expect } from '@playwright/test';
import fetch from 'node-fetch';

/**
 * E2E Test: Complete Session Creation and Viewing Workflow
 *
 * Tests the full flow of session creation from API through web UI navigation.
 * Verifies sessions appear correctly and navigation works end-to-end.
 */

const API_BASE_URL = 'http://localhost:3001';

// Helper: Register a device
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

// Helper: Create a session
async function createSession(authToken: string, deviceId: string, title: string) {
  const response = await fetch(`${API_BASE_URL}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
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

test.describe('Session Creation and Viewing Workflow', () => {
  test('Complete session creation and viewing workflow', async ({ page }) => {
    // Step 1: Register device via API
    console.log('Step 1: Registering device...');
    const authToken = 'session-test-token-' + Date.now();
    const device = await registerDevice(authToken, 'Session-Test-Device');
    expect(device.id).toBeDefined();
    console.log(`✓ Step 1: Device registered with ID: ${device.id}`);

    // Step 2: Create session via API
    console.log('Step 2: Creating session...');
    const session = await createSession(authToken, device.id, 'Test Session 1');
    expect(session.id).toBeDefined();
    expect(session.title).toBe('Test Session 1');
    expect(session.workingDirectory).toBe('/Users/test/project');
    expect(session.status).toBe('active');
    console.log(`✓ Step 2: Session created with ID: ${session.id}`);

    // Step 3: Open web app in browser
    console.log('Step 3: Opening web app...');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 3: Web app loaded');

    // Step 4: Click on device card
    console.log('Step 4: Clicking device card...');
    const deviceCard = page.locator(`[data-device-id="${device.id}"]`);
    await expect(deviceCard).toBeVisible({ timeout: 5000 });
    await deviceCard.click();
    console.log('✓ Step 4: Device card clicked');

    // Step 5: Verify navigation to device detail page
    console.log('Step 5: Verifying navigation...');
    await expect(page).toHaveURL(new RegExp(`/devices/${device.id}`));
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 5: Navigated to device detail page');

    // Step 6: Verify session appears in session list
    console.log('Step 6: Verifying session in list...');
    const sessionList = page.locator('[data-testid="sessions-list"]');
    await expect(sessionList).toBeVisible({ timeout: 5000 });

    const sessionCard = page.locator(`[data-session-id="${session.id}"]`);
    await expect(sessionCard).toBeVisible({ timeout: 5000 });
    await expect(sessionCard).toContainText('Test Session 1');
    console.log('✓ Step 6: Session appears in list');

    // Step 7: Click on session card
    console.log('Step 7: Clicking session card...');
    await sessionCard.click();
    console.log('✓ Step 7: Session card clicked');

    // Step 8: Verify navigation to session detail page
    console.log('Step 8: Verifying session detail navigation...');
    await expect(page).toHaveURL(new RegExp(`/sessions/${session.id}`));
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 8: Navigated to session detail page');

    // Step 9: Verify session title and working directory shown
    console.log('Step 9: Verifying session details...');
    await expect(page.getByRole('heading', { name: 'Test Session 1' })).toBeVisible();
    await expect(page.locator('body')).toContainText('/Users/test/project');
    console.log('✓ Step 9: Session title and working directory displayed');

    // Step 10: Verify empty message list (new session)
    console.log('Step 10: Verifying empty message state...');
    const messageList = page.locator('[data-testid="message-list"]');
    await expect(messageList).toBeVisible();

    // Check for empty state message
    const emptyState = page.locator('[data-testid="empty-messages"]');
    await expect(emptyState).toBeVisible();
    console.log('✓ Step 10: Empty message state displayed');

    // Take screenshot
    await page.screenshot({
      path: 'verification/e2e-session-detail-empty.png',
      fullPage: true,
    });
    console.log('✓ Screenshot saved');
  });

  test('Multiple sessions appear for same device', async ({ page }) => {
    // Register device
    const authToken = 'multi-session-token-' + Date.now();
    const device = await registerDevice(authToken, 'Multi-Session-Device');

    // Create multiple sessions
    const sessions = await Promise.all([
      createSession(authToken, device.id, 'Session Alpha'),
      createSession(authToken, device.id, 'Session Beta'),
      createSession(authToken, device.id, 'Session Gamma'),
    ]);

    // Open device detail page
    await page.goto(`/devices/${device.id}`);
    await page.waitForSelector('[data-testid="sessions-list"]');

    // Verify all sessions are visible
    for (const session of sessions) {
      const sessionCard = page.locator(`[data-session-id="${session.id}"]`);
      await expect(sessionCard).toBeVisible();
      await expect(sessionCard).toContainText(session.title);
    }

    // Take screenshot
    await page.screenshot({
      path: 'verification/e2e-multiple-sessions.png',
      fullPage: true,
    });
  });

  test('Session status badge displays correctly', async ({ page }) => {
    const authToken = 'status-test-token-' + Date.now();
    const device = await registerDevice(authToken, 'Status-Test-Device');
    const session = await createSession(authToken, device.id, 'Active Session');

    await page.goto(`/devices/${device.id}`);
    await page.waitForSelector('[data-testid="sessions-list"]');

    const sessionCard = page.locator(`[data-session-id="${session.id}"]`);
    const statusBadge = sessionCard.locator('[data-testid="session-status"]');

    await expect(statusBadge).toBeVisible();
    await expect(statusBadge).toContainText('active', { ignoreCase: true });
  });

  test('Session timestamps display correctly', async ({ page }) => {
    const authToken = 'timestamp-test-token-' + Date.now();
    const device = await registerDevice(authToken, 'Timestamp-Test-Device');
    const session = await createSession(authToken, device.id, 'Timestamped Session');

    await page.goto(`/devices/${device.id}`);
    await page.waitForSelector('[data-testid="sessions-list"]');

    const sessionCard = page.locator(`[data-session-id="${session.id}"]`);

    // Verify created timestamp is visible and recent
    const timestamp = sessionCard.locator('[data-testid="session-created"]');
    await expect(timestamp).toBeVisible();

    const timestampText = await timestamp.textContent();
    console.log(`Session created timestamp: ${timestampText}`);

    // Should show something like "just now" or "1 minute ago"
    expect(timestampText).toBeTruthy();
  });

  test('Back navigation works correctly', async ({ page }) => {
    const authToken = 'nav-test-token-' + Date.now();
    const device = await registerDevice(authToken, 'Nav-Test-Device');
    const session = await createSession(authToken, device.id, 'Nav Test Session');

    // Navigate: Device List → Device Detail → Session Detail
    await page.goto('/');
    await page.locator(`[data-device-id="${device.id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/devices/${device.id}`));

    await page.locator(`[data-session-id="${session.id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/sessions/${session.id}`));

    // Navigate back
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/devices/${device.id}`));

    // Navigate back again
    await page.goBack();
    await expect(page).toHaveURL('/');
  });

  test('Direct URL navigation to session works', async ({ page }) => {
    const authToken = 'direct-url-token-' + Date.now();
    const device = await registerDevice(authToken, 'Direct-URL-Device');
    const session = await createSession(authToken, device.id, 'Direct URL Session');

    // Navigate directly to session detail page
    await page.goto(`/sessions/${session.id}`);
    await page.waitForLoadState('networkidle');

    // Verify page loads correctly
    await expect(page.getByRole('heading', { name: 'Direct URL Session' })).toBeVisible();
    await expect(page.locator('[data-testid="message-list"]').or(page.locator('[data-testid="no-messages"]'))).toBeVisible();
  });
});
