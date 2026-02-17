const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log('\n=== Remaining Features by Category ===\n');

const byCategory = {};
failing.forEach((f) => {
  if (!byCategory[f.category]) {
    byCategory[f.category] = [];
  }
  byCategory[f.category].push(f);
});

Object.keys(byCategory)
  .sort()
  .forEach((cat) => {
    console.log(`\n${cat.toUpperCase()} (${byCategory[cat].length} features):`);
    byCategory[cat].forEach((f, i) => {
      console.log(`  ${i + 1}. ${f.description}`);
    });
  });

console.log(`\n\nTotal remaining: ${failing.length} features`);

// Show features that might be verifiable without server restart
console.log('\n\n=== Features That Might Be Verifiable ===\n');
const verifiable = failing.filter(
  (f) =>
    f.description.includes('E2E') ||
    f.description.includes('style') ||
    f.description.includes('visual') ||
    f.description.includes('UI') ||
    f.description.includes('layout') ||
    f.description.includes('responsive')
);

verifiable.slice(0, 10).forEach((f, i) => {
  console.log(`${i + 1}. [${f.category}] ${f.description}`);
});
