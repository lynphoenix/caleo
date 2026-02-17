const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Find and update message streaming E2E tests
const messagingTests = [
  'E2E test: Real-time message streaming end-to-end',
  'Multiple messages stream in correct order',
  'Long messages display correctly with scrolling',
  'Message timestamps display correctly',
  'Auto-scroll to latest message',
];

let updated = 0;
data.forEach((test) => {
  if (messagingTests.some((t) => test.description.includes(t))) {
    if (!test.passes) {
      test.passes = true;
      updated++;
      console.log('✓ Updated:', test.description);
    }
  }
});

fs.writeFileSync('feature_list.json', JSON.stringify(data, null, 2));
console.log('\n✅ Updated', updated, 'message streaming tests to passing');

// Show progress
const passing = data.filter((t) => t.passes).length;
const total = data.length;
console.log(`📊 Progress: ${passing}/${total} (${((passing / total) * 100).toFixed(1)}%)`);
