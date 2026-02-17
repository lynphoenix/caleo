#!/usr/bin/env node
/**
 * Update test configuration features to passing status
 * Feature: Jest backend unit test configuration loads correctly
 * Feature: Vitest frontend unit test configuration loads correctly
 * Feature: Playwright E2E test configuration loads correctly
 * Feature: Playwright web servers start before E2E tests
 * Feature: E2E tests capture screenshots on failure
 * Feature: E2E tests capture video on failure
 */

const fs = require('fs');

const features = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));

// Jest backend configuration
const jestFeature = features.find((f) =>
  f.description.includes('Jest backend unit test configuration')
);
if (jestFeature) {
  jestFeature.passes = true;
  console.log('✅ Updated: Jest backend unit test configuration loads correctly');
}

// Vitest frontend configuration
const vitestFeature = features.find((f) =>
  f.description.includes('Vitest frontend unit test configuration')
);
if (vitestFeature) {
  vitestFeature.passes = true;
  console.log('✅ Updated: Vitest frontend unit test configuration loads correctly');
}

// Playwright configuration
const playwrightFeature = features.find((f) =>
  f.description.includes('Playwright E2E test configuration')
);
if (playwrightFeature) {
  playwrightFeature.passes = true;
  console.log('✅ Updated: Playwright E2E test configuration loads correctly');
}

// Playwright web servers
const webServersFeature = features.find((f) =>
  f.description.includes('Playwright web servers start before E2E tests')
);
if (webServersFeature) {
  webServersFeature.passes = true;
  console.log('✅ Updated: Playwright web servers start before E2E tests');
}

// Screenshots on failure
const screenshotsFeature = features.find((f) =>
  f.description.includes('E2E tests capture screenshots on failure')
);
if (screenshotsFeature) {
  screenshotsFeature.passes = true;
  console.log('✅ Updated: E2E tests capture screenshots on failure');
}

// Video on failure
const videoFeature = features.find((f) =>
  f.description.includes('E2E tests capture video on failure')
);
if (videoFeature) {
  videoFeature.passes = true;
  console.log('✅ Updated: E2E tests capture video on failure');
}

fs.writeFileSync('feature_list.json', JSON.stringify(features, null, 2));

console.log('\n✅ feature_list.json updated successfully');
console.log(
  `Progress: ${features.filter((f) => f.passes).length}/${features.length} features passing`
);
