// Wording editor backend.
// GET → the editable model of every configured page (blocks + SEO fields),
//       read fresh from GitHub main so the portal never trails a commit.
// PUT → { path, sha, edits, title?, description? } — apply + commit.
//       The commit lands on main, so Vercel redeploys and the Translate
//       Action re-generates the eight language versions automatically.

import { PAGES, BLOCK_LABELS, PLAIN_BLOCKS, checkOrigin } from './_lib/config.js';
import { requireSession } from './_lib/session.js';
import { getFile, putFile } from './_lib/github.js';
import {
  extractBlocks,
  getTitle,
  getMetaDescription,
  applyEdits,
  sanitizeEdits,
} from './_lib/htmledit.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const session = requireSession(req);

    if (req.method === 'GET') {
      const pages = await Promise.all(
        PAGES.map(async ({ path, label }) => {
          const { text, sha } = await getFile(path);
          return {
            path,
            label,
            sha,
            title: getTitle(text),
            description: getMetaDescription(text),
            blocks: extractBlocks(text).map((b) => ({
              ...b,
              label: BLOCK_LABELS[b.id] || b.id,
              plain: PLAIN_BLOCKS.has(b.id),
            })),
          };
        }),
      );
      return res.status(200).json({ pages });
    }

    if (req.method === 'PUT') {
      checkOrigin(req);
      const { path, sha, edits, title, description } = req.body || {};
      const page = PAGES.find((p) => p.path === path);
      if (!page || typeof sha !== 'string') {
        return res.status(400).json({ error: 'Bad request' });
      }
      const changed = Object.keys(edits || {}).length;
      if (!changed && !title && !description) {
        return res.status(400).json({ error: 'Nothing to publish' });
      }
      const { text } = await getFile(path);
      const next = applyEdits(text, { edits, title, description }, PLAIN_BLOCKS);
      // What actually got written, after sanitizing — the editor adopts
      // these as its new baselines so it never shows formatting that the
      // save silently dropped.
      const saved = {
        edits: sanitizeEdits(edits || {}, PLAIN_BLOCKS),
        title: typeof title === 'string' && title.trim() ? title.trim() : undefined,
        description:
          typeof description === 'string' && description.trim() ? description.trim() : undefined,
      };
      if (next === text) return res.status(200).json({ ok: true, unchanged: true, sha, saved });
      const labels = Object.keys(edits || {}).map((id) => BLOCK_LABELS[id] || id);
      const result = await putFile(
        path,
        next,
        sha,
        `Admin: update wording on ${path}\n\n` +
          (labels.length ? `Blocks: ${labels.join(', ')}\n` : '') +
          `Published from the admin portal by ${session.email}.`,
      );
      return res.status(200).json({ ok: true, ...result, saved });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Internal error' });
  }
}
