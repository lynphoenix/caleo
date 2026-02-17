const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

console.log('Checking feature structure...\n');
console.log('Total features:', data.length);
console.log('\nFirst feature:', data[0].description);
console.log('Has id field?', 'id' in data[0]);

console.log('\nFeatures around index 82-87:');
for (let i = 82; i < 88; i++) {
  if (data[i]) {
    console.log(`Index ${i}: "${data[i].description}"`);
  }
}

console.log('\nSearching for "clicking session card"...');
const feature83 = data.find((f) => f.description.includes('clicking session card'));
if (feature83) {
  console.log('Found at index:', data.indexOf(feature83));
}
