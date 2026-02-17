const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🧹 Cleaning up browser processes and temp files...\n');

try {
  // Clean up temp directories using Node.js
  const tmpDir = '/tmp/claude';
  const files = fs.readdirSync(tmpDir);

  let cleaned = 0;
  files.forEach((file) => {
    if (file.startsWith('puppeteer-')) {
      const fullPath = path.join(tmpDir, file);
      try {
        fs.rmSync(fullPath, { recursive: true, force: true });
        cleaned++;
      } catch (err) {
        console.log(`  Could not remove ${file}: ${err.message}`);
      }
    }
  });

  console.log(`✅ Cleaned up ${cleaned} temp directories\n`);
} catch (err) {
  console.log('⚠️  Could not clean temp directories:', err.message);
}

console.log('✅ Cleanup complete\n');
