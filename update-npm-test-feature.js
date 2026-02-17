#!/usr/bin/env node
/**
 * Update npm test feature to passing status
 * Feature: npm test runs all test suites across packages
 */

const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// npm test runs all test suites
const npmTestFeature = features.find((f) =>
  f.description.includes('npm test runs all test suites across packages')
);
if (npmTestFeature) {
  npmTestFeature.passes = true;
  console.log('✅ Updated: npm test runs all test suites across packages');
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

console.log('\n✅ feature_list.json updated successfully');
console.log(
  `Progress: ${features.filter((f) => f.passes).length}/${features.length} features passing`
);
