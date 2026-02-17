const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update features 58-61 to passes: true
for (let i = 0; i < features.length; i++) {
  const desc = features[i].description;

  if (desc === 'JWT token generation for authenticated users') {
    features[i].passes = true;
    console.log(`Updated feature ${i + 1}: ${desc}`);
  } else if (desc === 'JWT token validation accepts valid tokens') {
    features[i].passes = true;
    console.log(`Updated feature ${i + 1}: ${desc}`);
  } else if (desc === 'JWT token validation rejects expired tokens') {
    features[i].passes = true;
    console.log(`Updated feature ${i + 1}: ${desc}`);
  } else if (desc === 'JWT token validation rejects malformed tokens') {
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
