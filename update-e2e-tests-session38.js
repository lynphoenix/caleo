const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Mark E2E test "Complete session creation and viewing workflow" as passing
data.forEach((test, idx) => {
  if (test.description === 'E2E test: Complete session creation and viewing workflow') {
    test.passes = true;
    console.log(`✓ Test ${idx + 1}: ${test.description}`);
  }
});

fs.writeFileSync('feature_list.json', JSON.stringify(data, null, 2));

// Show progress
const passing = data.filter((t) => t.passes).length;
const total = data.length;
const remaining = total - passing;
console.log(`\n📊 Progress: ${passing}/${total} (${((passing / total) * 100).toFixed(1)}%)`);
console.log(`📋 Remaining: ${remaining} features`);
