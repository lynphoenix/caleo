const fs = require('fs');
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const failing = features.filter((f) => !f.passes);

console.log(`Total failing: ${failing.length}\n`);

// Group by category
const byCategory = {};
failing.forEach((f) => {
  if (!byCategory[f.category]) byCategory[f.category] = [];
  byCategory[f.category].push(f);
});

Object.keys(byCategory).forEach((cat) => {
  console.log(`\n${cat.toUpperCase()} (${byCategory[cat].length}):`);
  byCategory[cat].forEach((f, i) => {
    console.log(`\n${i + 1}. ${f.description}`);
    console.log(`   Steps: ${f.steps.join(' / ')}`);
  });
});
