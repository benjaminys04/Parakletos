# Parakletos · parakletos.vc

The website of Parakletos Ventures — an angel fund investing at pre-seed and seed.
Static HTML/CSS, no build step. Warm paper & ink, EB Garamond + Inter, and a minimalist dove.

## Structure

```
index.html        About (home) — the name, the Girard thesis, the GP
portfolio.html    Portfolio — linked company cards
reach-out.html    Reach out — founder & LP inbound
404.html          Not-found page
styles.css        All styling (design tokens at the top in :root)
vercel.json       cleanUrls so /portfolio serves portfolio.html
assets/           dove.svg · favicon.svg · apple-touch-icon.png · portrait.jpg (TODO)
```

## Preview locally

From this folder:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(Double-clicking `index.html` also works.)

## Deploy: GitHub → Vercel → parakletos.vc

1. **Create the GitHub repo.** On github.com → New repository → name it `parakletos` (private is fine). Don't initialize with a README — this folder already has history.
2. **Push.** From this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/parakletos.git
   git push -u origin main
   ```
3. **Import into Vercel.** vercel.com/new → Import the `parakletos` repo → Framework Preset: **Other** → leave Build Command and Output Directory empty → **Deploy**.
4. **Attach the domain.** Project → Settings → Domains → Add → `parakletos.vc`. The domain was bought through Vercel, so it connects instantly — no DNS work. Add `www.parakletos.vc` too and let it redirect to the apex.
5. **Ship changes.** Any push to `main` auto-deploys.

## Editing guide

- **Email** — in `reach-out.html`, search `TODO` and replace the placeholder with the live mailto link.
- **Portrait** — drop the photo at `assets/portrait.jpg`, then in `index.html` search `TODO` and swap the placeholder `div` for the commented-out `<img>` tag.
- **Add a portfolio company** — in `portfolio.html`, copy a `<a class="card">…</a>` block and edit name, one-liner, URL, and domain. Keep one-liners under ~12 words.
- **Colors & type** — all design tokens live in `:root` at the top of `styles.css`.
