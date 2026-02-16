async function testBackend() {
  try {
    const response = await fetch('http://localhost:3001/health');
    const data = await response.json();
    console.log('✅ Backend is responding:', data);
    return true;
  } catch (error) {
    console.log('❌ Backend is not responding:', error.message);
    return false;
  }
}

testBackend();
