const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update the .env.example feature
const feature = featureList.find(
  (f) => f.description === 'Development .env.example files provided for all packages'
);

if (feature && !feature.passes) {
  feature.passes = true;
  fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
  console.log('✅ Updated feature: Development .env.example files provided for all packages');

  // Count progress
  const passing = featureList.filter((f) => f.passes).length;
  const total = featureList.length;
  console.log(`\n📊 Progress: ${passing}/${total} (${((passing / total) * 100).toFixed(1)}%)`);
} else if (!feature) {
  console.log('❌ Feature not found');
} else {
  console.log('⚠️  Feature already marked as passing');
}
