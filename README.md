
# Parakletos · parakletos.vc

The website of Parakletos Ventures — an investment fund backing founders at the pre-seed and seed stage.
Static HTML/CSS, no build step. Nordic light: atmospheric fog/sand/sage washes, frosted-glass cards (backdrop-filter), soft shadows, quiet Space Mono with a Lora wordmark. The mark is a twelve-pointed star — `assets/star.svg` (vector) and `assets/star.png` (1600px, transparent); in the sidebar it links to [benjaminys.com](https://benjaminys.com), Ben's personal site.

The portfolio is a simple linked list: company name (links to their site) plus the stage of the investment. The admin portal edits both the wording and this list.

## Structure

```
index.html        About (home) — the name, the Girard thesis, the GP
portfolio.html    Portfolio — a linked list of companies (name → site, plus stage)
-.html            — (nav shows a bare em dash) · Doré's Celestial Rose, nothing else
                  served at /- ; the old /reach-out 308s here (vercel.json)
404.html          Not-found page
styles.css        All styling (design tokens in :root) + RTL & non-Latin font support
vercel.json       cleanUrls so /portfolio serves portfolio.html · /reach-out redirects
middleware.js     Edge routing: admin.parakletos.vc serves the portal at its bare root
assets/           star.svg · star.png · favicon.svg · apple-touch-icon.png · fonts/ (self-hosted woff2)

admin/            The admin portal UI (served at admin.parakletos.vc, and /admin)
api/              Vercel serverless functions backing the portal (auth · content · investments)
api/_lib/         Shared server code (never served, never built as functions)

scripts/          Translation pipeline (langs.mjs · localize.mjs · translate.mjs)
translations/     hashes.json — content-hash cache so only changed pages re-translate
ch/ gr/ lt/ hb/   Auto-generated translated pages — DO NOT edit by hand (overwritten)
tr/ es/ de/ ar/   (these are regenerated from the English source on every push)
```

Fonts are **self-hosted and preloaded** (`assets/fonts/`) with `font-display: swap` (text is
never held back for a font; a face that arrives late swaps in), and the pages share
byte-identical chrome, so navigating between them does not reflow. `scrollbar-gutter: stable`
prevents layout jumps between short and tall pages. Font files and the Doré scans are served
immutable for a year: if one is ever re-exported, its **file name must change**.

## Preview locally

```bash
node scripts/preview.mjs      # → http://localhost:8000 (or: npm run preview)
```

The preview server mimics Vercel's clean URLs (`/portfolio`, `/-`, `/ch/portfolio`) and serves
`404.html` for missing paths; a plain `python3 -m http.server` would 404 on every nav link.
The admin portal and `/api` are serverless functions and do not run here.

## Deploy: GitHub → Vercel → parakletos.vc

1. **Create the GitHub repo.** github.com → New repository → `parakletos` (private is fine). Don't initialize with a README.
2. **Push.** From this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/parakletos.git
   git push -u origin main
   ```
3. **Import into Vercel.** vercel.com/new → Import `parakletos` → Framework Preset: **Other** → leave Build Command and Output Directory empty → **Deploy**.
4. **Attach the domain.** Project → Settings → Domains → Add → `parakletos.vc` (bought through Vercel, so it connects instantly). Add `www.parakletos.vc` and let it redirect.
5. **Ship changes.** Any push to `main` auto-deploys.

## Translations (auto-updating)

Every page is published in eight languages at a URL suffix you can copy and forward:

| Language | URL | Language | URL |
|---|---|---|---|
| Chinese (简体) | `parakletos.vc/ch` | Turkish | `parakletos.vc/tr` |
| Greek | `parakletos.vc/gr` | Spanish | `parakletos.vc/es` |
| Latin | `parakletos.vc/lt` | German | `parakletos.vc/de` |
| Hebrew | `parakletos.vc/hb` | Arabic | `parakletos.vc/ar` |

Sub-pages follow the same pattern, e.g. `parakletos.vc/de/portfolio`, `parakletos.vc/ar/-`.

**How auto-update works.** The translated pages are *generated from the English source* — you never edit them by hand. When you push a change to `index.html`, `portfolio.html`, or `-.html`, the **Translate** GitHub Action ([.github/workflows/translate.yml](.github/workflows/translate.yml)) runs `scripts/translate.mjs`, which:

1. Hashes each English page and compares it to `translations/hashes.json`. **Only pages that actually changed are re-translated** (so a typo fix in one page doesn't re-translate the other two — and costs nothing for unchanged pages).
2. Translates changed pages into all eight languages with the Claude API, preserving the brand, the Greek παράκλητος, names, company names, and the email.
3. Rewrites paths/`lang`/`dir`/canonical deterministically in [scripts/localize.mjs](scripts/localize.mjs), writes `ch/…`, `gr/…`, etc., and commits them back to `main`.

**Your English site is never coupled to translation** — if the API is down or the key is missing, the Action fails on its own and the live site (English + last-good translations) is untouched.

**Deploying the translations.** Vercel only deploys a commit when two things hold: it was *pushed* by a user (a push made with the Action's built-in `GITHUB_TOKEN` is ignored) **and** its *author* is the Vercel account owner — a commit authored as a bot is marked "Deployment was blocked", whoever pushed it. The workflow therefore checks out with the `PARAKLETOS_ADMIN_TOKEN` repo secret (a PAT, so the push is yours) and authors the translation commit as you (`Benjamin Shi <benjamin.shi.contact@gmail.com>`, with a `Generated-by: Translate workflow` trailer), so it **deploys automatically**. If the secret is ever removed, the fallback is the old manual step: push any commit yourself after the Action commits. You can confirm a deploy happened with `gh api repos/benjaminys04/Parakletos/deployments` (each has a status: "Deployment has completed" vs "Deployment was blocked").

### One-time setup
The Action needs an Anthropic API key:
1. Get a key at console.anthropic.com.
2. In the GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**.
3. Name it `ANTHROPIC_API_KEY`, paste the key, save.

That's it. To force a full re-translation (e.g. after editing the prompt), bump `PIPELINE_VERSION` in [scripts/translate.mjs](scripts/translate.mjs) or run the Action manually (Actions tab → Translate → **Run workflow**).

### To add or remove a language
Edit the single `LANGS` table in [scripts/langs.mjs](scripts/langs.mjs) and add the new folder name to the `git add` line in the workflow. If the new language uses a non-Latin or right-to-left script, also add a font/direction block in [styles.css](styles.css) (see the existing CJK/Hebrew/Arabic rules).

### Local use (optional)
Requires Node 24 (what the Action runs). `npm ci`, then `ANTHROPIC_API_KEY=… npm run translate` (only changed pages) or `npm run translate:force` (everything). `npm run translate:check` reports stale pages without calling the API.

## Editing guide

- **The rose** — `-.html` (served at `parakletos.vc/-`) is a single image: Gustave Doré, *The Saintly Throng in the Form of a Rose* (Paradiso XXXI), served from `assets/dore-rosa-celeste-{800,1200,2000}.jpg`.
- **Portrait** — replace `assets/portrait.jpg` (3:4, the frame crops with `object-fit: cover`). If the photo ever fails to load, the star placeholder shows in its place automatically.
- **Add a portfolio company** — use [admin.parakletos.vc](https://admin.parakletos.vc) (below), or copy an `<li>` row in `portfolio.html`; edit the name, URL, and stage.
- **Colors & type** — all tokens in `:root` at the top of `styles.css`.

## Admin portal · admin.parakletos.vc

A no-code editor for the site's wording and the portfolio list. Same Vercel project,
same repo: `admin/` is the UI, `api/` holds three serverless functions.

**How publishing works.** Every save is a real commit to `main` through the GitHub
Contents API — so the normal pipeline does the rest: Vercel redeploys (~1 min) and the
Translate Action regenerates the eight language pages (a few minutes). There is no
second content store to drift out of sync; the HTML in this repo stays the single
source of truth. Concurrency is handled by blob `sha`: if the file moved since the
portal loaded it, GitHub rejects the write and the portal asks for a reload.

**What is editable.** Elements tagged `data-edit="slug"` in `index.html` and
`portfolio.html` (plus each page's `<title>`/meta description), and the investments
list (`ul.plist` rows: name · URL · stage — add, edit, reorder, remove). To make a new
block editable, add a `data-edit` attribute and (optionally) a label in
`api/_lib/config.js`.

**Auth.** Google Sign-In only. The server verifies the ID token's RS256 signature
against Google's JWKS (no dependencies) and matches the email against a hard-coded
allowlist in `api/_lib/config.js` (Gmail dot/+ spellings normalized). Sessions are
HMAC-signed httpOnly cookies (30 days). Everything fails closed.

**Env (Vercel project settings):**

| Var | What |
|---|---|
| `GOOGLE_CLIENT_ID` | OAuth 2.0 Web client; authorized JS origins must include `https://admin.parakletos.vc` and `https://parakletos.vc` |
| `SESSION_SECRET` | ≥32 random chars; rotating it signs everyone out |
| `GH_TOKEN` | Fine-grained PAT, this repo only, Contents read/write — the same value as the `PARAKLETOS_ADMIN_TOKEN` Actions secret |

`middleware.js` routes the hosts: **admin.parakletos.vc serves the portal at `/`**
(edge middleware beats the filesystem, so the main index can't shadow it), its stray
`/admin` path canonicalizes to `/`, and `parakletos.vc/admin` hops to the subdomain.
The subdomain is attached to the Vercel project under Settings → Domains.
