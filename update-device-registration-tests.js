const fs = require('fs');

// Read feature_list.json
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update device registration E2E tests
let updated = 0;
featureList.forEach((feature) => {
  if (
    feature.description === 'E2E test: Complete device registration workflow' ||
    feature.description === 'E2E test: Multiple devices appear in correct order' ||
    feature.description === 'E2E test: Device offline status displays correctly' ||
    feature.description === 'E2E test: Device card is clickable and navigates to detail page'
  ) {
    feature.passes = true;
    updated++;
    console.log(`✓ Updated: ${feature.description}`);
  }
});

// Write back to file
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n✅ Updated ${updated} features to passing`);

// Count totals
const totalPassing = featureList.filter((f) => f.passes).length;
const totalFeatures = featureList.length;
console.log(
  `📊 Progress: ${totalPassing}/${totalFeatures} (${((totalPassing / totalFeatures) * 100).toFixed(1)}%)`
);
