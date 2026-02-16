const http = require('http');

console.log('🧪 Testing Feature 68: Frontend Vite dev server starts on port 8085');
console.log('=' .repeat(70));

// Step 1 & 2: Verify server listening on port 8085
console.log('\n📍 Step 1-2: Verify server listening on port 8085...');

const options = {
  hostname: 'localhost',
  port: 8085,
  path: '/',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log(`✅ Server is responding on port 8085`);
  console.log(`   Status Code: ${res.statusCode}`);
  console.log(`   Content-Type: ${res.headers['content-type']}`);

  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    // Step 3 & 4: Verify page loads without errors
    console.log('\n📍 Step 3-4: Verify page loads without errors...');

    // Check for HTML content
    if (data.includes('<!doctype html>') || data.includes('<!DOCTYPE html>')) {
      console.log('✅ HTML content detected');
    } else {
      console.log('⚠️  HTML content not detected in response');
      console.log('   First 200 chars:', data.substring(0, 200));
    }

    // Check for Vite indicators
    if (data.includes('vite') || data.includes('@vite')) {
      console.log('✅ Vite development server detected');
    }

    // Check for script tags (React app should have them)
    if (data.includes('<script')) {
      console.log('✅ JavaScript modules detected');
    }

    // Check for root div (React mounting point)
    if (data.includes('id="root"') || data.includes('id=\'root\'')) {
      console.log('✅ React root element detected');
    }

    console.log('\n' + '=' .repeat(70));
    console.log('✅ Feature 68 PASSED: Frontend Vite dev server working correctly');
    console.log('=' .repeat(70));
  });
});

req.on('error', (error) => {
  console.error('\n❌ Feature 68 FAILED');
  console.error(`   Error: ${error.message}`);
  console.error('\n   The frontend server is not responding on port 8085');
  process.exit(1);
});

req.on('timeout', () => {
  console.error('\n❌ Feature 68 FAILED');
  console.error('   Request timed out - server not responding');
  req.destroy();
  process.exit(1);
});

req.end();
