const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const e2eTests = data.filter(
  (f) => f.category === 'functional' && f.description.includes('E2E test')
);

console.log('=== E2E Test Features ===\n');

e2eTests.forEach((feature, i) => {
  console.log(`${i + 1}. ${feature.description}`);
  console.log(`   Status: ${feature.passes ? '✅ PASSING' : '❌ FAILING'}`);
  console.log('   Steps:');
  feature.steps.forEach((step, j) => {
    console.log(`   ${step}`);
  });
  console.log();
});

console.log(`Total E2E tests: ${e2eTests.length}`);
console.log(`Passing: ${e2eTests.filter((f) => f.passes).length}`);
console.log(`Failing: ${e2eTests.filter((f) => !f.passes).length}`);
