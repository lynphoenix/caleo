const http = require('http');

async function makeRequest(path, data) {
  const payload = JSON.stringify(data);

  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = http.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: JSON.parse(responseData),
        });
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

async function testFeature66() {
  console.log('\n🧪 Testing Feature 66: Database transaction rollback on error');
  console.log('='.repeat(70));

  try {
    const response = await makeRequest('/api/transactions/test-rollback', {
      authToken: 'rollback-test-' + Date.now(),
      deviceHostname: 'rollback-device-' + Date.now(),
    });

    console.log('✅ Response Status:', response.statusCode);
    console.log('✅ Response Body:', JSON.stringify(response.body, null, 2));

    if (response.statusCode === 200 && response.body.rollbackConfirmed) {
      console.log('\n✅ Feature 66 TEST PASSED - Transaction rolled back successfully');
      return true;
    } else {
      console.log('\n❌ Feature 66 TEST FAILED - Transaction rollback not confirmed');
      return false;
    }
  } catch (error) {
    console.error('\n❌ Feature 66 TEST FAILED:', error.message);
    return false;
  }
}

async function testFeature67() {
  console.log('\n🧪 Testing Feature 67: Database transaction commit on success');
  console.log('='.repeat(70));

  try {
    const response = await makeRequest('/api/transactions/test-commit', {
      authToken: 'commit-test-' + Date.now(),
      deviceHostname: 'commit-device-' + Date.now(),
      sessionTitle: 'Test Session for Transaction',
    });

    console.log('✅ Response Status:', response.statusCode);
    console.log('✅ Response Body:', JSON.stringify(response.body, null, 2));

    if (response.statusCode === 200 && response.body.commitConfirmed) {
      console.log('\n✅ Feature 67 TEST PASSED - Transaction committed successfully');
      console.log('  ✓ Device persisted:', response.body.devicePersisted);
      console.log('  ✓ Session persisted:', response.body.sessionPersisted);
      return true;
    } else {
      console.log('\n❌ Feature 67 TEST FAILED - Transaction commit not confirmed');
      return false;
    }
  } catch (error) {
    console.error('\n❌ Feature 67 TEST FAILED:', error.message);
    return false;
  }
}

async function runTests() {
  console.log('\n🚀 Testing Database Transaction Features (66-67)');
  console.log('='.repeat(70));

  const results = {
    feature66: await testFeature66(),
    feature67: await testFeature67(),
  };

  console.log('\n' + '='.repeat(70));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(70));
  console.log('Feature 66 (Rollback):', results.feature66 ? '✅ PASSED' : '❌ FAILED');
  console.log('Feature 67 (Commit):  ', results.feature67 ? '✅ PASSED' : '❌ FAILED');

  if (results.feature66 && results.feature67) {
    console.log('\n🎉 ALL TESTS PASSED - Features 66-67 working correctly!');
    process.exit(0);
  } else {
    console.log('\n❌ SOME TESTS FAILED - Please review errors above');
    process.exit(1);
  }
}

runTests();
