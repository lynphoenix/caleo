const http = require('http');

function makeRequest(method, path, data = null) {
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

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: responseData ? JSON.parse(responseData) : null,
        });
      });
    });

    req.on('error', reject);
    if (data) {
      const payload = JSON.stringify(data);
      req.write(payload);
    }
    req.end();
  });
}

async function testPermissionsAPI() {
  console.log('Testing GET /api/permissions...\n');

  // Test 1: No query params
  console.log('Test 1: No query parameters');
  const response1 = await makeRequest('GET', '/api/permissions');
  console.log('Status:', response1.statusCode);
  console.log('Body:', JSON.stringify(response1.body, null, 2));

  // Test 2: With status filter
  console.log('\nTest 2: With status=pending');
  const response2 = await makeRequest('GET', '/api/permissions?status=pending');
  console.log('Status:', response2.statusCode);
  console.log('Body:', JSON.stringify(response2.body, null, 2));

  // Test 3: With limit
  console.log('\nTest 3: With limit=10');
  const response3 = await makeRequest('GET', '/api/permissions?limit=10');
  console.log('Status:', response3.statusCode);
  console.log('Body:', JSON.stringify(response3.body, null, 2));
}

testPermissionsAPI().catch(console.error);
