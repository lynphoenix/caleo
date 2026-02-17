/**
 * Quick Core Feature Verification for Session 28
 * Tests basic app functionality to ensure no regressions
 */

async function verifyCoreFeatures() {
  console.log('\n🔍 Session 28: Core Feature Verification\n');

  let passed = 0;
  let failed = 0;

  // Test 1: Backend Health Check
  try {
    const res = await fetch('http://localhost:3001/health');
    const data = await res.json();
    if (res.status === 200 && data.status === 'ok') {
      console.log('✅ Test 1: Backend health check responds');
      passed++;
    } else {
      console.log('❌ Test 1: Backend health check failed');
      failed++;
    }
  } catch (error) {
    console.log('❌ Test 1: Backend not responding -', error.message);
    failed++;
  }

  // Test 2: Frontend is accessible
  try {
    const res = await fetch('http://localhost:8085');
    if (res.status === 200) {
      console.log('✅ Test 2: Frontend loads');
      passed++;
    } else {
      console.log('❌ Test 2: Frontend returned status', res.status);
      failed++;
    }
  } catch (error) {
    console.log('❌ Test 2: Frontend not responding -', error.message);
    failed++;
  }

  // Test 3: Device Registration API
  try {
    const res = await fetch('http://localhost:3001/api/devices/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authToken: 'verify-test-' + Date.now(),
        hostname: 'Test-Device-Session28',
        platform: 'macos',
        type: 'desktop',
      }),
    });
    const data = await res.json();
    if (res.status === 200 && data.device && data.device.id) {
      console.log('✅ Test 3: Device registration works');
      passed++;
    } else {
      console.log('❌ Test 3: Device registration failed -', data);
      failed++;
    }
  } catch (error) {
    console.log('❌ Test 3: Device registration error -', error.message);
    failed++;
  }

  console.log('\n' + '='.repeat(50));
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log('='.repeat(50) + '\n');

  if (failed > 0) {
    console.log('⚠️  REGRESSIONS DETECTED - Fix before continuing!\n');
    process.exit(1);
  } else {
    console.log('✅ All core features working - Safe to continue!\n');
  }
}

verifyCoreFeatures().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
