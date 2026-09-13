// HTML surgery for the admin portal. The English source pages are the
// single source of truth; editable elements carry data-edit="slug"
// attributes, investments live in the ul.plist rows of portfolio.html.
//
// Sanitizer philosophy: only the inline vocabulary the site already uses
// may pass (strong, em, br, span.gk, a). If a submitted fragment can't be
// normalized into balanced allowed markup, we fall back to its plain text
// — a save can lose formatting in the worst case, never corrupt the page.

const EDIT_TAGS = 'h1|h2|h3|p|span|li';

const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const escAttr = (s) => esc(s).replaceAll('"', '&quot;');

// Minimal entity decode for showing attribute/text values in form fields.
const unesc = (s) =>
  String(s)
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');

// ---------- wording blocks ----------

export function extractBlocks(html) {
  const blocks = [];
  const re = new RegExp(
    `<(${EDIT_TAGS})\\b[^>]*?\\sdata-edit="([a-z0-9-]+)"[^>]*>([\\s\\S]*?)</\\1>`,
    'g',
  );
  for (const m of html.matchAll(re)) {
    blocks.push({ id: m[2], tag: m[1], html: m[3] });
  }
  return blocks;
}

export function getTitle(html) {
  return unesc(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? '');
}

export function getMetaDescription(html) {
  return unesc(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '');
}

export function stripTags(html) {
  return String(html)
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Normalize one tag token to allowed output, or null to drop it.
function normalizeTag(tag) {
  let m;
  if ((m = /^<(strong|b)\s*>$/i.exec(tag))) return '<strong>';
  if ((m = /^<\/(strong|b)\s*>$/i.exec(tag))) return '</strong>';
  if ((m = /^<(em|i)\s*>$/i.exec(tag))) return '<em>';
  if ((m = /^<\/(em|i)\s*>$/i.exec(tag))) return '</em>';
  if (/^<br\s*\/?\s*>$/i.exec(tag)) return '<br>';
  // Chrome's execCommand can leave <span class="gk" style=""> behind a
  // bold/italic toggle; any span that carries the gk class is the Greek
  // span, and it is rebuilt clean (other attributes discarded).
  if (/^<span\b[^>]*\bclass=["']gk["'][^>]*>$/i.exec(tag)) return '<span class="gk">';
  if (/^<\/span\s*>$/i.exec(tag)) return '</span>';
  if ((m = /^<a\s+([^>]*)>$/i.exec(tag))) {
    const href = /href=["']([^"']+)["']/i.exec(m[1])?.[1];
    if (href && /^(https?:\/\/|mailto:)/i.test(href)) {
      return `<a href="${escAttr(unesc(href))}" target="_blank" rel="noopener">`;
    }
    return null;
  }
  if (/^<\/a\s*>$/i.exec(tag)) return '</a>';
  return null;
}

function isBalanced(html) {
  const stack = [];
  for (const m of html.matchAll(/<\/?([a-z]+)[^>]*>/g)) {
    const name = m[1];
    if (name === 'br') continue;
    if (m[0][1] === '/') {
      if (stack.pop() !== name) return false;
    } else {
      stack.push(name);
    }
  }
  return stack.length === 0;
}

export function sanitizeRich(input) {
  const out = [];
  for (const part of String(input).split(/(<[^>]*>)/)) {
    if (!part) continue;
    if (part.startsWith('<') && part.endsWith('>')) {
      const norm = normalizeTag(part);
      if (norm) out.push(norm);
    } else {
      // Text (browser-serialized, so entities are already encoded); escape
      // any stray angle brackets that survived tokenization.
      out.push(part.replaceAll('<', '&lt;').replaceAll('>', '&gt;'));
    }
  }
  const html = out.join('').trim();
  return isBalanced(html) ? html : esc(stripTags(input));
}

export function sanitizePlain(input) {
  return esc(stripTags(unesc(stripTags(input))));
}

// Sanitizes { slug → fragment } into the canonical markup that will be
// written, so callers can echo exactly what was saved back to the editor.
export function sanitizeEdits(edits = {}, plainSlugs = new Set()) {
  const clean = {};
  for (const [id, fragment] of Object.entries(edits)) {
    if (!/^[a-z0-9-]{1,64}$/.test(id)) throw badRequest(`Bad block id: ${id}`);
    const c = plainSlugs.has(id) ? sanitizePlain(fragment) : sanitizeRich(fragment);
    if (!c) throw badRequest(`Block “${id}” cannot be emptied`);
    clean[id] = c;
  }
  return clean;
}

// Applies { edits: {slug → fragment}, title?, description? } to a page.
// Throws 400 if a slug has no matching element (never writes a guess).
// The admin's single "title" and "description" fields also drive the
// Open Graph twins, so a share preview never trails the search snippet.
export function applyEdits(html, { edits = {}, title, description } = {}, plainSlugs = new Set()) {
  let next = html;
  const clean = sanitizeEdits(edits, plainSlugs);
  for (const [id, fragment] of Object.entries(clean)) {
    const re = new RegExp(
      `(<(${EDIT_TAGS})\\b[^>]*?\\sdata-edit="${id}"[^>]*>)[\\s\\S]*?(</\\2>)`,
    );
    if (!re.test(next)) throw badRequest(`Block “${id}” not found in page`);
    next = next.replace(re, (_, open, _tag, close) => `${open}${fragment}${close}`);
  }
  if (typeof title === 'string' && title.trim()) {
    const t = title.trim();
    next = next.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(t)}</title>`);
    next = next.replace(
      /(<meta property="og:title" content=")[^"]*(")/,
      (_, a, b) => `${a}${escAttr(t)}${b}`,
    );
  }
  if (typeof description === 'string' && description.trim()) {
    const d = description.trim();
    next = next.replace(
      /(<meta name="description" content=")[^"]*(")/,
      (_, a, b) => `${a}${escAttr(d)}${b}`,
    );
    next = next.replace(
      /(<meta property="og:description" content=")[^"]*(")/,
      (_, a, b) => `${a}${escAttr(d)}${b}`,
    );
  }
  return next;
}

// ---------- investments ----------

const ROW_RE =
  /<li>\s*<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>\s*<span class="stage">([\s\S]*?)<\/span>\s*<\/li>/g;

export function parseInvestments(html) {
  const ul = /<ul class="plist">([\s\S]*?)<\/ul>/.exec(html);
  if (!ul) throw badRequest('Portfolio list not found in page');
  const items = [];
  for (const m of ul[1].matchAll(ROW_RE)) {
    items.push({ url: unesc(m[1]), name: unesc(stripTags(m[2])), stage: unesc(stripTags(m[3])) });
  }
  return items;
}

export function renderInvestments(html, items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest('The portfolio needs at least one investment');
  }
  if (items.length > 100) throw badRequest('Too many investments');
  const rows = items.map((raw, i) => {
    const name = String(raw?.name ?? '').trim();
    const url = String(raw?.url ?? '').trim();
    const stage = String(raw?.stage ?? '').trim();
    if (!name || name.length > 200) throw badRequest(`Row ${i + 1}: company name is required`);
    if (!/^https?:\/\/\S+$/.test(url)) {
      throw badRequest(`Row ${i + 1} (${name}): the URL must start with http:// or https://`);
    }
    if (!stage || stage.length > 40) throw badRequest(`Row ${i + 1} (${name}): stage is required`);
    return `        <li><a href="${escAttr(url)}" target="_blank" rel="noopener">${esc(name)}</a><span class="stage">${esc(stage)}</span></li>`;
  });
  const re = /<ul class="plist">[\s\S]*?<\/ul>/;
  if (!re.test(html)) throw badRequest('Portfolio list not found in page');
  return html.replace(re, () => `<ul class="plist">\n${rows.join('\n')}\n      </ul>`);
}

function badRequest(msg) {
  const err = new Error(msg);
  err.status = 400;
  return err;
}
