const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

const codeFailing = data.filter(
  (f) =>
    !f.passes &&
    (f.description.toLowerCase().includes('code') || f.description.toLowerCase().includes('syntax'))
);

console.log('Code-related failing features:\n');
codeFailing.forEach((f, i) => {
  console.log(`${i + 1}. [${f.category}] ${f.description}`);
  console.log(`   Steps: ${f.steps[0]}`);
  console.log();
});
