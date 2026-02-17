const http = require('http');

async function makeRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function createTestSession() {
  console.log('Creating test session with messages for contrast verification...\n');

  // 1. Register a test device
  console.log('Step 1: Registering test device...');
  const deviceResponse = await makeRequest(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/devices/register',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    },
    {
      authToken: 'test-contrast-token',
      hostname: 'Contrast-Test-Device',
      platform: 'macos',
      type: 'desktop',
    }
  );

  const deviceId = deviceResponse.device.id;
  const authToken = 'test-contrast-token';
  console.log(`✅ Device created: ${deviceId}\n`);

  // 2. Create a session
  console.log('Step 2: Creating session...');
  const sessionResponse = await makeRequest(
    {
      hostname: 'localhost',
      port: 3001,
      path: '/api/sessions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    },
    {
      deviceId,
      title: 'Contrast Test Session',
      workingDirectory: '/Users/test/contrast-project',
    }
  );

  const sessionId = sessionResponse.session.id;
  console.log(`✅ Session created: ${sessionId}\n`);

  // 3. Add test messages with different roles
  console.log('Step 3: Adding test messages...');

  const messages = [
    {
      role: 'user',
      content: 'Hello Claude, can you help me improve the contrast of my message list?',
    },
    {
      role: 'assistant',
      content:
        "Of course! I'd be happy to help you improve the contrast of your message list. Let me analyze the current styling and suggest improvements.\n\nHere's a code example:\n\n```javascript\nconst improvedColors = {\n  user: {\n    background: 'bg-blue-50',\n    text: 'text-gray-900',\n    border: 'border-blue-200'\n  },\n  assistant: {\n    background: 'bg-purple-50',\n    text: 'text-gray-900',\n    border: 'border-purple-200'\n  }\n};\n```\n\nThis would provide much better contrast!",
    },
    {
      role: 'user',
      content: 'That looks great! Can you show me how to implement this?',
    },
    {
      role: 'assistant',
      content:
        "Absolutely! The key is to ensure sufficient contrast ratios. WCAG AA standards require:\n\n- Normal text: at least 4.5:1 contrast ratio\n- Large text: at least 3:1 contrast ratio\n\nLet's update your MessageCard component to use these improved colors.",
    },
    {
      role: 'system',
      content: 'Session auto-saved at 2026-02-17 19:55:00',
    },
  ];

  for (const msg of messages) {
    await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: `/api/sessions/${sessionId}/messages`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
      },
      {
        ...msg,
        timestamp: new Date().toISOString(),
      }
    );
    console.log(`  ✅ Added ${msg.role} message`);
  }

  console.log(`\n✅ Test session created successfully!`);
  console.log(`\n🌐 Open in browser: http://localhost:8085/sessions/${sessionId}`);
  console.log(`\n📋 Session ID: ${sessionId}`);
  console.log(`📋 Device ID: ${deviceId}`);

  return { sessionId, deviceId };
}

createTestSession().catch(console.error);
