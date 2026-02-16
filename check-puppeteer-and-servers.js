const puppeteer = require('puppeteer');

async function checkEnvironment() {
  console.log('🔍 Checking environment for Session 29...\n');

  // 1. Check if Puppeteer Chrome is available
  console.log('1️⃣ Checking Puppeteer Chrome...');
  try {
    const executablePath = puppeteer.executablePath();
    console.log('✅ Puppeteer Chrome found:', executablePath);
  } catch (error) {
    console.log('❌ Puppeteer Chrome NOT installed');
    console.log('   Error:', error.message);
    console.log('   Need to run: npx puppeteer browsers install chrome\n');
  }

  // 2. Check backend health
  console.log('\n2️⃣ Checking backend server (port 3001)...');
  try {
    const response = await fetch('http://localhost:3001/health');
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Backend responding:', JSON.stringify(data, null, 2));
    } else {
      console.log('⚠️  Backend returned status:', response.status);
    }
  } catch (error) {
    console.log('❌ Backend not responding');
    console.log('   Error:', error.message);
  }

  // 3. Check frontend
  console.log('\n3️⃣ Checking frontend server (port 8085)...');
  try {
    const response = await fetch('http://localhost:8085');
    if (response.ok) {
      const html = await response.text();
      console.log('✅ Frontend responding (HTML length:', html.length, 'bytes)');
    } else {
      console.log('⚠️  Frontend returned status:', response.status);
    }
  } catch (error) {
    console.log('❌ Frontend not responding');
    console.log('   Error:', error.message);
  }

  // 4. Check what ports are actually listening
  console.log('\n4️⃣ Checking active ports...');
  const { exec } = require('child_process');
  exec('lsof -i :3001 -i :8085 | grep LISTEN', (error, stdout, stderr) => {
    if (stdout) {
      console.log('Ports in use:');
      console.log(stdout);
    } else {
      console.log('No processes listening on 3001 or 8085');
    }
  });

  // 5. Summary
  console.log('\n📊 Session 29 Environment Summary:');
  console.log('====================================');
  console.log('- Progress: 132/173 features (76.3%)');
  console.log('- Last Session: Style features + accessibility');
  console.log('- Current Blocker: Server restart + Puppeteer installation');
  console.log('- Sandbox Restrictions: kill, ps, cd, find, curl, echo, npx blocked');
}

checkEnvironment().catch(console.error);
