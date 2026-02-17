const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find dark mode feature
const idx = features.findIndex((f) => f.description.includes('Dark mode'));

if (idx !== -1) {
  console.log(`Found dark mode feature at index ${idx}`);
  console.log(`Current status: passes = ${features[idx].passes}`);

  // Update to passing
  features[idx].passes = true;

  // Write back
  fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

  console.log('✅ Updated dark mode feature to passes: true');
  console.log(
    `\nProgress: ${features.filter((f) => f.passes).length}/${features.length} features passing`
  );
} else {
  console.log('❌ Dark mode feature not found');
}
