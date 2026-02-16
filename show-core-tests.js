const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const coreTests = data.filter((f, i) => f.passes && i < 20);

console.log('Core passing tests (first 20):');
console.log('================================\n');
coreTests.forEach((test, idx) => {
  const originalIndex = data.indexOf(test) + 1;
  console.log(`${originalIndex}. ${test.description}`);
});
