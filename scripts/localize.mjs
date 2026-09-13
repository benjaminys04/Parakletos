// ————————————————————————————————————————————————————————
// Deterministic localization of a translated page.
//
// The translator only touches human-visible text. Everything that
// must be exact — the <html lang/dir>, asset paths, internal nav
// links, canonical/og:url — is rewritten here in plain code so it
// can never drift, regardless of what the model returns.
// ————————————————————————————————————————————————————————

import { SOURCE_PAGES } from './langs.mjs';

// Map a source filename to its clean URL path inside a language folder.
// index.html → /ch , portfolio.html → /ch/portfolio , -.html → /ch/-
export function cleanPath(dir, page) {
  if (page === 'index.html') return `/${dir}`;
  return `/${dir}/${page.replace(/\.html$/, '')}`;
}

// Clean URL of a source page at the site root — what the ENGLISH pages link
// to (no .html, so navigation never pays cleanUrls' 308 redirect).
// index.html → / , portfolio.html → /portfolio , -.html → /-
export function rootPath(page) {
  if (page === 'index.html') return '/';
  return `/${page.replace(/\.html$/, '')}`;
}

// Rewrite an already-translated full HTML document so it works from /<dir>/.
export function localize(html, langEntry, page) {
  const { dir, lang, rtl } = langEntry;
  let out = html;

  // 1) <html lang dir>
  out = out.replace(
    /<html\b(?:[^>"']|"[^"]*"|'[^']*')*>/i,
    `<html lang="${lang}"${rtl ? ' dir="rtl"' : ''}>`
  );

  // 2) Root-absolute asset paths (so /ch/* doesn't 404 on styles.css / assets / fonts).
  //    Only rewrite RELATIVE refs to styles.css or assets/… — never absolute or remote.
  out = out.replace(
    /\b(href|src)="(?!https?:|\/|#|mailto:)(styles\.css|assets\/[^"]*)"/gi,
    (_m, attr, p) => `${attr}="/${p}"`
  );

  // 3) Internal nav / brand links → clean, language-scoped, absolute.
  //    Source pages link with clean root URLs (/ , /portfolio , /-); each is
  //    rewritten to its language-scoped twin. Driven by SOURCE_PAGES so the
  //    page list lives in exactly one place.
  const linkMap = Object.fromEntries(
    SOURCE_PAGES.map((p) => [rootPath(p), cleanPath(dir, p)])
  );
  const linkAlternation = SOURCE_PAGES.map((p) =>
    rootPath(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  )
    .sort((a, b) => b.length - a.length)
    .join('|');
  out = out.replace(
    new RegExp(`\\bhref="(${linkAlternation})"`, 'gi'),
    (_m, target) => `href="${linkMap[target.toLowerCase()]}"`
  );

  // 3b) Sidebar nav labels → the canonical per-language strings, so the
  //     sidebar is byte-identical on every page (no per-page translation
  //     drift). Scoped to the <nav> block so the brand link — which shares
  //     the "/<dir>" href — is never touched. aria-current stays intact.
  if (langEntry.nav) {
    const labelFor = {
      [cleanPath(dir, 'index.html')]: langEntry.nav.about,
      [cleanPath(dir, 'portfolio.html')]: langEntry.nav.portfolio,
      [cleanPath(dir, '-.html')]: langEntry.nav.rose,
    };
    out = out.replace(
      /(<nav\b[^>]*class="nav"[^>]*>)([\s\S]*?)(<\/nav>)/i,
      (_m, open, inner, close) => {
        const fixed = inner.replace(
          /(<a\s+href="([^"]+)"[^>]*>)[\s\S]*?(<\/a>)/gi,
          (am, aOpen, href, aClose) =>
            labelFor[href] != null ? `${aOpen}${labelFor[href]}${aClose}` : am
        );
        return `${open}${fixed}${close}`;
      }
    );
  }

  // 3c) Sidebar accessibility names → the registry's per-language strings,
  //     for the same reason as 3b (one sidebar per language, never drifting).
  if (langEntry.labels) {
    const { main, home, star, mark } = langEntry.labels;
    const attr = (v) => String(v).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    out = out.replace(
      /(<nav\b[^>]*class="nav"[^>]*\baria-label=")[^"]*(")/i,
      `$1${attr(main)}$2`
    );
    out = out.replace(
      /(<a\b[^>]*class="brand-home"[^>]*\baria-label=")[^"]*(")/i,
      `$1${attr(home)}$2`
    );
    out = out.replace(
      /(<a\b[^>]*class="brand-star"[^>]*\baria-label=")[^"]*(")/i,
      `$1${attr(star)}$2`
    );
    out = out.replace(
      /(<svg\b[^>]*class="mark"[^>]*\baria-label=")[^"]*(")/i,
      `$1${attr(mark)}$2`
    );
  }

  // 4) canonical + og:url → the localized URL.
  const localUrl = `https://parakletos.vc${cleanPath(dir, page)}`;
  out = out.replace(
    /(<link\b[^>]*\brel="canonical"[^>]*\bhref=")[^"]*(")/i,
    `$1${localUrl}$2`
  );
  out = out.replace(
    /(<meta\b[^>]*\bproperty="og:url"[^>]*\bcontent=")[^"]*(")/i,
    `$1${localUrl}$2`
  );

  return out;
}
