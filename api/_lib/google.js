// Google ID-token verification with no dependencies: RS256 signature
// checked against Google's published JWKS via node:crypto.

import { createPublicKey, verify as cryptoVerify } from 'node:crypto';

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

let certCache = { keys: null, expires: 0 };

async function getGoogleKeys(forceRefresh = false) {
  if (!forceRefresh && certCache.keys && Date.now() < certCache.expires) {
    return certCache.keys;
  }
  const res = await fetch(CERTS_URL);
  if (!res.ok) throw new Error(`Failed to fetch Google certs (${res.status})`);
  const { keys } = await res.json();
  const maxAge = /max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1];
  certCache = { keys, expires: Date.now() + (maxAge ? Number(maxAge) : 3600) * 1000 };
  return keys;
}

function decodeSegment(seg) {
  return JSON.parse(Buffer.from(seg, 'base64url').toString('utf8'));
}

// Verifies signature, issuer, audience, expiry. Returns the token payload
// (email, email_verified, …) or throws a 401.
export async function verifyGoogleIdToken(credential, clientId) {
  const fail = (msg) => {
    const err = new Error(msg);
    err.status = 401;
    throw err;
  };

  if (!clientId) fail('GOOGLE_CLIENT_ID is not configured');
  const parts = String(credential || '').split('.');
  if (parts.length !== 3) fail('Malformed credential');

  let header, payload;
  try {
    header = decodeSegment(parts[0]);
    payload = decodeSegment(parts[1]);
  } catch {
    fail('Malformed credential');
  }
  if (header.alg !== 'RS256') fail('Unexpected token algorithm');

  let keys = await getGoogleKeys();
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keys = await getGoogleKeys(true); // key rotation — refetch once
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) fail('Unknown signing key');

  const key = createPublicKey({ key: jwk, format: 'jwk' });
  const ok = cryptoVerify(
    'RSA-SHA256',
    Buffer.from(`${parts[0]}.${parts[1]}`),
    key,
    Buffer.from(parts[2], 'base64url'),
  );
  if (!ok) fail('Invalid token signature');

  if (payload.iss !== 'https://accounts.google.com' && payload.iss !== 'accounts.google.com') {
    fail('Wrong token issuer');
  }
  if (payload.aud !== clientId) fail('Token issued for a different app');
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now() - 30_000) {
    fail('Token expired');
  }
  if (!payload.email || payload.email_verified !== true) fail('Email not verified');

  return payload;
}
