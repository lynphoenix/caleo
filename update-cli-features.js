const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Features to update
const featuresToUpdate = [
  'CLI wrapper registers device on startup',
  'CLI wrapper creates session on startup',
  'CLI wrapper streams Claude Code output to web app',
  'CLI wrapper captures user input from terminal',
];

let updated = 0;

featuresToUpdate.forEach(description => {
  const feature = featureList.find(f => f.description === description);
  if (feature && !feature.passes) {
    feature.passes = true;
    updated++;
    console.log(`✅ Updated: ${description}`);
  }
});

if (updated > 0) {
  fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
  console.log(`\n✅ Updated ${updated} features in feature_list.json`);
} else {
  console.log('\n⚠️  No features updated');
}

// Count progress
const passing = featureList.filter(f => f.passes).length;
const total = featureList.length;
console.log(`\n📊 Progress: ${passing}/${total} (${(passing/total*100).toFixed(1)}%)`);
