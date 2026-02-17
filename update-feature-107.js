const fs = require('fs');

// Read feature list
const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update feature 107
const feature107 = featureList.find(
  (f) => f.description === 'Frontend empty state when session has no messages'
);

if (feature107) {
  feature107.passes = true;
  console.log('✓ Updated Feature 107: passes = true');

  // Write back
  fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
  console.log('✓ feature_list.json saved');

  // Count total passing
  const passing = featureList.filter((f) => f.passes).length;
  const total = featureList.length;
  console.log(
    `\n📊 Progress: ${passing}/${total} features passing (${((passing / total) * 100).toFixed(1)}%)`
  );
} else {
  console.error('❌ Feature 107 not found');
  process.exit(1);
}
