// Investments backend — the no-code portfolio editor.
// GET → { items: [{name, url, stage}], sha } parsed from portfolio.html.
// PUT → { items, sha } — rebuild the ul.plist rows and commit.

import { checkOrigin } from './_lib/config.js';
import { requireSession } from './_lib/session.js';
import { getFile, putFile } from './_lib/github.js';
import { parseInvestments, renderInvestments } from './_lib/htmledit.js';

const PAGE = 'portfolio.html';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const session = requireSession(req);

    if (req.method === 'GET') {
      const { text, sha } = await getFile(PAGE);
      return res.status(200).json({ items: parseInvestments(text), sha });
    }

    if (req.method === 'PUT') {
      checkOrigin(req);
      const { items, sha } = req.body || {};
      if (typeof sha !== 'string') return res.status(400).json({ error: 'Bad request' });
      const { text } = await getFile(PAGE);
      const next = renderInvestments(text, items);
      if (next === text) return res.status(200).json({ ok: true, unchanged: true, sha });
      const result = await putFile(
        PAGE,
        next,
        sha,
        `Admin: update portfolio investments (${items.length} ${items.length === 1 ? 'company' : 'companies'})\n\n` +
          `Published from the admin portal by ${session.email}.`,
      );
      return res.status(200).json({ ok: true, ...result });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Internal error' });
  }
}
