const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log(`Total failing: ${failing.length}\n`);
console.log('Next 5 failing features:\n');

failing.slice(0, 5).forEach((f, i) => {
  console.log(`${i + 1}. [${f.category}] ${f.description}`);
  console.log(`   Steps: ${f.steps.slice(0, 3).join(' / ')}`);
  console.log();
});
