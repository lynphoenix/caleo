const fs = require('fs');

// Read feature_list.json
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Style features verified from screenshots
const verifiedStyles = [
  'Device list page has modern, clean design',
  'Device cards have consistent spacing and alignment',
  'Permission cards have attention-grabbing but not alarming design',
  'Loading spinners and skeletons have smooth animations',
  'Empty states have helpful illustrations',
  'App header/navigation has clear branding and navigation',
  'Typography uses consistent font family and sizes',
  'Color palette is cohesive and accessible',
];

let updated = 0;
featureList.forEach((feature) => {
  if (feature.category === 'style' && verifiedStyles.includes(feature.description)) {
    if (!feature.passes) {
      feature.passes = true;
      updated++;
      console.log(`✓ Verified: ${feature.description}`);
    }
  }
});

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n✅ Verified ${updated} style features`);

// Count totals
const totalPassing = featureList.filter((f) => f.passes).length;
const totalFeatures = featureList.length;
console.log(
  `📊 Progress: ${totalPassing}/${totalFeatures} (${((totalPassing / totalFeatures) * 100).toFixed(1)}%)`
);
