const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

console.log('\n=== Next Features (16-25) ===\n');

for (let i = 15; i < 25 && i < data.length; i++) {
  const feature = data[i];
  const status = feature.passes ? '✅ PASS' : '❌ FAIL';
  console.log(`${i + 1}. [${status}] ${feature.description}`);
  console.log(`   Category: ${feature.category}`);
  feature.steps.forEach((step) => {
    console.log(`   ${step}`);
  });
  console.log('');
}
