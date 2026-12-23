/* The classroom screen. It can only read: points, levels and lessons are changed by the teacher on the phone or in the studio. */
(function () {
const BQ = globalThis.BQ, A = BQ.art, K = BQ.core, S = BQ.sound, h = A.esc, $ = s => document.querySelector(s), code = location.pathname.split('/')[2]; const look = {}; BQ.CAST.forEach(c => { look[c.id.slice(3)] = { name: c.d.name, zh: c.d.zh, look: c.d.look, voice: c.d.voice }; });
let st = null, items = [], lib = '', started = false, open = null, player = null, nowAt = 0, fails = 0;
const get = async p => { const r = await fetch('/api/pupil/' + code + p), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'The class screen did not load.'), { status: r.status }); return d; };
const LOCK = '<svg viewBox="0 0 24 24" aria-label="Locked"><path d="M6 11V8a6 6 0 0 1 12 0v3h1a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a1 1 0 0 1 1-1zm3 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>';
const hero = (id, pose, expr) => `<svg viewBox="-250 -700 500 740" aria-hidden="true">${A.person(look[id].look, { pose, expr })}</svg>`;
function draw() {
  if (!st) return; document.title = st.name + ': English Quest';
  if (!started) { $('#home').innerHTML = `<div class="hello">${A.svg(A.scene({ bg: 'gate', cast: [{ id: 'q1', pose: 'point', expr: 'happy', x: 430 }, { id: 'q2', pose: 'power', expr: 'laugh', x: 800 }, { id: 'q3', pose: 'cheer', expr: 'happy', x: 1170 }] }, look))}<h1>${h(st.name)}</h1><button class="go" id="go">Start class 开始上课</button></div>`; $('#go').onclick = () => { started = true; S.ctx(); S.sfx('bell'); draw(); follow(); }; return; }
  const n = st.needs, l = st.level, lo = n[l - 1], hi = l < 6 ? n[l] : lo, w = l < 6 ? (st.points - lo) / (hi - lo) * 100 : 100;
  $('#home').innerHTML = `<header class="top"><h1>${h(st.name)}</h1><div class="pts">${st.points}<small>points 分</small></div></header>
  <ol class="ladder">${K.LEVELS.map(x => `<li class="${x.n === l ? 'cur' : x.n < l ? 'on' : ''}">${x.n > l ? LOCK : ''}<span>${h(x.name)}<br>${x.zh}</span><small>${n[x.n - 1]} points</small></li>`).join('')}</ol>
  <div><div class="togo"><i style="width:${Math.max(0, Math.min(100, w))}%"></i></div></div><p style="margin:-10px 0 0">${l < 6 ? `${hi - st.points} more points to unlock <b>${h(K.LEVELS[l].name)}</b> ${K.LEVELS[l].zh}` : 'Every level is open! 全部解锁！'}</p>
  <section class="items">${items.map((x, i) => `<button data-i="${i}">${x.kind === 'slides' ? `<span class="deckc">Slides 课件</span>` : x.cover ? A.svg(A.scene(Object.assign({}, x.cover, { cast: x.cover.cast.filter(c => look[c.id]) }), look)) : ''}<b>${h(x.title)}</b><span class="zh">${h(x.zh || '')}</span><span>${x.week ? 'Week ' + x.week : ''}</span></button>`).join('') || '<p>Your teacher has not opened a lesson yet. 老师还没有开放课程。</p>'}</section>`;
  document.querySelectorAll('.items button').forEach(b => b.onclick = () => show(items[b.dataset.i]).catch(oops));
}
const oops = e => shout('small', '', e.message, 5000);
let sh; function shout(cls, big, text, ms, pic) { const e = $('#shout'); e.className = cls; e.innerHTML = `${pic || ''}${big ? `<b>${h(big)}</b>` : ''}<p>${text}</p>`; e.hidden = false; clearTimeout(sh); sh = setTimeout(() => e.hidden = true, ms || 3500); }
function shut() { if (player) { player.destroy && player.destroy(); player.close && player.close(); } player = null; open = null; S.hush(); S.stopMusic(); $('#stage').innerHTML = ''; $('#stage').hidden = true; }
async function show(x) { const mine = open = { kind: x.kind, id: x.id }; const d = await get(`/${x.kind === 'slides' ? 'slides' : 'lesson'}/${x.id}`); if (open !== mine) return; const e = $('#stage'), clips = {}; if (d.clipPages) { e.hidden = false; e.innerHTML = '<p class="load">Loading the voices… 正在加载声音…</p>'; const L = await Promise.all(Array.from({ length: d.clipPages }, (_, i) => get(`/lesson/${x.id}/clips/${i}`).catch(() => ({})))); L.forEach(o => { for (const k in o) clips[k] = o[k].u; }); if (open !== mine) return; } if (player && player.destroy) player.destroy(); player = null; e.innerHTML = ''; e.hidden = false; S.ctx();
  if (x.kind === 'slides') { const it = items.find(q => q.kind === 'slides' && q.id === x.id) || { title: x.id, unit: '', week: 0, sp: [] }; BQ.SCHEME = { [x.id[1]]: { weeks: [{ w: it.week, l: [{ id: x.id, t: it.title, u: it.unit, sp: it.sp }] }] } }; const box = document.createElement('div'); box.style.height = '100%'; e.append(box); BQ.slides.open(box, x.id, { deck: d.deck, notes: false, onClose: shut }); }
  else { const box = document.createElement('div'); box.style.height = '100%'; e.append(box); player = BQ.player.mount(box, d.pack, { level: d.level, clips, show: d.pack.show, look: st.look, theme: st.theme, films: (d.films || []).map(f => () => BQ.player.film(n => `/api/pupil/${code}/film/${f.id}/${n}`, f.parts)), onExit: shut }); } }
/* the phone can choose what is on the screen */
function follow() { const n = st.now; if (!started || !n || n.at <= nowAt) return; const first = !nowAt; nowAt = n.at; if (first && Date.now() - n.at > 2 * 36e5) return; if (!n.kind) return shut(); show(n).catch(oops); }
async function look2() {
  let n; try { n = await get(''); fails = 0; document.querySelector('.off') && document.querySelector('.off').remove(); } catch (e) { if (e.status === 404) { shut(); $('#home').innerHTML = `<div class="hello"><h1>Link closed</h1><p>${h(e.message)}</p></div>`; st = null; return; } if (++fails === 3 && st) { const d = document.createElement('div'); d.className = 'off'; d.textContent = 'No internet. Points will update when it is back.'; document.body.append(d); } else if (!st) $('#home').innerHTML = `<p class="load">${h(e.message)} Trying again…</p>`; return; }
  const o = st; st = n; if (n.theme) BQ.anime.add(n.look, n.theme); if (n.look) A.theme = n.look; if (n.lib !== lib) { try { items = (await get('/items')).items.sort((a, b) => b.week - a.week); lib = n.lib; } catch (e) { console.warn(e); } }
  if (!o || o.points !== n.points || o.level !== n.level || o.name !== n.name || o.look !== n.look || JSON.stringify(o.theme) !== JSON.stringify(n.theme) || JSON.stringify(o.needs) !== JSON.stringify(n.needs) || o.lib !== n.lib) draw(); follow(); if (!o || !started) return;
  if (n.level > o.level) { S.sfx('power'); shout('', `Level ${n.level}!`, `${h(K.LEVELS[n.level - 1].name)} unlocked ${K.LEVELS[n.level - 1].zh}已解锁！`, 5000, hero('q3', 'cheer', 'laugh')); }
  else if (n.level < o.level) { S.sfx('oops'); shout('', `Level ${n.level}`, `Back to ${h(K.LEVELS[n.level - 1].name)}. We can win it back! 加油，我们能赢回来！`, 5000, hero('q1', 'hips', 'neutral')); }
  else if (n.points !== o.points) { const d = n.points - o.points; S.sfx(d > 0 ? 'ding' : 'oops'); shout('small', (d > 0 ? '+' : '−') + Math.abs(d), h(n.last && n.last.why || ''), 3500); }
  if (n.level !== o.level && open && open.kind === 'lesson') { const k = open; setTimeout(() => open === k && show(k).catch(oops), 5000); }
}
(async function loop() { if (!document.hidden) await look2(); setTimeout(loop, fails > 2 ? 10000 : 2500); })(); document.addEventListener('visibilitychange', () => { if (!document.hidden) look2(); });
})();
