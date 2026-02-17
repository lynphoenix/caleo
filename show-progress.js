const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
const passing = data.filter((f) => f.passes).length;
const total = data.length;
console.log(`${passing}/${total} features passing (${((passing / total) * 100).toFixed(1)}%)`);
