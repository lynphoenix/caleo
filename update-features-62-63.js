const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 62-63 to passes: true
for (let i = 0; i < features.length; i++) {
  const desc = features[i].description;

  if (desc === "API authorization prevents access to other users' devices") {
    features[i].passes = true;
    console.log(`Updated feature ${i + 1}: ${desc}`);
  } else if (desc === "API authorization prevents access to other users' sessions") {
    features[i].passes = true;
    console.log(`Updated feature ${i + 1}: ${desc}`);
  }
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

// Count stats
const total = features.length;
const passing = features.filter((f) => f.passes).length;
const remaining = total - passing;

console.log('\n✅ Updated feature_list.json');
console.log(`Total features: ${total}`);
console.log(`Passing: ${passing} (${((passing / total) * 100).toFixed(1)}%)`);
console.log(`Remaining: ${remaining}`);
