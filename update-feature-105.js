const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update feature 105
const feature105Index = featureList.findIndex(
  (f) => f.description === 'Frontend empty state when no devices registered'
);

if (feature105Index !== -1) {
  featureList[feature105Index].passes = true;
  console.log('✅ Updated Feature 105: passes = true');
} else {
  console.error('❌ Could not find Feature 105');
  process.exit(1);
}

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
console.log('✅ feature_list.json updated successfully');

// Count totals
const passing = featureList.filter((f) => f.passes).length;
const total = featureList.length;
console.log(`\n📊 Progress: ${passing}/${total} (${((passing / total) * 100).toFixed(1)}%)`);
