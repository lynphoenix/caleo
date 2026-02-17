const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 52-57 to passes: true
for (let i = 51; i <= 56; i++) {
  featureList[i].passes = true;
}

fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));

console.log('✅ Updated features 52-57 to passes: true');

// Count total passing tests
const passingCount = featureList.filter((f) => f.passes).length;
const totalCount = featureList.length;

console.log(
  `\n📊 Progress: ${passingCount}/${totalCount} features passing (${((passingCount / totalCount) * 100).toFixed(1)}%)`
);
