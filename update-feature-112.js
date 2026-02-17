const fs = require('fs');

const featureList = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update feature 112
const feature112 = featureList.find(
  (f) => f.description === 'Frontend Zustand state updates trigger re-renders'
);

if (feature112) {
  feature112.passes = true;
  console.log('✅ Updated Feature 112: Frontend Zustand state updates trigger re-renders');
} else {
  console.error('❌ Feature 112 not found');
  process.exit(1);
}

fs.writeFileSync('feature_list.json', JSON.stringify(featureList, null, 2));
console.log('✅ feature_list.json updated successfully');
