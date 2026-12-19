#!/usr/bin/env node
// Checks am.json shop.* keys for Cyrillic / Latin contamination.
// Exits non-zero (and lists offending keys) if any value under shop.* contains
// characters outside the Armenian + ASCII-punctuation set (digits, spaces,
// `{{...}}` interpolation, punctuation).

import fs from 'node:fs';

const file = 'src/assets/i18n/am.json';
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// Ranges:
//   U+0530..U+058F  Armenian block
//   U+FB13..U+FB17  Armenian ligatures
// We allow ASCII digits, spaces, and common punctuation (plus `{` `}` for
// ngx-translate interpolation). Anything else — notably Cyrillic (U+0400..)
// or Latin letters (A-Z a-z) — flags the key as contaminated.
const latinLetter = /[A-Za-z]/;
const cyrillic = /[Ѐ-ӿ]/;

// Strip ngx-translate interpolation (`{{foo}}`) and bracketed placeholders
// so interpolation variable names (which are always ASCII) don't trip the
// check. Also tolerate email-like / phone-like placeholders written in Latin
// inside explicit [[...]] markers — but we don't use those here.
function stripInterpolations(s) {
  return s.replace(/\{\{[^}]*\}\}/g, '').replace(/\{[^}]*\}/g, '');
}

// Known safe Latin tokens that Armenian copy can legitimately contain
// (format placeholders explained in text, country prefixes, etc.).
const SAFE_LATIN = /(?:you@example\.com|@example\.com|AMD|hy|en|ru|XXXXXXXX)/g;

function walk(obj, pathArr = []) {
  const issues = [];
  if (typeof obj === 'string') {
    const stripped = stripInterpolations(obj).replace(SAFE_LATIN, '');
    if (latinLetter.test(stripped) || cyrillic.test(stripped)) {
      issues.push({ key: pathArr.join('.'), value: obj });
    }
  } else if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      issues.push(...walk(v, [...pathArr, k]));
    }
  }
  return issues;
}

const shop = data.shop;
if (!shop) {
  console.log('No `shop` object found in am.json — nothing to check.');
  process.exit(0);
}

const issues = walk(shop, ['shop']);

if (!issues.length) {
  console.log('OK — no Cyrillic/Latin contamination in am.json shop.* keys.');
  process.exit(0);
}

console.log(`Found ${issues.length} contaminated key(s) in am.json shop.*:`);
for (const { key, value } of issues) {
  console.log(`  ${key}: ${JSON.stringify(value)}`);
}
process.exit(1);
