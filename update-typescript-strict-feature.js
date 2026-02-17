const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update the TypeScript strict mode feature
const feature = featureList.find(
  (f) => f.description === 'TypeScript strict mode enabled across all packages'
);

if (feature && !feature.passes) {
  feature.passes = true;
  fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
  console.log('✅ Updated feature: TypeScript strict mode enabled across all packages');

  // Count progress
  const passing = featureList.filter((f) => f.passes).length;
  const total = featureList.length;
  console.log(`\n📊 Progress: ${passing}/${total} (${((passing / total) * 100).toFixed(1)}%)`);
} else if (!feature) {
  console.log('❌ Feature not found');
} else {
  console.log('⚠️  Feature already marked as passing');
}
