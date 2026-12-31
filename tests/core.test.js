/* Run: node --test tests/  (Node 20 or newer, nothing to install) */
const test = require('node:test'), A = require('node:assert/strict');
['curriculum', 'scheme', 'core', 'art', 'world', 'samples', 'level'].forEach(f => { try { require('../js/' + f + '.js'); } catch (e) { if (!/scheme/.test(f)) throw e; } });
const { core: K, CUR, CAST, SAMPLES } = globalThis.BQ;
const chars = () => Object.fromEntries(K.clone(CAST).map(c => [c.id, c]));
const make = f => { const ch = chars(), G = new K.Graph({}, id => ch[id]); K.fromScript(G, SAMPLES[f], { by: 'studio' }); G.put({ type: 'plan', d: { steps: K.PLAN } }); K.complete(G); K.complete(G, ['clip']); return { G, ch }; };
const types = l => [...new Set(l.map(x => x.type))].sort();

test('a new sample has every asset and nothing is outdated', () => { for (const f of [1, 2, '2b', 3, 4, 5]) { const { G } = make(f), n = G.all('line').length; A.equal(G.all('tr').length, n); A.equal(G.all('ven').length, n); A.equal(G.all('sub').length, n); A.equal(G.all('panel').length, G.all('scene').length); A.deepEqual(K.impact(G), [], 'form ' + f); } });
test('changing one line flags only what was made from it', () => {
  const { G } = make(2), l = G.all('line')[3]; G.edit(l.id, { en: 'It has been here since 2018. We were the champions!' });
  const im = K.impact(G); A.deepEqual(types(im), ['panel', 'sub', 'tr', 'ven']); A.equal(im.length, 4); // no question cites this line; the word "champion" is still in it
  im.forEach(x => A.ok(x.why.length));
});
test('questions and vocabulary are flagged only when their line changes', () => {
  const { G } = make(2), l = G.all('line').find(x => x.d.en.includes('only two weeks')); G.edit(l.id, { en: 'I arrived here last month.' });
  A.equal(K.impact(G).filter(x => x.type === 'q').length, 1);
  const w = G.all('line').find(x => x.d.en.includes('champions')); G.edit(w.id, { en: 'It has been here since 2019. We won!' }); A.ok(K.impact(G).some(x => x.type === 'word'));
});
test('updating touches only the affected assets and leaves the rest byte for byte the same', () => {
  const { G } = make(2), before = K.clone(G.n), l = G.all('line')[3]; G.edit(l.id, { en: 'It has been here since 2018. We were the champions of the whole state that year!' });
  const log = {}; K.sync(G, (id, old) => { log[id] = old; });
  const t = K.trOf(G, l.id); A.ok(G.outdated(t.id), 'Mandarin waits for the teacher or Claude'); G.edit(t.id, { zh: '从2018年起就在这里。那一年我们是全州冠军！' }); t.deps = [G.dep(l.id, 'text')]; K.sync(G, (id, old) => { log[id] = old; });
  A.deepEqual(K.impact(G), []); const sc = l.d.scene, changed = Object.keys(before).filter(i => JSON.stringify(before[i]) !== JSON.stringify(G.n[i]));
  changed.forEach(i => { const n = G.n[i]; A.ok(n.d.line === l.id || n.d.scene === sc || i === l.id, n.type); }); A.ok(changed.length <= 8, changed.length + ' changed');
  A.equal(K.byLine(G, 'sub', l.id).d.zh, '从2018年起就在这里。那一年我们是全州冠军！');
});
test('a picture is not redrawn for a dialogue edit, and a character edit flags pictures but not text', () => {
  const { G, ch } = make(2); G.edit(G.all('line')[0].id, { en: 'It is Monday.' }); A.ok(!K.impact(G).some(x => x.type === 'art'));
  const b = make(2); b.ch['ch:mei'].d.look.hairColor = '#aa0000'; const t = types(K.impact(b.G)); A.deepEqual(t, ['art']); const n = K.impact(b.G).length; A.equal(n, b.G.all('scene').filter(s => s.d.cast.some(c => c.id === 'mei')).length); void ch;
});
test('a recording is never replaced automatically', () => { const { G } = make(2), l = G.all('line')[1], v = K.byLine(G, 'ven', l.id); G.edit(v.id, { src: 'recorded', clip: 'c1' }); K.sync(G); G.edit(l.id, { en: 'Look! It has gone!' }); A.equal(K.impact(G).find(x => x.id === v.id).kind, 'hand'); K.sync(G); A.equal(G.get(v.id).d.clip, 'c1'); });
test('edit keeps the previous version, and it can be restored', () => { const { G } = make(2), l = G.all('line')[1], old = G.edit(l.id, { en: 'New text.' }); A.equal(old.d.en, 'Look! The football trophy has gone!'); G.edit(l.id, old.d); A.equal(G.get(l.id).d.en, old.d.en); A.equal(G.get(l.id).v, 3); A.deepEqual(K.impact(G), []); });
test('an approved item goes back to review when it is edited', () => { const { G } = make(2), l = G.all('line')[1]; l.st = 'approved'; G.edit(l.id, { en: 'x.' }); A.equal(l.st, 'review'); });
test('every sample uses only official standards for its form', () => { for (const f of [1, 2, '2b', 3, 4, 5]) { const ok = new Set(CUR[parseInt(f)].std.filter(s => !s.none).map(s => s.c)); [...SAMPLES[f].std, ...SAMPLES[f].questions.map(q => q.std).filter(Boolean)].forEach(c => A.ok(ok.has(c), f + ' ' + c)); } });
test('sample language gets harder from Form 1 to Form 5', () => { const avg = f => { const t = SAMPLES[f].scenes.flatMap(s => s.lines.map(l => l[1])); return t.join(' ').split(' ').length / t.length; }; const a = [1, 2, 3, 4, 5].map(avg); A.ok(a[0] < a[1] && a[1] < a[2] && a[2] <= a[3] + .5 && a[4] > a[1], a.map(x => x.toFixed(1)).join()); });
test('quality check fails on invented standards, missing Mandarin and outdated media', () => {
  const { G } = make(2), meta = { form: 2, ok: true }; let r = K.quality(G, meta, []); A.deepEqual(r.filter(x => x.lvl === 'fail'), []);
  G.edit(G.one('std').id, { codes: ['1.3.1', '9.9.9'] }); const t = G.all('tr')[0]; G.remove(t.id); r = K.quality(G, meta, [{ name: 'Book', rights: 'restricted' }]); const f = r.filter(x => x.lvl === 'fail').map(x => x.msg).join('|');
  A.match(f, /1\.3\.1, 9\.9\.9/); A.match(f, /1 lines have no Mandarin/); A.match(f, /outdated/); A.match(f, /restricted/);
});
test('the pupil copy holds no notes, prompts, history or standards', () => { const { G, ch } = make(2), p = K.pack(G, { form: 2, week: 18 }, ch), s = JSON.stringify(p); A.ok(!s.includes('Discipline link')); A.ok(!/"deps"|"by"|"st"|"v":[2-9]/.test(s)); A.equal(p.scenes.length, 6); A.ok(p.cast.din && p.cast.agnes); });
test('subtitles export in time order', () => { const { G, ch } = make(2), s = K.subtitles(K.pack(G, { form: 2 }, ch), 'both', 'srt'); A.match(s, /^1\n00:00:03,600 --> /); const t = [...s.matchAll(/(\d\d:\d\d:\d\d,\d{3}) -->/g)].map(m => m[1]); A.deepEqual(t, t.slice().sort()); A.equal(t.length, 28); });
test('no sample line is too long for its form', () => { for (const f of [1, 2, '2b', 3, 4, 5]) { const { G } = make(f); const w = K.quality(G, { form: parseInt(f), ok: true }, []).filter(x => x.lvl === 'warn'); A.deepEqual(w.map(x => x.msg), [], 'form ' + f); } });
test('weekly plan covers 42 weeks for each form', t => { if (!BQ.SCHEME) return t.skip('scheme.js is not in this copy'); for (const f of [1, 2, 3, 4, 5]) { A.equal(BQ.SCHEME[f].weeks.length, 42); A.equal(BQ.SCHEME[f].weeks.flatMap(w => w.l).length, 126); } });
test('a class climbs the ladder with points and can drop back, but never below level 1', () => {
  let c = { name: '2 Amanah', points: 0 }; let r = K.award(c, 45, 'Quiet entry'); A.equal(r.from, 1); A.equal(r.to, 3); c = r.cls;
  r = K.award(c, K.stepLevel(c, -1), 'Noise after two warnings'); A.equal(r.to, 2); c = r.cls; r = K.award(c, -500, ''); A.equal(r.to, 1); A.equal(r.cls.points, 0); A.equal(r.cls.log.length, 3);
  r = K.award(c, K.stepLevel(c, 1), 'Teacher unlock'); A.equal(r.to, 3); A.equal(K.stepLevel({ points: 0 }, -1), 0); A.equal(K.levelFor(999), 6); });

test('comic frames: automatic gives more views than short, every line appears once, and the pages use every frame', () => {
  for (const f of [1, 2, '2b', 3, 4, 5]) { const { G, ch } = make(f), n = c => G.all('scene').map(s => K.frames(G, s.id, c)), [a, b, c] = ['short', '', 'long'].map(n), sum = L => L.reduce((t, x) => t + x.length, 0); A.ok(sum(a) < sum(b) && sum(b) <= sum(c), f + ': ' + [a, b, c].map(sum)); b.forEach(s => { const t = s.flatMap(x => x.b); A.equal(new Set(t).size, t.length); });
    const F = K.pack(G, { form: parseInt(f) }, ch).scenes.flatMap(s => s.frames), P = K.comicPages(F); A.deepEqual(P.flat(2), F.map((_, i) => i)); A.ok(P.every(p => p.length <= 3 && p.every(r => r.length <= 2))); }
});
test('a story book is stored with its scene, reaches the class copy, and does not make the pictures old', () => {
  const { G, ch } = make(2), p = K.pack(G, { form: 2 }, ch); A.ok(p.scenes.every(s => s.prose.length === 3 && s.prose.every(x => x.en.length > 100 && x.zh.length > 40))); const s = G.all('scene')[0]; G.edit(s.id, { prose: [{ en: 'New page.', zh: '新的一页。' }] }); K.sync(G); A.deepEqual(K.impact(G), []);
});
test('faces follow the words, and a set face wins', () => { A.equal(K.feel({ en: 'I am so sorry.', kind: 'speech' }, 'happy').expr, 'sad'); A.equal(K.feel({ en: 'I am so sorry.', expr: 'laugh', kind: 'speech' }, 'happy').expr, 'laugh'); });
test('a paid clip is priced before it is made and stops at the budget', () => { require('../js/ai.js'); const I = BQ.ai; A.equal(I.filmCost(10, '720p'), .7); A.equal(I.filmCost(10, '4k'), 0); A.equal(I.filmCost(60, '720p'), 0); A.ok(I.filmGate({}, {}, .7).ok); A.ok(!I.filmGate({}, { film: 5.5 }, .7).ok); A.ok(!I.filmGate({ limits: { media: 0 } }, {}, .1).ok); A.ok(I.gate({}, { text: 22 }, .1).ok); A.match(I.gate({}, { text: 22, film: .7 }, .1).why, /RM100/); A.ok(!I.filmGate({}, { text: 22.5 }, .7).ok); A.ok(!I.gate({ limits: { rm: 0 } }, {}).ok); A.ok(I.gate({ limits: { day: 1, month: 1 } }, { calls: 999 }, .1).ok, 'requests are not limited'); });

test('a Google voice is kept, reaches the class copy, and waits for the teacher when its line changes', () => {
  const { G, ch } = make(2), I = BQ.ai, v = G.all('ven')[1], s = G.all('scene')[0]; G.edit(v.id, { src: 'google', clip: 'v_1', sec: 2.5 }); G.edit(s.id, { prose: [Object.assign({}, s.d.prose[0], { cen: 'v_2' })] }); G.edit(G.all('mus')[0].id, { track: 'g_1' }); K.sync(G); const p = K.pack(G, { form: 2 }, ch); A.equal(p.scenes[0].lines[1].cen, 'v_1'); A.deepEqual(K.clipIds(p, 2), []); A.deepEqual(K.clipIds(p, 3).sort(), ['g_1', 'v_1', 'v_2']); A.deepEqual(K.clipIds(p, 5).sort(), ['g_1', 'v_1']);
  G.edit(v.d.line, { en: 'Look! It has gone!' }); K.sync(G); A.equal(G.get(v.id).d.clip, 'v_1'); A.equal(K.impact(G).find(x => x.id === v.id).kind, 'hand'); for (const c of CAST) { const n = I.voiceOf(c.id.slice(3), c.d); A.equal(I.VOICES[n][0], c.d.voice.g, c.id); } A.ok(I.VOICES[I.voiceOf('new1', { voice: { g: 'f' } })][0] === 'f'); A.ok(I.speechCost('Hello there.', 'en') < .01); });

test('the animation video is made only when the teacher asks', () => {
  const ch = chars(), G = new K.Graph({}, id => ch[id]); K.fromScript(G, SAMPLES[2], { by: 'ai' }); G.put({ type: 'plan', d: { steps: K.PLAN } }); K.complete(G); K.sync(G); K.complete(G); A.equal(G.all('clip').length, 0); A.equal(K.pack(G, { form: 2 }, ch).film, false); A.ok(!K.nextSteps(G, { form: 2 }).some(s => s.id === 'media')); A.deepEqual(K.quality(G, { form: 2, ok: true }, []).filter(x => x.lvl === 'fail'), []);
  K.complete(G, ['clip']); A.equal(G.all('clip').length, 6); A.equal(K.pack(G, { form: 2 }, ch).film, true);
});

test('prompts carry the facts that pictures already show, and Malaysian usage', () => {
  require('../js/sound.js'); require('../js/ai.js'); const I = BQ.ai;
  const chars = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), t = I.P.script({ form: 1, scenes: 6, script: 'hans', school: 'S', schoolZh: '学', about: '' }, { chars });
  A.match(t, /ethan: Ethan Jugah, in Mandarin 伊森 \(The artist, Form 5, 17 years old, male, swept hair, no glasses\)/); A.match(t, /in Mandarin 加百列神父/);
  for (const p of [t, I.P.prose('x', 1, 'hans', '', chars), I.P.translate([], 'hans', 1, chars), I.P.adapt('x', 1, 2, 'hans', chars), I.P.check([], 1, chars), I.P.next('x', 1, chars)]) { A.ok(p.includes('加百列神父') && p.includes('空白人') && p.includes('探索局')); A.ok(!/undefined|NaN/.test(p), p.match(/.{30}(undefined|NaN).{20}/)); }
  for (const p of [t, I.P.prose('x', 1, 'hans', '', chars), I.P.adapt('x', 1, 2, 'hans', chars), I.P.check([], 1, chars)]) { A.match(p, /中一, 中二/); A.match(p, /British spelling/); }
  A.equal(I.zhForm('我是初一的学生,他读初中一年级,她是初三学生。大年初一快乐。初一年级'), '我是中一的学生,他读中一,她是中三学生。大年初一快乐。中一'); A.equal(I.zhForm('高中一年级'), '中四');
});

test('automatic lessons follow the weekly plan and catch bad stories', () => {
  require('../js/ai.js'); const I = BQ.ai; BQ.app = { S: {}, D: { chars: Object.fromEntries(BQ.CAST.map(c => [c.id, c])) }, act: {}, chg: {}, views: {} }; require('../js/review.js'); require('../js/auto.js'); const O = BQ.auto.order(); A.deepEqual(O.slice(0, 6).map(l => l.id), ['L1001', 'L2001', 'L3001', 'L4001', 'L5001', 'L1002']); A.equal(new Set(O.map(l => l.id)).size, O.length); A.equal(O.length, 630);
  const w = n => 'word '.repeat(n) + '.', L = (en, zh) => ({ who: 'jun', en, zh }), good = () => ({ scenes: Array.from({ length: 6 }, (_, i) => ({ title: '', loc: 'Place ' + i % 3, cast: [], lines: Array.from({ length: 6 }, () => L('Jun Wei is here.', '俊伟在这里。')), prose: Array.from({ length: 10 }, () => ({ en: w(9), zh: '中文。偶尔。' })) })), questions: [1, 2, 3, 4], words: [1, 2, 3, 4, 5], std: ['1.1.1'] });
  A.deepEqual(BQ.auto.faults(good(), 1, 6), []); const s = good(); s.scenes.pop(); s.scenes[4] = Object.assign(s.scenes[4], { bg: 'classroom', cast: [{ id: 'aiman' }] }); s.scenes[0].lines.forEach(l => l.zh = '君威在这里。'); s.scenes[1].lines.forEach(l => l.zh = '君威'); s.scenes[2].lines.forEach(l => l.zh = '君威'); s.scenes[3].lines[0].zh = '偶不知道'; const f = BQ.auto.faults(s, 1, 6).join(' '); A.ok(BQ.review.same('Welcome to Form 4', 'Welcome to Form 4!')); A.ok(!BQ.review.same('The Blue Phone', 'Main Ideas & Details'));
  for (const t of [/5 scenes/, /Scene 5: pupils of different forms/, /Lee Jun Wei is 李俊伟/, /internet/]) A.match(f, t);
});

test('comics are measured, and bad pictures and bubbles are put right', () => {
  require('../js/anime.js'); require('../js/review.js'); const V = BQ.review, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), build = s => { const G = new K.Graph({}, id => ch[id]); K.fromScript(G, s, { by: 'ai' }); K.complete(G); return G; };
  for (const k in BQ.SAMPLES) A.deepEqual(V.comicFaults(build(BQ.SAMPLES[k]), ch), [], k);
  const s = K.clone(BQ.SAMPLES['2']), en = 'Please listen to me now, because this is really very important for every one of us in the club today. '.repeat(3).trim(), zh = '请现在听我说，因为这件事对我们社里的每一个人今天都非常重要。'.repeat(3); [1, 2].forEach(i => { const l = s.scenes[0].lines[i]; l[1] = en; l[2] = zh; });
  const G = build(s), n = G.all('line').length; A.ok(V.comicFaults(G, ch, true).length); const r = V.pictures(G, ch); A.deepEqual(r.left, []); A.ok(G.all('line').length > n); A.deepEqual(K.impact(G), []); G.all('line').forEach(l => A.ok(K.trOf(G, l.id)));
  const one = K.clone(BQ.SAMPLES['2']), l1 = one.scenes[0].lines[1]; l1[1] = 'Please listen to me now because this is really very important for every one of us in the club today and I want all of you to help me find the lost book before the bell rings and the library closes for the long holiday and nobody can come back here until the new term starts in January.'; l1[2] = '请现在听我说因为这件事对我们社里的每一个人今天都非常重要而且我希望你们大家都来帮我在铃响之前找到那本不见了的书否则图书馆放长假以后谁也不能回来找直到一月新学期开始。'; const H = build(one), m = H.all('line').length; A.ok(V.comicFaults(H, ch, true).length); A.deepEqual(V.pictures(H, ch).left, []); A.equal(H.all('line').length, m);
  const c = V.tidyCast([{ id: 'a', x: 800, flip: true }, { id: 'b', x: 820 }], ['a', 'b', 'c']); A.deepEqual(c.map(x => x.x), [400, 800, 1200]); A.equal(c[0].flip, false); A.equal(c[2].flip, true);
});
test('Gemini gets the unit, and its spelling and class names are put right', () => {
  require('../js/units.js'); const l = BQ.auto.order().find(l => l.form === 1 && /^Unit 4/.test(l.u)), n = BQ.unitNote(l); A.match(n, /budget/); A.ok(n.includes(l.t)); BQ.auto.order().forEach(l => A.ok(BQ.unitNote(l).length < 1900)); [1, 2, 3, 4, 5].forEach(f => BQ.auto.order().filter(l => l.form === f).map(l => (/^Unit (\d+)/.exec(l.u) || [])[1]).filter(Boolean).forEach(u => A.ok(BQ.UNITS[f][u], f + ' ' + u)));
  const s = BQ.ai.str; A.equal(s('He organizes a catalog in the Center and recognized his favorite color.'), 'He organises a catalogue in the Centre and recognised his favourite colour.'); A.equal(s('What size is the prize? Seize it and resize it. A citizen on the horizon.'), 'What size is the prize? Seize it and resize it. A citizen on the horizon.'); A.equal(s('It revolutionized and emphasizes modernization.'), 'It revolutionised and emphasises modernisation.'); A.equal(s('五安曼班和中一Amanah班'), '中五诚信班和中一诚信班'); A.equal(s('5 Amanah'), '5 Amanah');
});
test('a repair can replace a question and add a task for a standard', () => {
  const { G } = make(2), V = BQ.review, q = G.all('q')[0], N = G.all('q').length, std = BQ.CUR[2].std.filter(s => !s.none).map(s => s.c), c = std.find(x => x[0] === '2'), w = { kind: 'open', q: 'Work with a partner. Ask about the notice.', zh: '两人一组，问一问告示。', opts: ['It says that the hall is closed.'], skill: 'Speaking', std: c };
  const r = V.applyStory(G, { questions: [{ id: 'q0', msg: 'wrong skill', new: w }], add: [Object.assign({}, w, { q: 'Tell your partner about the notice.' })] }, 2, [c]); A.equal(r.n, 2); A.deepEqual(r.left, []); A.equal(G.get(q.id).d.skill, 'Speaking'); A.equal(G.all('q').length, N + 1);
});
test('a repair keeps two reading questions and counts the tasks it wrote', () => {
  const { G } = make(2), V = BQ.review, R = () => G.all('q').filter(q => q.d.skill === 'Reading'); G.all('q').forEach((q, i) => G.edit(q.id, { skill: i < 2 ? 'Reading' : 'Speaking', std: '1.1.1' })); const c = BQ.CUR[2].std.find(s => !s.none && s.c[0] === '1').c, w = { kind: 'open', q: 'Listen to Scene 1. What is lost?', zh: '听第一场。', opts: ['A card.'], skill: 'Listening', std: c };
  const a = V.applyStory(G, { questions: [{ id: 'q0', new: w }] }, 2, [c]); A.equal(R().length, 2); A.ok(G.all('q').some(q => q.d.q === w.q)); A.ok(a.done.has(c));
  const v = V.credit(V.verdict({ topic: { fits: 'yes' }, level: { fits: 'yes' }, standards: [{ code: c, fits: 'no', why: 'no task' }] }, {}, [c]), a.done); A.deepEqual(v.notes, []); A.equal(v.std[0].ok, 'yes');
});
test('only general advice is learnt', () => { const u = BQ.auto.useful; A.equal(u('Pair speaking tasks with code 2.1.1.'), false); A.equal(u('Follow exact house rules in every lesson.'), false); A.equal(u('Use the past simple for finished actions in the story.'), true); });
test('an empty slide is filled and a missing slide is added', () => {
  if (!BQ.slides) require('../js/slides.js'); if (!BQ.slidemaker) require('../js/slidemaker.js'); require('../js/decks/form-2.js'); const M = BQ.slidemaker, V = BQ.review, id = 'L2007', full = M.clean(BQ.DECKS[id]), n = full.slides.findIndex(s => s.k === 'sort'), opts = Object.assign({}, M.START, { kinds: full.slides.map(s => s.k) }), l = BQ.auto.order().find(l => l.id === id), d = K.clone(full); d.slides[n].items = [];
  const p = M.problems(id, d, opts); A.ok(p.some(t => /too few cards/.test(t))); A.ok(V.deckPrompt(d, l, [], {}, p).includes('the number is the bin')); A.deepEqual(V.applyDeck(id, d, { slides: [{ n, slide: full.slides[n] }] }, opts).deck.slides[n].items, full.slides[n].items);
  const e = K.clone(full), gone = e.slides.splice(n, 1)[0], q = M.problems(id, e, opts); A.ok(q.some(t => /Missing slide/.test(t))); A.ok(V.deckPrompt(e, l, [], {}, q).includes('For a missing slide')); A.equal(V.applyDeck(id, e, { slides: [{ n: e.slides.length, slide: gone }] }, opts).deck.slides.filter(s => s.k === 'sort').length, 1);
});
test('a story is measured for length, places, action, moral and a writing guide, and the comic gets more panels', () => {
  const V = BQ.review, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), guide = { kind: 'Informal email', zh: '非正式电邮', task: ['Write to a friend.', '写给朋友。'], steps: [['Say hello.', '问候。'], ['Give your news.', '说近况。']], phrases: [['I am writing to ___.', '我写信是为了…']], model: [['Greeting', 'Hi Mei,', '嗨，美，']], check: [['Did I say hello?', '我问候了吗？']] };
  const say = i => ({ who: 'jun', kind: 'speech', en: 'We must run now, because the river is rising fast!', zh: '我们现在必须跑，因为河水涨得很快！', expr: 'worried', pose: i % 2 ? 'walk' : 'idle' }), S = { title: 'The Rising River', titleZh: '上涨的河水', moral: 'Courage means helping others.', moralZh: '勇敢就是帮助别人。', source: 'Mulan ballad: The Ballad of Mulan', std: ['4.2.1'], goals: ['Write an email.'], questions: [], words: [], grammar: [], guide, scenes: Array.from({ length: 8 }, (_, i) => ({ title: 'S' + i, loc: 'Place ' + i, bg: ['field', 'library', 'church'][i % 3], cast: [{ id: 'jun', pose: 'idle', expr: 'happy', x: 420 }, { id: 'mei', pose: 'idle', expr: 'happy', x: 1180 }], prose: [{ en: 'word '.repeat(100), zh: '中文。' }], lines: Array.from({ length: 7 }, (_, k) => say(k)) })) };
  const s = BQ.ai.cleanScript(S, 1, ch); A.equal(s.source, 'The Ballad of Mulan (木兰辞)'); A.equal(s.guide.model[0][1], 'Hi Mei,'); const G = new K.Graph({}, id => ch[id]); K.fromScript(G, s, { by: 'ai' }); K.complete(G); const l = { id: 'x', form: 1, t: 'Writing an Informal Email', sp: ['4.2.1'], u: 'Unit 1' }, few = G.all('panel').reduce((a, p) => a + p.d.frames.length, 0);
  A.deepEqual(V.rich(G, l), { redo: [], fix: [] }); V.morePanels(G); const F = G.all('panel').flatMap(p => p.d.frames); A.ok(F.length > few && F.length >= 80, few + ' ' + F.length); A.ok(F.filter(f => f.k === 'act').length >= 8); A.deepEqual(K.impact(G), []); A.deepEqual(V.comicFaults(G, ch), []); const pk = K.pack(G, { form: 1 }, ch); A.equal(pk.guide.kind, 'Informal email'); A.equal(pk.moral[1], '勇敢就是帮助别人。');
  A.equal(V.touched(G), false); const T = new K.Graph(K.clone(G.n), id => ch[id]); T.edit(T.all('line')[0].id, { en: 'My own words.' }); A.equal(V.touched(T), true);
  const thin = new K.Graph(K.clone(G.n), id => ch[id]); thin.all('scene').forEach(x => { x.d.prose = []; x.d.loc = ''; x.d.bg = 'library'; }); thin.all('line').forEach(x => { x.d.pose = ''; }); delete thin.n[thin.one('guide').id]; const w = V.rich(thin, l); A.equal(w.redo.length, 2); A.equal(w.fix.length, 1); const p = V.storyPrompt(thin, l, [], ch, w.fix, 'Own title'); A.match(p, /"guide":null or/); A.equal(V.applyStory(thin, { guide }, 1, []).n, 1); A.ok(thin.one('guide'));
  const v = V.verdict({ topic: { fits: 'yes' }, level: { fits: 'yes' }, story: [{ rule: 'problem', fits: 'no', why: 'Nobody wants anything.' }] }, l, []); A.ok(v.flat); A.equal(v.notes.length, 1); A.equal(BQ.writes({ t: 'Articles (a, an, the)', sp: ['3.1.1'] }), false);
});

test('hard words are counted, lost speakers come back, and small faults in an answer are mended', () => {
  const L = BQ.level, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), P = (require('../js/store.js'), BQ.unwrap);
  ['subterranean', 'gelatinous', 'obsidian', 'cumbersome', 'neutralise'].forEach(w => A.ok(L.isHard(w), w)); ['understanding', 'classmates', 'interestingly', 'photographs', 'politely', 'jumped'].forEach(w => A.ok(!L.isHard(w), w));
  A.deepEqual(L.hard([['s0.l0', 'The neutralised slime and Subterranea.']], 'neutralise', 4).words, []);
  const S = { title: 'T', scenes: [{ title: 'A', cast: [{ id: 'jun', x: 420 }], lines: [{ who: 'Mei', kind: 'narration', en: 'I found it!', zh: '我找到了！' }, { who: 'jun', en: 'Good.', zh: '好。' }, { who: 'Nobody', en: 'I am lost.', zh: '我迷路了。' }, { who: '', kind: 'narration', en: 'It rained.', zh: '下雨了。' }], prose: [] }] };
  const s = BQ.ai.cleanScript(S, 1, ch); A.deepEqual(s.scenes[0].cast.map(c => c.id), ['jun', 'mei']); A.equal(s.scenes[0].lines[0].kind, 'speech');
  const G = new K.Graph({}, id => ch[id]); K.fromScript(G, s, { by: 'ai' }); K.complete(G); A.equal(BQ.review.lost(G).length, 1); A.equal(BQ.review.applyStory(G, { issues: [{ id: 's0.l2', who: 'mei' }] }, 1, []).n, 1); A.equal(BQ.review.lost(G).length, 0); A.deepEqual(K.impact(G), []);
  const l = { id: 'x', form: 4, t: 'Articles', u: '', sp: [] }, W = 'subterranean gelatinous multifaceted cumbersome overarching neutralise incomprehensible extraordinary magnificent sophisticated deteriorate catastrophic insurmountable'.split(' '), sc = G.one('scene'); G.edit(sc.id, { prose: [{ en: W.join(' '), zh: '字' }] }); const r = BQ.review.rich(G, l); A.match(r.fix.join(' '), /13 words.*subterranean \(s0\.p0\)/); G.edit(sc.id, { prose: [{ en: W.join(' ') + ' ' + W.map(w => w + 'ness ' + 'anti' + w).join(' '), zh: '字' }] }); A.match(BQ.review.rich(G, l).redo.join(' '), /too hard for Form 4/);
  A.deepEqual(P('{"a":[1,2,],"b":{"c":"x\ny"}}'), { a: [1, 2], b: { c: 'x y' } }); A.deepEqual(P('{"a":[{"b":1},{"b":2}'), { a: [{ b: 1 }, { b: 2 }] }); A.throws(() => P('{"a":["one","tw'), /incomplete/); A.match(BQ.ai.brit('We traveled and leveled.'), /travelled and levelled/);
  A.match(BQ.review.storyPrompt(G, l, [], ch, [], 'Lost in the Static', 'Voices in the Static'), /too close to these earlier titles/);
});

test('the guide for Gemini: each rule goes only where it is used, and the teacher can change, switch off and add rules', () => {
  require('../js/guide.js'); const I = BQ.ai, U = BQ.guide, m = f => I.P.script({ school: 'S', schoolZh: '校', about: '', form: f, scenes: 8, codes: [], classic: 3 }, { chars: Object.fromEntries(BQ.CAST.map(c => [c.id, c])) });
  U.set(null); const p = m(4); I.RULES.filter(r => !/^level|classics|writing|slides|^lit|^film/.test(r[0])).forEach(r => A.ok(p.includes(r[3]), r[0])); A.ok(!p.includes(I.rule('littell'))); A.ok(p.includes('Mountains') || p.includes('Journey') || p.includes('《') || /classics fits/.test(p)); A.ok(!/undefined|\{classics\}|\[object/.test(p)); A.ok(!p.includes(I.rule('slides')));
  U.set({ off: ['model', 'classics', 'level4'], text: { title: 'My title rule.' }, own: [{ id: 'a', t: 'Thank a teacher.', use: 'story', form: 4, on: true }, { id: 'b', t: 'Not now.', use: 'all', form: 0, on: false }, { id: 'c', t: 'Look for thanks.', use: 'check', form: 0, on: true }] });
  const q = m(4); A.ok(!q.includes('A good scene start') && !/classics fits/.test(q)); A.ok(q.includes('- My title rule.\n') && q.includes('Thank a teacher.') && !q.includes('Not now.') && !q.includes('Look for thanks.')); A.ok(q.includes('CEFR B1')); A.ok(!m(3).includes('Thank a teacher.')); A.match(I.more('check', 1), /they win.*\n- Look for thanks/s); A.equal(I.more('slides', 1), ''); U.set(null); console.log('# guide', p.length);
});

test('a short story book is made longer scene by scene, and only the count clears it', () => {
  const V = BQ.review, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), l = { id: 'x', form: 1, t: 'Articles', u: '', sp: [] }, long = [{ en: 'word '.repeat(100), zh: '字。' }];
  const G = new K.Graph({}, id => ch[id]); K.fromScript(G, { title: 'T', scenes: Array.from({ length: 6 }, (_, i) => ({ title: 'S' + i, cast: [], prose: [{ en: 'word '.repeat(i ? 45 : 90), zh: '字。' }], lines: [{ who: '', en: 'It rained.', zh: '下雨了。' }] })) }, { by: 'ai' }); K.complete(G);
  const S = G.all('scene'); G.edit(S[1].id, { prose: [{ en: 'my own', zh: '我' }] }); S[2].st = 'approved'; A.match(V.length(G, l).bad, /at least 432/); A.deepEqual(V.thin(G, l).map(x => x.id), ['s3', 's4', 's5']);
  A.equal(V.applyLonger(G, l, { scenes: [{ id: 's0', prose: long }, { id: 's1', prose: long }, { id: 's2', prose: long }, { id: 's3', prose: long }, { id: 's4', prose: [{ en: 'word '.repeat(100), zh: '' }] }, { id: 's5', prose: [{ en: 'less', zh: '字' }] }] }), 1);
  A.ok(V.length(G, l).bad); V.applyLonger(G, l, { scenes: [{ id: 's4', prose: long }, { id: 's5', prose: long }] }); A.equal(V.length(G, l).bad, ''); A.equal(S[1].d.prose[0].en, 'my own'); A.match(BQ.ai.P.longer(V.thin(G, l), 1, 'hans', ch), /80 to 120 English words/);
});

test('the check reads names and not ids, and a note about ids is no fault', () => {
  const V = BQ.review, I = BQ.ai, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), l = { id: 'x', form: 1, t: 'Articles', u: '', sp: [] };
  A.deepEqual(['Agent Mei', 'Agent Aiman', 'q1', 'Mei', 'Aiman Hakim', 'Pak Din', 'Kavitha'].map(w => I.person(w, ch)), ['q3', 'q2', 'q1', 'mei', 'aiman', 'din', 'kavi']);
  const G = new K.Graph({}, id => ch[id]); K.fromScript(G, { title: 'T', scenes: [{ title: 'A', cast: [{ id: 'q2', x: 420, pose: 'idle', expr: 'happy' }, { id: 'q3', x: 1180, pose: 'idle', expr: 'happy' }], prose: [], lines: [{ who: 'q2', en: 'Go!', zh: '走！' }, { who: 'q2', en: 'Wait!', zh: '等等！' }] }] }, { by: 'ai' }); K.complete(G);
  const p = V.storyPrompt(G, l, [], ch, [], 'T'); A.ok(p.includes('"s0.l0","Agent Aiman"') && !/"q2"/.test(p));
  const r = V.applyStory(G, { issues: [{ id: 's0.l0', msg: 'Use agent_aiman instead of q2' }, { id: 's0.l1', msg: '', who: 'Agent Mei' }], pictures: [{ scene: 's0', cast: [{ id: 'Agent Aiman', pose: 'walk', expr: 'worried' }] }] }, 1, [], ch);
  A.deepEqual(r.left, []); A.equal(G.all('line')[1].d.who, 'q3'); A.equal(G.one('scene').d.cast[0].pose, 'walk'); A.ok(V.inner('Use official character IDs for agents: agent_aiman')); A.ok(!V.inner('Scene 4: The key was red before, and now it is blue.')); A.ok(!V.inner('I did not say that the team is idle.'));
});

test('learnt rules do not drift: no levels, no numbers of options, one rule for each subject, and a level rule stays with its form', () => {
  const U = BQ.auto, no = ['Keep all vocabulary at CEFR B1 in every lesson.', 'Write the vocabulary at B1 level for all pupils.', 'Always give four options for each multiple choice question.', 'Questions need exactly 3 options to be fair.']; no.forEach(r => A.ok(!U.useful(r), r));
  const a = 'Always write the moral in both English and Mandarin.', L = U.taughtBy([a], 'Give the moral value in English and in Mandarin.', 1, { ok: 'yes' }); A.deepEqual(L, [a]);
  A.equal(U.taughtBy([a], 'Replace rare adjectives with simple everyday words.', 2, { ok: 'partly' })[0], 'For Form 2: Replace rare adjectives with simple everyday words.'); A.equal(U.taughtBy([a], 'The clue must stay the same colour in all scenes.', 2, { ok: 'yes' }).length, 2);
  A.equal(U.tidy([a, 'Give the moral value in English and in Mandarin.', no[0], 'Spell words in the British way, such as colour.']).length, 2);
  const was = U.learnt; U.learnt = () => ['For Form 2: Use simple words here.']; A.match(BQ.ai.more('story', 2), /simple words/); A.equal(BQ.ai.more('story', 3), ''); U.learnt = was; A.match(BQ.ai.rule('english'), /British spelling/); A.match(BQ.ai.nameRule(), /圣克莱尔中学/);
});

test('the invented school is no fault, and the order of events and catchphrases reach the writer and the check', () => {
  const V = BQ.review, I = BQ.ai, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), G = new K.Graph({}, id => ch[id]); K.fromScript(G, { title: 'T', scenes: [{ title: 'A', cast: [], prose: [], lines: [{ who: '', en: 'It rained.', zh: '下雨了。' }] }] }, { by: 'ai' }); K.complete(G);
  A.ok(V.inner('Speaker name should match agent persona in base scenes')); A.ok(!BQ.auto.useful('Never allow pupils to claim they study in a fictional school'));
  const p = V.storyPrompt(G, { id: 'x', form: 1, t: 'Articles', u: '', sp: [] }, [], ch, [], 'T'); ['order', 'catch'].forEach(id => A.ok(I.rule(id) && p.includes(I.rule(id)))); A.match(p, /invented on purpose/);
});

test('a renamed story keeps its new title, and late slides join the row of their story', () => {
  const V = BQ.review, ch = Object.fromEntries(BQ.CAST.map(c => [c.id, c])), G = new K.Graph({}, id => ch[id]); K.fromScript(G, { title: 'Old', titleZh: '旧', scenes: [{ title: 'A', cast: [], prose: [], lines: [{ who: '', en: 'It rained.', zh: '下雨了。' }] }] }, { by: 'ai' }); K.complete(G);
  V.rename(G, 'Pages in the Rain', '雨中的日记'); A.equal(G.one('story').d.title, 'Pages in the Rain'); A.equal(G.one('story').d.titleZh, '雨中的日记'); A.deepEqual(K.impact(G), []);
  const a = { id: 'L1001', pid: 'p', rm: .5, notes: ['x'], fail: 'incomplete' }, b = { id: 'L1002', pid: 'q', deck: 1, rm: 1, notes: [] }, L = BQ.auto.logged([b, a], { id: 'L1001', deck: 1, rm: .3, at: 9, notes: ['y'] });
  A.equal(L.length, 2); A.equal(L[0].pid, 'p'); A.equal(L[0].late, 1); A.equal(L[0].rm, .8); A.equal(L[0].fail, ''); A.equal(BQ.auto.logged([b], { id: 'L1002', deck: 1, rm: .1, at: 9, notes: [] }).length, 2);
});

test('approved work waits for its week and for the points of the class', () => {
  const x = id => ({ id }), c = o => Object.assign({ points: 0, week: 1, from: 1 }, o); A.equal(K.weekOf(x('L2001')), 1); A.equal(K.weekOf(x('L5012')), 4); A.equal(K.weekOf({ id: 'p1', lesson: 'L1004' }), 2); A.equal(K.weekOf({ id: 'p1', week: 3 }), 3);
  A.equal(K.lockOf(c(), x('L2001')), ''); A.equal(K.lockOf(c(), x('L2002')), 'points'); A.equal(K.lockOf(c({ points: 5 }), x('L2002')), ''); A.equal(K.lockOf(c({ points: 99 }), x('L2004')), 'week'); A.equal(K.lockOf(c({ points: 14, week: 2 }), x('L2004')), 'points'); A.equal(K.lockOf(c({ points: 15, week: 2 }), x('L2004')), '');
  A.equal(K.lockOf(c({ week: 2 }), x('L2006'), 0), '', '0 leaves only the week'); A.equal(K.lockOf(c({ week: 5, from: 5 }), x('L2013')), '', 'counted from the week a class starts'); A.equal(K.lockOf(c({ open: ['L2009'] }), { id: 'p', lesson: 'L2009' }), '', 'the story and its slides open together');
  const l = (n, b) => ({ id: 'lit-b-' + n, form: 0, lit: { book: b || 'b', n } }), B = o => c(Object.assign({ book: 'b', base: { b: 100 } }, o)); A.equal(K.lockOf(c({ points: 999 }), l(1)), 'book', 'every book is grey until it is chosen'); A.equal(K.lockOf(B({ points: 100 }), l(1)), ''); A.equal(K.lockOf(B({ points: 104 }), l(2)), 'points', 'a new book starts at Chapter 1'); A.equal(K.lockOf(B({ points: 105 }), l(2)), ''); A.equal(K.lockOf(B({ points: 90 }), l(1)), ''); A.equal(K.lockOf(B({ points: 999 }), l(1, 'z')), 'book'); A.equal(K.lockOf(B({}), l(9), 0), ''); A.equal(K.lockOf(c({ open: ['lit-b-2'] }), l(2)), '');
});

test('the reference list covers every form and every book of the Literature section', () => {
  require('../js/units.js'); require('../js/refs.js'); const L = BQ.refs(); [0, 1].forEach(i => A.deepEqual(L[i].L.map(x => x.form), [1, 2, 3, 4, 5])); const ids = L[3].L.map(x => x.id), fs = require('fs'), dir = __dirname + '/../js/books/'; fs.readdirSync(dir).forEach(f => { const id = /\bid: '([a-z-]+)'/.exec(fs.readFileSync(dir + f, 'utf8'))[1]; A.ok(ids.includes(id), id); }); A.ok(L.every(q => q.L.every(x => x.name && x.keep && !/undefined|NaN/.test(x.keep))));
});
test('an agent is called by name, never by id', () => { const r = BQ.auto.called({ who: 'q3', en: 'Q3 smiled at Agent Q1. Agency Q won.' }); A.deepEqual(r, { who: 'q3', en: 'Mei smiled at Agent Jun. Agency Q won.' }); });
