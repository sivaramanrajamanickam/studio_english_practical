/* Read-only address for the teacher's monthly Drive backup (js/drive-backup.js). The address is a long secret, and only its hash is kept.
   It can read saved work and note when a backup finished, and nothing else. It never gives the AI key, sign-in data or other secrets,
   which are all in "meta". Texts go out as they are stored, because the free plan allows little work per request. */
import '../js/core.js';
import '../js/backuplib.js';
import { Fault, COLL, db, sha } from './index.js';
import { getPart } from './film.js';
import { reelStream } from './movie.js';
const { RUNNING } = globalThis.BQ.backuplib, OK = /^([a-z]+)\/[\w.:-]{1,160}$/, good = p => { const m = OK.exec(p); return m && COLL.has(m[1]) && !RUNNING.test(p); }, head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
export async function backup(req, env, token) {
  const S = db(env), m = await S.get('meta/drive'); if (!m || token.length < 40 || await sha(token) !== m.d.h) throw new Fault(404, 'Not found.'); if (req.method !== 'POST') return new Response(null, { status: 405 });
  const t = await req.text(); if (t.length > 30000) throw new Fault(413, 'Too much at once.'); let b; try { b = JSON.parse(t); } catch (e) { throw new Fault(400, 'Not readable.'); }
  if (b.reel) return reelStream(env, String(b.reel));
  if (b.film) { if (!await S.get('films/' + String(b.film[0]))) throw new Fault(404, 'Not found.'); return getPart(env, String(b.film[0]), +b.film[1]); }
  if (b.done) { const o = await S.get('settings/backup'); await S.set('settings/backup', Object.assign({}, o && o.d, { drive: { at: Date.now(), saved: Math.max(0, +b.done.saved || 0), same: Math.max(0, +b.done.same || 0) } })); return new Response('{"ok":true}', { headers: head }); }
  if (Array.isArray(b.paths)) { const P = b.paths.map(String).filter(good).slice(0, 90); if (!P.length) throw new Fault(400, 'Nothing was asked for.'); const r = await env.DB.prepare(`SELECT path, data FROM docs WHERE path IN (${P.map(() => '?').join(',')}) ORDER BY path`).bind(...P).all();
    return new Response(`{"items":[${r.results.map(x => { const id = JSON.stringify(x.path.slice(x.path.indexOf('/') + 1)); return `{"p":${JSON.stringify(x.path)},"d":${x.data === '{}' ? `{"id":${id}}` : `{"id":${id},${x.data.slice(1)}`}}`; }).join(',')}]}`, { headers: head }); }
  const [I, P] = await env.DB.batch(["SELECT path, at, length(data) AS n FROM docs WHERE coll <> 'meta' ORDER BY path", "SELECT substr(path, 10) AS id, json_extract(data, '$.lesson') AS lesson, json_extract(data, '$.form') AS form, json_extract(data, '$.title') AS title FROM docs WHERE coll = 'projects'"].map(q => env.DB.prepare(q)));
  return new Response(JSON.stringify({ items: I.results.filter(x => good(x.path)).map(x => [x.path, x.at, x.n]), projects: P.results, books: Object.fromEntries(globalThis.BQ.lit.BOOKS.map(b => [b.id, b.title])) }), { headers: head });
}
