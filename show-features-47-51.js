const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find features 47-51
for (let i = 0; i < features.length; i++) {
  const featureNum = i + 1;
  if (featureNum >= 47 && featureNum <= 51) {
    console.log(`\n=== Feature ${featureNum}: ${features[i].description} ===`);
    console.log(`Category: ${features[i].category}`);
    console.log('Steps:');
    features[i].steps.forEach((step, idx) => {
      console.log(`  ${idx + 1}. ${step}`);
    });
  }
}
