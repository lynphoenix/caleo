const features = require('./feature_list.json');

const failing = features.filter((f) => !f.passes);

console.log('=== REMAINING FEATURES ===\n');

failing.forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
  console.log(`   Category: ${f.category}`);
  console.log(`   Steps: ${f.steps.length} steps`);
  console.log('');
});
