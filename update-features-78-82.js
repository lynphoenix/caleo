const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Features to update (78-82)
const featuresToUpdate = [
  'Frontend device detail page shows session list',
  'Frontend session list updates in real-time when new session created',
  'Frontend session card shows session title',
  'Frontend session card shows working directory',
  'Frontend session card shows status badge',
];

let updated = 0;

// Update features
featureList.forEach((feature) => {
  if (featuresToUpdate.includes(feature.description)) {
    feature.passes = true;
    updated++;
    console.log(`✅ Updated: ${feature.description}`);
  }
});

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log(`\n✅ Updated ${updated} features to passing`);

// Count totals
const total = featureList.length;
const passing = featureList.filter((f) => f.passes).length;
const failing = total - passing;

console.log(`\n📊 Feature Status:`);
console.log(`   Total: ${total}`);
console.log(`   Passing: ${passing} (${((passing / total) * 100).toFixed(1)}%)`);
console.log(`   Failing: ${failing}`);
