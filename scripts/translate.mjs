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
const PIPELINE_VERSION = '1';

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
1. Return ONLY the complete HTML document. No commentary, no code fences.
2. Translate human-visible text AND the <title>, <meta name="description">, og:title, and og:description content.
3. Do NOT alter any HTML tags, attributes, class names, ids, SVG paths, or URLs. Keep the document structure byte-for-byte identical apart from the translated text.
4. Keep these EXACTLY as they appear, untranslated:
   - the wordmark "parakletos" (the <span class="word">) and the brand/domain "Parakletos", "parakletos.vc"
   - the Greek word inside <span class="gk">παράκλητος</span>
   - proper nouns and names: Benjamin Shi, René Girard, General Atlantic, Sonoma Brands Capital, FACT Capital, University of Pennsylvania, Huntsman Program
   - every portfolio company name (the linked text in the portfolio list, e.g. GRU Space, Vela) — these are brand names; keep each one in its original form
   - the email address benjamin@parakletos.vc
5. "Gospel of John" / "the Paraclete" / "the Spirit" etc. ARE to be translated, using the established ecclesiastical/biblical terminology of the target language (e.g. the canonical name of that Gospel and of the Paraclete in that language's scripture and tradition).
6. Where the English plays on the literal sense of παράκλητος ("the one called alongside to help", advocate, comforter, counselor), preserve that wordplay as closely as the target language allows.
7. Translate EVERY section heading (<h2>) into the target language — never leave one in English. In particular, render "Limited partners" and "Email" using the target language's own term (the abbreviation "LP" may stay in body prose).

Here is the page (${page}):

`;

async function translateOne(client, srcHtml, langEntry, page) {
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
  const client = new Anthropic({ apiKey });

  console.log(`Translating ${stale.length} page(s)…`);
  for (const s of stale) {
    process.stdout.write(`  ${s.key} … `);
    const html = await translateOne(client, s.src, s.lang, s.page);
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
