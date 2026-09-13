// Signed-cookie sessions for the admin portal. HMAC-SHA256 over a small
// JSON payload — no dependencies, no server-side state.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { isAllowed } from './config.js';

const COOKIE = 'pk_admin';
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    const err = new Error('SESSION_SECRET is not configured (needs ≥32 chars in the Vercel env)');
    err.status = 500;
    throw err;
  }
  return s;
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');

function sign(data) {
  return createHmac('sha256', secret()).update(data).digest('base64url');
}

export function issueCookie(email) {
  const body = b64url(JSON.stringify({ e: email, x: Date.now() + MAX_AGE_S * 1000 }));
  return `${COOKIE}=${body}.${sign(body)}; Max-Age=${MAX_AGE_S}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export function clearCookie() {
  return `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

export function readSession(req) {
  const header = req.headers?.cookie || '';
  const raw = header
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot < 1) return null;
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  let expected;
  try {
    expected = sign(body);
  } catch {
    return null; // SESSION_SECRET unset — treat as signed out
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof payload.e !== 'string' || typeof payload.x !== 'number') return null;
    if (payload.x < Date.now()) return null;
    // The allowlist is checked on every request, not only at sign-in: an
    // account removed from config.js loses access immediately, not when
    // its 30-day cookie happens to expire.
    if (!isAllowed(payload.e)) return null;
    return { email: payload.e };
  } catch {
    return null;
  }
}

// 401 unless a valid session cookie is present.
export function requireSession(req) {
  const s = readSession(req);
  if (!s) {
    const err = new Error('Not signed in');
    err.status = 401;
    throw err;
  }
  return s;
}
