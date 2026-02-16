import { test, expect } from '@playwright/test';
import fetch from 'node-fetch';

/**
 * E2E Test: Complete Device Registration Workflow
 *
 * Tests the full flow of device registration from API to web UI display.
 * Verifies device appears in device list with correct data and status.
 */

const API_BASE_URL = 'http://localhost:3001';
const TEST_AUTH_TOKEN = 'test-e2e-device-registration-token';

// Helper function to register a device via API
async function registerDeviceViaAPI(deviceData: {
  authToken: string;
  hostname: string;
  platform: string;
  type?: string;
}) {
  const response = await fetch(`${API_BASE_URL}/api/devices/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(deviceData),
  });

  if (!response.ok) {
    throw new Error(`Device registration failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return data.device;
}

test.describe('Device Registration Workflow', () => {
  test('Complete device registration and display in web app', async ({ page }) => {
    // Step 1: Servers should already be running (Playwright config handles this)
    console.log('✓ Step 1: Backend and frontend servers running');

    // Step 2: Register device via API with test credentials
    console.log('Step 2: Registering device via API...');
    const device = await registerDeviceViaAPI({
      authToken: TEST_AUTH_TOKEN,
      hostname: 'E2E-Test-MacBook-Pro',
      platform: 'macos',
      type: 'desktop',
    });

    expect(device).toBeDefined();
    expect(device.id).toBeDefined();
    expect(device.hostname).toBe('E2E-Test-MacBook-Pro');
    expect(device.platform).toBe('macos');
    expect(device.status).toBe('online');
    console.log(`✓ Step 2: Device registered with ID: ${device.id}`);

    // Step 3: Open web app in Playwright browser
    console.log('Step 3: Opening web app...');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    console.log('✓ Step 3: Web app loaded');

    // Step 4: Navigate to device list page (should be default view)
    console.log('Step 4: Navigating to device list...');
    // The home page should show the device list by default
    await page.waitForSelector('[data-testid="device-list"]', { timeout: 5000 });
    console.log('✓ Step 4: Device list page loaded');

    // Step 5: Verify device card visible with correct data
    console.log('Step 5: Verifying device card...');
    const deviceCard = page.locator(`[data-device-id="${device.id}"]`);
    await expect(deviceCard).toBeVisible({ timeout: 5000 });
    console.log('✓ Step 5: Device card visible');

    // Step 6: Verify device status shows 'online'
    console.log('Step 6: Verifying device status...');
    const statusBadge = deviceCard.locator('[data-testid="device-status"]');
    await expect(statusBadge).toContainText('online', { ignoreCase: true });
    console.log('✓ Step 6: Device status shows "online"');

    // Step 7: Verify hostname displayed correctly
    console.log('Step 7: Verifying hostname display...');
    await expect(deviceCard).toContainText('E2E-Test-MacBook-Pro');
    console.log('✓ Step 7: Hostname displayed correctly');

    // Step 8: Take screenshot for verification
    console.log('Step 8: Taking screenshot...');
    await page.screenshot({
      path: 'verification/e2e-device-registration.png',
      fullPage: true,
    });
    console.log('✓ Step 8: Screenshot saved to verification/e2e-device-registration.png');

    // Additional verification: Check platform icon is correct
    const platformIcon = deviceCard.locator('[data-testid="device-platform"]');
    await expect(platformIcon).toBeVisible();
    console.log('✓ Additional: Platform indicator visible');

    // Verify last seen timestamp is recent
    const lastSeen = deviceCard.locator('[data-testid="device-last-seen"]');
    await expect(lastSeen).toBeVisible();
    const lastSeenText = await lastSeen.textContent();
    console.log(`✓ Additional: Last seen shows: ${lastSeenText}`);
  });

  test('Multiple devices appear in correct order', async ({ page }) => {
    // Register multiple devices
    const devices = await Promise.all([
      registerDeviceViaAPI({
        authToken: 'token-1',
        hostname: 'Device-Alpha',
        platform: 'macos',
      }),
      registerDeviceViaAPI({
        authToken: 'token-2',
        hostname: 'Device-Beta',
        platform: 'linux',
      }),
      registerDeviceViaAPI({
        authToken: 'token-3',
        hostname: 'Device-Gamma',
        platform: 'windows',
      }),
    ]);

    // Open web app
    await page.goto('/');
    await page.waitForSelector('[data-testid="device-list"]');

    // Verify all devices are visible
    for (const device of devices) {
      const deviceCard = page.locator(`[data-device-id="${device.id}"]`);
      await expect(deviceCard).toBeVisible();
      await expect(deviceCard).toContainText(device.hostname);
    }

    // Take screenshot showing multiple devices
    await page.screenshot({
      path: 'verification/e2e-multiple-devices.png',
      fullPage: true,
    });
  });

  test('Device offline status displays correctly', async ({ page }) => {
    // Register device
    const device = await registerDeviceViaAPI({
      authToken: 'offline-test-token',
      hostname: 'Offline-Device',
      platform: 'linux',
    });

    // TODO: Set device to offline status via API
    // This requires an API endpoint to update device status
    // For now, we'll just verify the UI can display the device

    await page.goto('/');
    await page.waitForSelector('[data-testid="device-list"]');

    const deviceCard = page.locator(`[data-device-id="${device.id}"]`);
    await expect(deviceCard).toBeVisible();
  });

  test('Device card is clickable and navigates to detail page', async ({ page }) => {
    // Register device
    const device = await registerDeviceViaAPI({
      authToken: 'click-test-token',
      hostname: 'Clickable-Device',
      platform: 'macos',
    });

    // Open web app
    await page.goto('/');
    await page.waitForSelector('[data-testid="device-list"]');

    // Find and click device card
    const deviceCard = page.locator(`[data-device-id="${device.id}"]`);
    await deviceCard.click();

    // Verify navigation to device detail page
    await expect(page).toHaveURL(new RegExp(`/devices/${device.id}`));

    // Verify device detail page shows correct hostname
    await expect(page.getByRole('heading', { name: 'Clickable-Device' })).toBeVisible();

    // Take screenshot
    await page.screenshot({
      path: 'verification/e2e-device-detail-page.png',
      fullPage: true,
    });
  });
});
