/* Checks the server. Start it first:
   npx wrangler dev --port 8788 --var TEACHER_PASSWORD:test-password-123 --var TEST_AI_BASE:http://127.0.0.1:8799
   node --test tests/hosted.test.mjs      (use an empty local database) */
import test from 'node:test'; import assert from 'node:assert/strict'; import { start, seen, films } from './fake-ai.mjs';
const B = process.env.BASE || 'http://127.0.0.1:8788'; let cookie = '', ai;
const call = async (p, o = {}) => { const r = await fetch(B + p, { redirect: 'manual', method: o.method || (o.d ? 'POST' : 'GET'), headers: Object.assign(o.d ? { 'content-type': 'application/json' } : {}, o.anon ? {} : { cookie }, o.h), body: o.d ? JSON.stringify(o.d) : undefined }); const t = await r.text(); let d; try { d = JSON.parse(t); } catch (e) { d = t; } return { s: r.status, d, h: r.headers }; };
const put = (p, d) => call('/api/doc?p=' + p, { method: 'PUT', d });
test.before(async () => { ai = await start(8799); }); test.after(() => ai.close());
test('nothing opens without the password', async () => {
  for (const p of ['/', '/points']) assert.equal((await call(p, { anon: 1 })).s, 302, p);
  for (const p of ['/js/scheme.js', '/js/curriculum.js', '/js/app.js', '/index.html/', '/js/../js/app.js', '/worker/index.js', '/wrangler.jsonc', '/api/list?c=classes', '/api/doc?p=settings/studio', '/api/me']) assert.ok([401, 404].includes((await call(p, { anon: 1 })).s), p);
  for (const p of ['/api/award', '/api/step', '/api/needs', '/api/ai', '/api/provider', '/api/now', '/api/claude', '/api/code']) assert.equal((await call(p, { anon: 1, d: { id: 'x', pts: 5 } })).s, 401, p);
  assert.equal((await call('/api/me', { anon: 1, h: { cookie: 'eq_teacher=9999999999999.abc' } })).s, 401);
  assert.equal((await call('/api/login', { d: { password: 'wrong' } })).s, 401);
  const r = await call('/api/login', { d: { password: process.env.PASS || 'test-password-123' } }); assert.equal(r.s, 200); const c = r.h.get('set-cookie'); assert.match(c, /HttpOnly; Secure; SameSite=Strict/); cookie = c.split(';')[0];
  assert.equal((await call('/')).s, 200); assert.equal((await call('/js/scheme.js')).s, 200); assert.equal((await call('/api/award', { h: { origin: 'https://evil.example' }, d: { id: 'x', pts: 1 } })).s, 403);
});
let code; test('points belong to the teacher and drive the levels', async () => {
  const r = await put('classes/t1', { name: 'Test 2', form: 2, points: 0, log: [] }); code = r.d.d.code; assert.match(code, /^[a-z0-9]{12}$/);
  let a = await call('/api/award', { d: { id: 't1', pts: 20, why: 'Good teamwork' } }); assert.equal(a.d.to, 2);
  await put('classes/t1', { name: 'Renamed', form: 2, points: 999, code: 'hackhackhack' }); let p = (await call('/api/pupil/' + code, { anon: 1 })).d; assert.deepEqual([p.name, p.points, p.level], ['Renamed', 20, 2], 'an ordinary save cannot change points');
  const many = await Promise.all(Array.from({ length: 4 }, () => call('/api/award', { d: { id: 't1', pts: 1 } }))); const okN = many.filter(x => x.s === 200).length; p = (await call('/api/pupil/' + code, { anon: 1 })).d; assert.equal(p.points, 20 + okN); assert.ok(okN >= 3);
  assert.equal((await call('/api/needs', { d: { needs: [0, 10, 9, 30, 40, 50] } })).s, 400); assert.equal((await call('/api/needs', { d: { needs: [0, 5, 10, 15, 200, 300] } })).s, 200); p = (await call('/api/pupil/' + code, { anon: 1 })).d; assert.equal(p.level, 4);
  a = await call('/api/step', { d: { id: 't1', dir: -1 } }); assert.equal(a.d.to, 3); a = await call('/api/step', { d: { id: 't1', dir: 1 } }); assert.equal(a.d.to, 4);
  await put('settings/studio', { theme: 'light', needs: [0, 1, 2, 3, 4, 5] }); assert.deepEqual((await call('/api/doc?p=settings/studio')).d.d.needs, [0, 5, 10, 15, 200, 300]);
  await call('/api/needs', { d: { needs: [0, 20, 45, 75, 110, 150] } });
});
test('pupils see only approved work for their form, and can write nothing', async () => {
  await put('packages/p1', { title: 'Open', titleZh: '开', form: 2, week: 3, v: 1 }); await put('packs/p1', { title: 'Open', cast: {}, scenes: [{ lines: [{ en: 'Hi', cen: 'c1' }] }], qs: [] }); await put('audio/c1', { u: 'data:audio/webm;base64,AA' }); await put('packages/p3', { title: 'Form 3', form: 3, week: 3 }); await put('packs/p3', { title: 'F3', scenes: [] });
  await put('decks/L2001', { deck: { slides: [{ t: 'a', note: 'secret teacher note' }] }, draft: { x: 'unapproved' }, old: [{ y: 1 }] }); await put('decks/L2002', { deck: null, draft: { slides: [] } });
  const I = (await call(`/api/pupil/${code}/items`, { anon: 1 })).d.items; assert.deepEqual(I.map(x => x.id).sort(), ['L2001', 'p1']); assert.ok(I.find(x => x.id === 'L2001').title.length > 3);
  await call('/api/award', { d: { id: 't1', pts: -10 } }); let L = (await call(`/api/pupil/${code}/lesson/p1`, { anon: 1 })).d; assert.deepEqual(L.clips, {}); await call('/api/award', { d: { id: 't1', pts: 60 } }); L = (await call(`/api/pupil/${code}/lesson/p1`, { anon: 1 })).d; assert.ok(L.clips.c1);
  assert.equal((await call(`/api/pupil/${code}/lesson/p3`, { anon: 1 })).s, 404); assert.equal((await call(`/api/pupil/${code}/slides/L2002`, { anon: 1 })).s, 404); const S = JSON.stringify((await call(`/api/pupil/${code}/slides/L2001`, { anon: 1 })).d); assert.doesNotMatch(S, /secret|unapproved/);
  for (const m of ['POST', 'PUT', 'DELETE']) assert.equal((await call('/api/pupil/' + code, { anon: 1, method: m })).s, 405); assert.equal((await call('/class/' + code, { anon: 1 })).s, 200);
  const old = code; code = (await call('/api/code', { d: { id: 't1' } })).d.code; assert.equal((await call('/api/pupil/' + old, { anon: 1 })).s, 404); assert.equal((await call('/api/pupil/' + code, { anon: 1 })).s, 200);
});
test('the AI key stays on the server and limits hold', async () => {
  assert.equal((await call('/api/ai', { d: { prompt: 'hello' } })).d.code, 'no_key'); const r = await call('/api/provider', { d: { name: 'gemini', key: 'test-key-0123456789' } }); assert.equal(r.d.provider.end, '6789'); assert.doesNotMatch(JSON.stringify([r.d, (await call('/api/me')).d]), /test-key/); assert.equal((await call('/api/doc?p=meta/provider')).s, 400);
  assert.deepEqual((await call('/api/models', { d: {} })).d.models, ['gemini-3.8-flash']); const n = (await call('/api/ai', { d: { prompt: 'x', task: 'test' } })).d.usage.calls; assert.ok(n >= 1);
  await put('settings/studio', { limits: { day: n + 1 } }); const two = await Promise.all([1, 2, 3].map(() => call('/api/ai', { d: { prompt: 'x' } }))); assert.equal(two.filter(x => x.s === 200).length, 1, 'three at once, one left'); await put('settings/studio', { stopAI: true }); assert.equal((await call('/api/ai', { d: { prompt: 'x' } })).s, 429); await put('settings/studio', {});
});
test('Claude can help but cannot approve', async () => {
  const { url } = (await call('/api/claude', { d: {} })).d, path = new URL(url).pathname, rpc = async (method, params, p) => (await call(p || path, { anon: 1, d: { jsonrpc: '2.0', id: 1, method, params } })); assert.ok((await rpc('tools/list', {}, '/mcp/wrong')).s >= 400);
  assert.ok((await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } })).d.result.serverInfo); const T = (await rpc('tools/list', {})).d.result.tools.map(t => t.name); assert.ok(T.includes('change_points') && !T.some(t => /approve|publish|key/.test(t)));
  const c = (await rpc('tools/call', { name: 'list_classes', arguments: {} })).d.result; assert.match(c.content[0].text, /Renamed/); const f = (await rpc('tools/call', { name: 'slide_format', arguments: {} })).d.result; assert.ok(f.content[0].text.length > 500);
  await call('/api/claude', { d: { off: true } }); assert.ok((await rpc('tools/list', {})).s >= 400);
});
test('long lists arrive complete', async () => { for (let i = 0; i < 27; i++) await put('snaps/s' + String(i).padStart(2, '0'), { n: i }); let next = '', n = 0; do { const r = (await call('/api/list?c=snaps&after=' + next)).d; n += r.docs.length; next = r.next; } while (next); assert.equal(n, 27); for (let i = 0; i < 27; i++) await call('/api/doc?p=snaps/s' + String(i).padStart(2, '0'), { method: 'DELETE' }); });
test('wrong passwords are slowed down', async () => { let s; for (let i = 0; i < 9; i++) s = (await call('/api/login', { d: { password: 'no' + i } })).s; assert.equal(s, 429); });
test('the design theme reaches the class screen, and one class can have its own', async () => {
  const look = async () => (await call('/api/pupil/' + code, { anon: 1 })).d.look, old = (await call('/api/doc?p=settings/studio')).d.d; assert.equal((await call('/js/anime.js', { anon: 1 })).s, 200);
  await put('settings/studio', Object.assign({}, old, { look: 'legend' })); assert.equal(await look(), 'legend'); await put('classes/t1', { name: 'Test 2', form: 2, look: 'ninja' }); assert.equal(await look(), 'ninja'); await put('classes/t1', { name: 'Test 2', form: 2 }); assert.equal(await look(), 'legend'); await put('settings/studio', old);
});
test('Claude can make themes and suggest, but cannot change lessons or characters by itself', async () => {
  const path = new URL((await call('/api/claude', { d: {} })).d.url).pathname, run = async (name, args) => { const r = (await call(path, { anon: 1, d: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args || {} } } })).d.result, t = r.content[0].text; let v = t; try { v = JSON.parse(t); } catch (e) {} return { bad: !!r.isError, v }; };
  const t = await run('save_theme', { theme: { name: 'Storm', ink: '"><script>', line: 99, hero: { outfit: 'nope', head: 'goggles' }, place: { fall: 'snow' } } }); assert.match(t.v.theme_id, /^t_/); assert.equal(t.v.saved.line, 7); assert.equal(t.v.saved.ink, '#17131f'); assert.equal(t.v.saved.hero.outfit, 'agent');
  assert.ok((await run('use_theme', { theme_id: 'constructor' })).bad); assert.ok(!(await run('use_theme', { theme_id: t.v.theme_id, class: 'Test 2' })).bad);
  let p = (await call('/api/pupil/' + code, { anon: 1 })).d; assert.equal(p.look, t.v.theme_id); assert.equal(p.theme.hero.head, 'goggles'); await run('use_theme', { theme_id: 'legend' }); assert.equal((await call('/api/doc?p=settings/studio')).d.d.look, 'legend');
  await put('settings/studio', Object.assign((await call('/api/doc?p=settings/studio')).d.d, { look: 'manga', lookAt: 5 })); assert.equal((await call('/api/doc?p=settings/studio')).d.d.look, 'legend', 'an old window cannot undo a newer theme');
  await call('/api/doc?p=themes/' + t.v.theme_id, { method: 'DELETE' }); p = (await call('/api/pupil/' + code, { anon: 1 })).d; assert.equal(p.look, 'shounen'); assert.equal(p.theme, undefined);
  assert.ok((await run('list_characters')).v.length >= 17); assert.ok(!(await run('suggest_character', { character_id: 'jun', character: { goal: 'To sing' } })).bad); assert.equal((await call('/api/doc?p=characters/jun')).d.d, null);
  const f = await run('story_format', { form: 2, idea: 'A lost bell' }); assert.match(f.v, /A lost bell/); assert.ok(!f.v.includes('undefined'), 'no gaps in the story guide');
  const s = await run('suggest_lesson', { form: 2, script: { title: 'Bell', std: ['1.1.1', '9.9.9'], scenes: [{ title: 'One', cast: [{ id: 'jun', x: 400 }], lines: [{ who: 'jun', en: 'Hello.', zh: '你好。' }] }] } }); assert.match(s.v, /9\.9\.9/); assert.ok((await run('suggest_lesson', { form: 2, script: { scenes: [] } })).bad); assert.ok((await run('read_lesson', { project_id: 'none' })).bad);
  const L = (await call('/api/list?c=proposals')).d.docs; assert.deepEqual(L.map(x => x.d.kind).sort(), ['character', 'lesson']); assert.equal((await call('/api/list?c=projects')).d.docs.length, 0); assert.equal((await call('/api/list?c=themes', { anon: 1 })).s, 401); await call('/api/claude', { d: { off: true } });
});
test('a paid clip needs the teacher, the agreed price and the budget, and pupils see it only when released at level 6', async () => {
  const set = (await call('/api/doc?p=settings/studio')).d.d; await put('settings/studio', Object.assign({}, set, { stopAI: false, limits: { film: 1 } })); await put('projects/p1', { title: 'Open', form: 2 }); const q = { project: 'p1', title: 'One', sec: 10, res: '720p', price: .7, prompt: 'Animate this picture into a short scene.', image: 'A'.repeat(400) };
  assert.equal((await call('/api/film', { anon: 1, d: q })).s, 401); assert.equal((await call('/api/film/set', { anon: 1, d: { id: 'x', on: true } })).s, 401); assert.equal((await call('/api/film', { d: { ...q, price: .1 } })).s, 409); assert.equal((await call('/api/film', { d: { ...q, sec: 60 } })).s, 400); assert.equal(films.length, 0, 'nothing was sent to Google');
  const no = await call('/api/film', { d: { ...q, prompt: q.prompt + ' REFUSE' } }); assert.equal(no.s, 502); const r = await call('/api/film', { d: q }); assert.equal(r.s, 200); assert.equal(r.d.usage.film, .7, 'a refused clip does not use the budget'); assert.doesNotMatch(JSON.stringify(r.d), /test-key/); assert.equal(films.at(-1).store, false); assert.equal((await call('/api/film', { d: q })).s, 429, 'over the budget'); assert.equal(films.length, 2);
  const id = r.d.id, raw = await fetch(`${B}/api/film/${id}/raw`, { headers: { cookie } }), buf = Buffer.from(await raw.arrayBuffer()); assert.equal(buf.length, 900000); assert.equal((await fetch(`${B}/api/film/${id}/raw`)).status, 401); const part = (n, t, h) => fetch(`${B}/api/film/${id}/${n}`, { method: 'PUT', headers: h || { cookie }, body: t }); assert.equal((await part(0, 'AAAA', {})).status, 401); assert.equal((await part(0, buf.subarray(0, 720000).toString('base64'))).status, 200);
  assert.equal((await call('/api/film/set', { d: { id, parts: 2 } })).s, 409, 'a piece is missing'); assert.equal((await call('/api/film/set', { d: { id, on: true } })).s, 409); await part(1, buf.subarray(720000).toString('base64')); assert.equal((await call('/api/film/set', { d: { id, parts: 2 } })).d.film.state, 'ready');
  const pupil = p => call(`/api/pupil/${code}${p}`, { anon: 1 }), c = (await call('/api/doc?p=classes/t1')).d.d; if (c.points < 150) await call('/api/award', { d: { id: 't1', pts: 150 } }); assert.equal((await pupil(`/film/${id}/0`)).s, 404, 'not released'); assert.deepEqual((await pupil('/lesson/p1')).d.films, []);
  await call('/api/film/set', { d: { id, on: true } }); assert.deepEqual((await pupil('/lesson/p1')).d.films, [{ id, parts: 2, sec: 10 }]); assert.equal(Buffer.from((await pupil(`/film/${id}/1`)).d, 'base64').length, 180000); await call('/api/step', { d: { id: 't1', dir: -1 } }); assert.equal((await pupil(`/film/${id}/0`)).s, 404, 'level 5 cannot'); assert.deepEqual((await pupil('/lesson/p1')).d.films, []);
  await put('films/' + id, { on: true, cost: 0 }); assert.equal((await call('/api/doc?p=films/' + id)).d.d.cost, .7, 'the record cannot be rewritten'); await call('/api/doc?p=projects/p1', { method: 'DELETE' }); assert.equal((await call(`/api/film/${id}/0`)).s, 404); await put('settings/studio', set);
});
