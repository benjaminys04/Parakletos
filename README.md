# Parakletos · parakletos.vc

The website of Parakletos Ventures, an investment fund backing founders at the
pre-seed and seed stage. Live at **[parakletos.vc](https://parakletos.vc)**.

The site is a single page: the wordmark and Doré's Celestial Rose, nothing
else. Static HTML and CSS, no build step.

## What is in the page

- **The wordmark.** Ten letter cells, each stacking a Latin and a Greek glyph
  (παράκλητος and Parakletos, one for one). On the first view of a session it
  opens in Greek and resolves to Latin letter by letter; hovering turns it back.
  Chrome drops kerning between separate spans, so the pairs are kerned by hand
  with a runtime guard, and all of it stands still under reduced motion.
- **The rose.** Gustave Doré, *The Saintly Throng in the Form of a Rose*
  (Paradiso, Canto XXXI), served at 800, 1200 and 2000 px. An uncached scan
  fades in only once it has decoded, so the image never flashes.
- **The mark.** A twelve-pointed star (`assets/star.svg`); in the sidebar it
  links to [benjaminys.com](https://benjaminys.com).

## Structure

```
index.html        The only page
404.html          Not-found page
styles.css        All styling (design tokens in :root)
vercel.json       Clean URLs, cache headers, retired URLs redirected to /
middleware.js     Edge routing for the admin subdomain
assets/           Doré scans, star, favicons, fonts/

admin/            The admin portal UI
api/              Serverless functions behind the portal (auth, content, investments)
api/_lib/         Shared server code (never served, never built as functions)
scripts/          preview.mjs, a local preview server
```

Fonts are self-hosted and preloaded with `font-display: swap`. Font files and
the Doré scans are served immutable for a year, so a re-exported file must get
a new name.

## Preview locally

```bash
node scripts/preview.mjs      # http://localhost:8000 (or: npm run preview)
```

The preview server mimics Vercel's clean URLs and serves `404.html` for
missing paths. The admin portal and `/api` are serverless functions and do not
run here.

## Deploy

The repo is connected to a Vercel project with no framework preset and no
build command. Any push to `main` deploys.

## Admin portal

`admin/` and `api/` are a no-code editor built for an earlier, multi-page
version of the site. The pages it edited are gone, so today it has nothing to
edit; the code stays for the design:

- **Publishing.** Every save is a real commit to `main` through the GitHub
  Contents API, so the HTML in this repo stays the single source of truth and
  the normal deploy does the rest. Concurrency is handled by blob `sha`: if the
  file moved since the portal loaded it, GitHub rejects the write and the
  portal asks for a reload.
- **Auth.** Google Sign-In only. The server verifies the ID token's RS256
  signature against Google's JWKS with no dependencies and matches the account
  against a hard-coded allowlist. Sessions are HMAC-signed httpOnly cookies.
  Everything fails closed.
- **Routing.** `middleware.js` serves the portal at the bare root of the admin
  subdomain; edge middleware runs before the filesystem, so the main page
  cannot shadow it.

Environment variables (Vercel project settings):

| Var | What |
|---|---|
| `GOOGLE_CLIENT_ID` | OAuth 2.0 Web client whose authorized origins include the site and the admin subdomain |
| `SESSION_SECRET` | At least 32 random characters; rotating it signs everyone out |
| `GH_TOKEN` | Fine-grained token for this repo only, Contents read/write |

## License

The code is released under the [MIT License](LICENSE). The Parakletos name,
wordmark and star are not covered by it. Doré's engravings are in the public
domain. The fonts in `assets/fonts/` (Lora, Space Mono and EB Garamond) are
distributed under the SIL Open Font License.
