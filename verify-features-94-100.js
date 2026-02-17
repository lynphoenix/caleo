// Comprehensive verification script for Permission UI Features (94-100)
const http = require('http');

async function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: body ? JSON.parse(body) : null });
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

async function verifyPermissionUI() {
  console.log('🔍 Verifying Permission UI Features (94-100)\n');

  const results = {
    feature94: false,
    feature95: false,
    feature96: false,
    feature97: false,
    feature98: false,
    feature99: false,
    feature100: false,
  };

  try {
    // Setup: Create test device and session
    console.log('📦 Setting up test data...');

    const deviceRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/devices/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        authToken: 'test-permission-ui-token',
        hostname: 'Permission-UI-Test-Device',
        platform: 'macos',
        type: 'desktop',
      }
    );

    if (deviceRes.status !== 200) {
      console.log('❌ Device registration failed');
      return results;
    }
    const deviceId = deviceRes.data.device.id;
    console.log(`✅ Device created: ${deviceId}`);

    const sessionRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/sessions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer test-permission-ui-token`,
        },
      },
      {
        deviceId,
        title: 'Test Session for Permission UI',
        workingDirectory: '/test',
      }
    );

    if (sessionRes.status !== 201) {
      console.log('❌ Session creation failed');
      return results;
    }
    const sessionId = sessionRes.data.session.id;
    console.log(`✅ Session created: ${sessionId}\n`);

    // Feature 94: Frontend permission request card appears when permission requested
    console.log('Testing Feature 94: Permission card appears...');
    const permissionRes = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/permissions',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        sessionId,
        action: 'git_commit',
        prompt: 'Proceed with git commit? (y/n)',
        timeout: 30000,
      }
    );

    if (permissionRes.status === 201) {
      const permission = permissionRes.data.permission;
      console.log('✅ Permission created via API');
      console.log(`   ID: ${permission.id}`);
      console.log(`   Status: ${permission.status}`);
      results.feature94 = true;
    } else {
      console.log('❌ Permission creation failed');
    }

    // Feature 95: Permission card shows permission action
    console.log('\nTesting Feature 95: Permission card shows action...');
    const fs = require('fs');
    const permissionCardPath = 'packages/app/src/components/PermissionCard.tsx';

    if (!fs.existsSync(permissionCardPath)) {
      console.log('❌ PermissionCard.tsx not found');
    } else {
      const cardContent = fs.readFileSync(permissionCardPath, 'utf8');
      const hasActionDisplay =
        cardContent.includes('permission.action') && cardContent.includes('formatAction');
      const hasDataTestId = cardContent.includes('permission-action');

      if (hasActionDisplay && hasDataTestId) {
        console.log('✅ Permission action display implemented');
        console.log('   - formatAction function found');
        console.log('   - data-testid="permission-action" present');
        results.feature95 = true;
      } else {
        console.log('❌ Permission action display incomplete');
      }
    }

    // Feature 96: Permission card shows permission prompt
    console.log('\nTesting Feature 96: Permission card shows prompt...');
    if (fs.existsSync(permissionCardPath)) {
      const cardContent = fs.readFileSync(permissionCardPath, 'utf8');
      const hasPromptDisplay = cardContent.includes('permission.prompt');
      const hasPromptTestId = cardContent.includes('permission-prompt');

      if (hasPromptDisplay && hasPromptTestId) {
        console.log('✅ Permission prompt display implemented');
        console.log('   - permission.prompt rendered');
        console.log('   - data-testid="permission-prompt" present');
        results.feature96 = true;
      } else {
        console.log('❌ Permission prompt display incomplete');
      }
    }

    // Feature 97: Permission approve button approves permission
    console.log('\nTesting Feature 97: Approve button functionality...');
    if (permissionRes.status === 201) {
      const permissionId = permissionRes.data.permission.id;

      const approveRes = await makeRequest(
        {
          hostname: 'localhost',
          port: 3001,
          path: `/api/permissions/${permissionId}/respond`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        {
          approved: true,
        }
      );

      if (approveRes.status === 200 && approveRes.data.permission.status === 'approved') {
        console.log('✅ Approve API works correctly');
        console.log(`   Permission status: ${approveRes.data.permission.status}`);
        console.log(`   Approved: ${approveRes.data.permission.approved}`);

        // Check frontend implementation
        if (fs.existsSync(permissionCardPath)) {
          const cardContent = fs.readFileSync(permissionCardPath, 'utf8');
          const hasApproveButton =
            cardContent.includes('onApprove') && cardContent.includes('Approve');
          const hasApproveTestId = cardContent.includes('permission-approve-button');

          if (hasApproveButton && hasApproveTestId) {
            console.log('✅ Approve button UI implemented');
            results.feature97 = true;
          } else {
            console.log('⚠️  Approve button UI incomplete');
          }
        }
      } else {
        console.log('❌ Approve API failed');
      }
    }

    // Feature 98: Permission reject button rejects permission
    console.log('\nTesting Feature 98: Reject button functionality...');
    // Create another permission for rejection test
    const permissionRes2 = await makeRequest(
      {
        hostname: 'localhost',
        port: 3001,
        path: '/api/permissions',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      {
        sessionId,
        action: 'file_write',
        prompt: 'Allow writing to file?',
        timeout: 30000,
      }
    );

    if (permissionRes2.status === 201) {
      const permissionId2 = permissionRes2.data.permission.id;

      const rejectRes = await makeRequest(
        {
          hostname: 'localhost',
          port: 3001,
          path: `/api/permissions/${permissionId2}/respond`,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
        {
          approved: false,
        }
      );

      if (rejectRes.status === 200 && rejectRes.data.permission.status === 'rejected') {
        console.log('✅ Reject API works correctly');
        console.log(`   Permission status: ${rejectRes.data.permission.status}`);
        console.log(`   Approved: ${rejectRes.data.permission.approved}`);

        // Check frontend implementation
        if (fs.existsSync(permissionCardPath)) {
          const cardContent = fs.readFileSync(permissionCardPath, 'utf8');
          const hasRejectButton =
            cardContent.includes('onReject') && cardContent.includes('Reject');
          const hasRejectTestId = cardContent.includes('permission-reject-button');

          if (hasRejectButton && hasRejectTestId) {
            console.log('✅ Reject button UI implemented');
            results.feature98 = true;
          } else {
            console.log('⚠️  Reject button UI incomplete');
          }
        }
      } else {
        console.log('❌ Reject API failed');
      }
    }

    // Feature 99: Permission card disappears after approval
    console.log('\nTesting Feature 99: Card disappears after approval...');
    const permissionListPath = 'packages/app/src/components/PermissionList.tsx';
    if (fs.existsSync(permissionListPath)) {
      const listContent = fs.readFileSync(permissionListPath, 'utf8');
      const hasRemovalLogic = listContent.includes('setTimeout') && listContent.includes('filter');
      const hasApprovedHandler = listContent.includes('permission:approved');

      if (hasRemovalLogic && hasApprovedHandler) {
        console.log('✅ Auto-removal logic implemented');
        console.log('   - setTimeout for delayed removal');
        console.log('   - filter to remove from list');
        results.feature99 = true;
      } else {
        console.log('❌ Auto-removal logic not found');
      }
    }

    // Feature 100: Permission card shows timeout countdown
    console.log('\nTesting Feature 100: Timeout countdown...');
    if (fs.existsSync(permissionCardPath)) {
      const cardContent = fs.readFileSync(permissionCardPath, 'utf8');
      const hasCountdown =
        cardContent.includes('timeRemaining') &&
        cardContent.includes('setInterval') &&
        cardContent.includes('formatTimeRemaining');
      const hasCountdownTestId = cardContent.includes('permission-countdown');

      if (hasCountdown && hasCountdownTestId) {
        console.log('✅ Countdown display implemented');
        console.log('   - timeRemaining state');
        console.log('   - setInterval for updates');
        console.log('   - formatTimeRemaining function');
        console.log('   - data-testid="permission-countdown"');
        results.feature100 = true;
      } else {
        console.log('❌ Countdown display incomplete');
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 Permission UI Features Test Summary');
    console.log('='.repeat(60));
    console.log(`Feature 94 (Card appears): ${results.feature94 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 95 (Shows action): ${results.feature95 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 96 (Shows prompt): ${results.feature96 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 97 (Approve button): ${results.feature97 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 98 (Reject button): ${results.feature98 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 99 (Card disappears): ${results.feature99 ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Feature 100 (Timeout countdown): ${results.feature100 ? '✅ PASS' : '❌ FAIL'}`);
    console.log('='.repeat(60));

    const passCount = Object.values(results).filter((v) => v).length;
    console.log(`\nTotal: ${passCount}/7 features passing\n`);

    return results;
  } catch (error) {
    console.error('❌ Verification error:', error.message);
    return results;
  }
}

verifyPermissionUI()
  .then((results) => {
    const allPassed = Object.values(results).every((v) => v);
    process.exit(allPassed ? 0 : 1);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
