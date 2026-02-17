/**
 * Simple server verification using fetch
 */

async function testBackend() {
  try {
    const response = await fetch('http://localhost:3001/health');
    console.log(`Backend (3001): ${response.status} ${response.statusText}`);
    if (response.ok) {
      const data = await response.json();
      console.log('  Response:', data);
      return true;
    }
    return false;
  } catch (error) {
    console.log('Backend (3001): ERROR -', error.message);
    return false;
  }
}

async function testFrontend() {
  try {
    const response = await fetch('http://localhost:8085/');
    console.log(`Frontend (8085): ${response.status} ${response.statusText}`);
    return response.ok;
  } catch (error) {
    console.log('Frontend (8085): ERROR -', error.message);
    return false;
  }
}

async function testDeviceRegistration() {
  try {
    const response = await fetch('http://localhost:3001/api/devices/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authToken: 'test-' + Date.now(),
        hostname: 'VerificationDevice',
        platform: 'macos',
        type: 'desktop',
      }),
    });
    console.log(`Device Registration: ${response.status} ${response.statusText}`);
    if (response.ok) {
      const data = await response.json();
      console.log('  Device ID:', data.device?.id);
      console.log('  Status:', data.device?.status);
      return true;
    }
    return false;
  } catch (error) {
    console.log('Device Registration: ERROR -', error.message);
    return false;
  }
}

async function main() {
  console.log('Testing servers...\n');

  const backendOk = await testBackend();
  console.log('');

  const frontendOk = await testFrontend();
  console.log('');

  const registrationOk = await testDeviceRegistration();
  console.log('');

  if (backendOk && frontendOk && registrationOk) {
    console.log('✅ All core features working!');
    process.exit(0);
  } else {
    console.log('❌ Some features broken!');
    process.exit(1);
  }
}

main();
