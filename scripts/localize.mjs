// ————————————————————————————————————————————————————————
// Deterministic localization of a translated page.
//
// The translator only touches human-visible text. Everything that
// must be exact — the <html lang/dir>, asset paths, internal nav
// links, canonical/og:url — is rewritten here in plain code so it
// can never drift, regardless of what the model returns.
// ————————————————————————————————————————————————————————

// Map a source filename to its clean URL path inside a language folder.
// index.html → /ch , portfolio.html → /ch/portfolio , reach-out.html → /ch/reach-out
export function cleanPath(dir, page) {
  if (page === 'index.html') return `/${dir}`;
  return `/${dir}/${page.replace(/\.html$/, '')}`;
}

// Rewrite an already-translated full HTML document so it works from /<dir>/.
export function localize(html, langEntry, page) {
  const { dir, lang, rtl } = langEntry;
  let out = html;

  // 1) <html lang dir>
  out = out.replace(
    /<html\b[^>]*>/i,
    `<html lang="${lang}"${rtl ? ' dir="rtl"' : ''}>`
  );

  // 2) Root-absolute asset paths (so /ch/* doesn't 404 on styles.css / assets / fonts).
  //    Only rewrite RELATIVE refs to styles.css or assets/… — never absolute or remote.
  out = out.replace(
    /\b(href|src)="(?!https?:|\/|#|mailto:)(styles\.css|assets\/[^"]*)"/gi,
    (_m, attr, p) => `${attr}="/${p}"`
  );

  // 3) Internal nav / brand links → clean, language-scoped, absolute.
  const linkMap = {
    'index.html': cleanPath(dir, 'index.html'),
    'portfolio.html': cleanPath(dir, 'portfolio.html'),
    'reach-out.html': cleanPath(dir, 'reach-out.html'),
  };
  out = out.replace(
    /\bhref="(index\.html|portfolio\.html|reach-out\.html)"/gi,
    (_m, target) => `href="${linkMap[target.toLowerCase()]}"`
  );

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
