#!/usr/bin/env node
/**
 * Update features 140 and 141 to passing status
 * Feature 140: npm run dev starts all packages concurrently
 * Feature 141: npm run build builds all packages
 */

const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update Feature 140
const feature140 = features.find((f) => f.description.includes('npm run dev starts all packages'));
if (feature140) {
  feature140.passes = true;
  console.log('✅ Updated Feature 140: npm run dev starts all packages concurrently');
}

// Find and update Feature 141
const feature141 = features.find((f) =>
  f.description.includes('npm run build builds all packages')
);
if (feature141) {
  feature141.passes = true;
  console.log('✅ Updated Feature 141: npm run build builds all packages');
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

console.log('\n✅ feature_list.json updated successfully');
console.log(
  `Progress: ${features.filter((f) => f.passes).length}/${features.length} features passing`
);
