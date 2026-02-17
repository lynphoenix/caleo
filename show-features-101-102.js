const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

[100, 101].forEach((idx) => {
  const test = data[idx];
  console.log(`\n${'='.repeat(70)}`);
  console.log(`Feature ${idx + 1}: ${test.description}`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Category: ${test.category}`);
  console.log(`Status: ${test.passes ? 'PASSING' : 'FAILING'}`);
  console.log(`\nSteps:`);
  test.steps.forEach((step, i) => {
    console.log(`  ${i + 1}. ${step}`);
  });
});
