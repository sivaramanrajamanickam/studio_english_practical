/* The hosted studio. One Worker serves the pages, keeps the data (D1), checks who is asking, and calls the AI
   provider so that the key never reaches a browser.
   Teacher: signed cookie after the password. Pupils: only /class/<code>, which can read one class and change nothing. */
import '../js/core.js';
import '../js/ai.js';
import { callProvider, listModels, PROVIDERS } from './providers.js';
import { mcp, lesson } from './mcp.js';
import { planner } from './planner.js';
import { makeFilm, ownFilm, rawFilm, putPart, setFilm, getPart, dropFilm, filmsOf } from './film.js';
import { speech, tune } from './audio.js';
import { runQueue } from './litqueue.js';
const K = globalThis.BQ.core, AI = globalThis.BQ.ai;

const enc = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export class Fault extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
const json = (d, status, h) => new Response(JSON.stringify(d), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, h) });
const same = (a, b) => { a = enc.encode(a); b = enc.encode(b); let x = a.length ^ b.length; for (let i = 0; i < a.length; i++) x |= a[i] ^ b[i % (b.length || 1)]; return x === 0; };
const hmac = async (env, text) => b64(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode('session:' + env.TEACHER_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(text)));
export const sha = async t => b64(await crypto.subtle.digest('SHA-256', enc.encode(t)));

/* ---------- documents ---------- */
let made; const ready = env => made || (made = env.DB.prepare('CREATE TABLE IF NOT EXISTS docs (path TEXT PRIMARY KEY, coll TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL)').run().then(() => env.DB.prepare('CREATE INDEX IF NOT EXISTS docs_coll ON docs(coll)').run()).catch(e => { made = null; throw e; }));
const COLL = new Set(['projects', 'graphs', 'history', 'snaps', 'characters', 'resources', 'texts', 'images', 'audio', 'classes', 'packages', 'packs', 'usage', 'settings', 'log', 'decks', 'themes', 'proposals', 'films']);
/* a literature chapter is open to every form; a lesson only to its own */
const forClass = (p, c) => !!p.lit || +p.form === +c.form;
const okPath = p => { const m = /^([a-z]+)\/([\w.:-]{1,160})$/.exec(p || ''); if (!m || !COLL.has(m[1])) throw new Fault(400, 'That address is not allowed.'); return m[1]; };
export const db = env => ({
  async get(p) { const r = await env.DB.prepare('SELECT data, rev FROM docs WHERE path = ?').bind(p).first(); return r ? { d: JSON.parse(r.data), rev: r.rev } : null; },
  async set(p, d) { const s = JSON.stringify(d); if (s.length > 1500000) throw new Fault(413, 'This item is too large to save.'); await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(path) DO UPDATE SET data = ?3, rev = rev + 1, at = ?4').bind(p, p.split('/')[0], s, Date.now()).run(); if (/^(packages|packs|decks)\//.test(p)) await this.stamp(); },
  async swap(p, d, rev) { const r = await env.DB.prepare('UPDATE docs SET data = ?1, rev = rev + 1, at = ?2 WHERE path = ?3 AND rev = ?4').bind(JSON.stringify(d), Date.now(), p, rev).run(); return r.meta.changes === 1; },
  async many(P) { const r = await env.DB.prepare(`SELECT path, data FROM docs WHERE path IN (${P.map(() => '?').join(',')})`).bind(...P).all(); return Object.fromEntries(r.results.map(x => [x.path, JSON.parse(x.data)])); },
  async del(p) { await env.DB.prepare('DELETE FROM docs WHERE path = ?').bind(p).run(); if (/^(packages|packs|decks)\//.test(p)) await this.stamp(); },
  async list(c) { const r = await env.DB.prepare('SELECT path, data FROM docs WHERE coll = ? ORDER BY path LIMIT 2000').bind(c).all(); return r.results.map(x => Object.assign(JSON.parse(x.data), { id: x.path.slice(c.length + 1) })); },
  /* changes whenever something published changes, so class screens know when to look again */
  async stamp() { const t = Date.now(); await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(path) DO UPDATE SET data = ?3, rev = rev + 1, at = ?4').bind('meta/library', 'meta', String(t), t).run(); }
});

/* ---------- teacher sign-in ---------- */
const COOKIE = 'eq_teacher';
async function isTeacher(req, env) { const m = new RegExp('(?:^|; )' + COOKIE + '=([\\w-]+)\\.([\\w-]+)').exec(req.headers.get('cookie') || ''); if (!m) return false; return +m[1] > Date.now() && same(await hmac(env, 'teacher.' + m[1]), m[2]); }
async function login(req, env) {
  const S = db(env), ip = await sha((req.headers.get('cf-connecting-ip') || 'local') + env.TEACHER_PASSWORD), p = 'meta/try-' + ip.slice(0, 24), t = await S.get(p), now = Date.now(), n = t && now - t.d.at < 15 * 60e3 ? t.d.n : 0; if (n >= 8) throw new Fault(429, 'Too many wrong passwords. Wait 15 minutes, then try again.');
  const { password } = await body(req, 2000); if (!same(String(password || ''), env.TEACHER_PASSWORD)) { await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(path) DO UPDATE SET data = ?3, at = ?4').bind(p, 'meta', JSON.stringify({ n: n + 1, at: n ? t.d.at : now }), now).run(); throw new Fault(401, 'That password is not right.'); }
  if (t) await S.del(p); const till = now + 30 * 864e5; return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${till}.${await hmac(env, 'teacher.' + till)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict` });
}
async function body(req, max) { if (!/^application\/json/.test(req.headers.get('content-type') || '')) throw new Fault(415, 'Send JSON.'); const s = await req.text(); if (s.length > (max || 1600000)) throw new Fault(413, 'This is too large.'); try { return JSON.parse(s); } catch (e) { throw new Fault(400, 'The request was not readable.'); } }

/* ---------- points: the only way they change, and it needs the teacher ---------- */
const needs = async S => { const s = await S.get('settings/studio'); return s && s.d.needs || null; };
const perOf = async S => { const s = await S.get('settings/studio'); return s && s.d.per != null ? s.d.per : K.PER; };
export async function award(env, id, pts, why) {
  const S = db(env), N = await needs(S); pts = Math.round(+pts) || 0; if (!pts || Math.abs(pts) > 500) throw new Fault(400, 'Choose between 1 and 500 points.');
  for (let i = 0; i < 5; i++) { const c = await S.get('classes/' + id); if (!c) throw new Fault(404, 'That class was not found.'); const r = K.award(c.d, pts, String(why || '').slice(0, 120), N); if (await S.swap('classes/' + id, r.cls, c.rev)) return Object.assign({ id }, r); } throw new Fault(409, 'Two changes met at the same time. Try again.');
}
export async function step(env, id, dir) { const S = db(env), c = await S.get('classes/' + id); if (!c) throw new Fault(404, 'That class was not found.'); const n = K.stepLevel(c.d, dir > 0 ? 1 : -1, await needs(S)); return n ? award(env, id, n, dir > 0 ? 'Teacher unlocked the next level' : 'Dropped back one level') : { id, from: 0, to: 0, cls: c.d }; }

/* ---------- the classroom link ---------- */
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', code = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => ABC[x % ABC.length]).join('');
async function classByCode(S, c) { if (!/^[a-z0-9]{12}$/.test(c)) return null; const m = await S.get('meta/code-' + c); if (!m) return null; const k = await S.get('classes/' + m.d.id); return k && k.d.code === c ? Object.assign({}, k.d, { id: m.d.id }) : null; }
async function newCode(env, id) { const S = db(env), c = await S.get('classes/' + id); if (!c) throw new Fault(404, 'That class was not found.'); const k = code(); if (c.d.code) await S.del('meta/code-' + c.d.code); await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?, ?, ?, 1, ?)').bind('meta/code-' + k, 'meta', JSON.stringify({ id }), Date.now()).run(); c.d.code = k; await S.set('classes/' + id, c.d); return { code: k }; }
const clean = x => Array.isArray(x) ? x.map(clean) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'note').map(([k, v]) => [k, clean(v)])) : x;
const CLIPS = 12; // sounds sent in one answer
async function publicClass(env, c, rest) {
  const S = db(env), set = await S.get('settings/studio'), N = set && set.d.needs || K.LEVELS.map(l => l.need), level = K.levelFor(c.points || 0, N), per = set && set.d.per != null ? set.d.per : K.PER, shut = (what, id) => { throw new Fault(403, K.lockOf(c, id, per) === 'week' ? `This ${what} is still locked. It opens in Week ${K.weekOf(id)}.` : `This ${what} is still locked. Your class opens it with ${K.needOf(c, id, per)} points.`, 'locked'); };
  if (!rest.length) { const lib = await env.DB.prepare("SELECT data FROM docs WHERE path = 'meta/library'").first(), last = (c.log || [])[0]; let look = c.look || set && set.d.look || 'shounen', theme; if (look.startsWith('t_')) { const t = await S.get('themes/' + look); if (t) theme = t.d.spec; else look = 'shounen'; } return { look, theme, per, open: c.open || [], week: c.week || 1, from: c.from || 1, name: c.name, form: c.form, points: c.points || 0, level, needs: N, lib: lib ? lib.data : '0', now: c.now || null, last: last ? { at: last.at, pts: last.pts, why: last.why } : null }; }
  if (rest[0] === 'items') { const seen = new Set(), short = l => { if (!l) return undefined; if (!seen.has(l.book)) { seen.add(l.book); return l; } return { book: l.book, n: l.n, name: l.name }; }; /* the picture and the looks of a book travel once, with its first chapter */
    const L = (await S.list('packages')).filter(p => forClass(p, c)).sort((a, b) => (a.lit ? +a.lit.n : 0) - (b.lit ? +b.lit.n : 0)).map(p => { const more = !p.lit || !seen.has(p.lit.book); return { p, more, lit: short(p.lit) }; }).map(({ p, more, lit }) => ({ kind: 'lesson', lit, id: p.id, title: p.title, zh: p.titleZh, week: p.week, lesson: p.lesson || '', v: p.v, cover: more && p.cover || null })); const r = await env.DB.prepare("SELECT path FROM docs WHERE coll = 'decks' AND path LIKE ? AND json_type(data, '$.deck') = 'object' ORDER BY path").bind(`decks/L${+c.form}%`).all(); return { items: L.concat(r.results.map(x => { const id = x.path.slice(6), l = lesson(id) || { t: id, u: '' }; return { kind: 'slides', id, title: l.t, unit: l.u, week: l.week || 0, sp: l.sp || [] }; })) }; }
  if (rest[0] === 'lesson') { const p = await S.get('packages/' + rest[1]), k = p && forClass(p.d, c) && await S.get('packs/' + rest[1]); if (!k) throw new Fault(404, 'This lesson is not open to your class.'); if (!K.isOpen(c, { ...p.d, id: rest[1] }, per)) shut(p.d.lit ? 'chapter' : 'lesson', { ...p.d, id: rest[1] }); const ids = level >= 3 ? K.clipIds(k.d, level) : []; if (rest[2] === 'clips') { const at = Math.max(0, parseInt(rest[3], 10) || 0) * CLIPS, some = ids.slice(at, at + CLIPS); if (!some.length) throw new Fault(404, 'Not found.'); const a = await env.DB.prepare(`SELECT path, data FROM docs WHERE path IN (${some.map(() => '?').join(',')})`).bind(...some.map(i => 'audio/' + i)).all(); return new Response(`{${a.results.map(x => JSON.stringify(x.path.slice(6)) + ':' + x.data).join(',')}}`, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }); } return { pack: k.d, level, clipPages: Math.ceil(ids.length / CLIPS), films: level >= 6 ? (await filmsOf(env, rest[1], true)).map(f => ({ id: f.id, parts: f.parts, sec: f.sec })) : [] }; }
  if (rest[0] === 'film') { const f = level >= 6 && /^[\w.:-]{3,120}$/.test(rest[1] || '') && await S.get('films/' + rest[1]), p = f && f.d.on && f.d.state === 'ready' && await S.get('packages/' + f.d.project); if (!p || !forClass(p.d, c) || !/^\d{1,2}$/.test(rest[2] || '')) throw new Fault(404, 'This clip is not open to your class.'); if (!K.isOpen(c, { ...p.d, id: f.d.project }, per)) shut('clip', { ...p.d, id: f.d.project }); return getPart(env, rest[1], rest[2]); }
  if (rest[0] === 'slides') { const d = new RegExp(`^L${+c.form}\\d{3}$`).test(rest[1] || '') && await S.get('decks/' + rest[1]); if (!d || !d.d.deck) throw new Fault(404, 'These slides are not open to your class.'); if (!K.isOpen(c, { id: rest[1] }, per)) shut('slide deck', { id: rest[1] }); return { deck: clean(d.d.deck) }; }
  throw new Fault(404, 'Not found.');
}

/* ---------- AI: key kept encrypted on the server, limits checked here ---------- */
const boxKey = async env => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('keys:' + env.TEACHER_PASSWORD)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function provider(env) { const S = db(env), s = await S.get('meta/provider'); if (!s) return null; try { const k = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(s.d.iv) }, await boxKey(env), un64(s.d.box)); return { name: s.d.name, model: s.d.model, key: new TextDecoder().decode(k), end: s.d.end }; } catch (e) { return null; } }
async function setProvider(env, b) { const old = await provider(env); if (!PROVIDERS[b.name]) throw new Fault(400, 'Choose a provider.'); const key = String(b.key || (old && old.name === b.name ? old.key : '')).trim(); if (key.length < 10) throw new Fault(400, 'Paste the API key.'); const model = String(b.model || PROVIDERS[b.name].model).trim().replace(/^models\//, ''); if (!/^[\w.:-]{2,80}$/.test(model)) throw new Fault(400, 'That model name is not valid.'); const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await boxKey(env), enc.encode(key));
  await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(path) DO UPDATE SET data = ?3, at = ?4').bind('meta/provider', 'meta', JSON.stringify({ name: b.name, model, iv: b64(iv), box: b64(box), end: key.slice(-4) }), Date.now()).run(); return status(env); }
const status = async env => { const p = await provider(env); return p ? { name: p.name, label: PROVIDERS[p.name].label, model: p.model, end: p.end } : null; };
export const usageMonth = () => month(), usageDay = () => day(); const month = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 7), day = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
export async function ask(env, q) { // {task, prompt, system, json, images, project}
  const S = db(env), p = await provider(env); if (!p) throw new Fault(409, 'No AI key is connected yet. Add one in Usage and limits.', 'no_key'); if (!q.prompt || String(q.prompt).length > 400000) throw new Fault(400, 'The request was empty or too long.');
  const set = (await S.get('settings/studio') || { d: {} }).d, path = 'usage/' + month(), task = String(q.task || 'other').replace(/[^\w-]/g, '').slice(0, 30), project = q.project ? String(q.project).slice(0, 80) : '';
  // the request and a careful guess of its price are counted before it is sent, so two at once cannot slip past a limit
  if (q.best && p.name === 'gemini') p.model = AI.PRO; const guess = AI.textGuess(p.model, String(q.prompt).length + String(q.system || '').length, task) + (q.images || []).length * .002;
  let use; for (let i = 0; ; i++) { const u = await S.get(path) || { d: {}, rev: 0 }, g = AI.gate(set, u.d, guess); if (!g.ok) throw new Fault(429, g.why, 'limit'); const text = AI.spent(u.d).text; use = AI.count(u.d, project, task, 0, 0, day()); use.text = text + guess; if (u.rev ? await S.swap(path, use, u.rev) : await S.set(path, use).then(() => true)) break; if (i > 4) throw new Fault(409, 'The studio is busy. Try again.'); }
  const settle = async (tokens, real) => { try { for (let i = 0; i < 6; i++) { const u = await S.get(path); u.d.tokens = (u.d.tokens || 0) + tokens; u.d.text = Math.max(0, Math.round((u.d.text - guess + real) * 1e6) / 1e6); if (await S.swap(path, u.d, u.rev)) { use = u.d; break; } } } catch (e) { console.warn(e.message); } };
  let r; try { r = await callProvider(p, q, env); } catch (e) { if (['provider', 'credit', 'place'].includes(e.code) && !e.maybe) await settle(0, 0); throw e; } await settle(r.tokens, AI.textCost(p.model, r.inn, r.out)); return { text: r.text, cut: r.cut, usage: use, tokens: r.tokens };
}

/* ---------- routes ---------- */
const OPEN = /^\/(login\.html|class\.html|icon\.svg|manifest\.webmanifest|css\/(studio|slides|class|lit)\.css|js\/(core|art|anime|world|litart|litart-arthur|litart-sea|litart-heaven|litart-china|litart-tales|litart-greece|litart-world|sound|player|slides|class|login)\.js)$/;
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
async function page(req, env, path, h) { const r = await env.ASSETS.fetch(new Request(new URL(path, req.url), { headers: req.headers })); const x = new Response(r.body, r); x.headers.set('content-security-policy', CSP); x.headers.set('x-content-type-options', 'nosniff'); x.headers.set('referrer-policy', 'no-referrer'); x.headers.set('permissions-policy', 'microphone=(self), camera=()'); for (const k in h || {}) x.headers.set(k, h[k]); return x; }
async function route(req, env, ctx) {
  const u = new URL(req.url), p = u.pathname, M = req.method;
  if (!env.TEACHER_PASSWORD || env.TEACHER_PASSWORD.length < 10) return new Response(env.TEACHER_PASSWORD ? 'Almost ready. The TEACHER_PASSWORD secret is shorter than 10 characters. In Cloudflare, open this Worker, choose Settings, press the pencil beside TEACHER_PASSWORD, and enter a longer one.' : 'Almost ready. In Cloudflare, open this Worker, choose Settings, then Variables and Secrets, and add a secret named TEACHER_PASSWORD with at least 10 characters.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  await ready(env); const S = db(env);
  if (p.startsWith('/api/pupil/')) { if (M !== 'GET') throw new Fault(405, 'Pupil screens can only read.'); const [c, ...rest] = p.slice(11).split('/'), k = await classByCode(S, c); if (!k) throw new Fault(404, 'This classroom link is not active. Ask your teacher for the new one.'); const a = await publicClass(env, k, rest); return a instanceof Response ? a : json(a); }
  if (/^\/class\/[a-z0-9]+$/.test(p) && M === 'GET') return page(req, env, '/class.html', { 'x-robots-tag': 'noindex' });
  if (p.startsWith('/mcp/')) return mcp(req, env, p.slice(5), ctx);
  if (p.startsWith('/planner/')) return planner(req, env, p.slice(9));
  if (OPEN.test(p) && M === 'GET') return page(req, env, p);
  if (M !== 'GET') { const o = req.headers.get('origin'); if (o && o !== u.origin) throw new Fault(403, 'This request came from another site.'); }
  if (p === '/api/login' && M === 'POST') return login(req, env);
  const T = await isTeacher(req, env);
  if (!T) { if (p.startsWith('/api/')) throw new Fault(401, 'Please sign in again.', 'signin'); if (['/', '/index.html', '/points', '/points.html'].includes(p)) return Response.redirect(u.origin + '/login.html' + (p.startsWith('/points') ? '#points' : ''), 302); throw new Fault(404, 'Not found.'); }
  if (p === '/api/logout' && M === 'POST') return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  if (p === '/api/me') return json({ ok: true, provider: await status(env), claude: !!(await S.get('meta/mcp')) });
  if (p === '/api/doc') { const q = u.searchParams.get('p'); okPath(q); if (M === 'GET') { const r = await S.get(q); return json({ d: r ? r.d : null }); }
    if (M === 'PUT') { const d = await body(req); if (/^(usage|films)\//.test(q)) return json({ ok: true }); if (q.startsWith('classes/')) { const id = q.slice(8), old = await S.get(q); if (old) Object.assign(d, { points: old.d.points, level: old.d.level, log: old.d.log, code: old.d.code, now: old.d.now, open: old.d.open, week: old.d.week || 1, from: old.d.from || 1 }); else { d.points = d.points || 0; } delete d.id; await S.set(q, d); if (!d.code) await newCode(env, id); return json({ ok: true, d: (await S.get(q)).d }); } if (q === 'settings/studio') { const o = await S.get(q); if (o && o.d.needs) d.needs = o.d.needs; if (o && o.d.per != null) d.per = o.d.per; if (o && (o.d.lookAt || 0) > (d.lookAt || 0)) { d.look = o.d.look; d.lookAt = o.d.lookAt; } } await S.set(q, d); return json({ ok: true }); }
    if (M === 'DELETE') { if (q.startsWith('classes/')) { const c = await S.get(q); if (c && c.d.code) await S.del('meta/code-' + c.d.code); } if (q.startsWith('films/')) return json(await dropFilm(env, q.slice(6))); if (q.startsWith('projects/')) for (const f of await filmsOf(env, q.slice(9))) await dropFilm(env, f.id); await S.del(q); return json({ ok: true }); } }
  const F = /^\/api\/film\/([\w.:-]{3,120})\/(raw|\d{1,2})$/.exec(p); if (F && M === 'GET') return F[2] === 'raw' ? rawFilm(env, F[1]) : getPart(env, F[1], F[2]); if (F && M === 'PUT') return json(await putPart(env, F[1], +F[2], await req.text()));
  if (p === '/api/list' && M === 'GET') { const c = u.searchParams.get('c'); if (!COLL.has(c)) throw new Fault(400, 'That address is not allowed.'); const n = c === 'graphs' || c === 'packs' || c === 'images' || c === 'audio' || c === 'snaps' ? 12 : 120, a = u.searchParams.get('after') || '', x = await env.DB.prepare(`SELECT path, ${c === 'decks' && !u.searchParams.has('full') ? "json_remove(data, '$.old')" : 'data'} AS data FROM docs WHERE coll = ? AND path > ? ORDER BY path LIMIT ${n}`).bind(c, c + '/' + a).all(), L = x.results; return new Response(`{"docs":[${L.map(q => `{"id":${JSON.stringify(q.path.slice(c.length + 1))},"d":${q.data}}`).join(',')}],"next":${L.length === n ? JSON.stringify(L[n - 1].path.slice(c.length + 1)) : 'null'}}`, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); }
  if (M === 'POST') { const b = p === '/api/ai' ? await body(req, 12e6) : p === '/api/film' ? await body(req, 3e6) : await body(req, 20000);
    if (p === '/api/award') return json(await award(env, String(b.id), b.pts, b.why)); if (p === '/api/step') return json(await step(env, String(b.id), +b.dir)); if (p === '/api/code') return json(await newCode(env, String(b.id)));
    if (p === '/api/now') { for (let i = 0; i < 4; i++) { const c = await S.get('classes/' + b.id); if (!c) throw new Fault(404, 'That class was not found.'); c.d.now = b.kind ? { kind: b.kind === 'slides' ? 'slides' : 'lesson', id: String(b.item).slice(0, 80), at: Date.now() } : { kind: '', at: Date.now() };
        /* what the teacher shows is open from then on, so the pupils can go back to it */
        if (b.kind) { const id = String(b.item).slice(0, 80), k = b.kind === 'slides' ? null : await S.get('packages/' + id), x = Object.assign({}, k && k.d, { id }); if (!K.isOpen(c.d, x, await perOf(S))) c.d.open = [...(c.d.open || []), K.lockKey(x)]; }
        if (await S.swap('classes/' + b.id, c.d, c.rev)) return json({ ok: true, now: c.d.now, open: c.d.open || [] }); } throw new Fault(409, 'Try again.'); }
    if (p === '/api/open') { const k = String(b.key || '').slice(0, 80); if (!/^[\w.:-]+$/.test(k)) throw new Fault(400, 'Choose a lesson.'); for (let i = 0; i < 4; i++) { const c = await S.get('classes/' + b.id); if (!c) throw new Fault(404, 'That class was not found.'); c.d.open = (c.d.open || []).filter(x => x !== k).concat(b.on ? k : []); if (await S.swap('classes/' + b.id, c.d, c.rev)) return json({ ok: true, open: c.d.open }); } throw new Fault(409, 'Try again.'); }
    if (p === '/api/week') { /* one class, or every class of its form */
      const w = Math.round(+b.week); if (!(w >= 1 && w <= 42)) throw new Fault(400, 'Choose Week 1 to 42.'); const one = await S.get('classes/' + b.id); if (!one) throw new Fault(404, 'That class was not found.'); const ids = b.all ? (await S.list('classes')).filter(c => c.form === one.d.form).map(c => c.id) : [String(b.id)], out = {};
      for (const id of ids) for (let i = 0; ; i++) { const c = await S.get('classes/' + id); if (!c) break; c.d.week = w; if (b.from) c.d.from = w; if ((c.d.from || 1) > w) c.d.from = w; if (await S.swap('classes/' + id, c.d, c.rev)) { out[id] = { week: w, from: c.d.from || 1 }; break; } if (i > 3) throw new Fault(409, 'Try again.'); }
      return json({ ok: true, classes: out }); }
    if (p === '/api/per') { const n = Math.round(+b.per); if (!(n >= 0 && n <= 1000) || b.per === '' || b.per == null) throw new Fault(400, 'Choose between 0 and 1000 points.'); const s = await S.get('settings/studio') || { d: {} }; s.d.per = n; await S.set('settings/studio', s.d); await S.stamp(); return json({ ok: true, per: n }); }
    if (p === '/api/needs') { const N = Array.isArray(b.needs) ? b.needs.map(x => Math.round(+x)) : []; if (N.length !== 6 || N[0] !== 0 || N.some((x, i) => !(x >= 0 && x <= 100000) || i && x <= N[i - 1])) throw new Fault(400, 'Each level needs more points than the one before it.'); const s = await S.get('settings/studio') || { d: {} }; s.d.needs = N; await S.set('settings/studio', s.d); return json({ ok: true, needs: N }); }
    if (p === '/api/speech') return speech(env, b); if (p === '/api/tune') return tune(env, b);
    if (p === '/api/film') return json(await makeFilm(env, b)); if (p === '/api/film/own') return json(await ownFilm(env, b)); if (p === '/api/film/set') return json(await setFilm(env, b));
    if (p === '/api/ai') return json(await ask(env, b)); if (p === '/api/provider') return json({ provider: await setProvider(env, b) }); if (p === '/api/provider/remove') { await S.del('meta/provider'); return json({ provider: null }); } if (p === '/api/models') { const k = await provider(env); if (!k) throw new Fault(409, 'Add a key first.'); return json({ models: await listModels(k, env) }); }
    if (p === '/api/claude') { if (b.off) { await S.del('meta/mcp'); return json({ ok: true }); } const t = b64(crypto.getRandomValues(new Uint8Array(32))); await env.DB.prepare('INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(path) DO UPDATE SET data = ?3, at = ?4').bind('meta/mcp', 'meta', JSON.stringify({ h: await sha(t) }), Date.now()).run(); return json({ url: `${u.origin}/mcp/${t}` }); } }
  if (M === 'GET' && !p.startsWith('/api/')) return page(req, env, p === '/' ? '/index.html' : p === '/points' ? '/points.html' : p);
  throw new Fault(404, 'Not found.');
}
export default { async fetch(req, env, ctx) { try { return await route(req, env, ctx); } catch (e) { if (!(e instanceof Fault)) console.error(e && e.stack || e); const s = e instanceof Fault ? e.status : 500; return json({ error: e instanceof Fault ? e.message : 'The studio had a problem. Your saved work is safe. Try again.', code: e.code || '' }, s); } },
  /* once a minute (wrangler.jsonc): the queue that writes literature chapters. It does nothing unless it was started */
  async scheduled(ev, env, ctx) { await ready(env); await runQueue(env); } };
