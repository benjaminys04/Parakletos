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

// The third page is the Doré rose; its file name is a bare em dash's ASCII
// stand-in so the clean URL is /- (and /<dir>/- in every language).
export const SOURCE_PAGES = ['index.html', 'portfolio.html', '-.html'];

// `nav` holds the canonical sidebar labels for About / Portfolio / — (the
// third page is a bare em dash in every language, by design), and `labels`
// the sidebar's accessibility names (the nav landmark, the wordmark link,
// the star link, the star image). The sidebar is shared chrome and MUST be
// identical on every page of a language, so localize.mjs forces all of
// these rather than trusting the per-page model output (which otherwise
// drifts when a page is re-translated).
export const LANGS = [
  { dir: 'ch', lang: 'zh-Hans', rtl: false, endonym: 'Simplified Chinese (简体中文)',
    nav: { about: '关于', portfolio: '投资组合', rose: '—' } ,
    labels: { main: '主导航', home: 'Parakletos，首页', star: 'Benjamin Shi，个人网站', mark: 'Parakletos 标志' } },
  { dir: 'gr', lang: 'el',      rtl: false, endonym: 'Modern Greek (Ελληνικά)',
    nav: { about: 'Σχετικά', portfolio: 'Χαρτοφυλάκιο', rose: '—' } ,
    labels: { main: 'Κύρια πλοήγηση', home: 'Parakletos, αρχική', star: 'Benjamin Shi, προσωπικός ιστότοπος', mark: 'Σήμα Parakletos' } },
  { dir: 'lt', lang: 'la',      rtl: false, endonym: 'Latin (Lingua Latina)',
    nav: { about: 'De nobis', portfolio: 'Index investitionum', rose: '—' } ,
    labels: { main: 'Navigatio principalis', home: 'Parakletos, domus', star: 'Benjamin Shi, situs personalis', mark: 'Signum Parakletos' } },
  { dir: 'hb', lang: 'he',      rtl: true,  endonym: 'Hebrew (עברית)',
    nav: { about: 'אודות', portfolio: 'תיק ההשקעות', rose: '—' } ,
    labels: { main: 'ניווט ראשי', home: 'Parakletos, דף הבית', star: 'Benjamin Shi, אתר אישי', mark: 'סמל Parakletos' } },
  { dir: 'tr', lang: 'tr',      rtl: false, endonym: 'Turkish (Türkçe)',
    nav: { about: 'Hakkında', portfolio: 'Portföy', rose: '—' } ,
    labels: { main: 'Ana gezinme', home: 'Parakletos, ana sayfa', star: 'Benjamin Shi, kişisel web sitesi', mark: 'Parakletos işareti' } },
  { dir: 'es', lang: 'es',      rtl: false, endonym: 'Spanish (Español)',
    nav: { about: 'Acerca de', portfolio: 'Portafolio', rose: '—' } ,
    labels: { main: 'Navegación principal', home: 'Parakletos, inicio', star: 'Benjamin Shi, sitio personal', mark: 'Marca de Parakletos' } },
  { dir: 'de', lang: 'de',      rtl: false, endonym: 'German (Deutsch)',
    nav: { about: 'Über uns', portfolio: 'Portfolio', rose: '—' } ,
    labels: { main: 'Hauptnavigation', home: 'Parakletos, Startseite', star: 'Benjamin Shi, persönliche Website', mark: 'Parakletos-Zeichen' } },
  { dir: 'ar', lang: 'ar',      rtl: true,  endonym: 'Arabic (العربية)',
    nav: { about: 'من نحن', portfolio: 'المحفظة', rose: '—' } ,
    labels: { main: 'التنقل الرئيسي', home: 'Parakletos، الصفحة الرئيسية', star: 'Benjamin Shi، الموقع الشخصي', mark: 'شعار Parakletos' } },
];
