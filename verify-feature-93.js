// Verification script for Feature 93: Frontend code block copy button
const http = require('http');

async function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: body ? JSON.parse(body) : null,
            headers: res.headers,
          });
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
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

async function verifyFeature93() {
  console.log('🔍 Verifying Feature 93: Frontend code block copy button\n');

  try {
    // Step 1: Check if frontend is running
    console.log('Step 1: Verify frontend is accessible...');
    const frontendRes = await makeRequest({
      hostname: 'localhost',
      port: 8085,
      path: '/',
      method: 'GET',
    });

    if (frontendRes.status === 200) {
      console.log('✅ Frontend is running\n');
    } else {
      console.log(`❌ Frontend returned status ${frontendRes.status}\n`);
      return false;
    }

    // Step 2: Create test device and session with code block message
    console.log('Step 2: Create test device and session...');
    const deviceRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/devices/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        authToken: 'test-feature-93-token',
        hostname: 'Feature-93-Test-Device',
        platform: 'macos',
        type: 'desktop',
      }
    );

    if (deviceRes.status !== 200) {
      console.log(`❌ Device registration failed: ${deviceRes.status}`);
      return false;
    }
    const deviceId = deviceRes.data.device.id;
    console.log(`✅ Device created: ${deviceId}\n`);

    // Step 3: Create session
    console.log('Step 3: Create session...');
    const sessionRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/sessions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer test-feature-93-token`,
        },
      },
      {
        deviceId,
        title: 'Test Session with Code Blocks',
        workingDirectory: '/test',
      }
    );

    if (sessionRes.status !== 201) {
      console.log(`❌ Session creation failed: ${sessionRes.status}`);
      return false;
    }
    const sessionId = sessionRes.data.session.id;
    console.log(`✅ Session created: ${sessionId}\n`);

    // Step 4: Add message with code block
    console.log('Step 4: Add message with code block...');
    const messageRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: `/api/sessions/${sessionId}/messages`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer test-feature-93-token`,
        },
      },
      {
        role: 'assistant',
        content:
          'Here is a JavaScript example:\n\n```javascript\nfunction hello() {\n  console.log("Hello, World!");\n}\n```\n\nAnd a Python example:\n\n```python\ndef hello():\n    print("Hello, World!")\n```',
        timestamp: new Date().toISOString(),
      }
    );

    if (messageRes.status !== 201) {
      console.log(`❌ Message creation failed: ${messageRes.status}`);
      return false;
    }
    console.log(`✅ Message with code blocks created\n`);

    // Step 5: Verify implementation exists
    console.log('Step 5: Check SessionDetail.tsx for copy button implementation...');
    const fs = require('fs');
    const sessionDetailPath = 'packages/app/src/components/SessionDetail.tsx';

    if (!fs.existsSync(sessionDetailPath)) {
      console.log(`❌ SessionDetail.tsx not found at ${sessionDetailPath}`);
      return false;
    }

    const sessionDetailContent = fs.readFileSync(sessionDetailPath, 'utf8');

    // Check for code block rendering
    const hasCodeBlockRegex =
      sessionDetailContent.includes('```') && sessionDetailContent.includes('codeBlockRegex');
    const hasCopyButton =
      sessionDetailContent.includes('Copy') && sessionDetailContent.includes('clipboard');
    const hasTestId =
      sessionDetailContent.includes('copy-code-button') ||
      sessionDetailContent.includes('data-testid');

    if (hasCodeBlockRegex) {
      console.log('✅ Code block regex detection implemented');
    } else {
      console.log('❌ Code block regex detection not found');
    }

    if (hasCopyButton) {
      console.log('✅ Copy button with clipboard API implemented');
    } else {
      console.log('❌ Copy button not found');
    }

    if (hasTestId) {
      console.log('✅ Test ID attributes present');
    } else {
      console.log('⚠️  Test ID attributes not found (optional)');
    }

    console.log('\n📊 Feature 93 Verification Summary:');
    console.log('Frontend accessible: ✅');
    console.log('Test data created: ✅');
    console.log('Code block detection: ' + (hasCodeBlockRegex ? '✅' : '❌'));
    console.log('Copy button: ' + (hasCopyButton ? '✅' : '❌'));

    const passed = hasCodeBlockRegex && hasCopyButton;
    console.log('\nResult: ' + (passed ? '✅ PASS' : '❌ FAIL'));

    return passed;
  } catch (error) {
    console.error('❌ Verification error:', error.message);
    return false;
  }
}

verifyFeature93()
  .then((passed) => process.exit(passed ? 0 : 1))
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
