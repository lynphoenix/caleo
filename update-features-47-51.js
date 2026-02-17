const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 47-51 to passes: true
for (let i = 46; i < 51 && i < features.length; i++) {
  features[i].passes = true;
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));
console.log('✅ Updated Features 47-51 to passes: true');

// Count passing tests
const passing = features.filter((f) => f.passes).length;
console.log(
  `\n📊 Progress: ${passing}/${features.length} features passing (${((passing / features.length) * 100).toFixed(1)}%)`
);
