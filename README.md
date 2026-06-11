# Parakletos · parakletos.vc

The website of Parakletos Ventures — an investment fund backing founders at the pre-seed and seed stage.
Static HTML/CSS, no build step. Nordic light: atmospheric fog/sand/sage washes, frosted-glass cards (backdrop-filter), soft shadows, quiet Space Mono with a Lora wordmark. The mark is a twelve-pointed star — `assets/star.svg` (vector) and `assets/star.png` (1600px, transparent).

The portfolio is a simple linked list: company name (links to their site) plus the stage of the investment.

## Structure

```
index.html        About (home) — the name, the Girard thesis, the GP
portfolio.html    Portfolio — symmetric 2×2 lattice, hover reveals each case
reach-out.html    Reach out — founder & LP inbound
404.html          Not-found page
styles.css        All styling (design tokens in :root)
vercel.json       cleanUrls so /portfolio serves portfolio.html
assets/           star.svg · star.png · favicon.svg · apple-touch-icon.png · fonts/ (self-hosted woff2)
```

Fonts are **self-hosted and preloaded** (`assets/fonts/`) with `font-display: block`, and the
pages share byte-identical chrome — so navigation never flashes, reflows, or swaps fonts.
`scrollbar-gutter: stable` prevents layout jumps between short and tall pages.

## Preview locally

```bash
python3 -m http.server 8000   # from this folder → http://localhost:8000
```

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

## Editing guide

- **Email** — `reach-out.html`, search `TODO`, swap the placeholder for the live mailto link.
- **Portrait** — drop the photo at `assets/portrait.jpg`, then in `index.html` search `TODO` and swap the placeholder `div` for the commented-out `<img>`.
- **Add a portfolio company** — copy an `<li>` row in `portfolio.html`; edit the name, URL, and stage.
- **Colors & type** — all tokens in `:root` at the top of `styles.css`.
