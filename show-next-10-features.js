const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = featureList.filter((f) => !f.passes);

console.log(`\n📊 Total Features: ${featureList.length}`);
console.log(`✅ Passing: ${featureList.filter((f) => f.passes).length}`);
console.log(`❌ Failing: ${failing.length}\n`);

console.log('Next 10 failing features:\n');
failing.slice(0, 10).forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
  console.log(`   Category: ${f.category}`);
  console.log(`   Steps: ${f.steps.length} steps\n`);
});
