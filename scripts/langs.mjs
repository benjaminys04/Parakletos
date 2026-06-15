// ————————————————————————————————————————————————————————
// Parakletos · language registry (single source of truth)
//
// Each entry maps a URL folder (the suffix Benjamin forwards,
// e.g. /ch) to its BCP-47 lang code, writing direction, and the
// endonym used when instructing the translator. Used by both the
// build-time translator (scripts/translate.mjs) and the GitHub
// Action. To add a language: add one row here — nothing else.
// ————————————————————————————————————————————————————————

export const SOURCE_PAGES = ['index.html', 'portfolio.html', 'reach-out.html'];

export const LANGS = [
  { dir: 'ch', lang: 'zh-Hans', rtl: false, endonym: 'Simplified Chinese (简体中文)' },
  { dir: 'gr', lang: 'el',      rtl: false, endonym: 'Modern Greek (Ελληνικά)' },
  { dir: 'lt', lang: 'la',      rtl: false, endonym: 'Latin (Lingua Latina)' },
  { dir: 'hb', lang: 'he',      rtl: true,  endonym: 'Hebrew (עברית)' },
  { dir: 'tr', lang: 'tr',      rtl: false, endonym: 'Turkish (Türkçe)' },
  { dir: 'es', lang: 'es',      rtl: false, endonym: 'Spanish (Español)' },
  { dir: 'de', lang: 'de',      rtl: false, endonym: 'German (Deutsch)' },
  { dir: 'ar', lang: 'ar',      rtl: true,  endonym: 'Arabic (العربية)' },
];
