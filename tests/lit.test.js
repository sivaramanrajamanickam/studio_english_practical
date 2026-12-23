/* Every literature chapter must be complete, in both languages, and drawable; and book art must stay out of the ordinary studio lists. */
const test = require('node:test'), A = require('node:assert/strict');
['core', 'art', 'anime', 'world'].forEach(f => require('../js/' + f + '.js')); const before = JSON.stringify([Object.keys(BQ.art.THEMES), Object.keys(BQ.art.BG)]);
['litart', 'litart-arthur', 'lit'].forEach(f => require('../js/' + f + '.js')); require('fs').readdirSync(__dirname + '/../js/books').forEach(f => require('../js/books/' + f));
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
