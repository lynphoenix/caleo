const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Feature 31: Monorepo npm workspace structure
const f31 = features.find(
  (f) => f.description === 'Monorepo npm workspace structure configured correctly'
);
if (f31) {
  f31.passes = true;
  console.log('✅ Updated Feature 31: Monorepo npm workspace structure');
}

// Feature 32: Cross-package imports
const f32 = features.find((f) => f.description === 'Cross-package imports work in monorepo');
if (f32) {
  f32.passes = true;
  console.log('✅ Updated Feature 32: Cross-package imports');
}

// Feature 36: Environment variable validation
const f36 = features.find(
  (f) => f.description === 'Environment variable validation on backend startup'
);
if (f36) {
  f36.passes = true;
  console.log('✅ Updated Feature 36: Environment variable validation');
}

// Feature 37: ESLint configured
const f37 = features.find((f) => f.description === 'ESLint configured for all packages');
if (f37) {
  f37.passes = true;
  console.log('✅ Updated Feature 37: ESLint configured');
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

const passing = features.filter((f) => f.passes).length;
const total = features.length;
console.log(
  `\n📊 Progress: ${passing}/${total} features (${((passing / total) * 100).toFixed(1)}%)`
);
