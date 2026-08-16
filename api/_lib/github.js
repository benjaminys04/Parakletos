// Thin GitHub Contents API client. Every admin save is a real commit on
// main, so the Vercel deploy and the Translate Action fire exactly as if
// the file had been edited by hand.

import { REPO, BRANCH } from './config.js';

function token() {
  const t = process.env.GH_TOKEN;
  if (!t) {
    const err = new Error('GH_TOKEN is not configured in the Vercel env');
    err.status = 500;
    throw err;
  }
  return t;
}

async function gh(path, init = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'parakletos-admin',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json()).message || '';
    } catch {}
    const err = new Error(
      res.status === 409 || res.status === 422
        ? 'The page changed on GitHub since you loaded it — reload the admin and re-apply your edit.'
        : `GitHub API error ${res.status}${detail ? `: ${detail}` : ''}`,
    );
    err.status = res.status === 409 || res.status === 422 ? 409 : 502;
    throw err;
  }
  return res.json();
}

// → { text, sha }
export async function getFile(path) {
  const data = await gh(`/repos/${REPO}/contents/${encodeURIComponent(path)}?ref=${BRANCH}`);
  return {
    text: Buffer.from(data.content, 'base64').toString('utf8'),
    sha: data.sha,
  };
}

// Commits `text` over the blob `sha` we loaded from. GitHub rejects the
// write if the file moved underneath us, which is our concurrency check.
export async function putFile(path, text, sha, message, authorEmail) {
  const data = await gh(`/repos/${REPO}/contents/${encodeURIComponent(path)}`, {
    method: 'PUT',
    body: JSON.stringify({
      message,
      content: Buffer.from(text, 'utf8').toString('base64'),
      sha,
      branch: BRANCH,
      committer: { name: 'Parakletos Admin', email: authorEmail || 'benjamin.shi.contact@gmail.com' },
    }),
  });
  return { sha: data.content.sha, commitUrl: data.commit?.html_url || null };
}
