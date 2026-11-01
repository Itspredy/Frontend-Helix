/* global __dirname */
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');
const app = JSON.parse(readFileSync(resolve(root, 'app.json'), 'utf8')).expo;
const eas = JSON.parse(readFileSync(resolve(root, 'eas.json'), 'utf8'));
const issues = [];
const placeholder = value => typeof value !== 'string' || !value.trim() || /placeholder|\[.+\]/i.test(value);
for (const [key, value] of Object.entries({ name: app.name, scheme: app.scheme })) {
  if (placeholder(value)) issues.push(`app.json: expo.${key}`);
}
// This existing EAS project's actual slug is "app-name-placeholder"; its display name is Helix.
const existingProjectId = 'ca9fe09f-36d2-458c-8de8-ca9a07264fb6';
if (placeholder(app.slug) && !(app.slug === 'app-name-placeholder' && app.extra?.eas?.projectId === existingProjectId)) issues.push('app.json: expo.slug');
if (placeholder(app.ios?.bundleIdentifier) || !/^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(app.ios.bundleIdentifier)) issues.push('app.json: expo.ios.bundleIdentifier');
if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(app.extra?.eas?.projectId ?? '')) issues.push('app.json: expo.extra.eas.projectId');
if (placeholder(app.icon) || !existsSync(resolve(root, app.icon))) issues.push('app.json: expo.icon (existing final icon file)');
for (const profile of ['development', 'preview', 'production']) {
  const env = eas.build?.[profile]?.env ?? {};
  for (const name of ['EXPO_PUBLIC_API_URL', 'EXPO_PUBLIC_PRIVACY_URL', 'EXPO_PUBLIC_TERMS_URL', 'EXPO_PUBLIC_SUPPORT_URL']) {
    let valid = false;
    try { valid = !placeholder(env[name]) && new URL(env[name]).protocol === 'https:'; } catch { /* Report below. */ }
    if (!valid) issues.push(`eas.json: build.${profile}.env.${name}`);
  }
}
for (const profile of ['preview', 'production']) {
  const key = eas.build?.[profile]?.env?.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  if (placeholder(key) || key.startsWith('test_')) issues.push(`eas.json: build.${profile}.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY (iOS store key required)`);
}
if (issues.length) {
  console.error('Release configuration is incomplete:\n' + issues.map(issue => `- ${issue}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Local release configuration checks passed. Hosted pages, signing, Apple setup and device flows still require verification.');
}
