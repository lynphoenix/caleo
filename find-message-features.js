const fs = require('fs');

const data = JSON.parse(fs.readFileSync('./feature_list.json', 'utf8'));

console.log('🔍 Message Streaming Features:\n');

data.forEach((feature, index) => {
  const desc = feature.description.toLowerCase();
  if (desc.includes('message') && desc.includes('stream')) {
    console.log(`${index + 1}. [${feature.passes ? '✅' : '❌'}] ${feature.description}`);
    console.log(`   Category: ${feature.category}`);
    console.log('');
  }
});

console.log('\n🔍 E2E Message Test Features:\n');

data.forEach((feature, index) => {
  const desc = feature.description.toLowerCase();
  if (desc.includes('e2e') && desc.includes('message')) {
    console.log(`${index + 1}. [${feature.passes ? '✅' : '❌'}] ${feature.description}`);
    console.log(`   Category: ${feature.category}`);
    console.log('');
  }
});
