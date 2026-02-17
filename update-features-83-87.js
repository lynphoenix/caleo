const fs = require('fs');

// Read the feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Features to mark as passing (array indices 82-86, which are "features 83-87" in 1-based counting)
const indicesToUpdate = [82, 83, 84, 85, 86];

let updated = 0;

indicesToUpdate.forEach((index) => {
  const feature = featureList[index];
  if (feature && !feature.passes) {
    feature.passes = true;
    updated++;
    console.log(`✅ Feature ${index + 1}: ${feature.description}`);
  } else if (feature && feature.passes) {
    console.log(`⏭️  Feature ${index + 1} already passing: ${feature.description}`);
  } else {
    console.log(`❌ Feature ${index + 1} not found`);
  }
});

// Write back to file
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n📝 Updated ${updated} features in feature_list.json`);

// Count total progress
const totalFeatures = featureList.length;
const passingFeatures = featureList.filter((f) => f.passes).length;
const percentage = ((passingFeatures / totalFeatures) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passingFeatures}/${totalFeatures} (${percentage}%)`);
