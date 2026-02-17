const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const feature = data.find(
  (f) => f.description === 'Code blocks in messages have syntax highlighting and copy button'
);

console.log('Feature:', feature.description);
console.log('Category:', feature.category);
console.log('Passes:', feature.passes);
console.log('\nSteps:');
feature.steps.forEach((step, i) => {
  console.log(`${i + 1}. ${step}`);
});
