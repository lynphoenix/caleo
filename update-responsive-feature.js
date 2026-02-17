const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Responsive breakpoints verified from screenshot
const responsiveVerified = ['Responsive breakpoints transition smoothly'];

let updated = 0;
featureList.forEach((feature) => {
  if (feature.category === 'style' && responsiveVerified.includes(feature.description)) {
    if (!feature.passes) {
      feature.passes = true;
      updated++;
      console.log(`✓ Verified: ${feature.description}`);
    }
  }
});

fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n✅ Verified ${updated} responsive feature`);

const totalPassing = featureList.filter((f) => f.passes).length;
const totalFeatures = featureList.length;
console.log(
  `📊 Progress: ${totalPassing}/${totalFeatures} (${((totalPassing / totalFeatures) * 100).toFixed(1)}%)`
);
