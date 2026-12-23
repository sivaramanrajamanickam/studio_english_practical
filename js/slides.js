/* Topic slides player: one 10-minute deck per lesson.
   BQ.slides.has(id) and BQ.slides.open(el, id, {onClose, start, notes, onSlide, deck, still}). Pass deck to play one that is not in BQ.DECKS, and still:true for a picture of one slide with no clock or keys. Pass notes:false for pupils, so teacher notes are never shown.
   Decks are data (js/decks). Nothing here reads or changes class discipline points. */
(function (g) {
const BQ = g.BQ = g.BQ || {}; const A = BQ.art, S = BQ.sound, esc = A.esc;
const CH = {}; BQ.CAST.forEach(c => { CH[c.id.replace(/^ch:/, '')] = c; });
const LET = ['A', 'B', 'C', 'D'], COLOR = { vote: 'y', words: 'c', read: 'w', rule: 'w', sort: 'c', build: 'y', quiz: 'k', talk: 'c', exit: 'w' };
const NAME = { open: 'Title', vote: 'Class vote', words: 'Words', scene: 'Story', read: 'Reading', rule: 'Language', sort: 'Show it', build: 'Build it', quiz: 'Smudge battle', talk: 'Talk', exit: 'Write' };
const zh = (t, cls) => t ? `<span class="zh ${cls || ''}" lang="zh-Hans">${esc(t)}</span>` : '';
const two = p => `${esc(p[0])}${zh(p[1])}`;
const mark = t => esc(t).replace(/\*(.+?)\*/g, '<b>$1</b>'), plain = t => t.replace(/\*/g, '');
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9zM16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const sayBtn = (t, who) => `<button class="sl-say" data-say="${esc(plain(t).replace(/___/g, '...'))}" data-who="${who || ''}" aria-label="Listen: ${esc(plain(t))}">${ICON}</button>`;
const castOf = L => (L || []).map(c => ({ id: c[0], pose: c[1], expr: c[2], x: c[3] }));
const pic = (s, extra, fit) => A.svg(A.scene(Object.assign({ bg: s.bg, time: s.time, cast: castOf(s.cast), props: s.props, fx: s.fx }, extra), CH), 0, `preserveAspectRatio="${fit || 'xMidYMid slice'}"`);
const mix = (n, seed) => { const a = [...Array(n).keys()]; let r = seed * 7 + 3; for (let i = n - 1; i > 0; i--) { r = (r * 73 + 41) % 997; const j = r % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((x, i) => x === i)) a.reverse(); return a; };
const lesson = id => { const F = BQ.SCHEME && BQ.SCHEME[id[1]]; if (F) for (const w of F.weeks) for (const l of w.l) if (l.id === id) return Object.assign({ w: w.w, form: id[1] }, l); return { id, form: id[1], t: id, u: '' }; };
const has = id => !!(BQ.DECKS && BQ.DECKS[id]);

function open(el, id, o) {
  o = o || {}; const D = o.deck || BQ.DECKS[id], L = lesson(id), N = D.slides.length, total = D.slides.reduce((a, s) => a + s.min, 0);
  let i = Math.max(0, Math.min(N - 1, o.start || 0)), zhMode = 0, began = Date.now(), timer = null, gone = false; const st = D.slides.map(() => ({}));
  el.innerHTML = `<section class="sl" data-form="${L.form}" tabindex="-1" aria-label="Slides: ${esc(L.t)}"><div class="sl-stage"><div class="sl-s"></div></div><aside class="sl-note" hidden></aside>
    <nav class="sl-bar" aria-label="Slide controls">${o.onClose ? '<button data-a="close">Close</button>' : ''}<button data-a="prev">Back</button><div class="sl-map">${D.slides.map((s, k) => `<button data-go="${k}" style="flex:${s.min}" aria-label="Slide ${k + 1}: ${NAME[s.k]}" title="${NAME[s.k]}"></button>`).join('')}</div><span class="sl-time" title="Time used, and the planned time at the end of this slide"></span>
    <button data-a="zh">中文: shown</button>${o.notes === false ? '' : '<button data-a="note" aria-pressed="false">Teacher note</button>'}<button data-a="full">Full screen</button><button data-a="next" class="nx">Next</button></nav></section>`;
  const root = el.firstElementChild, $ = q => root.querySelector(q), box = () => $('.sl-s');
  const clock = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  const tick = () => { if (!root.isConnected) return stop(); const s = (Date.now() - began) / 1000, plan = D.slides.slice(0, i + 1).reduce((a, x) => a + x.min, 0) * 60, t = $('.sl-time'); t.textContent = clock(s) + ' / ' + clock(plan); t.classList.toggle('late', s > plan + 30); };
  const every = setInterval(tick, 1000);
  const quiet = () => { S.hush(); clearInterval(timer); timer = null; };
  function stop() { if (gone) return; gone = true; clearInterval(every); quiet(); document.removeEventListener('keydown', keys); }
  const close = () => { stop(); el.innerHTML = ''; o.onClose && o.onClose(); };
  const say = (t, who, lang) => { const c = CH[who]; return S.say({ text: t, lang: lang || 'en', voice: c ? c.d.voice : { pitch: 1.05, rate: .88, g: 'f' }, sec: Math.max(1.5, t.split(' ').length / 2.2) }); };

  const V = {
    open: s => `<div class="pic">${pic(s, {}, 'xMaxYMid slice')}</div><div class="t"><p class="wk">Form ${L.form}${L.w ? ', week ' + L.w : ''}<br>${esc(L.u)}</p><h2>${esc(L.t.replace(/\s*\((p\.|Module)[^)]*\)/g, ''))}</h2><p class="hook">${two(s.hook)}</p><p class="can">${two(D.goal)}</p></div>`,
    vote: (s, x) => { x.n = x.n || s.opts.map(() => 0); const m = Math.max(1, x.n.reduce((a, b) => a + b, 0)); return `<h2>${two(s.q)}</h2><ul class="sl-body sl-vote">${s.opts.map((p, k) => `<li><i style="width:${x.n[k] / m * 100}%"></i><span>${two(p)}</span><span class="n"><button data-v="${k},-1" aria-label="One fewer for ${esc(p[0])}">−</button><b>${x.n[k]}</b><button data-v="${k},1" aria-label="One more for ${esc(p[0])}">+</button></span></li>`).join('')}</ul><p class="sl-frame">${two(s.say)}</p>`; },
    words: (s, x) => { x.o = x.o || {}; return `<h2>Say it. Guess it. Tap to check.${zh('读一读，猜一猜，点一点。')}</h2><div class="sl-body sl-words">${s.items.map((w, k) => { const on = x.o[k]; return `<div class="${on ? 'open' : ''}"><button class="w" data-w="${k}" aria-expanded="${!!on}"><b>${esc(w[0])}</b><span class="${on ? '' : 'hide'}">${zh(w[1])}</span><p>${esc(w[2])}<span class="${on ? '' : 'hide'}">${zh(w[3])}</span></p></button>${sayBtn(w[0] + '. ' + w[2])}</div>`; }).join('')}</div>`; },
    scene: (s, x) => { x.l = x.l || 0; const l = s.lines[x.l], name = l[0] ? CH[l[0]].d.name.replace(/^(Lee|Tan|Chong) /, '').replace(/ (Hakim|Nair|Raj|Lim|Jugah)$/, '') : 'Story'; return `<div class="pic">${pic(s, {}, 'xMidYMin slice')}</div>` + (x.q ? ask(s.ask, x) : `<div class="sl-box">${sayBtn(l[1], l[0])}<div class="x"><p class="who">${esc(name)}</p><p class="en">${esc(l[1])}</p>${zh(l[2])}</div>${x.l ? '<button class="sl-btn" data-l="-1">Line back</button>' : ''}<button class="sl-btn a" data-l="1">${x.l < s.lines.length - 1 ? 'Next line' : 'Question'}</button></div>`); },
    read: (s, x) => x.q ? `<h2>${two(s.title)}</h2><div class="sl-body sl-read">${paras(s, x)}</div>${ask(s.ask, x)}` : `<h2>${two(s.title)}</h2><div class="sl-body sl-read">${paras(s, x)}</div><p style="display:flex;gap:.6em">${x.pg ? '<button class="sl-btn" data-l="-1">First part</button>' : ''}<button class="sl-btn" data-l="1">${(x.pg || 0) * 2 + 2 < s.paras.length ? 'Read on' : 'Question'}</button></p>`,
    rule: (s, x) => { x.r = x.r || 1; return `<h2>${two(s.title)}</h2><ul class="sl-body sl-rule">${s.rows.map((r, k) => `<li class="${k < x.r ? '' : 'off'}"><div>${mark(r[0])}${zh(r[1])}</div>${sayBtn(r[0])}</li>`).join('')}</ul>${x.r < s.rows.length ? '<p><button class="sl-btn" data-r="1">Show the next one</button></p>' : `<p class="sl-tip">${two(s.tip)}</p>`}`; },
    sort: (s, x) => { x.k = x.k || 0; x.in = x.in || s.bins.map(() => []); const it = s.items[x.k]; return `<h2>${two(s.q)}</h2><div class="sl-item">${it ? `<span>${esc(it[0])}${zh(it[2])}</span>` : `<span>All ${s.items.length} done. Well played!${zh('全部完成，做得好！')}</span>`}</div><div class="sl-body sl-bins">${s.bins.map((b, k) => `<div><button data-b="${k}" ${it ? '' : 'disabled'} class="${x.bad === k ? 'no' : ''}">${two(b)}<span>${esc(b[2])}${zh(b[3])}</span></button><ul>${x.in[k].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>`; },
    build: (s, x) => { x.k = x.k || 0; x.p = x.p || []; const it = s.items[x.k], ord = mix(it.words.length, x.k + it.words.length), full = x.p.length === it.words.length, ok = full && x.p.map(n => it.words[n]).join(' ') === it.words.join(' '); x.ok = ok;
      return `<h2>Put the words in order${zh('把词语排成句子')}</h2><p class="zh sl-task" lang="zh-Hans">${esc(it.zh)}</p><div class="sl-line">${x.p.map((n, k) => `<button data-un="${k}" ${ok ? 'disabled' : ''} class="${full ? (ok ? 'ok' : 'no') : ''}">${esc(it.words[n])}</button>`).join('')}</div><div class="sl-body sl-chips">${ord.filter(n => !x.p.includes(n)).map(n => `<button data-pick="${n}">${esc(it.words[n])}</button>`).join('')}</div><div class="sl-ok" aria-live="polite">${ok ? `<span style="display:flex;gap:.7em;align-items:center">${sayBtn(it.words.join(' '))}Correct!${x.k < s.items.length - 1 ? ' <button class="sl-btn" data-nb="1">Next sentence</button>' : ''}</span>` : full ? `Not yet. Tap a word to take it back.${zh('还不对。点一个词把它拿下来。')}` : `Sentence ${x.k + 1} of ${s.items.length}`}</div>`; },
    quiz: (s, x) => { x.k = x.k || 0; x.w = x.w || []; const n = s.items.length, q = s.items[x.k], left = n - x.k - (x.done ? 1 : 0), beat = !left;
      const cast = [[s.hero, x.done ? (x.k % 2 ? 'kick' : 'punch') : x.w.length ? 'block' : 'power', x.done ? 'laugh' : x.w.length ? 'worried' : 'angry', 600], ['smudge', x.w.length && !x.done ? 'cheer' : 'idle', x.done ? 'sad' : 'angry', 1060]];
      return `<div class="sl-fight">${A.svg(A.scene({ bg: 'arena', cast: castOf(cast), fx: x.done ? 'impact' : '' }, CH), '375 0 900 900', 'preserveAspectRatio="xMidYMax slice"')}<div class="sl-hp">${beat ? 'Smudge is beaten!' : 'Smudge: ' + left + ' left'}<i style="width:${left / n * 100}%"></i></div></div><div class="sl-q"><h2>${esc(q.q)}</h2>${opts(q, x)}<div class="sl-why" aria-live="polite">${x.done ? `<span>${two(q.why)}</span>${beat ? '' : '<button class="sl-btn a" data-nq="1">Next question</button>'}` : x.w.length ? `<span>Smudge laughs. Try again!${zh('墨渣怪在笑。再试一次！')}</span>` : `<span>A, B or C? Show your fingers.${zh('A、B 还是 C？用手指表示。')}</span>`}</div></div>`; },
    talk: (s, x) => { const t = x.t == null ? s.sec : x.t; return `<h2>${two(s.q)}</h2><div class="sl-body sl-talk"><ol>${s.frames.map(f => `<li>${two(f)}</li>`).join('')}</ol><div class="sl-clock"><b>${clock(t)}</b><div class="r"><i style="width:${t / s.sec * 100}%"></i></div><button class="sl-btn a" data-tm="1">${timer ? 'Pause' : t === 0 ? 'Again' : 'Start talking'}</button></div></div>`; },
    exit: (s, x) => `<h2>${two(s.q)}</h2><div class="sl-body sl-exit"><div><p class="sl-frame" style="background:var(--y)">${two(s.frame)}</p>${x.m ? `<p>${two(s.model)}</p>` : '<button class="sl-btn" data-m="1">Show an example</button>'}<p class="can">${two(D.goal)}</p></div>${A.svg(A.person(CH[s.who[0]].d.look, { pose: s.who[1], expr: s.who[2], id: s.who[0] }), '-230 -600 460 620')}</div>`
  };
  const paras = (s, x) => s.paras.slice((x.pg || 0) * 2, (x.pg || 0) * 2 + 2).map(p => `<div><p>${esc(p[0])}${zh(p[1])}</p>${sayBtn(p[0], 'grace')}</div>`).join('');
  const opts = (q, x) => `<div class="sl-opts">${q.opts.map((t, k) => `<button data-o="${k}" ${x.done || x.w.includes(k) ? 'disabled' : ''} class="${x.done && k === q.ans ? 'ok' : x.w.includes(k) ? 'no' : ''}"><i>${LET[k]}</i>${esc(t)}</button>`).join('')}</div>`;
  const ask = (q, x) => { x.w = x.w || []; return `<div class="sl-ask"><h2>${two(q.q)}</h2>${opts(q, x)}<div class="sl-why" aria-live="polite">${x.done ? `<span>${two(q.why)}</span>` : x.w.length ? `<span>Not that one. Look again.${zh('不是这个，再看一看。')}</span>` : '<span></span>'}<button class="sl-btn" data-back="1">See the text again</button></div></div>`; };

  function draw(fresh) {
    const s = D.slides[i], b = box(), f = document.activeElement, keep = f && b.contains(f) ? [...b.querySelectorAll('button')].indexOf(f) : -1, y = b.scrollTop;
    b.className = 'sl-s ' + (COLOR[s.k] || '') + ({ open: ' sl-open', scene: ' sl-scene', quiz: ' sl-quiz' }[s.k] || ''); b.style.animation = fresh ? '' : 'none'; b.innerHTML = V[s.k](s, st[i]);
    if (fresh) { b.scrollTop = 0; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; } else { b.scrollTop = y; const B = b.querySelectorAll('button'); if (keep >= 0) { const t = B[Math.min(keep, B.length - 1)]; t && t.focus({ preventScroll: true }); } }
    root.querySelectorAll('[data-go]').forEach((m, k) => { m.className = k < i ? 'done' : k === i ? 'now' : ''; k === i ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'); });
    $('[data-a=prev]').disabled = !i; $('[data-a=next]').disabled = i === N - 1; $('.sl-note').innerHTML = `<b>${NAME[s.k]}, ${s.min < 1 ? s.min * 60 + ' seconds' : s.min + (s.min === 1 ? ' minute' : ' minutes')}</b>${o.notes === false ? '' : esc(s.note || '')}`; tick();
  }
  function go(n) { if (n < 0 || n >= N || n === i) return; quiet(); i = n; draw(1); o.onSlide && o.onSlide(i); }
  function speakLine() { const s = D.slides[i], l = s.lines[st[i].l], a = l[0] && root.querySelector(`[data-a="${l[0]}"]`); a && a.classList.add('on'); say(l[1], l[0]).then(() => a && a.classList.remove('on')); }
  function click(e) {
    const t = e.target.closest('button,.zh'); if (!t || !root.contains(t)) return; const d = t.dataset, s = D.slides[i], x = st[i];
    const z = e.target.closest('.zh'); if (zhMode === 1 && z && !z.classList.contains('on')) { z.classList.add('on'); return; }
    if (t.tagName !== 'BUTTON') return;
    if (d.a === 'close') return close(); if (d.a === 'prev') return go(i - 1); if (d.a === 'next') return go(i + 1); if (d.go) return go(+d.go);
    if (d.a === 'zh') { zhMode = (zhMode + 1) % 3; root.classList.toggle('zh-peek', zhMode === 1); root.classList.toggle('zh-off', zhMode === 2); t.textContent = '中文: ' + ['shown', 'tap to see', 'hidden'][zhMode]; return; }
    if (d.a === 'note') { const n = $('.sl-note'); n.hidden = !n.hidden; t.setAttribute('aria-pressed', !n.hidden); return; }
    if (d.a === 'full') { const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen ? root.requestFullscreen() : null; p && p.catch(() => { t.hidden = true; }); if (!p) t.hidden = true; return; }
    if (d.say) { if (s.k === 'scene' && !x.q) return speakLine(); say(d.say, d.who); return; }
    if (d.v) { const [k, n] = d.v.split(',').map(Number); x.n[k] = Math.max(0, x.n[k] + n); }
    else if (d.w) { x.o[d.w] = !x.o[d.w]; }
    else if (d.l) { S.hush(); if (s.k === 'read') { x.pg = x.pg || 0; if (+d.l < 0) x.pg = 0; else if (x.pg * 2 + 2 < s.paras.length) x.pg++; else x.q = 1; } else if (+d.l > 0 && x.l === s.lines.length - 1) x.q = 1; else { x.l += +d.l; draw(); speakLine(); return; } }
    else if (d.back) { x.q = 0; x.l = 0; x.pg = 0; }
    else if (d.r) x.r++;
    else if (d.b) { const it = s.items[x.k]; if (it[1] === +d.b) { x.in[+d.b].push(it[0]); x.k++; x.bad = null; S.sfx('ding'); } else { x.bad = +d.b; S.sfx('oops'); } }
    else if (d.pick) { x.p.push(+d.pick); draw(); if (x.ok) S.sfx('ding'); else if (x.p.length === s.items[x.k].words.length) S.sfx('oops'); return; }
    else if (d.un) x.p.splice(+d.un, 1);
    else if (d.nb) { x.k++; x.p = []; }
    else if (d.o) { const q = s.k === 'quiz' ? s.items[x.k] : s.ask; if (+d.o === q.ans) { x.done = 1; S.sfx(s.k === 'quiz' ? (x.k === s.items.length - 1 ? 'cheer' : 'hit') : 'ding'); } else { x.w.push(+d.o); S.sfx('oops'); } }
    else if (d.nq) { x.k++; x.w = []; x.done = 0; }
    else if (d.m) x.m = 1;
    else if (d.tm) { if (timer) { clearInterval(timer); timer = null; } else { if (!x.t) x.t = s.sec; S.sfx('ding'); timer = setInterval(() => { if (!root.isConnected) return stop(); x.t--; if (x.t <= 0) { x.t = 0; clearInterval(timer); timer = null; S.sfx('bell'); } draw(); }, 1000); } }
    else return;
    draw();
  }
  const keys = e => { if (!root.isConnected) return stop(); if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(i + 1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(i - 1); } };
  root.addEventListener('click', click); if (!o.still) document.addEventListener('keydown', keys); draw(1); if (o.still) stop(); else root.focus({ preventScroll: true });
  return { close, go };
}

/* checks one deck; returns a list of problems. Used by tests and before a deck is shown to Siva. */
function check(id, deck, mins) {
  const D = deck || BQ.DECKS[id], bad = [], b = (n, m) => bad.push(id + ' slide ' + (n + 1) + ': ' + m), ZH = /[\u4e00-\u9fff]/;
  const pair = (n, p) => { if (!p || !p[0] || !ZH.test(p[1] || '')) b(n, 'missing English or Mandarin: ' + JSON.stringify(p)); };
  const quiz = (n, q) => { if (!(q.ans >= 0 && q.ans < q.opts.length)) b(n, 'answer out of range'); if (new Set(q.opts).size !== q.opts.length) b(n, 'repeated option'); pair(n, q.why); };
  if (Math.abs(D.slides.reduce((a, s) => a + s.min, 0) - (mins || 10)) > .01) bad.push(id + ': not ' + (mins || 10) + ' minutes'); pair(-1, D.goal);
  D.slides.forEach((s, n) => { if (!V_KINDS.includes(s.k)) b(n, 'unknown kind ' + s.k); if (!s.note) b(n, 'no teacher note'); (s.cast || []).forEach(c => { if (!CH[c[0]]) b(n, 'unknown character ' + c[0]); if (!A.POSES.includes(c[1])) b(n, 'unknown pose ' + c[1]); if (!A.EXPR.includes(c[2])) b(n, 'unknown face ' + c[2]); }); if (s.bg && !A.BG[s.bg]) b(n, 'unknown place ' + s.bg);
    ['hook', 'say', 'title', 'tip', 'frame', 'model'].forEach(k => s[k] && pair(n, s[k])); if (s.q) pair(n, s.q); (s.frames || s.rows || s.paras || []).forEach(p => pair(n, p));
    if (s.k === 'vote') s.opts.forEach(p => pair(n, p)); if (s.k === 'words') s.items.forEach(w => { pair(n, w); pair(n, w.slice(2)); }); if (s.k === 'scene') s.lines.forEach(l => { if (l[0] && !s.cast.some(c => c[0] === l[0])) b(n, l[0] + ' speaks but is not in the picture'); pair(n, l.slice(1)); });
    if (s.ask) { pair(n, s.ask.q); quiz(n, s.ask); } if (s.k === 'quiz') s.items.forEach(q => quiz(n, q)); if (s.k === 'sort') { s.bins.forEach(p => { pair(n, p); pair(n, p.slice(2)); }); s.items.forEach(t => { if (!s.bins[t[1]]) b(n, 'no box for ' + t[0]); pair(n, [t[0], t[2]]); }); } if (s.k === 'build') s.items.forEach(t => pair(n, [t.words.join(' '), t.zh])); });
  return bad;
}
const V_KINDS = Object.keys(NAME);
BQ.slides = { open, has, check, lesson, NAME };
})(typeof globalThis !== 'undefined' ? globalThis : window);
