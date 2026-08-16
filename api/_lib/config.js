// Admin portal configuration — admin.parakletos.vc
//
// The allowlist is intentionally hard-coded (per Ben): only these three
// Google accounts may sign in, regardless of any env configuration.

export const REPO = process.env.ADMIN_REPO || 'benjaminys04/Parakletos';
export const BRANCH = 'main';

const ALLOWED_EMAILS = [
  'benjamin.shi.contact@gmail.com', // Gmail ignores dots — benjaminshi.contact@ is the same inbox
  'benjamin@parakletos.vc',
  'benjamin@arcophos.com',
];

// Gmail treats dots in the local part as insignificant and ignores +tags,
// so normalize before comparing — Google may present either spelling.
export function normalizeEmail(email) {
  const at = String(email || '').toLowerCase().trim().split('@');
  if (at.length !== 2) return null;
  let [local, domain] = at;
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.split('+')[0].replaceAll('.', '');
  return `${local}@${domain}`;
}

const ALLOWED_NORMALIZED = new Set(ALLOWED_EMAILS.map(normalizeEmail));

export function isAllowed(email) {
  const n = normalizeEmail(email);
  return n !== null && ALLOWED_NORMALIZED.has(n);
}

// Origins allowed to call mutating endpoints (CSRF belt-and-suspenders on
// top of SameSite=Lax cookies).
export const ALLOWED_ORIGINS = new Set([
  'https://admin.parakletos.vc',
  'https://parakletos.vc',
  'https://www.parakletos.vc',
  'http://localhost:3000',
]);

export function checkOrigin(req) {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    const err = new Error('Cross-origin request rejected');
    err.status = 403;
    throw err;
  }
}

// Pages whose wording the portal can edit. Blocks are discovered from the
// HTML itself (any element carrying data-edit="…"); this map only supplies
// friendly labels for known slugs.
export const PAGES = [
  { path: 'index.html', label: 'About' },
  { path: 'portfolio.html', label: 'Portfolio' },
];

export const BLOCK_LABELS = {
  'gp-name': 'GP — name',
  'gp-role': 'GP — role',
  'gp-bio-1': 'GP — bio, first paragraph',
  'gp-bio-2': 'GP — bio, second paragraph',
  'mimesis-title': '“Against mimesis” — heading',
  'mimesis-1': '“Against mimesis” — paragraph 1',
  'mimesis-2': '“Against mimesis” — paragraph 2',
  'mimesis-3': '“Against mimesis” — paragraph 3',
  'fund-title': '“How the fund runs” — heading',
  'fund-1': '“How the fund runs” — paragraph 1',
  'fund-2': '“How the fund runs” — paragraph 2',
  'fund-3': '“How the fund runs” — paragraph 3',
  'portfolio-title': 'Heading',
  'portfolio-lede': 'Lede',
};

// Slugs edited as plain text (no bold/italic UI).
export const PLAIN_BLOCKS = new Set([
  'gp-name',
  'gp-role',
  'mimesis-title',
  'fund-title',
  'portfolio-title',
]);
