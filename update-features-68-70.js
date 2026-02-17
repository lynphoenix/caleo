const fs = require('fs');

console.log('Updating features 68-70 in feature_list.json...\n');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Feature 68: Frontend Vite dev server starts on port 8085
if (data[67].description === 'Frontend Vite dev server starts on port 8085') {
  data[67].passes = true;
  console.log('✅ Feature 68: Frontend Vite dev server starts on port 8085');
} else {
  console.error('❌ Feature 68 not found at expected index');
}

// Feature 69: Frontend connects to backend API successfully
if (data[68].description === 'Frontend connects to backend API successfully') {
  data[68].passes = true;
  console.log('✅ Feature 69: Frontend connects to backend API successfully');
} else {
  console.error('❌ Feature 69 not found at expected index');
}

// Feature 70: Frontend Socket.io client connects to backend
if (data[69].description === 'Frontend Socket.io client connects to backend') {
  data[69].passes = true;
  console.log('✅ Feature 70: Frontend Socket.io client connects to backend');
} else {
  console.error('❌ Feature 70 not found at expected index');
}

fs.writeFileSync('feature_list.json', JSON.stringify(data, null, 2));

console.log('\n✅ feature_list.json updated successfully');

// Count progress
const passing = data.filter((f) => f.passes).length;
const total = data.length;
console.log(
  `\n📊 Progress: ${passing}/${total} features passing (${((passing / total) * 100).toFixed(1)}%)`
);
