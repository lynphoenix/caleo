const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

console.log('=== Feature Status (First 15) ===\n');
data.slice(0, 15).forEach((f, i) => {
  const status = f.passes ? '✅ PASS' : '❌ FAIL';
  console.log(`${i + 1}. [${status}] ${f.description}`);
});

console.log('\n=== Summary ===');
const passed = data.filter((f) => f.passes).length;
const total = data.length;
console.log(`Passed: ${passed}/${total} (${((passed / total) * 100).toFixed(1)}%)`);
