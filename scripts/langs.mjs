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

// `nav` holds the canonical sidebar labels for About / Portfolio / Reach out.
// The sidebar is shared chrome and MUST be identical on every page of a
// language, so localize.mjs forces these values rather than trusting the
// per-page model output (which otherwise drifts when a page is re-translated).
export const LANGS = [
  { dir: 'ch', lang: 'zh-Hans', rtl: false, endonym: 'Simplified Chinese (简体中文)',
    nav: { about: '关于', portfolio: '投资组合', reachOut: '联系' } },
  { dir: 'gr', lang: 'el',      rtl: false, endonym: 'Modern Greek (Ελληνικά)',
    nav: { about: 'Σχετικά', portfolio: 'Χαρτοφυλάκιο', reachOut: 'Επικοινωνία' } },
  { dir: 'lt', lang: 'la',      rtl: false, endonym: 'Latin (Lingua Latina)',
    nav: { about: 'De nobis', portfolio: 'Index investitionum', reachOut: 'Nos appella' } },
  { dir: 'hb', lang: 'he',      rtl: true,  endonym: 'Hebrew (עברית)',
    nav: { about: 'אודות', portfolio: 'תיק ההשקעות', reachOut: 'צרו קשר' } },
  { dir: 'tr', lang: 'tr',      rtl: false, endonym: 'Turkish (Türkçe)',
    nav: { about: 'Hakkında', portfolio: 'Portföy', reachOut: 'İletişime geçin' } },
  { dir: 'es', lang: 'es',      rtl: false, endonym: 'Spanish (Español)',
    nav: { about: 'Acerca de', portfolio: 'Portafolio', reachOut: 'Contacto' } },
  { dir: 'de', lang: 'de',      rtl: false, endonym: 'German (Deutsch)',
    nav: { about: 'Über uns', portfolio: 'Portfolio', reachOut: 'Kontakt' } },
  { dir: 'ar', lang: 'ar',      rtl: true,  endonym: 'Arabic (العربية)',
    nav: { about: 'من نحن', portfolio: 'المحفظة', reachOut: 'تواصل معنا' } },
];
