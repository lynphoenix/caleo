const fs = require('fs');
const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

console.log('CLI Features Status:\n');
features.slice(112, 125).forEach((feat, i) => {
  const status = feat.passes ? '✅' : '❌';
  console.log(`${status} ${i + 113}. ${feat.description}`);
  if (!feat.passes) {
    console.log(`   Steps: ${feat.steps.length} steps`);
  }
});
