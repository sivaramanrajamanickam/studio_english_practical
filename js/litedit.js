/* The teacher corrects a chapter of the Literature section by hand, in English and Mandarin.
   Only the texts that were changed are kept, each with its place in the chapter ("scenes.2.prose.0.1"). They are put into the newest saved text when the
   teacher saves, so a correction that somebody else made in the meantime is not lost. The studio changes nothing in what the teacher types. */
(function (g) {
const BQ = g.BQ, L = BQ.lit, at = (c, p) => p.split('.').reduce((x, k) => x == null ? x : x[k], c);
const KIND = { mcq: 'Choose the right answer', order: 'Put in order', open: 'Write an answer' };
/* what can be edited: [heading, rows]. A row is { name, cells: [[path, language, long]], who, right } */
function form(b, c) {
  const two = (p, i, j) => [[`${p}.${i}`, 'en', 1], [`${p}.${j}`, 'zh', 1]], G = [['Title', [{ name: 'Title', cells: [['title', 'en'], ['titleZh', 'zh']] }, { name: 'What happens', cells: [['synopsis', 'en', 1]] }, ...(c.moral ? [{ name: 'The thought behind it', cells: [['moral', 'en', 1], ['moralZh', 'zh', 1]] }] : [])]]];
  c.scenes.forEach((s, i) => { const p = `scenes.${i}`; G.push([`Scene ${i + 1}`, [...s.prose.map((x, j) => ({ name: `Story, paragraph ${j + 1}`, cells: two(`${p}.prose.${j}`, 0, 1) })), ...s.lines.map((l, j) => ({ name: `Line ${j + 1}`, who: `${p}.lines.${j}.0`, people: [['', 'Narrator'], ...[...new Set([...s.cast.map(k => k[0]), l[0]])].filter(Boolean).map(k => [k, b.cast[k].name])], cells: two(`${p}.lines.${j}`, 1, 2) })),
    ...(s.note ? [{ name: 'Note, title', cells: [[`${p}.note.1`, 'en'], [`${p}.note.2`, 'zh']] }, { name: 'Note', cells: two(`${p}.note`, 3, 4) }] : [])]]); });
  if (c.words.length) G.push(['Words', c.words.flatMap((w, i) => [{ name: `Word ${i + 1}`, cells: [[`words.${i}.0`, 'en'], [`words.${i}.2`, 'zh']] }, { name: 'Example', cells: [[`words.${i}.4`, 'en', 1]] }])]);
  if ((c.grammar || []).length) G.push(['Grammar', c.grammar.flatMap((x, i) => [{ name: 'Title', cells: [[`grammar.${i}.title`, 'en']] }, { name: 'Explanation', cells: two(`grammar.${i}`, 'en', 'zh') }, ...(x.ex || []).map((e, j) => ({ name: `Example ${j + 1}`, cells: two(`grammar.${i}.ex.${j}`, 0, 1) }))])]);
  if (c.questions.length) G.push(['Questions', c.questions.flatMap((q, i) => { const p = `questions.${i}`; return [{ name: `Question ${i + 1}`, sub: KIND[q.kind] || '', cells: two(p, 'q', 'zh') }, ...q.opts.map((o, j) => ({ name: q.kind === 'mcq' ? 'Answer ' + 'ABCDEFGH'[j] : q.kind === 'order' ? `Comes ${j + 1}.` : 'Model answer', right: q.kind === 'mcq' ? [`${p}.ans`, j] : null, cells: [[`${p}.opts.${j}`, 'en', q.kind === 'open']] })), { name: 'Why', cells: [[`${p}.why`, 'en', 1]] }]; })]);
  return G;
}
/* puts the changes { path: value } into a copy. A place that is no longer there is left out and named */
function change(c, E) {
  c = BQ.core.clone(c); const gone = [];
  for (const [p, v] of Object.entries(E)) {
    const K = p.split('.'), k = K.pop(), o = at(c, K.join('.')) || (K.length ? null : c); if (!o || o[k] === undefined) { gone.push(p); continue; } const m = /^scenes\.(\d+)\.lines\.\d+\.0$/.exec(p);
    if (m && o[0] !== v) { const s = c.scenes[m[1]], k = s.cast.find(k => k[0] === v); o[0] = v; o[3] = v && k ? { pose: k[1], expr: k[2] } : {}; } else o[k] = typeof v === 'string' ? v.trim() : v;
  }
  return { c, gone };
}
/* texts that were there and are empty now, as [path, where] */
const empty = (b, c, E) => form(b, c).flatMap(([head, R]) => R.flatMap(r => r.cells.filter(([p]) => p in E && !String(E[p]).trim() && at(c, p)).map(([p, z]) => [p, `${head}, ${r.name}${z === 'zh' ? ' (Mandarin)' : ''}`])));
L.edit = { form, change, empty, at };

/* ---------- in the studio ---------- */
const app = BQ.app; if (!app || !app.views) return; const { S, act, chg, btn, toast, ask, opts } = app, h = BQ.art.esc, all = L.changes = {};
const path = (b, n) => `settings/lit-${b.id}-${n}`, find = d => L.BOOKS.find(b => b.id === d.id), count = id => Object.keys(all[id] || {}).length, of = (b, n) => b.chapters.find(c => c.n === n);
const said = id => count(id) ? `${count(id)} ${count(id) === 1 ? 'change' : 'changes'} not saved yet` : 'Nothing changed yet';
const cell = (c, E, [p, lang, long], name) => { const was = at(c, p), v = p in E ? E[p] : was == null ? '' : was, z = lang === 'zh', a = `data-le="${p}" ${z ? 'lang="zh" class="zh"' : 'lang="en"'} aria-label="${h(name)}, ${z ? 'Mandarin' : 'English'}"`; return long ? `<textarea ${a} rows="${Math.max(2, Math.ceil(String(v).length / (z ? 26 : 52)))}">${h(v)}</textarea>` : `<input type="text" ${a} value="${h(v)}">`; };
app.views.litedit = () => {
  const b = L.BOOKS.find(x => x.id === S.book), c = b && of(b, +S.n); if (!c) return `<p>${btn('Back to the shelf', 'litbook', { id: '' }, 's')}</p>`; const id = L.idOf(b, c.n), E = all[id] || {}, out = L.published(b, c.n), D = { id: b.id, n: c.n };
  return `<div class="row">${btn('Back to the book', 'litbook', { id: b.id }, 's')}</div><h1>Edit chapter ${c.n}: ${h(c.title)} <span class="zh" lang="zh">${h(c.titleZh)}</span></h1><p class="soft">English is on the left and Mandarin on the right. When you change one, check the other. ${out ? 'Classes keep the old text until you send the new one.' : 'Classes see this chapter only after you approve it.'}</p>
  <nav class="row lejump" aria-label="Parts of the chapter">${form(b, c).map(([t], i) => btn(t, 'litjump', { i }, 's')).join('')}</nav>
  ${form(b, c).map(([t, R], i) => `<section class="card stack ledit" id="le-${i}"><h2>${h(t)}</h2>${R.map(r => `<div class="lerow"><div class="lename"><b>${h(r.name)}</b>${r.sub ? `<small>${h(r.sub)}</small>` : ''}${r.who ? `<select data-c="litset" data-p="${r.who}" aria-label="Who says ${h(r.name)}">${opts(r.people, r.who in E ? E[r.who] : at(c, r.who))}</select>` : ''}${r.right ? `<label><input type="radio" name="${r.right[0]}" data-c="litright" data-p="${r.right[0]}" value="${r.right[1]}"${+(r.right[0] in E ? E[r.right[0]] : at(c, r.right[0])) === r.right[1] ? ' checked' : ''}> right</label>` : ''}</div><div class="lecells${r.cells.length === 1 ? ' one' : ''}">${r.cells.map(k => cell(c, E, k, `${t}, ${r.name}`)).join('')}</div></div>`).join('')}</section>`).join('')}
  <div class="lebar card row"><b id="lesaid" aria-live="polite">${said(id)}</b><span class="sp"></span>${btn('Undo my changes', 'litundo', D, 's')}${btn(out ? 'Save only' : 'Save', 'litsave', D, out ? 's' : 'go')}${out ? btn('Save and send to classes', 'litsave', Object.assign({ send: 1 }, D), 'go') : ''}</div>`;
};
const note = (p, v) => { const b = L.BOOKS.find(x => x.id === S.book), c = b && of(b, +S.n); if (!c) return; const id = L.idOf(b, c.n), E = all[id] = all[id] || {}, was = at(c, p); if (v === (was == null ? '' : was)) delete E[p]; else E[p] = v; const s = document.getElementById('lesaid'); if (s) s.textContent = said(id); };
document.addEventListener('input', e => { const p = e.target.dataset && e.target.dataset.le; if (p) note(p, e.target.value); });
chg.litset = (v, d) => note(d.p, v); chg.litright = (v, d) => note(d.p, +v);
window.addEventListener('beforeunload', e => { if (Object.keys(all).some(count)) e.preventDefault(); });
/* the newest text from the store, because Claude or another window may have corrected the chapter */
const fresh = async (b, n) => { const d = await app.get(path(b, n)); if (d && d.c) L.write.put(b, d.c); return d; };
act.litedit = async d => { const b = find(d), n = +d.n; await fresh(b, n); await app.go('litedit', { book: b.id, n }); };
act.litjump = d => { const e = document.getElementById('le-' + d.i); if (e) e.scrollIntoView({ block: 'start' }); };
act.litundo = async d => { const id = L.idOf(find(d), +d.n); if (!count(id)) return toast('Nothing has changed.'); if (!await ask('Undo all changes that are not saved?', 'The chapter goes back to the text that was saved last.', 'Undo')) return; delete all[id]; app.render(); };
act.litsave = async d => {
  const b = find(d), n = +d.n, id = L.idOf(b, n), E = Object.assign({}, all[id]), none = empty(b, of(b, n), E);
  if (none.length) { const f = document.querySelector(`[data-le="${none[0][0]}"]`); if (f) f.focus(); return toast(`This text is empty: ${none[0][1]}. Fill it in, then save again.`); }
  if (Object.keys(E).length) {
    const old = await fresh(b, n), r = change(of(b, n), E), x = { c: r.c, hand: true, at: Date.now(), left: [] }; if (r.gone.length) return toast('This chapter was written again in the meantime, so some places are gone. Copy your text, then press “Undo my changes”.');
    await app.save(path(b, n), x); L.write.put(b, r.c); if (old && !b.fixed.has(n)) L.drafts[id] = x;
    for (const p in E) if (all[id] && all[id][p] === E[p]) delete all[id][p]; app.log('Corrected a literature chapter', `${b.title}, ${r.c.title}`);
  } else if (!d.send) return toast('Nothing has changed.');
  if (d.send) await L.publish(b, n); app.render(); toast(d.send ? 'Saved. Classes get the corrected chapter.' : L.published(b, n) ? 'Saved. Classes still have the old text.' : 'Saved.');
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
