import fs from 'node:fs';
import vm from 'node:vm';

const captured = {};
const sandbox = {
  window: {
    i18n: {
      _dicts: {},
      register(lang, dict) {
        captured[lang] = dict;
        this._dicts[lang] = { ...(this._dicts[lang] || {}), ...dict };
      },
    },
  },
};

for (const file of ['js/locales/ar.js', 'js/locales/en.js']) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
}

function flatten(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj || {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, path, out);
    else out[path] = String(value);
  }
  return out;
}

function varsOf(value) {
  return [...String(value).matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
}

function resolve(obj, key) {
  return key.split('.').reduce((value, part) => value?.[part], obj);
}

function normalized(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

let failed = false;
const ar = flatten(captured.ar);
const en = flatten(captured.en);
const pluralLeaf = /\.(zero|one|two|few|many|other)$/;
const pluralCategories = ['zero', 'one', 'two', 'few', 'many', 'other'];

for (const key of new Set([...Object.keys(ar), ...Object.keys(en)])) {
  if (pluralLeaf.test(key)) continue;
  if (!(key in ar)) { console.error(`Missing in ar: ${key}`); failed = true; continue; }
  if (!(key in en)) { console.error(`Missing in en: ${key}`); failed = true; continue; }
  if (varsOf(ar[key]).join(',') !== varsOf(en[key]).join(',')) {
    console.error(`Placeholder mismatch at ${key}: ar=[${varsOf(ar[key])}] en=[${varsOf(en[key])}]`);
    failed = true;
  }
  if (/[\u27e6\u27e7]/.test(ar[key]) || /[\u27e6\u27e7]/.test(en[key])) {
    console.error(`Unresolved translation marker at ${key}`);
    failed = true;
  }
}

function collectPluralGroups(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj || {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    if (path === 'legacyText') continue;
    const categories = pluralCategories.filter(category => Object.hasOwn(value, category));
    if (categories.length >= 3 && categories.includes('other')) out[path] = value;
    else collectPluralGroups(value, path, out);
  }
  return out;
}

const arPluralGroups = collectPluralGroups(captured.ar);
const enPluralGroups = collectPluralGroups(captured.en);
for (const baseKey of new Set([...Object.keys(arPluralGroups), ...Object.keys(enPluralGroups)])) {
  const arForms = arPluralGroups[baseKey];
  const enForms = enPluralGroups[baseKey];
  if (!arForms) { console.error(`Missing Arabic plural group: ${baseKey}`); failed = true; continue; }
  if (!enForms) { console.error(`Missing English plural group: ${baseKey}`); failed = true; continue; }
  for (const category of pluralCategories) {
    if (!Object.hasOwn(arForms, category)) {
      console.error(`Missing Arabic plural form: ${baseKey}.${category}`);
      failed = true;
      continue;
    }
    if (category === 'other' && Object.hasOwn(enForms, category)
      && varsOf(arForms[category]).join(',') !== varsOf(enForms[category]).join(',')) {
      console.error(`Plural placeholder mismatch at ${baseKey}.${category}`);
      failed = true;
    }
  }
  for (const category of ['zero', 'one', 'other']) {
    if (!Object.hasOwn(enForms, category)) {
      console.error(`Missing English plural form: ${baseKey}.${category}`);
      failed = true;
    }
  }
}

const html = fs.readFileSync('index.html', 'utf8');
const translatedText = captured.en.legacyText || {};
for (const match of html.matchAll(/>([^<>]+)</g)) {
  const text = normalized(match[1]);
  if (!/[\u0600-\u06FF]/.test(text)) continue;
  if (!(text in translatedText) || /[\u0600-\u06FF]/.test(translatedText[text])) {
    console.error(`Untranslated static HTML text: ${text.slice(0, 100)}`);
    failed = true;
  }
}

for (const match of html.matchAll(/(?:placeholder|title|aria-label)="([^"]+)"/g)) {
  const value = normalized(match[1]);
  if (!/[\u0600-\u06FF]/.test(value)) continue;
  if (!(value in translatedText) || /[\u0600-\u06FF]/.test(translatedText[value])) {
    console.error(`Untranslated HTML attribute: ${value}`);
    failed = true;
  }
}

for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) {
  const key = match[1];
  if (resolve(captured.ar, key) == null) { console.error(`Missing in ar: ${key}`); failed = true; }
  if (resolve(captured.en, key) == null) { console.error(`Missing in en: ${key}`); failed = true; }
}

// Arabic strings remain in the legacy UI renderer as lookup keys; this check
// verifies their rendered static markup coverage and the dynamic message templates.
for (const key of new Set([...Object.keys(captured.ar.legacyTemplates || {}), ...Object.keys(captured.en.legacyTemplates || {})])) {
  if (!(key in (captured.ar.legacyTemplates || {})) || !(key in (captured.en.legacyTemplates || {}))) {
    console.error(`Missing locale template: ${key}`);
    failed = true;
  }
}

if (failed) throw new Error('i18n verification failed.');
console.log('i18n check passed.');
