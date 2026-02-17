// Update features 93-100 to passing status
const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const featureDescriptions = [
  'Frontend code block copy button copies code to clipboard', // 93
  'Frontend permission request card appears when permission requested', // 94
  'Frontend permission card shows permission action', // 95
  'Frontend permission card shows permission prompt', // 96
  'Frontend permission approve button approves permission', // 97
  'Frontend permission reject button rejects permission', // 98
  'Frontend permission card disappears after approval', // 99
  'Frontend permission card shows timeout countdown', // 100
];

let updatedCount = 0;

featureList.forEach((feature) => {
  if (featureDescriptions.includes(feature.description) && !feature.passes) {
    feature.passes = true;
    updatedCount++;
    console.log(`✅ Updated: ${feature.description}`);
  }
});

fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n📝 Updated ${updatedCount} features to passing status`);

// Count total passing
const passing = featureList.filter((f) => f.passes).length;
const total = featureList.length;
const percentage = ((passing / total) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passing}/${total} features (${percentage}%)`);
