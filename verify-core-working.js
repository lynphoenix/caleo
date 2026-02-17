const http = require('http');

const BASE_URL = 'http://localhost:3001';

function request(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function verifyCore() {
  console.log('=== VERIFICATION TEST - Core Functionality ===\n');

  try {
    // 1. Health check
    console.log('1. Testing backend health...');
    const health = await request('GET', '/api/health');
    console.log('   ✅ Backend healthy:', health.data.status);

    // 2. Register a test device
    console.log('\n2. Registering test device...');
    const authToken = `verify-token-${Date.now()}`;
    const device = await request('POST', '/api/devices/register', {
      authToken,
      hostname: 'Verify-Device',
      platform: 'macos',
      type: 'desktop',
    });
    console.log('   ✅ Device registered:', device.data.device.id);
    const deviceId = device.data.device.id;

    // 3. Verify device appears in list
    console.log('\n3. Fetching device list...');
    const devices = await request('GET', '/api/devices', null, authToken);
    const foundDevice = devices.data.devices.find((d) => d.id === deviceId);
    if (!foundDevice) throw new Error('Device not found in list');
    console.log('   ✅ Device found in list');
    console.log('   - Hostname:', foundDevice.hostname);
    console.log('   - Status:', foundDevice.status);
    console.log('   - Platform:', foundDevice.platform);

    // 4. Create a test session
    console.log('\n4. Creating test session...');
    const session = await request(
      'POST',
      '/api/sessions',
      {
        deviceId,
        title: 'Verification Session',
        workingDirectory: '/tmp/test',
      },
      authToken
    );
    console.log('   ✅ Session created:', session.data.session.id);
    const sessionId = session.data.session.id;

    // 5. Verify session appears in device's session list
    console.log('\n5. Fetching sessions for device...');
    const sessions = await request('GET', `/api/sessions?deviceId=${deviceId}`, null, authToken);
    const foundSession = sessions.data.sessions.find((s) => s.id === sessionId);
    if (!foundSession) throw new Error('Session not found in list');
    console.log('   ✅ Session found in list');
    console.log('   - Title:', foundSession.title);
    console.log('   - Status:', foundSession.status);
    console.log('   - Working Dir:', foundSession.workingDirectory);

    // 6. Create a test message
    console.log('\n6. Creating test message...');
    const message = await request(
      'POST',
      `/api/sessions/${sessionId}/messages`,
      {
        role: 'user',
        content: 'Test verification message',
        timestamp: new Date().toISOString(),
      },
      authToken
    );
    console.log('   ✅ Message created:', message.data.message.id);

    // 7. Verify message appears in session's message list
    console.log('\n7. Fetching messages for session...');
    const messages = await request('GET', `/api/sessions/${sessionId}/messages`, null, authToken);
    if (messages.data.messages.length === 0) throw new Error('No messages found');
    console.log('   ✅ Messages retrieved:', messages.data.messages.length, 'message(s)');
    console.log('   - Latest:', messages.data.messages[0].content.substring(0, 50));

    console.log('\n=== ✅ ALL CORE FEATURES WORKING ===\n');
    return true;
  } catch (error) {
    console.error('\n❌ VERIFICATION FAILED:', error.message);
    if (error.response) {
      console.error('Response:', error.response.status, error.response.data);
    }
    return false;
  }
}

verifyCore().then((success) => {
  process.exit(success ? 0 : 1);
});
