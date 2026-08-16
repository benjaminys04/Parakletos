// GET    → { clientId, signedIn, email }   (bootstraps the sign-in UI)
// POST   → { credential } — verify Google ID token, allowlist, set cookie
// DELETE → sign out

import { checkOrigin, isAllowed } from './_lib/config.js';
import { issueCookie, clearCookie, readSession } from './_lib/session.js';
import { verifyGoogleIdToken } from './_lib/google.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      const session = readSession(req);
      return res.status(200).json({
        clientId: process.env.GOOGLE_CLIENT_ID || null,
        signedIn: !!session,
        email: session?.email || null,
      });
    }

    if (req.method === 'POST') {
      checkOrigin(req);
      const payload = await verifyGoogleIdToken(
        req.body?.credential,
        process.env.GOOGLE_CLIENT_ID,
      );
      if (!isAllowed(payload.email)) {
        return res.status(403).json({
          error: `${payload.email} is not on the allowlist for this portal.`,
        });
      }
      res.setHeader('Set-Cookie', issueCookie(payload.email));
      return res.status(200).json({ ok: true, email: payload.email });
    }

    if (req.method === 'DELETE') {
      checkOrigin(req);
      res.setHeader('Set-Cookie', clearCookie());
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Internal error' });
  }
}
