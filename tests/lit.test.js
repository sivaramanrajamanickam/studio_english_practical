/* Every literature chapter must be complete, in both languages, and drawable; and book art must stay out of the ordinary studio lists. */
const test = require('node:test'), A = require('node:assert/strict');
['core', 'art', 'anime', 'world'].forEach(f => require('../js/' + f + '.js')); const before = JSON.stringify([Object.keys(BQ.art.THEMES), Object.keys(BQ.art.BG)]);
['core', 'curriculum', 'sound', 'ai', 'level', 'litart', 'litart-arthur', 'litart-sea', 'litart-heaven', 'litart-china', 'litart-tales', 'litart-greece', 'litart-world', 'lit'].forEach(f => require('../js/' + f + '.js')); require('fs').readdirSync(__dirname + '/../js/books').sort((a, b) => b.startsWith('red-') - a.startsWith('red-')).forEach(f => require('../js/books/' + f)); require('../js/litwrite.js');
const zh = /[\u4e00-\u9fff]/;
test('book worlds never appear in the ordinary theme and place lists', () => A.equal(JSON.stringify([Object.keys(BQ.art.THEMES), Object.keys(BQ.art.BG)]), before));
for (const b of BQ.lit.BOOKS) for (const c of b.chapters) test(`${b.title}, chapter ${c.n}`, () => {
  A.ok(BQ.art.THEMES[b.theme]); A.equal(b.plan[c.n - 1][0], c.title);
  for (const s of c.scenes) {
    A.ok(BQ.art.BG[s.bg], s.bg); const on = s.cast.map(x => x[0]); on.forEach(id => A.ok(b.cast[id], id));
    s.prose.forEach(p => { A.ok(p[0] && zh.test(p[1]), p[0]); }); s.lines.forEach(l => { A.ok(l[1] && zh.test(l[2]), l[1]); A.ok(!l[0] || on.includes(l[0]), `${l[0]} speaks but is not in "${s.title}"`); });
    if (s.note) A.ok(s.note.length === 5 && zh.test(s.note[4])); if (s.clip) A.ok(s.clip[5] >= 0 && s.clip[5] < s.prose.length, 'the clipping names its paragraph');
  }
  const p = BQ.lit.chapter(b, c.n); A.equal(p.scenes.length, c.scenes.length); A.equal(p.lit.theme, b.theme); A.ok(p.qs.length >= 5);
  BQ.art.as(b.theme, () => p.scenes.forEach(s => { A.match(BQ.art.scene(s.art, p.cast), /<path/); s.frames.forEach(f => BQ.art.panel(s.art, f, p.cast, 900, 860, {})); }));
});

test('Gemini writes a chapter: the prompt holds the book, the answer is made safe, faults are counted, corrections find their place', () => {
  const W = BQ.lit.write, b = BQ.lit.BOOKS.find(b => b.id === 'king-arthur'); for (const x of BQ.lit.BOOKS) for (const n of Object.keys(x.beats)) { x.places.forEach(p => A.ok(BQ.art.BG[p], p)); x.beats[n].forEach(t => A.ok(x.places.includes(/^[\w-]+/.exec(t)[0]), t)); const p = W.prompt(x, +n, 'More jokes.'); A.ok(!/undefined|\[object|NaN/.test(p)); A.ok(p.includes('More jokes.') && p.includes(BQ.ai.rule('littell'))); }
  const P = i => ({ en: 'The hall was warm and quiet. The boy sat down at the long table because he was tired. '.repeat(4), zh: '大厅里又暖和又安静，男孩累了，就在长桌旁坐了下来。'.repeat(4) }), sc = i => ({ title: 'T', loc: 'L', bg: i ? b.places[i] : 'nowhere', music: 'x', cast: [{ id: 'arthur2', pose: 'dance', expr: 'happy', x: 420 }, { id: 'nobody' }], prose: [P(), P(), P(), P()], lines: [{ who: 'arthur2', kind: 'speech', pose: 'punch', en: 'Sit down.', zh: '请坐。' }, { who: 'arthurk', kind: 'thought', en: 'I am afraid.', zh: '我害怕。' }, { who: 'kay', en: 'Who is that?', zh: '那是谁？' }, { who: 'ghost', en: 'It was late.', zh: '天色已晚。' }], bang: 'clang!', quote: { en: i ? 'Made up words.' : '“We will have Arthur unto our king.”', zh: '我们要亚瑟当国王。', paragraph: 2 }, note: { kind: 'ask', title: 'A', titleZh: '问', en: 'Why?', zh: '为什么？' } });
  const c = W.clean(b, 2, { synopsis: 'S', scenes: Array.from({ length: 8 }, (_, i) => sc(i)), words: [], grammar: [], questions: Array.from({ length: 5 }, () => ({ kind: 'mcq', q: 'Who?', zh: '谁？', opts: ['Right', 'b', 'c', 'd'], ans: 0 })) }), s = c.scenes[0];
  A.equal(s.bg, b.places[0]); A.deepEqual(s.cast.map(x => x[0]), ['arthur2', 'kay']); A.equal(s.cast[0][1], 'idle'); A.deepEqual(s.lines.map(l => l[0]), ['arthur2', 'arthur2', 'kay', '']); A.equal(s.bang, 'CLANG!'); A.equal(s.clip[5], 1); A.ok(!c.scenes[1].clip); A.ok(c.questions.every(q => q.opts[q.ans] === 'Right') && new Set(c.questions.map(q => q.ans)).size > 2);
  A.deepEqual(W.faults(b, c).filter(f => !/does not name/.test(f[1])), []); c.scenes[2].lines[0][2] = ''; A.equal(W.faults(b, c)[0][0], '3.l1'); A.ok(W.review(b, c, W.faults(b, c)).includes('3.l1: '));
  const a = W.apply(c, { fixes: [{ at: '3.l1', en: 'Please sit.', zh: '请坐下。' }, { at: '99.p1', en: 'x', zh: '无' }, { at: 'constructor', en: 'x', zh: '无' }], left: ['Look at scene 2.'] }); A.equal(a.n, 1); A.equal(a.c.scenes[2].lines[0][1], 'Please sit.'); A.deepEqual(W.faults(b, a.c).filter(f => !/does not name/.test(f[1])), []);
  { const o = { synopsis: 'S', moral: 'M', moralZh: '好', words: [{ w: 'hall', zh: '大厅', ex: 'The hall was warm.' }], questions: Array.from({ length: 5 }, () => ({ kind: 'mcq', q: 'Who?', zh: '谁？', opts: ['Right', 'b', 'c', 'd'], ans: 0, why: 'x' })) }, f = W.finish(b, a.c, o); A.equal(f.scenes, a.c.scenes); A.equal(f.words[0][0], 'hall'); A.throws(() => W.finish(b, a.c, {})); A.ok(W.ending(b, a.c, 'Joke').includes('Please sit.')); const g = W.apply(f, { fixes: [{ at: 'q1.why', en: 'Because.', zh: '' }, { at: 'q1.o9', en: 'x' }, { at: 'w1', en: 'A warm hall.', zh: '厅' }] }); A.equal(g.n, 2); A.equal(g.c.questions[0].why, 'Because.'); A.equal(g.c.words[0][2], '厅'); f.words[0][0] = 'zebra'; A.match(W.faults(b, f)[0][1], /not in the chapter/); }
  W.put(b, a.c); A.equal(BQ.lit.chapter(b, 2).scenes.length, 8); b.chapters = b.chapters.filter(c => c.n !== 2);
});

test('Quality rules for Gemini: a hand-written model, no shorter scenes, small things cleaned', () => {
  const W = BQ.lit.write, b = BQ.lit.BOOKS.find(b => b.id === 'king-arthur'), one = b.chapters[0];
  for (const at of [0, 1, 2, 3]) { const p = W.prompt(b, 6, '', { at, done: one.scenes.slice(0, at * 2).map(s => ({ title: s.title, prose: s.prose.map(([en, zh]) => ({ en, zh })), note: { titleZh: s.note[2] } })) }); A.ok(one.scenes.some(s => p.includes(JSON.stringify(s.title) + ',"loc"')), 'part ' + at + ' has a model scene'); A.ok(p.includes('Green Chapel = 绿礼拜堂')); }
  const c = Object.assign(BQ.core.clone(one), { n: 5 }), long = c.scenes[0].prose[0][0];
  /* Gemini may not cut a scene, a person may */
  const cut = { fixes: [1, 2, 3].map(i => ({ at: `1.p${i}`, en: 'He came and I went.', zh: '他来了，我走了。' })) }, r = W.apply(c, cut, true); A.ok(r.refused.length >= 2); A.ok(W.short(r.c).length === 0); A.equal(W.apply(c, cut).n, 3); A.equal(W.short(W.apply(c, cut).c)[0][0], 1);
  A.ok(W.faults(b, W.apply(c, cut).c).some(f => /^1\.p/.test(f[0]) && /words of story/.test(f[1])));
  /* the voice of the narrator stays */
  const I5 = c.scenes.findIndex(s => s.prose.every((p, j) => j ? !/\b(I|me|my)\b/.test(p[0].replace(/“[^”]*”/g, '')) : true)); if (I5 >= 0) A.ok(I5 < 8);
  const t = W.apply(c, { fixes: [{ at: '1.l1', en: '“Give me the *axe*!”', zh: '“把斧头给我！”' }, { at: '1.n', en: 'The word is modest, 謙逊. Mencius said it (*shě shēng qǔ yì* 舍生取义) and 匹夫无罪 (pǐ fū, huái bì) too.', zh: '謙逊是美德（qiān xùn）。國王說：“好。”' }] }).c, N = t.scenes[0].note;
  A.deepEqual(t.scenes[0].lines[0].slice(1, 3), ['Give me the axe!', '把斧头给我！']); A.equal(N[3], 'The word is modest, 谦逊. Mencius said it (舍生取义) and 匹夫无罪 too.'); A.equal(N[4], '谦逊是美德。国王说：“好。”');
  /* another speaker, and nobody stays in the picture without a reason */
  const s0 = c.scenes[0], who = s0.cast[1][0], X = W.apply(c, { fixes: s0.lines.map((l, i) => [l, i]).filter(([l]) => l[0] === who).map(([l, i]) => ({ at: `1.l${i + 1}`, en: l[1], zh: l[2], who: '' })) }).c.scenes[0]; A.ok(!X.cast.some(k => k[0] === who)); A.ok(!X.lines.some(l => l[0] === who));
  A.ok(W.faults(b, W.apply(c, { fixes: [{ at: '1.p1', en: 'Gawain walked up the hill to Merlin. He rode to the Green Chapel.', zh: '高文上山找梅林，又去了绿教堂。' }] }).c).filter(f => f[0] === '1.p1').length >= 2);
  const talk = W.apply(c, { fixes: s0.lines.map((l, i) => ({ at: `1.l${i + 1}`, en: l[1], zh: l[2], who: '' })) }, true).c.scenes[0]; A.equal(talk.lines.filter(l => l[0]).length, 3, 'Gemini may not turn a scene into narration');
  A.equal(W.apply(c, { fixes: [{ at: '1.l1>', en: 'It was late.', zh: '天晚了。' }] }, false, b).c.scenes[0].lines[0][0], '');
  const back = W.apply(Object.assign({}, c, { scenes: [X, ...c.scenes.slice(1)] }), { fixes: [{ at: '1.l1', en: 'I am here.', zh: '我在这里。', who, pose: 'wave' }, { at: '1.n', en: 'note: note: New A short note.', zh: 'note: 新的。', title: 'New', titleZh: '新' }] }, false, b).c.scenes[0]; A.ok(back.cast.some(k => k[0] === who)); A.equal(back.lines[0][3].pose, 'wave'); A.deepEqual(back.note.slice(1, 4), ['New', '新', 'A short note.']);
  /* a bracket too many, one too few, and a text that broke off */
  const good = { scenes: [{ title: 'A ] and a }', note: { zh: '“好”' } }] }, J = JSON.stringify(good); for (const t of [J + ']}', J.slice(0, -1), J.replace('}}]}', '}]}'), J]) A.deepEqual(W.readJSON(t), good, t); A.throws(() => W.readJSON(J.slice(0, 30)));
  /* a closing " that became ”, and a " inside a text */
  A.deepEqual(W.readJSON('{"scenes":[{"prose":[{"en":"He ran.","zh":"他想看看是什么吓到了他。” }, { "en": "“And you?”", "zh": "他说："好"。" }]}]}').scenes[0].prose, [{ en: 'He ran.', zh: '他想看看是什么吓到了他。' }, { en: '“And you?”', zh: '他说："好"。' }]); A.deepEqual(W.readJSON('{"scenes":[{"en":"“Go!”","zh":"“走！”, "x":1}]}').scenes[0], { en: '“Go!”', zh: '“走！”', x: 1 });
  const us = BQ.core.clone(c); us.scenes[0].lines[0][1] = 'Gray armor, a woolen coat and a neighbor who traveled to the center of honor. Honorary labor.'; W.tidy(us); A.equal(us.scenes[0].lines[0][1], 'Grey armour, a woollen coat and a neighbour who travelled to the centre of honour. Honorary labour.');
  /* spoken words without quotation marks */
  const mute = BQ.core.clone(c); mute.scenes[0].prose[0][0] = 'Turn the boat, Zhuge Liang said, and he laughed. I held on.'; A.ok(W.faults(b, mute).some(f => f[0] === '1.p1' && /quotation marks/.test(f[1]))); for (const x of BQ.lit.BOOKS) for (const k of x.fixed) A.ok(!W.faults(x, x.chapters.find(y => y.n === k)).some(f => /without quotation/.test(f[1])), x.id);
  /* hours of the East and the West, and a note that tells too much */
  const hr = BQ.core.clone(c); hr.scenes[0].prose[0][1] += '等了一个时辰。'; hr.scenes[1].note = ['fact', 'A', '三', 'Later on, Monkey will strike three times.', '后来孙悟空也打了三次，一共三次。']; { const F = W.faults(b, hr); A.ok(F.some(f => f[0] === '1.p1' && /时辰/.test(f[1]))); A.ok(F.some(f => f[0] === '2.n' && /later chapter/.test(f[1]))); } for (const x of BQ.lit.BOOKS) for (const k of x.fixed) A.ok(!W.faults(x, x.chapters.find(y => y.n === k)).some(f => /时辰|later chapter/.test(f[1])), x.id);
  /* no Chinese characters in the English of the story */
  const mix = BQ.core.clone(c); mix.scenes[0].prose[0][0] += ' She waits back in 伊萨卡.'; A.ok(W.faults(b, mix).some(f => f[0] === '1.p1' && /伊萨卡/.test(f[1]))); for (const x of BQ.lit.BOOKS) for (const k of x.fixed) A.ok(!W.faults(x, x.chapters.find(y => y.n === k)).some(f => /stands in the English/.test(f[1])), x.id);
  /* a correction that joins everything is thrown away, and scraps of code go */
  { const long = 'I sat in the corner and ate three sweet cakes while the lord poured dark wine and pushed it across the table because Gawain was cold and tired after his long ride through the snow. '.repeat(4), r = W.apply(BQ.core.clone(c), { fixes: [{ at: '1.p1', en: long, zh: '我坐在角落里吃了三块蛋糕。'.repeat(12) }] }, true); A.deepEqual(r.refused, ['1.p1']);
    const junk = BQ.core.clone(c); junk.scenes[0].note = ['fact', 'A', '三', 'It is old.', '这是老故事。" compose="']; W.tidy(junk); A.equal(junk.scenes[0].note[4], '这是老故事。'); }
  /* events in the order of the story */
  { const Q = { kind: 'order', q: 'Order?', zh: '顺序是什么？', opts: ['c', 'a', 'b'], ans: 0, why: 'x', from: ['7.1', '1.2', '3.4'] }, m = { kind: 'mcq', q: 'Why?', zh: '为什么？', opts: ['a', 'b', 'c', 'd'], ans: 1, why: 'x', from: ['2.1'] }, x = W.finish(b, c, { words: [{ w: 'warm', pos: 'adj.', zh: '温暖的', ex: 'The hall was warm.' }], questions: [m, m, m, m, m, Q], grammar: [], next: [] }), o = x.questions.find(q => q.kind === 'order'); A.deepEqual([o.opts, o.from], [['a', 'b', 'c'], ['1.2', '3.4', '7.1']]); }
  /* neither chopped nor endless */
  const chop = BQ.core.clone(c); chop.scenes[0].prose.forEach(p => { p[0] = 'I sat in a warm corner. I ate three sweet cakes. The lord poured dark wine. He pushed it across the table. Gawain drank the wine. '.repeat(2); }); A.ok(W.faults(b, chop).some(f => f[0] === '1.p1' && /chopped/.test(f[1]))); for (const x of BQ.lit.BOOKS) for (const k of x.fixed) A.ok(!W.faults(x, x.chapters.find(y => y.n === k)).some(f => /chopped/.test(f[1])), x.id);
  const n1 = BQ.core.clone(c); n1.scenes[0].note = ['words', 'A', '一诺千金', 'People say 一诺千金.', '“一诺千金”。']; A.equal(W.apply(n1, { fixes: [{ at: '1.n', en: 'People say 言而有信 too.', zh: '“言而有信”。' }] }, true).c.scenes[0].note[2], '言而有信');
  A.deepEqual(W.readJSON('[{"title":"a\nb"},{"title":"c"},]').scenes.map(s => s.title), ['a b', 'c']); A.ok(long);
});
test('a book can change its narrator, and shows the writer only the people of the chapter', () => {
  const b = BQ.lit.BOOKS.find(b => b.id === 'blue-cross'), W = BQ.lit.write, P = n => { const was = b.chapters; b.chapters = []; const t = W.prompt(b, n, '', { at: 0, done: [] }); b.chapters = was; return t; };
  A.deepEqual([1, 4, 5, 8, 9, 11, 12].map(n => BQ.lit.teller(b, n)), ['valentin', 'valentin', 'gent', 'gent', 'flam', 'flam', 'old']); A.match(P(1), /The narrator is Aristide Valentin/); A.match(P(5), /The narrator is Flambeau/); A.doesNotMatch(P(5), /\nvalentin:/); A.doesNotMatch(P(9), /\npostman:/);
  for (const x of BQ.lit.BOOKS) for (const c of x.chapters) A.deepEqual(W.faults(x, c).filter(f => /^q\d/.test(f[0])), [], x.id);
  { const Q = at => { const was = b.chapters; b.chapters = []; const t = W.prompt(b, 10, '', { at, done: [] }); b.chapters = was; return t; }; A.doesNotMatch(Q(0), /\npostman:/); A.match(Q(3), /\npostman: .*Not in the scenes before scene 7/);
    const sc = Array.from({ length: 8 }, () => ({ title: 't', bg: 'cc-street', cast: [{ id: 'brown', x: 420 }, { id: 'postman', x: 1180 }], prose: [{ en: 'I saw it.', zh: '我看见了。' }], lines: [{ who: 'postman', en: 'Good evening.', zh: '晚上好。' }] })), x = W.clean(b, 10, { scenes: sc, words: [], questions: [] }); A.deepEqual(x.scenes.map(s => s.cast.some(k => k[0] === 'postman')), [0, 0, 0, 0, 0, 0, 1, 1].map(Boolean)); A.equal(x.scenes[0].lines[0][0], ''); }
  A.match(P(7), /A surprise works once/); { const x = BQ.core.clone(BQ.lit.BOOKS.find(b => b.id === 'king-arthur').chapters.find(c => c.n === 1)); x.n = 3; A.match(W.ending(b, x), /Aristide Valentin = 瓦伦丁/); const q = zh => { x.questions[0] = Object.assign({}, x.questions[0], { q: 'Why does Valentin run?', zh }); return W.faults(b, x).filter(f => f[0] === 'q1' && /瓦伦丁/.test(f[1])).length; }; A.deepEqual([q('瓦朗坦为什么跑？'), q('瓦伦丁为什么跑？')], [1, 0]); }
  for (const [id, [x, y]] of Object.entries(b.only)) A.ok(b.cast[id] && x <= y, id); for (const n in b.beats) { A.ok(b.only[BQ.lit.teller(b, +n)][0] <= n && b.only[BQ.lit.teller(b, +n)][1] >= n, 'the narrator of ' + n); b.beats[n].forEach(t => A.ok(b.places.includes(/^[\w-]+/.exec(t)[0]), t.slice(0, 40))); }
});
require('../js/litedit.js');
test('the teacher can correct every text of a chapter by hand', () => {
  const E = BQ.lit.edit, b = BQ.lit.BOOKS.find(b => b.id === 'king-arthur'), c = b.chapters.find(c => c.n === 1), F = E.form(b, c), P = F.flatMap(([, R]) => R.flatMap(r => r.cells.map(k => k[0])));
  P.forEach(p => A.equal(typeof E.at(c, p), 'string', p)); A.equal(new Set(P).size, P.length); A.equal(F.filter(x => x[0].startsWith('Scene')).length, c.scenes.length);
  const was = JSON.stringify(c), r = E.change(c, { 'scenes.0.prose.0.0': ' New words. ', 'scenes.0.prose.0.1': '新的句子。', 'scenes.0.lines.1.0': 'merlin', 'scenes.0.lines.2.0': '', 'questions.0.ans': 2, title: 'New title', 'scenes.99.prose.0.0': 'x' });
  A.equal(JSON.stringify(c), was, 'the old text stays as it is'); A.deepEqual(r.gone, ['scenes.99.prose.0.0']); A.deepEqual(r.c.scenes[0].prose[0], ['New words.', '新的句子。']); A.equal(r.c.scenes[0].lines[1][0], 'merlin'); A.ok(r.c.scenes[0].lines[1][3].pose); A.equal(r.c.scenes[0].lines[2][0], ''); A.equal(r.c.questions[0].ans, 2); A.equal(r.c.title, 'New title');
  A.deepEqual(E.empty(b, c, { 'scenes.1.prose.0.1': ' ' }).map(x => x[1]), ['Scene 2, Story, paragraph 1 (Mandarin)']);
});
test('a quotation carries the year of its own story', () => {
  const b = BQ.lit.BOOKS.find(b => b.id === 'blue-cross'), was = b.chapters, c = n => { const x = JSON.parse(JSON.stringify(BQ.lit.BOOKS.find(b => b.id === 'king-arthur').chapters.find(c => c.n === 1))); x.n = n; x.scenes.forEach(s => { s.cast = [['brown', 'idle', 'neutral', 640, 0]]; s.lines.forEach(l => { l[0] = l[0] && 'brown'; }); s.clip = ['From the book', '原著名句', 'a', 'b', 'G. K. Chesterton, 1910', 0]; }); return x; };
  b.chapters = [c(4), c(12)]; assert.deepEqual([4, 12].map(n => BQ.lit.chapter(b, n).scenes[0].clip[4]), ['G. K. Chesterton, 1910', 'G. K. Chesterton, 1927']); b.chapters = was;
});
