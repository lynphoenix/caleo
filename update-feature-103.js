const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find feature 103
const index = features.findIndex(
  (f) => f.description === 'Frontend error handling for failed API requests'
);

console.log('Feature 103 found at index:', index);

if (index !== -1) {
  features[index].passes = true;
  fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));
  console.log('✅ Feature 103 marked as passing');
} else {
  console.log('❌ Feature not found');
  process.exit(1);
}
