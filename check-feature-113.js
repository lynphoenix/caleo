const fs = require('fs');
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const feature113 = features[112]; // 0-indexed
console.log('Feature 113:');
console.log('Description:', feature113.description);
console.log('Category:', feature113.category);
console.log('Steps:');
feature113.steps.forEach((step, i) => {
  console.log(`  ${i + 1}. ${step}`);
});
