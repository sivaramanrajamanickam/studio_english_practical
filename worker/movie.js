/* Video Animation. The plan of a film is an ordinary document (movies/<id>). Each video of it is a small record here (reels/<id>),
   and the video itself lies only in the teacher's Google Drive, reached through the teacher's own script (js/drive-video.js).
   Only the signed-in teacher can make a paid clip or allow a class to watch. A class gets the pieces through this server,
   which checks the permission each time, so the Drive files stay private. */
import '../js/core.js';
import '../js/ai.js';
import '../js/art.js';
import '../js/sound.js';
import '../js/movie.js';
import { Fault, db } from './index.js';
import { google, money, generate, fetchClip } from './film.js';
const AI = globalThis.BQ.ai, OK = /^[\w-]{1,60}$/, REEL = /^[\w.-]{3,140}$/, PIECE = 3000000, MAX = 24e6;
const one = async (env, id) => { const m = OK.test(id || '') && await db(env).get('movies/' + id); if (!m) throw new Fault(404, 'That film was not found.'); return m.d; };
const reel = async (env, id) => { const r = REEL.test(id || '') && await db(env).get('reels/' + id); if (!r) throw new Fault(404, 'That video was not found.'); return r.d; };
export const reelsOf = async (env, movie) => (await env.DB.prepare("SELECT path, data FROM docs WHERE coll = 'reels' AND json_extract(data, '$.movie') = ? ORDER BY path").bind(movie).all()).results.map(x => Object.assign(JSON.parse(x.data), { id: x.path.slice(6) }));

/* ---------- the teacher's Drive ---------- */
const HOST = env => env.TEST_PLANNER_BASE || 'https://script.google.com';
async function drive(env, a, args, link) {
  const S = db(env), k = await S.get('meta/drive'), w = link || ((await S.get('meta/filmdrive')) || { d: {} }).d.link; if (!k || !w) throw new Fault(409, 'Connect your Google Drive first. The steps are at the top of Video Animation.', 'no_drive');
  let r; try { r = await fetch(`${HOST(env)}/macros/s/${w}/exec`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ a, key: k.d.h }, args)), signal: AbortSignal.timeout(280000) }); } catch (e) { throw new Fault(502, 'Your Google Drive script did not answer. Try again in a minute.', 'drive'); } return r;
}
async function told(r) { let d; try { d = JSON.parse(await r.text()); } catch (e) { throw new Fault(502, 'Google did not answer as expected. In the script, choose Deploy, Manage deployments, and check that “Who has access” is “Anyone”.', 'drive'); } if (d.error === 'refused') throw new Fault(409, 'Your Google script has an old address. Open its first file and paste the script from Settings and backup again.', 'drive'); if (d.error) throw new Fault(502, d.error, 'drive'); return d.ok; }
export async function connect(env, b) {
  const S = db(env); if (b.off) { await S.del('meta/filmdrive'); return { ok: true }; } const m = /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/(AKfycb[\w-]{20,150})\/exec$/.exec(String(b.url || '').trim()); if (!m) throw new Fault(400, 'This is not the web app address. It starts with https://script.google.com/macros/s/ and ends with /exec.');
  if (!await S.get('meta/drive')) throw new Fault(409, 'Set up the monthly backup first, in Settings and backup. The films use the same script.'); const r = await told(await drive(env, 'hello', {}, m[1])); await S.set('meta/filmdrive', { link: m[1], folder: r.folder }); return { folder: r.folder };
}
export const driveOf = async env => { const w = await db(env).get('meta/filmdrive'); return w && await db(env).get('meta/drive') ? { folder: w.d.folder } : null; };

/* ---------- videos ---------- */
const folder = (m, id) => `${String(m.title || 'Film').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)} (${id.slice(-5)})`;
const named = (r, m) => { const i = m.scenes.findIndex(s => s.id === r.scene); return `${r.scene === 'all' ? 'Moving comic' : `Scene ${String(i + 1).padStart(2, '0')}`} ${r.id.split('.').pop()}.${r.mime === 'video/webm' ? 'webm' : 'mp4'}`; };
const start = async (env, b, extra) => { const id = String(b.movie || ''), m = await one(env, id); if (b.scene !== 'all' && !m.scenes.some(s => s.id === b.scene)) throw new Fault(404, 'That scene is not in the film any more.'); const rid = `${id}.${b.scene}.${Date.now().toString(36)}`; return { m, rid, r: Object.assign({ movie: id, scene: b.scene, at: Date.now(), mime: 'video/mp4', cost: 0 }, extra) }; };
/* {movie, scene, sec, res, price, prompt, image, first}: first is the last picture of the scene before, when the film goes straight on. The price was shown and agreed */
export async function makeReel(env, b) {
  const p = await google(env), S = db(env), sec = +b.sec, res = String(b.res), cost = AI.filmCost(sec, res), text = String(b.prompt || '').trim(), image = String(b.image || ''), first = String(b.first || ''); if (!cost) throw new Fault(400, 'Choose a length and a picture size from the list.'); if (+b.price !== cost) throw new Fault(409, 'The price has changed. Reload the studio and look again.'); if (text.length < 20 || text.length > 15000 || !/^[\w+/=]{100,2800000}$/.test(image) || first && !/^[\w+/=]{100,2800000}$/.test(first)) throw new Fault(400, 'The description or the starting picture cannot be used.');
  const { rid, r } = await start(env, b, { sec, res, cost, dry: true, state: 'making' }); await told(await drive(env, 'hello')); // no money is spent on a clip that could not be kept
  let usage = await money(env, 'films', cost, 'film'); await S.set('reels/' + rid, r); let c; try { c = await generate(env, p, { sec, res, text, image, first }); } catch (e) { if (e.refund) { usage = await money(env, 'films', -cost); await S.del('reels/' + rid); } else { r.state = 'failed'; await S.set('reels/' + rid, r); } throw e; }
  Object.assign(r, { state: 'made', google: c.file || '', mime: c.mime }); await S.set('reels/' + rid, r); return { id: rid, reel: r, usage, data: c.file ? undefined : c.data };
}
/* a video from the teacher's computer, or the moving comic that the browser recorded: free */
export async function ownReel(env, b) { const size = Math.round(+b.size); if (!(size > 0 && size <= MAX)) throw new Fault(413, 'This video is larger than 24 MB. Choose a shorter or smaller one.'); await told(await drive(env, 'hello')); const { rid, r } = await start(env, b, { sec: Math.max(1, Math.min(900, Math.round(+b.sec) || 1)), res: '', own: true, state: 'made', mime: b.mime === 'video/webm' ? 'video/webm' : 'video/mp4' }); await db(env).set('reels/' + rid, r); return { id: rid, reel: r }; }
export async function putReel(env, id, n, data) { const r = await reel(env, id); if (r.state === 'ready') throw new Fault(409, 'This video is already saved.'); if (!(n >= 0 && n < 60) || data.length > 1600000 || !/^[\w+/=]+$/.test(data)) throw new Fault(400, 'This piece of the video cannot be saved.'); await told(await drive(env, 'part', { id, n, data })); return { ok: true }; }
/* {id} takes the clip from Google's video service, {id, parts} joins the uploaded pieces */
export async function saveReel(env, b) {
  const id = String(b.id || ''), r = await reel(env, id); if (r.state === 'ready') return { reel: r }; const m = await one(env, r.movie), q = { id, folder: folder(m, r.movie), name: named(Object.assign({ id }, r), m), mime: r.mime }; if (!b.parts && !r.google) throw new Fault(409, 'This video did not finish. Make it again.');
  const k = await told(await drive(env, b.parts ? 'join' : 'save', b.parts ? Object.assign(q, { parts: Math.min(60, Math.round(+b.parts)) }) : q)); if (k.wait) return { wait: true }; const url = u => /^https:\/\/(drive|docs)\.google\.com\//.test(u || '') ? u : ''; Object.assign(r, { state: 'ready', drive: k.file, url: url(k.url), folder: url(k.folder), size: k.size, parts: Math.max(1, Math.ceil(k.size / PIECE)) }); delete r.google; await db(env).set('reels/' + id, r); return { reel: r };
}
/* asked by the teacher's script, with the private address */
export async function reelStream(env, id) { const r = await reel(env, id); if (!r.google) throw new Fault(404, 'Google no longer has this clip.'); return fetchClip(env, r.google, r.mime); }
export async function readReel(env, id, n) { const r = await reel(env, id); if (r.state !== 'ready' || !(n >= 0 && n < r.parts)) throw new Fault(404, 'That video was not found.'); const a = await drive(env, 'read', { file: r.drive, n }); return new Response(a.body, { headers: { 'content-type': 'text/plain', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } }); }

/* ---------- the permission ---------- */
/* {id, classes, pk, clips}: what these classes may watch, as it is now. Later changes of the plan do not reach them until the teacher allows it again. No classes: nobody. */
export async function allow(env, b) {
  const S = db(env), id = String(b.id || ''), m = await one(env, id), all = (await S.list('classes')).map(c => c.id), classes = (Array.isArray(b.classes) ? b.classes : []).map(String).filter(c => all.includes(c));
  if (classes.length) { if (!b.pk || !Array.isArray(b.pk.scenes) || !b.pk.scenes.length) throw new Fault(400, 'The film is empty.'); let film = {}; const R = m.how === 'video' ? await reelsOf(env, id) : []; if (m.how === 'video') film = globalThis.BQ.movie.reel(m, s => { const r = R.filter(x => x.scene === s.id && x.state === 'ready').pop(); if (!r) throw new Fault(409, 'Some scenes have no video yet. Make them first, or take those scenes out.'); return r; });
    m.pub = { at: Date.now(), how: m.how, title: m.title, titleZh: m.titleZh, pk: b.pk, music: film.music || '', clips: film.clips || [] }; }
  m.classes = classes; await S.set('movies/' + id, m); await S.stamp(); return { classes, pub: m.pub ? m.pub.at : 0 };
}
/* an ordinary save never changes who may watch */
export async function putMovie(env, path, d) { const o = await db(env).get(path); d.classes = o ? o.d.classes || [] : []; if (o && o.d.pub) d.pub = o.d.pub; else delete d.pub; await db(env).set(path, d); return { ok: true }; }
export async function dropMovie(env, id, bin) { await one(env, id); const R = await reelsOf(env, id), files = R.map(r => r.drive).filter(Boolean); if (bin && files.length) await told(await drive(env, 'bin', { files })); for (const r of R) await db(env).del('reels/' + r.id); await db(env).del('movies/' + id); await db(env).stamp(); return { ok: true }; }

/* ---------- the class screen ---------- */
export const forClass = async (env, c) => (await env.DB.prepare("SELECT path, json_extract(data, '$.pub.title') AS title, json_extract(data, '$.pub.titleZh') AS zh, json_extract(data, '$.pub.how') AS how, json_extract(data, '$.pub.pk.scenes[0].art') AS art, json_extract(data, '$.pub.pk.cast') AS cast, json_extract(data, '$.pub.pk.lit.theme') AS theme, json_extract(data, '$.pub.at') AS at FROM docs WHERE coll = 'movies' AND json_type(data, '$.pub') = 'object' AND EXISTS (SELECT 1 FROM json_each(data, '$.classes') WHERE value = ?) ORDER BY at DESC").bind(c.id).all()).results.map(x => ({ kind: 'movie', id: x.path.slice(7), title: x.title, zh: x.zh, how: x.how, v: x.at, week: 0, cover: JSON.parse(x.art), looks: JSON.parse(x.cast), theme: x.theme || '' }));
export async function classMovie(env, c, rest) {
  const m = OK.test(rest[0] || '') && await db(env).get('movies/' + rest[0]); if (!m || !m.d.pub || !(m.d.classes || []).includes(c.id)) throw new Fault(404, 'Your teacher has not opened this film for your class.'); if (rest.length < 2) return m.d.pub;
  if (!m.d.pub.clips.some(x => x.id === rest[1]) || !/^\d{1,2}$/.test(rest[2] || '')) throw new Fault(404, 'That video was not found.'); return readReel(env, rest[1], +rest[2]);
}
