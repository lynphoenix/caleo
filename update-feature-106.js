const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf-8'));

// Find feature 106 (it's at index 105 since array is 0-indexed)
const featureIndex = featureList.findIndex(
  (f) => f.description === 'Frontend empty state when device has no sessions'
);

if (featureIndex === -1) {
  console.error('Feature 106 not found');
  process.exit(1);
}

// Update passes to true
featureList[featureIndex].passes = true;

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`✅ Updated feature #${featureIndex + 1}: marked as passing`);
console.log(`Total passing: ${featureList.filter((f) => f.passes).length}/${featureList.length}`);
