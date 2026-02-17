const fs = require('fs');

console.log('Updating features 71-72 in feature_list.json...\n');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Feature 71: Frontend device list displays registered devices
if (data[70].description === 'Frontend device list displays registered devices') {
  data[70].passes = true;
  console.log('✅ Feature 71: Frontend device list displays registered devices');
} else {
  console.error('❌ Feature 71 not found at expected index');
  console.error('   Found:', data[70].description);
}

// Feature 72: Frontend device list updates in real-time when new device registers
if (
  data[71].description === 'Frontend device list updates in real-time when new device registers'
) {
  data[71].passes = true;
  console.log('✅ Feature 72: Frontend device list updates in real-time when new device registers');
} else {
  console.error('❌ Feature 72 not found at expected index');
  console.error('   Found:', data[71].description);
}

fs.writeFileSync('feature_list.json', JSON.stringify(data, null, 2));

console.log('\n✅ feature_list.json updated successfully');

// Count progress
const passing = data.filter((f) => f.passes).length;
const total = data.length;
console.log(
  `\n📊 Progress: ${passing}/${total} features passing (${((passing / total) * 100).toFixed(1)}%)`
);
