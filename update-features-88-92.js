const fs = require('fs');

// Read feature list
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Features 88-92 to mark as passing
const featuresToUpdate = [88, 89, 90, 91, 92];

let updated = 0;
featuresToUpdate.forEach((index) => {
  const actualIndex = index - 1; // 0-indexed
  if (features[actualIndex] && !features[actualIndex].passes) {
    features[actualIndex].passes = true;
    updated++;
    console.log(`✅ Updated Feature ${index}: ${features[actualIndex].description}`);
  }
});

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

console.log(`\n✅ Updated ${updated} features in feature_list.json`);

// Count progress
const passing = features.filter((f) => f.passes).length;
const total = features.length;
const percentage = ((passing / total) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passing}/${total} features passing (${percentage}%)`);
