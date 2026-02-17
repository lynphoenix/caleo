#!/usr/bin/env node

const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf-8'));

const passingFunctional = data.filter((f) => f.passes && f.category === 'functional').slice(0, 5);

console.log('First 5 passing functional features:\n');
passingFunctional.forEach((f, i) => {
  console.log(`${i + 1}. ${f.description}`);
  console.log(`   Steps: ${f.steps.length} steps`);
  console.log();
});
