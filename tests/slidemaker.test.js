/* node tests/slidemaker.test.js */
const p = '../js/', assert = require('assert'); ['curriculum', 'scheme', 'art', 'world', 'sound'].forEach(f => require(p + f + '.js')); for (let i = 1; i < 6; i++) require(p + 'decks/form-' + i + '.js'); require(p + 'slides.js'); require(p + 'slidemaker.js');
const M = BQ.slidemaker, o = M.START, C = x => JSON.parse(JSON.stringify(x));
for (const id in BQ.DECKS) { const k = BQ.DECKS[id].slides.map(s => s.k), d = M.clean(M.read('```json\n' + JSON.stringify(BQ.DECKS[id]) + '\n```')); assert.deepStrictEqual(d, C(BQ.DECKS[id]), id + ' survives cleaning unchanged'); assert.deepStrictEqual(M.problems(id, d, { ...o, kinds: k }), []); }
const bad = C(BQ.DECKS.L2007); bad.slides[0].min = 4; bad.slides[0].cast[0] = ['<img src=x onerror=1>', 'x', 'y', '9"']; bad.slides[7].hero = '"><script>'; bad.slides[7].items[0].ans = 9; bad.slides[3].lines[0][2] = ''; bad.slides.push({ k: 'constructor' }, { k: 'evil', html: '<b>' });
const d = M.balance(M.clean(bad), 10), t = JSON.stringify(d); assert(!/onerror|<script/.test(t)); assert.strictEqual(d.slides.reduce((a, s) => a + s.min, 0), 10); assert.strictEqual(d.slides.length, 10);
const pr = M.problems('L2007', d, o).join('|'); assert(/answer out of range/i.test(pr) && /missing English or Mandarin/i.test(pr), pr);
for (const mins of [5, 15]) assert.strictEqual(M.balance(C(BQ.DECKS.L1008), mins).slides.reduce((a, s) => a + s.min, 0), mins);
assert.throws(() => M.read('sorry'), /no deck/); assert.throws(() => M.read('{"a":[1,'), /no deck|incomplete/); assert.throws(() => M.clean({ slides: 'x' }), /too few/); assert.throws(() => M.clean(null), /too few/);
const us = C(BQ.DECKS.L1008); us.goal = ['My Neighbor has a colorful, favorite honorary center.', '我是初中一年级学生，她是初一新生，他读高一年级。大年初一见，初一生日。']; assert.deepStrictEqual(M.clean(us).goal, ['My Neighbour has a colourful, favourite honorary centre.', '我是中一学生，她是中一新生，他读中四。大年初一见，初一生日。']);
const pm = M.prompt('L1001', o, null); assert(pm.includes('mei = Tan Mei Ling (陈美玲), The careful observer, Form 2, St Clare’s, age 14, girl, no glasses'), pm.slice(-1800)); assert(/ethan = .*Form 5, St Aidan’s, age 17, boy, no glasses/.test(pm)); assert(/中一/.test(M.SYSTEM) && /Melaka/.test(M.SYSTEM) && /I went to SK/.test(M.SYSTEM));
let n = 0; for (const f in BQ.SCHEME) for (const w of BQ.SCHEME[f].weeks) for (const l of w.l) { const q = M.prompt(l.id, { ...o, prompt: 'use badminton' }, BQ.DECKS.L1008); assert(q.includes(l.t) && q.includes('use badminton') && !/undefined|NaN/.test(q), l.id); n++; }
console.log('slide maker passes; prompts built for ' + n + ' lessons');
