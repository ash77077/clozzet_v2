#!/usr/bin/env node
// Checks that every hr.* key used in HR templates/TS matches en.json and am.json
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = join(__dir, '..');

function flatKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? flatKeys(v, prefix ? `${prefix}.${k}` : k)
      : [`${prefix ? `${prefix}.${k}` : k}`]
  );
}

function readJson(p) {
  let s = readFileSync(p, 'utf8');
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  return JSON.parse(s);
}

const en = readJson(join(root, 'src/assets/i18n/en.json'));
const am = readJson(join(root, 'src/assets/i18n/am.json'));
const enKeys = new Set(flatKeys(en));
const amKeys = new Set(flatKeys(am));

// Collect keys from templates and TS files
function collectKeys(dir) {
  const keys = new Set();
  const files = readdirSync(dir, { withFileTypes: true });
  for (const f of files) {
    const p = join(dir, f.name);
    if (f.isDirectory()) collectKeys(p).forEach(k => keys.add(k));
    else if (f.name.endsWith('.html') || f.name.endsWith('.ts')) {
      const src = readFileSync(p, 'utf8');
      for (const m of src.matchAll(/'(hr\.[a-zA-Z0-9_.]+)'/g)) keys.add(m[1]);
      for (const m of src.matchAll(/"(hr\.[a-zA-Z0-9_.]+)"/g)) keys.add(m[1]);
    }
  }
  return keys;
}

const usedKeys = collectKeys(join(root, 'src/app/pages/hr'));

let failed = false;
for (const k of usedKeys) {
  // Skip dynamic prefixes like "hr.docType." (ends with a dot)
  if (k.endsWith('.')) continue;
  if (!enKeys.has(k)) { console.error(`MISSING in en.json: ${k}`); failed = true; }
  if (!amKeys.has(k)) { console.error(`MISSING in am.json: ${k}`); failed = true; }
}
if (!failed) console.log(`OK: all ${usedKeys.size} HR i18n keys present in en.json and am.json`);
process.exit(failed ? 1 : 0);
