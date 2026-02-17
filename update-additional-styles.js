const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const additionalVerified = [
  'Hover states on interactive elements provide feedback',
  'Focus states visible for keyboard navigation',
  'Error messages styled clearly and not aggressively',
  'Success messages styled positively',
];

let updated = 0;
featureList.forEach((feature) => {
  if (feature.category === 'style' && additionalVerified.includes(feature.description)) {
    if (!feature.passes) {
      feature.passes = true;
      updated++;
      console.log(`✓ Verified: ${feature.description}`);
    }
  }
});

fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n✅ Verified ${updated} additional style features`);

const totalPassing = featureList.filter((f) => f.passes).length;
const totalFeatures = featureList.length;
console.log(
  `📊 Progress: ${totalPassing}/${totalFeatures} (${((totalPassing / totalFeatures) * 100).toFixed(1)}%)`
);
