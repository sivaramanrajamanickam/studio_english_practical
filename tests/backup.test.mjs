/* Checks the backup against a running server, as tests/hosted.test.mjs does (start the server the same way). */
import test from 'node:test'; import assert from 'node:assert/strict'; import { google } from './fake-google.mjs'; import '../js/core.js'; import '../js/backuplib.js';
const B = process.env.BASE || 'http://127.0.0.1:8788', LIB = globalThis.BQ.backuplib; let cookie = '';
const call = async (p, d, method) => { const r = await fetch(B + p, { method: method || (d === undefined ? 'GET' : 'POST'), headers: { cookie, 'content-type': 'application/json' }, body: d === undefined ? undefined : typeof d === 'string' ? d : JSON.stringify(d) }), t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { s: r.status, d: j }; };
const put = (p, d) => call('/api/doc?p=' + p, d, 'PUT'), del = p => call('/api/doc?p=' + p, undefined, 'DELETE'), get = async p => (await call('/api/doc?p=' + p)).d.d, back = (p, d) => call('/api/doc?p=' + p + '&restore=1', d, 'PUT');
test.before(async () => { const r = await fetch(B + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: process.env.PASS || 'test-password-123' }) }); cookie = r.headers.get('set-cookie').split(';')[0]; });
test('every item has its folder', () => {
  const w = LIB.placer([{ id: 'pa', lesson: 'L1002', title: 'x' }, { id: 'pb', title: 'My: own?', form: 3 }], { arthur: 'King Arthur' });
  for (const [a, b] of [['projects/pa', 'Form 1/Week 01/L1002'], ['history/pa_s1.l2', 'Form 1/Week 01/L1002'], ['decks/L3018', 'Form 3/Week 06/L3018'], ['graphs/pb', 'Form 3/Other lessons/My own'], ['settings/lit-arthur-3', 'Literature/King Arthur/Chapter 03'], ['packs/lit-arthur-12', 'Literature/King Arthur/Chapter 12'], ['classes/c', 'Classes and points'], ['settings/studio', 'Settings'], ['history/zz_1', 'Other/Lessons that were deleted']]) { const i = a.indexOf('/'); assert.equal(w(a.slice(0, i), a.slice(i + 1)), b, a); }
  for (const p of ['settings/auto', 'settings/litqueue', 'settings/litraw-arthur-2']) assert.ok(LIB.RUNNING.test(p), p); assert.ok(!LIB.RUNNING.test('settings/lit-arthur-2'));
});
let G, code;
test('the monthly copy fills the folders, then skips what is there', async () => {
  await put('projects/bk1', { title: 'Backup <b>', titleZh: '备份', form: 1, lesson: 'L1040' }); await put('graphs/bk1', { nodes: {} }); await put('packs/bk1', { title: 'Backup <b>', titleZh: '备份', cast: { a: { name: 'Ken' } }, scenes: [{ title: 'One', prose: [{ en: 'He ran.', zh: '他跑。' }], lines: [{ who: 'a', en: 'Go!', zh: '走！' }] }], words: [], qs: [] }); await put('decks/L1040', { deck: { slides: [{ k: 'title', t: ['Big day', '大日子'] }] } }); await put('audio/bkv1', { u: 'data:audio/webm;base64,AAAA' }); await put('characters/bkc', {});
  code = (await put('classes/bk', { name: '1 Test', form: 1 })).d.d.code; await call('/api/award', { id: 'bk', pts: 25 });
  const film = (await call('/api/film/own', { project: 'bk1', title: 'Mine', sec: 8, mime: 'video/mp4' })).d.id, raw = Buffer.alloc(900000, 7); for (const [n, a] of [[0, 0], [1, 720000]]) await fetch(`${B}/api/film/${film}/${n}`, { method: 'PUT', headers: { cookie }, body: raw.subarray(a, a + 720000).toString('base64') }); assert.equal((await call('/api/film/set', { id: film, parts: 2 })).s, 200);
  const url = (await call('/api/drive', {})).d.url; assert.match(url, /\/backup\/[\w-]{40,}$/); assert.equal((await call('/api/me')).d.drive, true);
  G = google(url); G.run('start'); const F = G.files(), at = 'Form 1/Week 14/L1040/', js = JSON.parse(F[at + 'L1040 (data).json']);
  assert.deepEqual(js.items.map(x => x.p.split('/')[0]).sort(), ['decks', 'films', 'graphs', 'packs', 'projects']); assert.match(F[at + 'L1040 story.pdf'].toString(), /Backup &#60;b&#62;[^]*Ken:<\/b> Go![^]*走/); assert.match(F[at + 'L1040 slides.pdf'].toString(), /大日子/); assert.equal(Buffer.compare(F[at + `clip ${film}.mp4`], raw), 0); assert.match(F['Classes and points/Classes.pdf'].toString(), new RegExp('/class/' + code));
  assert.ok(Object.keys(F).some(k => /^Shared voices and music\/.*\.json$/.test(k))); assert.deepEqual(G.timers.map(t => [t.h, t.day]), [['monthly', 1]]); assert.ok((await get('settings/backup')).drive.saved > 3);
  assert.doesNotMatch(Object.values(F).map(b => b.length < 1e6 ? b.toString() : '').join(''), /"meta\//);
  G.writes.length = 0; G.run('monthly'); assert.deepEqual(G.writes, ['Backup list.json'], 'nothing changed, so nothing is copied'); assert.equal((await get('settings/backup')).drive.saved, 0);
  await put('decks/L1040', { deck: { slides: [{ k: 'title', t: ['New day', '新的一天'] }] } }); await put('audio/bkv2', { u: 'data:audio/webm;base64,BBBB' }); G.writes.length = 0; G.run('monthly');
  const F2 = G.files(); assert.match(F2[at + 'L1040 slides.pdf'].toString(), /New day/); assert.match(F2[at + 'L1040 (data) (previous).json'].toString(), /Big day/); assert.equal(G.writes.filter(x => /^clip/.test(x)).length, 0, 'the video is not copied twice'); const v = Object.keys(F2).filter(k => k.startsWith('Shared voices')).sort().pop(); assert.deepEqual(JSON.parse(F2[v]).items.map(x => x.p), ['audio/bkv2']);
  assert.ok(G.sent.every(b => !b.paths || b.paths.length <= 80));
});
test('a long backup goes on by itself', async () => { const H = google((await call('/api/drive', {})).d.url); H.ctx.slow = 70000; H.run('start'); let n = 1; while (H.timers.some(t => t.h === 'goOn') && n < 200) { H.run('goOn'); n++; } assert.ok(n > 1); H.ctx.slow = 0; assert.equal(H.timers.length, 1); assert.deepEqual(Object.keys(H.files()).filter(k => !/^Shared/.test(k)).sort(), Object.keys(G.files()).filter(k => !/^Shared|previous/.test(k)).sort()); G = H; });
test('the address only reads, and stops when the teacher stops it', async () => {
  const a = (await call('/api/drive', {})).d.url, ask = d => fetch(a, { method: 'POST', body: JSON.stringify(d) }); assert.throws(() => G.run('monthly'), /stopped/);
  assert.equal((await ask({ paths: ['meta/session', 'meta/drive', 'meta/provider'] })).status, 400); assert.equal((await fetch(a)).status, 405); assert.equal((await fetch(B + '/backup/' + 'x'.repeat(43), { method: 'POST', body: '{}' })).status, 404); assert.equal((await fetch(B + '/api/drive', { method: 'POST', body: '{}' })).status, 401);
  assert.doesNotMatch(await (await ask({})).text(), /"meta\//); await call('/api/drive', { off: true }); assert.equal((await ask({})).status, 404);
});
test('a class comes back with its points and its old link', async () => {
  const c = await get('classes/bk'); await del('classes/bk'); assert.equal((await fetch(`${B}/api/pupil/${code}`)).status, 404); assert.equal((await back('classes/bk', { ...c, id: 'bk' })).s, 200);
  const p = await (await fetch(`${B}/api/pupil/${code}`)).json(); assert.equal(p.points, 25); await back('classes/other', { ...c, name: 'Copy' }); const o = await get('classes/other'); assert.notEqual(o.code, code); assert.match(o.code, /^[a-z0-9]{12}$/); assert.equal((await (await fetch(`${B}/api/pupil/${code}`)).json()).name, '1 Test');
  const keys = (await call('/api/list?c=classes&keys=1')).d.keys; assert.ok(keys.includes('bk') && keys.includes('other')); for (const p of ['classes/bk', 'classes/other', 'projects/bk1', 'decks/L1040', 'audio/bkv1', 'audio/bkv2', 'characters/bkc']) await del(p);
});
