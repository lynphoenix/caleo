const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Features to update (73-77)
const featuresToUpdate = [
  'Frontend device card shows hostname',
  'Frontend device card shows platform icon',
  'Frontend device card shows online status indicator',
  'Frontend device card shows last seen timestamp',
  'Frontend clicking device card navigates to device detail',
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
