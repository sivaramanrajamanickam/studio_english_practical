/* The Literature section: famous books, retold chapter by chapter for every form. It stands apart from the weekly lessons and
   the automatic lessons never touch it.
   A book is data (js/books). chapter() turns one chapter into the same lesson copy that the player, comic and animation already use. */
(function (g) {
const BQ = g.BQ, K = BQ.core, A = BQ.art, BOOKS = [];
const charsOf = b => Object.fromEntries(Object.entries(b.cast).map(([id, d]) => ['ch:' + id, { id: 'ch:' + id, type: 'char', v: 1, st: 'approved', deps: [], d }]));
const idOf = (b, n) => `lit-${b.id}-${n}`;
function chapter(b, n) {
  const c = b.chapters.find(x => x.n === n); if (!c) return null; const ch = charsOf(b), G = new K.Graph({}, id => ch[id]);
  const sc = Object.assign({}, c, { scenes: c.scenes.map(s => Object.assign({}, s, { lines: s.lines.map(([who, en, zh, x]) => Object.assign({ who, en, zh, kind: who ? 'speech' : 'narration' }, who ? { pose: (s.cast.find(c => c[0] === who) || [])[1] } : {}, typeof x === 'string' ? { kind: x } : x || {})) })) });
  K.fromScript(G, sc, { by: 'studio' }); K.complete(G); K.complete(G, ['clip']); G.all('panel').forEach(p => { p.d.cut = 'long'; K.refresh(G, p.id); });
  const p = K.pack(G, { form: 0, week: 0, title: c.title, battle: false }, ch), star = id => ({ id, look: b.cast[id].look }), nr = b.cast[b.narrator];
  p.scenes.forEach((s, i) => { const o = c.scenes[i]; s.loc = o.loc; if (o.note) s.note = o.note; if (o.clip) s.clip = o.clip;
    /* a book keeps its own tone: no school-comic sound words, and nobody looks worried who would only think */
    s.frames.forEach(f => { if (f.k === 'act') f.sfx = f.po[f.who] === 'punch' && o.bang || ''; if (f.k === 'react' && (b.calm || []).includes(f.who) && ['worried', 'sad'].includes(f.ex[f.who])) f.ex[f.who] = 'think'; }); });
  p.lit = { book: b.id, n, theme: b.theme, skin: b.skin, name: b.title, nameZh: b.titleZh, by: `Chapter ${n}: ${c.title}  ${c.titleZh}`, author: b.author, authorZh: b.authorZh, writer: b.writer, think: b.think, stars: b.stars.map(star), open: b.open, close: b.close, narr: nr ? { name: nr.name, zh: nr.zh, look: nr.look, voice: nr.voice } : null };
  return p;
}
const cover = b => ({ bg: b.cover.bg, time: b.cover.time, cast: b.cover.cast.map(c => ({ id: c[0], pose: c[1], expr: c[2], x: c[3], flip: !!c[4] })), props: [], fx: '' });
const looks = b => Object.fromEntries(b.cover.cast.map(c => [c[0], { look: b.cast[c[0]].look }]));
/* the library card of an opened chapter: form 0 and lit mean "every form" */
const card = (b, n, v) => { const c = b.chapters.find(x => x.n === n); return { id: idOf(b, n), title: `${b.title}, Chapter ${n}: ${c.title}`, titleZh: `${b.titleZh} 第${n}章：${c.titleZh}`, form: 0, week: 0, lesson: '', at: Date.now(), v, battle: false, cover: cover(b), lit: { book: b.id, n, name: b.title, nameZh: b.titleZh, author: b.author, theme: b.theme, looks: looks(b) }, h: K.hash(c) }; };
const picture = (cv, lt, x) => A.as(lt.theme, () => A.svg(A.scene(cv, lt.looks), null, x));
BQ.lit = { BOOKS, add: b => BOOKS.push(b), chapter, card, picture, idOf, cover, looks };

/* ---------- the studio page ---------- */
const app = BQ.app; if (!app) return; const { S, D, act, btn, toast, ask, tag } = app, h = A.esc, L = [[2, 'Read the picture book'], [3, 'Listen to the narrator'], [4, 'Comic'], [5, 'Animated comic'], [6, 'Animation']];
const zh = t => `<span class="zh" lang="zh">${h(t)}</span>`, two = (p, c) => `<p class="${c || ''}">${h(p[0])}</p><p class="zh ${c || ''}" lang="zh">${h(p[1])}</p>`;
/* Books that fit and are free to retell. Nothing here has been written yet, so nothing here can be opened. */
const NEXT = [['Water Margin (All Men Are Brothers)', '水浒传', 'Shi Nai’an', 'Outlaws with a sense of justice. Start with Lu Zhishen, who pulls a willow tree out of the ground.'], ['Journey to the West', '西游记', 'Wu Cheng’en', 'A stone monkey wants to live for ever and learns to serve something greater.'], ['Stories from Zhuangzi and Mencius', '庄子与孟子的故事', 'Chinese philosophy', 'Short tales with big questions: the butterfly dream, the frog in the well.'], ['King Arthur and Merlin', '亚瑟王与梅林', 'Old British legend', 'A boy who does not know who he is, and a wizard who teaches him. It has the magic-school feeling of Harry Potter.'], ['Treasure Island', '金银岛', 'Robert Louis Stevenson', 'Pirates, a map, and a friend who may be an enemy.'], ['A Christmas Carol', '圣诞颂歌', 'Charles Dickens', 'Three spirits give a hard man one night to change.']];
const pub = (b, n) => D.packs.find(p => p.id === idOf(b, n));
const cov = b => `<span class="lcover">${picture(cover(b), { theme: b.theme, looks: looks(b) }, 'preserveAspectRatio="xMidYMid slice"')}<span class="lt"><small>${h(b.series)} ${h(b.seriesZh)}</small><b>${h(b.title)}</b><i lang="zh">${h(b.titleZh)}</i></span><span class="lb">${h(b.author)}</span></span>`;
const shelf = () => { const kinds = [...new Set(BOOKS.map(b => b.shelf))]; return `<div class="lhead"><h1>Literature <span lang="zh">文学馆</span></h1><p>Famous books, retold chapter by chapter in English and Mandarin, for every form.</p></div>
  ${kinds.map(k => { const B = BOOKS.filter(b => b.shelf === k); return `<section class="lshelf"><h2>${h(k)} ${zh(B[0].shelfZh)}</h2><div class="lrow">${B.map(b => `<button type="button" data-a="litbook" data-id="${b.id}" aria-label="${h(b.title)}">${cov(b)}</button>`).join('')}</div><div class="lplank"></div></section>`; }).join('')}
  <section class="card stack"><h2>Books to choose from next</h2><p class="soft">These are out of copyright, so they can be retold. They are not written yet.</p><table>${NEXT.map(n => `<tr><td><b>${h(n[0])}</b> ${zh(n[1])}<br><small>${h(n[2])}</small></td><td>${h(n[3])}</td></tr>`).join('')}</table></section>`; };
const page = b => `<div class="row">${btn('Back to the shelf', 'litbook', { id: '' }, 's')}</div><section class="lbook">${cov(b)}<div class="stack"><div><h1>${h(b.title)}</h1><p class="zh" lang="zh" style="font-size:22px">${h(b.titleZh)}</p><p class="soft">${h(b.author)} ${h(b.authorZh)}, ${b.year}. ${h(b.place)} ${h(b.placeZh)}</p></div>${two(b.about)}</div></section>
  <h2>Chapters ${zh('章节')}</h2>${b.plan.map((t, i) => { const n = i + 1, c = b.chapters.find(x => x.n === n); if (!c) return `<section class="card row"><b>${n}. ${h(t[0])}</b> ${zh(t[1])}<span class="sp"></span>${tag('none')}</section>`; const p = pub(b, n), old = p && p.h !== K.hash(c);
    return `<section class="card stack"><div class="row"><h3 style="font-size:19px">${n}. ${h(c.title)} ${zh(c.titleZh)}</h3><span class="sp"></span>${p ? tag(old ? 'outdated' : 'published') : '<span class="tag review">For you to approve</span>'}</div><p>${h(c.synopsis)}</p><div class="row">${L.map(l => btn(l[1], 'litplay', { id: b.id, n, l: l[0] }, l[0] === 2 ? 't' : '')).join('')}</div>
    <div class="next"><div><b>${p ? old ? 'The class copy is older than this one' : 'Open to every class' : 'Classes cannot see this yet'}</b><p>${p ? 'It is on every class screen, in the format that each class has unlocked.' : 'Read it first. When you approve it, every form can open it, in the format that each class has unlocked.'}</p></div><div class="row">${!p || old ? btn(old ? 'Update the class copy' : 'Approve and open to classes', 'litpub', { id: b.id, n }, 'go') : ''}${p ? btn('Close to classes', 'litoff', { id: b.id, n }, 's') : ''}</div></div></section>`; }).join('')}
  <h2>The people in the book ${zh('人物')}</h2><div class="lcast">${Object.values(b.cast).filter(c => c.about[0]).map(c => `<figure class="card">${A.as(b.theme, () => `<svg viewBox="-190 -640 380 665" role="img" aria-label="${h(c.name)}">${A.person(c.look, { pose: 'idle', expr: 'neutral' })}</svg>`)}<figcaption class="stack" style="gap:4px"><b>${h(c.name)} ${zh(c.zh)}</b><small>${h(c.role)} ${h(c.roleZh)}</small>${two(c.about)}</figcaption></figure>`).join('')}</div>
  <section class="card stack"><h2>About the writer ${zh('关于作者')}</h2>${two(b.writer)}<h2>Questions for a class talk ${zh('课堂讨论')}</h2>${b.think.map(q => two(q)).join('')}</section>`;
const find = d => BOOKS.find(b => b.id === d.id);
app.views.lit = () => { const b = BOOKS.find(x => x.id === S.book); return b ? page(b) : shelf(); };
act.litbook = d => app.go('lit', { book: d.id });
act.litplay = async d => app.play(chapter(find(d), +d.n), { level: +d.l });
act.litpub = async d => { const b = find(d), n = +d.n, id = idOf(b, n), was = pub(b, n); if (!await ask('Open this chapter to every class?', 'It appears on the class screen of all forms. You can close it again at any time.', 'Approve and open')) return; const m = card(b, n, (was ? was.v : 0) + 1), p = chapter(b, n); p.show = D.set.show; await app.save('packs/' + id, p); await app.save('packages/' + id, m); D.packs = [m, ...D.packs.filter(x => x.id !== id)]; app.log('Opened a literature chapter', m.title); app.render(); toast('Every class can open this chapter now.'); };
act.litoff = async d => { const id = idOf(find(d), +d.n); if (!await ask('Close this chapter to classes?', 'It leaves every class screen. You can open it again at any time.', 'Close it')) return; await app.del('packs/' + id); await app.del('packages/' + id); D.packs = D.packs.filter(x => x.id !== id); app.render(); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
