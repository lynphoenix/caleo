const fs = require('fs');

// Read feature list
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Update Feature 8
features[7].passes = true;

// Update Feature 64
features[63].passes = true;

// Update Feature 65
features[64].passes = true;

// Write back
fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

console.log('✅ Updated feature_list.json:');
console.log('  - Feature 8: Redis cache connection and health check → PASSING');
console.log('  - Feature 64: Redis cache stores and retrieves session data → PASSING');
console.log('  - Feature 65: Redis cache expiration removes stale data → PASSING');

// Count progress
const passing = features.filter((f) => f.passes).length;
const total = features.length;
const percentage = ((passing / total) * 100).toFixed(1);

console.log(`\n📊 Progress: ${passing}/${total} (${percentage}%)`);
