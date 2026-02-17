const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log('=== Next 10 Features to Implement ===\n');
failing.slice(0, 10).forEach((f, idx) => {
  const featureNum = data.indexOf(f) + 1;
  console.log(`${featureNum}. ${f.description}`);
  console.log(`   Category: ${f.category}`);
  f.steps.forEach((step, i) => {
    console.log(`   ${step}`);
  });
  console.log('');
});

console.log(`\nTotal remaining: ${failing.length}/173 features`);
