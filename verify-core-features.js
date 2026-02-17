/**
 * Core Feature Verification Script
 * Tests the most fundamental features to ensure previous work is still functioning
 */

async function verifyDeviceRegistration() {
  console.log('\n🧪 Testing Device Registration (Feature 9)...');

  const devicePayload = {
    authToken: `test-token-${Date.now()}`,
    hostname: 'Test-Device-Core',
    platform: 'macos',
    type: 'desktop',
  };

  try {
    const response = await fetch('http://localhost:3001/api/devices/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(devicePayload),
    });

    const data = await response.json();

    if (response.status === 200 && data.device && data.device.id) {
      console.log('✅ Device registration working');
      console.log('   Device ID:', data.device.id);
      console.log('   Status:', data.device.status);
      return { success: true, device: data.device };
    } else {
      console.log('❌ Device registration failed');
      console.log('   Status:', response.status);
      console.log('   Response:', JSON.stringify(data, null, 2));
      return { success: false };
    }
  } catch (error) {
    console.log('❌ Device registration error:', error.message);
    return { success: false, error };
  }
}

async function verifySessionCreation(deviceId, authToken) {
  console.log('\n🧪 Testing Session Creation (Feature 21)...');

  const sessionPayload = {
    deviceId: deviceId,
    title: 'Core Test Session',
    workingDirectory: '/Users/test/project',
  };

  try {
    const response = await fetch('http://localhost:3001/api/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(sessionPayload),
    });

    const data = await response.json();

    if (response.status === 201 && data.session && data.session.id) {
      console.log('✅ Session creation working');
      console.log('   Session ID:', data.session.id);
      console.log('   Status:', data.session.status);
      console.log('   Title:', data.session.title);
      return { success: true, session: data.session };
    } else {
      console.log('❌ Session creation failed');
      console.log('   Status:', response.status);
      console.log('   Response:', JSON.stringify(data, null, 2));
      return { success: false };
    }
  } catch (error) {
    console.log('❌ Session creation error:', error.message);
    return { success: false, error };
  }
}

async function runVerification() {
  console.log('🔍 CORE FEATURE VERIFICATION');
  console.log('='.repeat(50));

  // Test 1: Device Registration
  const deviceResult = await verifyDeviceRegistration();
  if (!deviceResult.success) {
    console.log('\n❌ VERIFICATION FAILED: Device registration broken');
    process.exit(1);
  }

  // Test 2: Session Creation
  const sessionResult = await verifySessionCreation(
    deviceResult.device.id,
    deviceResult.device.authToken
  );
  if (!sessionResult.success) {
    console.log('\n❌ VERIFICATION FAILED: Session creation broken');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(50));
  console.log('✅ VERIFICATION PASSED: Core features working correctly');
  console.log('='.repeat(50));
}

runVerification().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
