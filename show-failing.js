const features = require('./feature_list.json');

const failing = features.filter((f) => !f.passes);
console.log(JSON.stringify(failing, null, 2));
