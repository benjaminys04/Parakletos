// ————————————————————————————————————————————————————————
// Parakletos · language registry (single source of truth)
//
// Each entry maps a URL folder (the suffix Benjamin forwards,
// e.g. /ch) to its BCP-47 lang code, writing direction, and the
// endonym used when instructing the translator. Imported by
// scripts/translate.mjs and scripts/localize.mjs.
//
// To add a language: (1) add a row here, (2) add its folder to the
// `git add` line in .github/workflows/translate.yml, and (3) if it's
// a new script (CJK / RTL / etc.), add a font + direction block in
// styles.css.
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
