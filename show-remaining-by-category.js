const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = featureList.filter((f) => !f.passes);

console.log(`\n📊 Total Features: ${featureList.length}`);
console.log(`✅ Passing: ${featureList.filter((f) => f.passes).length}`);
console.log(`❌ Failing: ${failing.length}\n`);

console.log('All remaining failing features by category:\n');

// Group by category
const byCategory = {};
failing.forEach((f) => {
  if (!byCategory[f.category]) {
    byCategory[f.category] = [];
  }
  byCategory[f.category].push(f.description);
});

Object.keys(byCategory)
  .sort()
  .forEach((category) => {
    console.log(`\n${category.toUpperCase()} (${byCategory[category].length} features):`);
    byCategory[category].forEach((desc, i) => {
      console.log(`  ${i + 1}. ${desc}`);
    });
  });
