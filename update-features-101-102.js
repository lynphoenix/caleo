const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 101 and 102 (indices 100 and 101)
featureList[100].passes = true;
featureList[101].passes = true;

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log('✅ Updated features 101-102 to passing');
console.log('✅ Feature 101: Frontend permission card shows timeout status');
console.log('✅ Feature 102: Frontend notification appears for new permission request');

// Count progress
const passing = featureList.filter((f) => f.passes).length;
const total = featureList.length;
const percent = ((passing / total) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passing}/${total} (${percent}%)`);
