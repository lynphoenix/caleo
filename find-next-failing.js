const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log('\n=== Next Failing Features ===\n');
failing.slice(0, 10).forEach((f, i) => {
  console.log(`${i + 1}. [${f.category}] ${f.description}`);
  console.log(`   Steps: ${f.steps.length} test steps`);
  console.log('');
});

console.log(`\nTotal remaining: ${failing.length} features`);
