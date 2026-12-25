/* The teacher's order of 25 December 2026: approve every literature chapter that was written by then. It is carried out here once, a few chapters
   a minute, because one chapter copy takes a good part of the time that Cloudflare's free plan gives a run.
   It saves the same two documents as the Approve button on the book page. When a class may open a chapter is decided elsewhere, by its points.
   A draft written or changed after the order waits for the teacher as before, and a chapter that the teacher closes later stays closed.
   settings/litorder: { i, tries, busy, opened, later, failed, done }    i is the place in the list of all chapters */
import { db } from './index.js';
const LIT = globalThis.BQ.lit, KEY = 'settings/litorder', GIVEN = Date.UTC(2026, 11, 25, 9, 20), EACH = 4, LOST = 3 * 60e3, TRIES = 5;
const SHOW = { name: 'English Quest', zh: '英语探索队', bye: 'See you on the next quest!', byeZh: '下次探索再见！' };
const all = () => LIT.BOOKS.flatMap(b => [...new Set([...b.fixed, ...Object.keys(b.beats || {}).map(Number)])].sort((x, y) => x - y).map(n => ({ b, n, id: LIT.idOf(b, n) })));

export async function carryOut(env) {
  const S = db(env), now = Date.now(); let o = await S.get(KEY); if (o && (o.d.done || o.d.busy && now - o.d.busy < LOST)) return;
  if (!o) { await env.DB.prepare("INSERT OR IGNORE INTO docs (path, coll, data, rev, at) VALUES (?, 'settings', ?, 1, ?)").bind(KEY, JSON.stringify({ i: 0, tries: 0, opened: 0, later: [], failed: [] }), now).run(); o = await S.get(KEY); }
  const d = o.d, list = all(); let rev = o.rev; const keep = async () => { if (!await S.swap(KEY, d, rev)) return false; rev++; return true; };
  /* tries is written down first: a run that is cut off leaves its mark, and one bad chapter cannot hold up the rest */
  for (let k = 0; k < EACH && d.i < list.length; k++) {
    const { b, n, id } = list[d.i]; d.busy = Date.now(); d.tries = (d.tries || 0) + 1; if (d.tries > TRIES) d.failed.push(id); if (!await keep()) return;
    if (d.tries <= TRIES && !await S.get('packages/' + id)) {
      const w = b.fixed.has(n) ? null : await S.get(`settings/${id}`), whole = b.fixed.has(n) || w && w.d.c && w.d.c.scenes.length === 8 && w.d.c.questions.length >= 5;
      if (!whole || w && w.d.at > GIVEN) d.later.push(id);
      else { if (w) LIT.write.put(b, w.d.c); const p = LIT.chapter(b, n), set = await S.get('settings/studio'); p.show = set && set.d.show || SHOW; await S.set('packs/' + id, p); await S.set('packages/' + id, LIT.card(b, n, 1)); d.opened++; }
    }
    d.i++; d.tries = 0;
  }
  d.busy = 0; if (d.i >= list.length) d.done = Date.now(); await keep();
}
