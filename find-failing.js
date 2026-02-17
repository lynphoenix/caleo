const fs = require('fs');

const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const failing = data.filter((f) => !f.passes);

console.log(`Total failing: ${failing.length}\n`);
console.log('First 15 failing features:\n');

failing.slice(0, 15).forEach((f) => {
  const index = data.indexOf(f) + 1;
  console.log(`${index}. ${f.description}`);
});
