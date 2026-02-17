const features = require('./feature_list.json');

const failing = features.filter((f) => !f.passes);
const passing = features.filter((f) => f.passes);

console.log('Total features:', features.length);
console.log('Passing:', passing.length);
console.log('Failing:', failing.length);
console.log('\nFailing features:');
failing.forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
  console.log(`   Category: ${f.category}`);
  console.log(`   Steps: ${f.steps.length} steps`);
});
