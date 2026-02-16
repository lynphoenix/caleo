const io = require('socket.io-client');

const BACKEND_URL = 'http://localhost:3001';

// Helper to create device and get auth token
async function createDevice() {
  const response = await fetch(`${BACKEND_URL}/api/devices/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      authToken: `test-token-${Date.now()}-${Math.random()}`,
      hostname: `Test-Device-${Date.now()}`,
      platform: 'macos',
      type: 'desktop'
    })
  });
  const data = await response.json();
  return { device: data.device, authToken: data.device.authToken };
}

// Helper to create session
async function createSession(authToken, deviceId) {
  const response = await fetch(`${BACKEND_URL}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify({
      deviceId,
      title: 'Test Session',
      workingDirectory: '/test'
    })
  });
  const data = await response.json();
  return data.session;
}

// Helper to wait for socket event
function waitForEvent(socket, eventName, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timeout waiting for ${eventName}`));
    }, timeoutMs);

    socket.once(eventName, (data) => {
      clearTimeout(timeout);
      resolve(data);
    });
  });
}

// Feature 52: Message streaming maintains order
async function testFeature52() {
  console.log('\n🧪 Testing Feature 52: Message streaming maintains order...');

  try {
    // Step 1: Create session
    const { device, authToken } = await createDevice();
    const session = await createSession(authToken, device.id);

    // Connect socket
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');

    // Authenticate
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Subscribe to session
    socket.emit('session:subscribe', { sessionId: session.id });

    // Step 2 & 3: Emit 5 messages rapidly in sequence
    const messages = [];
    const receivedMessages = [];

    socket.on('message:received', (data) => {
      receivedMessages.push(data.message);
    });

    for (let i = 1; i <= 5; i++) {
      const message = {
        sessionId: session.id,
        role: 'user',
        content: `Message ${i}`,
        timestamp: new Date().toISOString()
      };
      messages.push(message);
      socket.emit('message:stream', message);
      // Small delay to ensure order
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    // Wait for all messages to be received
    await new Promise(resolve => setTimeout(resolve, 500));

    // Step 4: Verify all messages received
    if (receivedMessages.length !== 5) {
      socket.close();
      console.log(`❌ Expected 5 messages, got ${receivedMessages.length}`);
      return false;
    }

    // Step 5: Verify messages received in correct order
    for (let i = 0; i < 5; i++) {
      if (receivedMessages[i].content !== `Message ${i + 1}`) {
        socket.close();
        console.log(`❌ Message order incorrect at position ${i}`);
        console.log(`   Expected: "Message ${i + 1}", Got: "${receivedMessages[i].content}"`);
        return false;
      }
    }

    socket.close();
    console.log('✅ Feature 52: PASS - Messages maintain order');
    return true;

  } catch (error) {
    console.log(`❌ Feature 52: FAIL - ${error.message}`);
    return false;
  }
}

// Feature 53: Permission request via Socket.io creates permission
async function testFeature53() {
  console.log('\n🧪 Testing Feature 53: Permission request via Socket.io...');

  try {
    const { device, authToken } = await createDevice();
    const session = await createSession(authToken, device.id);

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Step 2: Emit permission:request
    const permissionData = {
      sessionId: session.id,
      action: 'git_commit',
      prompt: 'Commit changes?',
      timeout: 30000
    };

    socket.emit('permission:request', permissionData);

    // Step 3: Verify permission:created event fires
    const response = await waitForEvent(socket, 'permission:created');

    // Step 4: Verify permission.id returned
    if (!response.permission || !response.permission.id) {
      socket.close();
      console.log('❌ No permission ID returned');
      return false;
    }

    // Step 5: Verify permission stored in database
    const checkResponse = await fetch(
      `${BACKEND_URL}/api/permissions/${response.permission.id}`,
      {
        headers: { 'Authorization': `Bearer ${authToken}` }
      }
    );

    if (!checkResponse.ok) {
      socket.close();
      console.log('❌ Permission not found in database');
      return false;
    }

    socket.close();
    console.log('✅ Feature 53: PASS - Permission request works');
    return true;

  } catch (error) {
    console.log(`❌ Feature 53: FAIL - ${error.message}`);
    return false;
  }
}

// Feature 54: Permission approval via Socket.io notifies device
async function testFeature54() {
  console.log('\n🧪 Testing Feature 54: Permission approval notification...');

  try {
    const { device, authToken } = await createDevice();
    const session = await createSession(authToken, device.id);

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Step 1: Create permission request
    socket.emit('permission:request', {
      sessionId: session.id,
      action: 'git_commit',
      prompt: 'Commit?',
      timeout: 30000
    });

    const createResponse = await waitForEvent(socket, 'permission:created');
    const permissionId = createResponse.permission.id;

    // Set up listener BEFORE making API call
    const approvalPromise = waitForEvent(socket, 'permission:approved');

    // Step 2: Approve permission via API
    await fetch(`${BACKEND_URL}/api/permissions/${permissionId}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        approved: true,
        respondedAt: new Date().toISOString()
      })
    });

    // Step 3: Device receives permission:approved event
    const approvalEvent = await approvalPromise;

    // Step 4: Verify event contains permission ID
    if (approvalEvent.permission.id !== permissionId) {
      socket.close();
      console.log('❌ Permission ID mismatch in approval event');
      return false;
    }

    socket.close();
    console.log('✅ Feature 54: PASS - Permission approval notification works');
    return true;

  } catch (error) {
    console.log(`❌ Feature 54: FAIL - ${error.message}`);
    return false;
  }
}

// Feature 55: Permission rejection via Socket.io notifies device
async function testFeature55() {
  console.log('\n🧪 Testing Feature 55: Permission rejection notification...');

  try {
    const { device, authToken } = await createDevice();
    const session = await createSession(authToken, device.id);

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Step 1: Create permission request
    socket.emit('permission:request', {
      sessionId: session.id,
      action: 'git_push',
      prompt: 'Push to remote?',
      timeout: 30000
    });

    const createResponse = await waitForEvent(socket, 'permission:created');
    const permissionId = createResponse.permission.id;

    // Set up listener BEFORE making API call
    const rejectionPromise = waitForEvent(socket, 'permission:rejected');

    // Step 2: Reject permission via API
    await fetch(`${BACKEND_URL}/api/permissions/${permissionId}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        approved: false,
        respondedAt: new Date().toISOString()
      })
    });

    // Step 3: Device receives permission:rejected event
    const rejectionEvent = await rejectionPromise;

    // Step 4: Verify event contains permission ID
    if (rejectionEvent.permission.id !== permissionId) {
      socket.close();
      console.log('❌ Permission ID mismatch in rejection event');
      return false;
    }

    socket.close();
    console.log('✅ Feature 55: PASS - Permission rejection notification works');
    return true;

  } catch (error) {
    console.log(`❌ Feature 55: FAIL - ${error.message}`);
    return false;
  }
}

// Feature 56: Socket disconnect handles cleanup gracefully
async function testFeature56() {
  console.log('\n🧪 Testing Feature 56: Socket disconnect cleanup...');

  try {
    const { device, authToken } = await createDevice();

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    // Step 1: Connect and authenticate
    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Verify device is online
    let statusCheck = await fetch(`${BACKEND_URL}/api/devices/${device.id}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    let statusData = await statusCheck.json();

    if (statusData.device.status !== 'online') {
      socket.close();
      console.log('❌ Device not online before disconnect');
      return false;
    }

    // Step 2: Disconnect socket
    socket.close();

    // Wait for disconnect processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Step 4: Verify device status updates to offline
    statusCheck = await fetch(`${BACKEND_URL}/api/devices/${device.id}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    statusData = await statusCheck.json();

    if (statusData.device.status !== 'offline') {
      console.log(`❌ Device status not updated (still ${statusData.device.status})`);
      return false;
    }

    console.log('✅ Feature 56: PASS - Disconnect cleanup works');
    return true;

  } catch (error) {
    console.log(`❌ Feature 56: FAIL - ${error.message}`);
    return false;
  }
}

// Feature 57: Socket reconnection restores previous state
async function testFeature57() {
  console.log('\n🧪 Testing Feature 57: Socket reconnection...');

  try {
    const { device, authToken } = await createDevice();

    // Step 1: Connect and authenticate
    let socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Step 2: Create session
    const session = await createSession(authToken, device.id);

    // Step 3: Disconnect
    socket.close();
    await new Promise(resolve => setTimeout(resolve, 500));

    // Step 4: Reconnect with same auth
    socket = io(BACKEND_URL, {
      transports: ['websocket'],
      reconnection: false
    });

    await waitForEvent(socket, 'connect');
    socket.emit('device:auth', { authToken });
    await waitForEvent(socket, 'device:authenticated');

    // Step 5: Verify device status restored
    const statusCheck = await fetch(`${BACKEND_URL}/api/devices/${device.id}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const statusData = await statusCheck.json();

    if (statusData.device.status !== 'online') {
      socket.close();
      console.log(`❌ Device status not restored (${statusData.device.status})`);
      return false;
    }

    // Step 6: Verify session still accessible
    const sessionCheck = await fetch(`${BACKEND_URL}/api/sessions/${session.id}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });

    if (!sessionCheck.ok) {
      socket.close();
      console.log('❌ Session not accessible after reconnect');
      return false;
    }

    socket.close();
    console.log('✅ Feature 57: PASS - Reconnection restores state');
    return true;

  } catch (error) {
    console.log(`❌ Feature 57: FAIL - ${error.message}`);
    return false;
  }
}

// Main test runner
async function main() {
  console.log('🔍 TESTING FEATURES 52-57');
  console.log('==================================================\n');

  const results = {
    52: await testFeature52(),
    53: await testFeature53(),
    54: await testFeature54(),
    55: await testFeature55(),
    56: await testFeature56(),
    57: await testFeature57()
  };

  console.log('\n==================================================');
  console.log('📊 TEST SUMMARY');
  console.log('==================================================');

  const passed = Object.values(results).filter(r => r).length;
  const total = Object.keys(results).length;

  Object.entries(results).forEach(([feature, pass]) => {
    console.log(`Feature ${feature}: ${pass ? '✅ PASS' : '❌ FAIL'}`);
  });

  console.log(`\nTotal: ${passed}/${total} tests passed`);

  process.exit(passed === total ? 0 : 1);
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
