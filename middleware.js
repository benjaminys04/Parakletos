// Host routing for the admin portal. Edge middleware runs before the
// filesystem, which is the only way admin.parakletos.vc can serve the
// portal at its bare root — a plain vercel.json rewrite for "/" would
// lose to the main site's index.html.
//
// admin.parakletos.vc/       → serves admin/index.html (URL stays bare)
// admin.parakletos.vc/admin  → 308 to /            (no repetitive path)
// parakletos.vc/admin        → 308 to the subdomain

import { rewrite } from '@vercel/edge';

export const config = {
  matcher: ['/', '/admin'],
};

export default function middleware(req) {
  const url = new URL(req.url);
  const host = req.headers.get('host');

  if (host === 'admin.parakletos.vc') {
    if (url.pathname === '/') return rewrite(new URL('/admin', req.url));
    if (url.pathname === '/admin') return Response.redirect(new URL('/', req.url), 308);
    return;
  }

  if (url.pathname === '/admin') {
    return Response.redirect('https://admin.parakletos.vc/', 308);
  }
}
