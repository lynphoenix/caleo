const fs = require('fs');
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = features.filter((f) => !f.passes);
const first = failing[0];

console.log('Next Failing Feature:');
console.log('='.repeat(60));
console.log('Description:', first.description);
console.log('Category:', first.category);
console.log('\nSteps:');
first.steps.forEach((step, i) => console.log(`  ${i + 1}. ${step}`));
