const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find the code block syntax highlighting feature
const featureIndex = data.findIndex(
  (f) => f.description === 'Code blocks in messages have syntax highlighting and copy button'
);

if (featureIndex !== -1) {
  console.log('Found feature:', data[featureIndex].description);
  console.log('Current status:', data[featureIndex].passes);

  // Update to passing
  data[featureIndex].passes = true;

  // Write back to file
  fs.writeFileSync('feature_list.json', JSON.stringify(data, null, 2));

  console.log('✅ Updated status to: true');
  console.log('\nFeature details:');
  console.log('- Category:', data[featureIndex].category);
  console.log('- Steps:', data[featureIndex].steps.length);
} else {
  console.log('❌ Feature not found!');
}

// Count passing features
const passing = data.filter((f) => f.passes).length;
const total = data.length;
console.log(
  `\n📊 Progress: ${passing}/${total} features passing (${((passing / total) * 100).toFixed(1)}%)`
);
