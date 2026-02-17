const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf-8'));

const failingFeatures = featureList.filter((f) => !f.passes);

if (failingFeatures.length === 0) {
  console.log('🎉 All features passing!');
  process.exit(0);
}

console.log(`📋 Next Failing Feature:\n`);
const next = failingFeatures[0];
console.log(`Feature #${featureList.indexOf(next) + 1}: ${next.description}`);
console.log(`\nCategory: ${next.category}`);
console.log(`\nTest Steps:`);
next.steps.forEach((step, i) => {
  console.log(`  ${i + 1}. ${step}`);
});
console.log(`\n Total failing features remaining: ${failingFeatures.length}/${featureList.length}`);
