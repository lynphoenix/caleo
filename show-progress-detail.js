const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const passing = featureList.filter((f) => f.passes);
const failing = featureList.filter((f) => !f.passes);

console.log(`\n📊 Progress Summary:`);
console.log(`Total: ${featureList.length} features`);
console.log(
  `Passing: ${passing.length} (${((passing.length / featureList.length) * 100).toFixed(1)}%)`
);
console.log(`Failing: ${failing.length}\n`);

console.log('Last 5 completed features:\n');
passing.slice(-5).forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
});

console.log('\n\nNext 5 failing features:\n');
failing.slice(0, 5).forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
  console.log(`   Category: ${f.category}`);
  f.steps.forEach((step, j) => {
    console.log(`   ${step}`);
  });
  console.log();
});
