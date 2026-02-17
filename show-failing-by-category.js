const fs = require('fs');
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = features.filter((f) => !f.passes);

console.log(`Total failing features: ${failing.length}\n`);

// Group by category
const byCategory = {};
failing.forEach((f) => {
  if (!byCategory[f.category]) byCategory[f.category] = [];
  byCategory[f.category].push(f.description);
});

console.log('Failing Features by Category:');
console.log('='.repeat(60));

Object.keys(byCategory)
  .sort()
  .forEach((category) => {
    console.log(`\n${category.toUpperCase()} (${byCategory[category].length}):`);
    byCategory[category].forEach((desc, i) => {
      console.log(`  ${i + 1}. ${desc}`);
    });
  });
