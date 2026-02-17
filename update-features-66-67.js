const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 66 and 67 (indices 65 and 66)
featureList[65].passes = true;
featureList[66].passes = true;

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log('✅ Updated features 66-67 to passing');
console.log('✅ Feature 66: Database transaction rollback on error');
console.log('✅ Feature 67: Database transaction commit on success');

// Count progress
const passing = featureList.filter((f) => f.passes).length;
const total = featureList.length;
const percent = ((passing / total) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passing}/${total} (${percent}%)`);
