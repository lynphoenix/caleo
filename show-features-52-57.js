const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Show features 52-57 (indices 51-56)
for (let i = 51; i <= 56; i++) {
  const feature = featureList[i];
  console.log(`\n=== Feature ${i + 1}: ${feature.description} ===`);
  console.log(`Category: ${feature.category}`);
  console.log(`Passes: ${feature.passes}`);
  console.log('Steps:');
  feature.steps.forEach((step, idx) => {
    console.log(`  ${idx + 1}. ${step}`);
  });
}
