const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json'));
const failing = features.filter((f) => !f.passes);

console.log(
  `📊 Progress: ${features.length - failing.length}/${features.length} (${(((features.length - failing.length) / features.length) * 100).toFixed(1)}%)`
);
console.log(`\n❌ Remaining features: ${failing.length}\n`);

console.log('First 10 failing features:\n');
failing.slice(0, 10).forEach((f, i) => {
  console.log(`${i + 1}. [${f.category}] ${f.description}`);
  console.log(`   Steps: ${f.steps.length}`);
  if (f.steps.length > 0) {
    console.log(`   First step: ${f.steps[0].substring(0, 60)}...`);
  }
  console.log('');
});
