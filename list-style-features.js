const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const styleFeatures = data.filter((f) => f.category === 'style');

console.log('\n=== All Style Features ===\n');
styleFeatures.forEach((f, i) => {
  const status = f.passes ? '✅' : '❌';
  console.log(`${status} ${i + 1}. ${f.description}`);
});

console.log(`\nTotal: ${styleFeatures.length} style features`);
console.log(`Passing: ${styleFeatures.filter((f) => f.passes).length}`);
console.log(`Failing: ${styleFeatures.filter((f) => !f.passes).length}`);
