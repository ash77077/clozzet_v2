#!/usr/bin/env node
// Rewrites specific Armenian shop keys with clean Armenian text.
// Also mirrors `shop.home.newArrivals` into en.json and ru.json if missing.
// Run from project root: `node scripts/shop-i18n-fix.mjs`

import fs from 'node:fs';
import path from 'node:path';

const files = {
  am: 'src/assets/i18n/am.json',
  en: 'src/assets/i18n/en.json',
  ru: 'src/assets/i18n/ru.json',
};

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function setDeep(obj, pathArr, value) {
  let o = obj;
  for (let i = 0; i < pathArr.length - 1; i++) {
    const k = pathArr[i];
    if (typeof o[k] !== 'object' || o[k] === null) o[k] = {};
    o = o[k];
  }
  o[pathArr[pathArr.length - 1]] = value;
}

function getDeep(obj, pathArr) {
  let o = obj;
  for (const k of pathArr) {
    if (o == null) return undefined;
    o = o[k];
  }
  return o;
}

// -------- Armenian rewrites --------
const amUpdates = [
  [['shop', 'nav', 'categories'], 'Կատեգորիաներ'],
  [['shop', 'nav', 'menu'], 'Ցանկ'],
  [['shop', 'home', 'hero', 'subtitle'], 'Ստեղծված Երևանում, հագնվում է ամեն օր'],
  [['shop', 'home', 'story', 'title'], 'Մեր արտադրամասից՝ քո պահարան'],
  [['shop', 'home', 'story', 'text'], 'Կտորը ընտրում և կարում ենք Երևանում։ Եթե չափսը կամ գույնը պահեստում չէ, կկարենք քեզ համար։'],
  [['shop', 'home', 'story', 'cta'], 'Մեր մասին'],
  [['shop', 'home', 'newArrivals'], 'Նորույթներ'],
  [['shop', 'home', 'hero', 'title'], 'Կարված է Երևանում։'],
  [['shop', 'home', 'hero', 'titleItalic'], 'Հագնվում է ամեն օր։'],
];

const am = readJson(files.am);
for (const [keyPath, value] of amUpdates) {
  setDeep(am, keyPath, value);
}
writeJson(files.am, am);
console.log('Updated', path.basename(files.am));

// -------- English additions --------
const en = readJson(files.en);
setDeep(en, ['shop', 'home', 'newArrivals'],
  getDeep(en, ['shop', 'home', 'newArrivals']) || 'New arrivals');
setDeep(en, ['shop', 'home', 'hero', 'title'],
  getDeep(en, ['shop', 'home', 'hero', 'title']) || 'Made in Yerevan.');
setDeep(en, ['shop', 'home', 'hero', 'titleItalic'],
  getDeep(en, ['shop', 'home', 'hero', 'titleItalic']) || 'Worn every day.');
writeJson(files.en, en);
console.log('Updated', path.basename(files.en));

// -------- Russian additions --------
const ru = readJson(files.ru);
setDeep(ru, ['shop', 'home', 'newArrivals'],
  getDeep(ru, ['shop', 'home', 'newArrivals']) || 'Новинки');
setDeep(ru, ['shop', 'home', 'hero', 'title'],
  getDeep(ru, ['shop', 'home', 'hero', 'title']) || 'Сделано в Ереване.');
setDeep(ru, ['shop', 'home', 'hero', 'titleItalic'],
  getDeep(ru, ['shop', 'home', 'hero', 'titleItalic']) || 'Носят каждый день.');
writeJson(files.ru, ru);
console.log('Updated', path.basename(files.ru));
