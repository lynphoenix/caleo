const { io } = require('socket.io-client');

const BACKEND_URL = 'http://localhost:3001';

async function testAuth() {
  // Create test device first
  const authToken = `test-token-${Date.now()}`;
  const response = await fetch(`${BACKEND_URL}/api/devices/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authToken,
      hostname: 'Test-Device',
      platform: 'macos',
      type: 'desktop',
    }),
  });

  const data = await response.json();
  console.log('Device registered:', data.device.id);
  console.log('AuthToken:', authToken);

  // Connect socket
  const socket = io(BACKEND_URL, {
    transports: ['websocket'],
    reconnection: false,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
    console.log('Emitting device:auth with payload:', { authToken });
    socket.emit('device:auth', { authToken });
  });

  socket.on('device:authenticated', (data) => {
    console.log('✅ Authenticated!', data);
    socket.disconnect();
    process.exit(0);
  });

  socket.on('device:auth:error', (error) => {
    console.log('❌ Auth error:', error);
    socket.disconnect();
    process.exit(1);
  });

  setTimeout(() => {
    console.log('❌ Timeout');
    socket.disconnect();
    process.exit(1);
  }, 5000);
}

testAuth();
