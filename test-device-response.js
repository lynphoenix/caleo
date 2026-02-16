async function test() {
  const authToken = `test-token-${Date.now()}`;
  const response = await fetch('http://localhost:3001/api/devices/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authToken,
      hostname: 'Test',
      platform: 'macos',
      type: 'desktop',
    }),
  });

  const data = await response.json();
  console.log('Response:', JSON.stringify(data, null, 2));
  console.log('\nOriginal authToken:', authToken);
  console.log('Returned device.authToken:', data.device.authToken);
}

test();
