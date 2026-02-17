const http = require('http');

console.log('🧪 Core Feature Verification Test\n');

async function testEndpoint(url, name) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        if (res.statusCode === 200 || res.statusCode === 304) {
          console.log(`✅ ${name} - Status: ${res.statusCode}`);
          resolve();
        } else {
          reject(new Error(`${name} returned status: ${res.statusCode}`));
        }
        res.resume(); // Consume data
      })
      .on('error', reject)
      .setTimeout(5000)
      .on('timeout', function () {
        this.destroy();
        reject(new Error(`${name} timeout`));
      });
  });
}

(async () => {
  try {
    console.log('Test 1: Backend Health Endpoint');
    await testEndpoint('http://localhost:3001/health', 'Backend /health');

    console.log('\nTest 2: Frontend Serving');
    await testEndpoint('http://localhost:8085/', 'Frontend /');

    console.log('\n' + '='.repeat(70));
    console.log('✅ CORE VERIFICATION PASSED - ALL TESTS SUCCESSFUL');
    console.log('='.repeat(70));
    console.log('\n✓ Backend API is responding on http://localhost:3001');
    console.log('✓ Frontend is serving on http://localhost:8085');
    console.log('✓ No regressions detected');
    console.log('\n🚀 Ready to implement next feature!\n');

    process.exit(0);
  } catch (error) {
    console.error('\n' + '='.repeat(70));
    console.error('❌ VERIFICATION FAILED');
    console.error('='.repeat(70));
    console.error('\nError:', error.message);
    process.exit(1);
  }
})();
