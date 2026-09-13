// ————————————————————————————————————————————————————————
// Parakletos · build-time translator
//
// Reads the English source pages, translates each into every
// language in scripts/langs.mjs with the Claude API, and writes
// the result to /<dir>/<page>. Content-hash caching (translations/
// hashes.json) means a page is only re-translated when its source
// actually changes — so a normal deploy that didn't touch a page
// costs zero tokens for it.
//
// Every response is validated before anything is written: it must
// have finished cleanly, be a complete document, and keep every tag,
// attribute, script, style and SVG path byte-identical to the source
// (only text and the explicitly translatable attributes may differ).
// A bad response fails the run; it can never be committed or cached.
//
// Run by .github/workflows/translate.yml on every push that edits
// a source page or the pipeline scripts. Requires ANTHROPIC_API_KEY.
//
//   node scripts/translate.mjs            # translate what changed
//   node scripts/translate.mjs --force    # re-translate everything
//   node scripts/translate.mjs --check    # exit 1 if anything is stale (no API calls)
// ————————————————————————————————————————————————————————

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { LANGS, SOURCE_PAGES } from './langs.mjs';
import { localize } from './localize.mjs';

// Identity of the current pipeline. Bump to FORCE re-translation of every
// page (invalidates all cache entries) — e.g. after a prompt change you want
// applied to existing pages. Backward-compatible tweaks can leave it as-is;
// the new prompt then applies the next time a page's source changes.
//   1 → 2 (2026-09-13): alt/aria-label/meta now translated, financial
//   glossary, shared labels forced from the registry, output validation.
const PIPELINE_VERSION = '2';

const MODEL = 'claude-opus-4-8';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HASH_FILE = path.join(ROOT, 'translations', 'hashes.json');

const FORCE = process.argv.includes('--force');
const CHECK = process.argv.includes('--check');

function sha(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function readHashes() {
  try {
    return JSON.parse(fs.readFileSync(HASH_FILE, 'utf8'));
  } catch {
    return {};
  }
}

// The translation prompt. The source HTML is appended to this string; the
// model returns the full translated document, which localize() then normalizes.
const PROMPT = (endonym, page) => `You are an expert literary translator. Translate the following HTML page from English into ${endonym}.

This is the website of Parakletos Ventures, a venture capital fund. The prose is deliberate, literary, and theologically precise (René Girard, mimetic desire, the Paraclete of the Gospel of John). Translate the MEANING faithfully and with equal elegance — never a flat, literal, machine rendering. Preserve tone, rhythm, emphasis, and register. For "${endonym}", use the natural, idiomatic phrasing an educated native reader would expect.

Strict rules:
1. Return ONLY the complete HTML document, from <!DOCTYPE html> to </html>. No commentary, no code fences.
2. Translate human-visible text, the <title>, and the content of <meta name="description">, og:title and og:description.
3. Also translate these descriptive attribute values, and ONLY these: alt, aria-label, and title attributes (keep proper names inside them as they are, e.g. "Benjamin Shi", "Parakletos").
4. Do NOT alter anything else: no other attribute values, no tag names, attribute names, class names, ids, SVG paths, URLs, <script> or <style> contents, comments, or whitespace between tags. Apart from the text and attributes named in rules 2 and 3, the document must stay byte-for-byte identical — it is checked mechanically and a changed tag fails the whole run.
5. Keep these EXACTLY as they appear, untranslated:
   - the wordmark "parakletos" (the <span class="word">) and the brand/domain "Parakletos", "parakletos.vc"
   - the Greek word inside <span class="gk">παράκλητος</span>
   - proper nouns and names: Benjamin Shi, René Girard, General Atlantic, Sonoma Brands Capital, FACT Capital, University of Pennsylvania, Huntsman Program
   - every portfolio company name (the linked text in the portfolio list, e.g. GRU Space, Vela) — these are brand names; keep each one in its original form
   - the email address benjamin@parakletos.vc
6. "Gospel of John" / "the Paraclete" / "the Spirit" etc. ARE to be translated, using the established ecclesiastical/biblical terminology of the target language (e.g. the canonical name of that Gospel and of the Paraclete in that language's scripture and tradition).
7. Where the English plays on the literal sense of παράκλητος ("the one called alongside to help", advocate, comforter, counselor), preserve that wordplay as closely as the target language allows.
8. Translate EVERY section heading (<h2>) into the target language — never leave one in English. In particular, render "Limited partners" and "Email" using the target language's own term (the abbreviation "LP" may stay in body prose).
9. Glossary — these are finance and Girardian terms of art; render their MEANING, never a false friend:
   - "growth equity" / "consumer growth equity": growth-stage private-equity investing (buying ownership stakes in growing consumer companies) — "equity" here is ownership capital, NOT fairness.
   - "global L/S equities": long/short equity investing in public stocks worldwide (holding some shares long and selling others short) — NOT long-term/short-term. Keep "L/S" if the language has no idiom, and make the long/short sense clear.
   - "healthcare investor": an investor specialising in healthcare companies.
   - "pre-seed and seed": the earliest venture financing rounds (use the local venture vocabulary).
   - "the contagion of the crowd" / "mimetic contagion": social, psychological contagion — the spread of imitation and desire through a group (Girard) — never a literal disease or a sticker/label.
   - "mimetic", "mimesis": imitative desire in René Girard's sense.
   - "underwrite my own beliefs": form and back my own convictions, at my own risk.
   - "the new economy", "frontier infrastructure", "infrastructure layer" / "deployment layer": keep as economic/technological terms.

Here is the page (${page}):

`;

// ---------- validation ----------

// Attribute values the model is allowed to change (rules 2–3).
const TRANSLATABLE_ATTRS = ['alt', 'aria-label', 'title'];
const TRANSLATABLE_META = /^(?:name="description"|property="og:(?:title|description)")$/;

// A tag, tolerating ">" inside quoted attribute values.
const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;

// Reduce a document to its tag skeleton: every tag in order, with the
// translatable attribute values blanked. Text nodes are dropped (so the
// whitespace between two inline tags is treated as prose, which it is).
// Two documents that differ only in text and translatable attributes
// produce identical skeletons; the <html> tag itself must come back
// byte-identical — localize() rewrites it afterwards.
function skeleton(html) {
  const tags = html.match(TAG) || [];
  return tags
    .map((tag) => {
      let t = tag;
      for (const attr of TRANSLATABLE_ATTRS) {
        t = t.replace(new RegExp(`\\b${attr}="[^"]*"`, 'gi'), `${attr}="…"`);
      }
      if (/^<meta\b/i.test(t)) {
        const key = /\b(name="description"|property="og:(?:title|description)")/i.exec(t)?.[1];
        if (key && TRANSLATABLE_META.test(key)) t = t.replace(/\bcontent="[^"]*"/i, 'content="…"');
      }
      return t;
    })
    .join('\n');
}

// Script, style and SVG blocks must survive byte-for-byte (their insides
// are "text" to the skeleton check).
const PROTECTED = /<script\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/script>|<style\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/style>|<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/svg>/gi;

// Blank the translatable attributes inside protected blocks too (the inline
// SVGs carry aria-labels), then compare.
function protectedBlocks(html) {
  return (html.match(PROTECTED) || []).map((b) => {
    let t = b;
    for (const attr of TRANSLATABLE_ATTRS) {
      t = t.replace(new RegExp(`\\b${attr}="[^"]*"`, 'gi'), `${attr}="…"`);
    }
    return t;
  });
}

function validate(out, src, msg, key) {
  const fail = (why) => {
    throw new Error(`${key}: rejected translation — ${why}`);
  };
  if (msg.stop_reason !== 'end_turn') fail(`response did not finish cleanly (stop_reason ${msg.stop_reason})`);
  if (!out) fail('empty response');
  if (!/^<!doctype html>/i.test(out)) fail('does not start with <!DOCTYPE html>');
  if (!/<\/html>\s*$/i.test(out)) fail('does not end with </html> (truncated?)');
  const a = skeleton(src);
  const b = skeleton(out);
  if (a !== b) {
    const al = a.split('\n');
    const bl = b.split('\n');
    let i = 0;
    while (i < al.length && i < bl.length && al[i] === bl[i]) i++;
    fail(`markup changed at tag ${i + 1}: expected ${JSON.stringify(al[i] ?? '(end)')}, got ${JSON.stringify(bl[i] ?? '(end)')}`);
  }
  const pa = protectedBlocks(src);
  const pb = protectedBlocks(out);
  if (pa.length !== pb.length) fail(`expected ${pa.length} script/style/svg blocks, got ${pb.length}`);
  for (let i = 0; i < pa.length; i++) {
    if (pa[i] !== pb[i]) fail(`script/style/svg block ${i + 1} was altered`);
  }
  for (const literal of ['<span class="word">parakletos</span>', '<span class="gk">παράκλητος</span>']) {
    if (src.includes(literal) && !out.includes(literal)) fail(`"${literal}" was not preserved`);
  }
}

async function translateOne(client, srcHtml, langEntry, page, key) {
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // Adaptive thinking: this is nuanced literary/theological translation, so
    // let the model reason before committing. Thinking lives in separate
    // `thinking` blocks; the text extraction below ignores them.
    thinking: { type: 'adaptive' },
    messages: [
      { role: 'user', content: PROMPT(langEntry.endonym, page) + srcHtml },
    ],
  });
  let html = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
  // Strip stray code fences if the model added them despite instructions.
  html = html.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '').trim();
  validate(html, srcHtml, msg, key);
  return localize(html, langEntry, page);
}

async function main() {
  const hashes = readHashes();
  const stale = [];

  for (const lang of LANGS) {
    for (const page of SOURCE_PAGES) {
      const srcPath = path.join(ROOT, page);
      const src = fs.readFileSync(srcPath, 'utf8');
      const key = `${lang.dir}/${page}`;
      const want = sha(`v${PIPELINE_VERSION}\n${MODEL}\n${src}`);
      const outPath = path.join(ROOT, lang.dir, page);
      const current = hashes[key] === want && fs.existsSync(outPath);
      if (!FORCE && current) continue;
      stale.push({ lang, page, src, key, want, outPath });
    }
  }

  if (CHECK) {
    if (stale.length) {
      console.error(`Stale translations (${stale.length}):`);
      for (const s of stale) console.error(`  - ${s.key}`);
      process.exit(1);
    }
    console.log('All translations up to date.');
    return;
  }

  if (!stale.length) {
    console.log('Nothing to translate — all pages up to date.');
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY is not set. Cannot translate.');
    process.exit(1);
  }
  const client = new Anthropic({ apiKey, maxRetries: 3 });

  console.log(`Translating ${stale.length} page(s)…`);
  for (const s of stale) {
    process.stdout.write(`  ${s.key} … `);
    const html = await translateOne(client, s.src, s.lang, s.page, s.key);
    fs.mkdirSync(path.dirname(s.outPath), { recursive: true });
    fs.writeFileSync(s.outPath, html);
    hashes[s.key] = s.want;
    console.log('done');
  }

  fs.mkdirSync(path.dirname(HASH_FILE), { recursive: true });
  fs.writeFileSync(HASH_FILE, JSON.stringify(hashes, null, 2) + '\n');
  console.log('Wrote translations/hashes.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
