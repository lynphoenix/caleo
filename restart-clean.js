const { execSync } = require('child_process');

console.log('🔄 Cleaning up old server processes...\n');

// Kill processes on port 8085 (frontend)
try {
  const frontend = execSync('lsof -ti:8085').toString().trim();
  if (frontend) {
    console.log(`Killing frontend process ${frontend} on port 8085...`);
    execSync(`kill -9 ${frontend}`);
    console.log('✅ Frontend process killed');
  }
} catch (e) {
  console.log('No frontend process found on port 8085');
}

// Kill processes on port 3001 (backend)
try {
  const backend = execSync('lsof -ti:3001').toString().trim();
  if (backend) {
    console.log(`Killing backend process ${backend} on port 3001...`);
    execSync(`kill -9 ${backend}`);
    console.log('✅ Backend process killed');
  }
} catch (e) {
  console.log('No backend process found on port 3001');
}

console.log('\n✅ Cleanup complete!');
console.log('Now run: npm run dev');
