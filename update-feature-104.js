const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update feature 104
const feature104Index = featureList.findIndex(
  (f) => f.description === 'Frontend loading states during API requests'
);

if (feature104Index !== -1) {
  featureList[feature104Index].passes = true;
  console.log('✅ Updated Feature 104: passes = true');
} else {
  console.error('❌ Could not find Feature 104');
  process.exit(1);
}

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
console.log('✅ feature_list.json updated successfully');
