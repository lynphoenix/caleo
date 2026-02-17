const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log('Next failing features to implement:');
console.log('====================================\n');

failing.slice(0, 10).forEach((test, idx) => {
  const originalIndex = data.indexOf(test) + 1;
  console.log(`${originalIndex}. ${test.description}`);
  console.log(`   Category: ${test.category}`);
  console.log(`   Steps: ${test.steps.length} steps`);
  console.log('');
});

console.log(`\nTotal failing: ${failing.length} features`);
console.log(`Total passing: ${data.filter((f) => f.passes).length} features`);
console.log(`Progress: ${((data.filter((f) => f.passes).length / data.length) * 100).toFixed(1)}%`);
