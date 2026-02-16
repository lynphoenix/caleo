const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

console.log('Next 10 failing features:\n');
let count = 0;
for (let i = 0; i < features.length && count < 10; i++) {
  if (!features[i].passes) {
    count++;
    console.log(`${i + 1}. ${features[i].description}`);
    console.log(`   Category: ${features[i].category}`);
    console.log(`   Steps: ${features[i].steps.length}`);
    console.log('');
  }
}
