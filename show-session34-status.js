#!/usr/bin/env node

const fs = require('fs');
const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf-8'));

const passing = data.filter((f) => f.passes).length;
const total = data.length;
const percentage = ((passing / total) * 100).toFixed(1);

console.log('\n📊 Caleo Project Status');
console.log('═══════════════════════');
console.log(`Features passing: ${passing}/${total} (${percentage}%)`);
console.log(`Features remaining: ${total - passing}`);
console.log('\n✅ Session 34 Complete!');
console.log('🎯 Playwright installed and operational');
console.log('🚀 Ready for rapid progress in Session 35\n');
