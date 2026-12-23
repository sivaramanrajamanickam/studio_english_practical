/* Automatic lessons: Gemini goes through the weekly plan by itself and writes a story and slides for each lesson.
   For every lesson: write the story, check it by rule, write it once more if it has faults, let Gemini read the language
   and correct it, then make the slides. Everything stays a draft. No voices, music or video are ever made here.
   The place it has reached is kept in settings/auto, so it goes on from there after a closed tab. */
(function (g) {
const BQ = g.BQ, K = BQ.core, I = BQ.ai, app = BQ.app, { S, D, act, chg, btn, toast, time } = app, h = BQ.art.esc;
const PATH = 'settings/auto', ME = K.uid('w'), DEV = (() => { try { return localStorage.bqdev || (localStorage.bqdev = K.uid('d')); } catch (e) { return ME; } })(), FRESH = 6 * 60e3;
let st = null, live = false;                                   // live: this window is doing the work
const spentRm = () => I.spent(D.use).all * D.set.limits.fx, usagePath = () => 'usage/' + I.today().slice(0, 7);
const show = () => { if (S.view === 'auto' || S.view === 'home') app.render(); };
const halt = (why, more) => Object.assign(new Error(why), { halt: true }, more);

/* ---------- the order: week by week, one lesson for each form in turn ---------- */
const ORDER = () => { const R = [], F = [1, 2, 3, 4, 5].map(f => BQ.SCHEME[f].weeks), n = Math.max(...F.map(w => w.length)); for (let w = 0; w < n; w++) for (let i = 0; i < Math.max(...F.map(x => x[w] ? x[w].l.length : 0)); i++) F.forEach((x, f) => { const l = x[w] && x[w].l[i]; if (l) R.push(Object.assign({ form: f + 1, w: x[w].w }, l)); }); return R; };
const written = (L, id) => L.some(p => p.lesson === id && p.cover), hasDeck = (d, id) => !!(BQ.slides.has(id) || d && (d.deck || d.draft));

/* ---------- the rules a story must pass, checked without AI ---------- */
const nick = n => { const w = n.replace(/^(Puan|Madam|Sister|Father|Pak|The|Agent)\s+/, '').split(' '); return w.length === 3 ? w.slice(1).join(' ') : w[0]; };
function faults(s, form, scenes) {
  const R = [], F = BQ.CUR[form], lines = s.scenes.flatMap(c => c.lines), prose = s.scenes.flatMap(c => c.prose), zh = /[\u4e00-\u9fff]/, words = t => t.split(/\s+/).filter(Boolean).length;
  if (s.scenes.length < scenes) R.push(`There are ${s.scenes.length} scenes, not ${scenes}.`);
  s.scenes.forEach((c, i) => { if (c.lines.length < 4) R.push(`Scene ${i + 1} has only ${c.lines.length} lines.`); if (!c.prose.length) R.push(`Scene ${i + 1} has no story book text.`); });
  const noZh = lines.concat(prose).filter(x => !zh.test(x.zh)).length; if (noZh) R.push(`${noZh} lines or paragraphs have no Mandarin.`);
  const long = lines.filter(l => l.en.split(/[.!?…]+/).some(x => words(x) > F.max)).length; if (long > lines.length / 5) R.push(`${long} lines have a sentence of more than ${F.max} words.`);
  const per = prose.reduce((a, p) => a + words(p.en), 0) / Math.max(1, s.scenes.length); if (per < I.BOOK[form][0] * .6) R.push(`The story book text has about ${Math.round(per)} words a scene, and it needs at least ${I.BOOK[form][0]}.`);
  if (s.questions.length < 4) R.push(`Only ${s.questions.length} questions are usable.`); if (s.words.length < 5) R.push(`Only ${s.words.length} vocabulary words are given.`); if (!s.std.length) R.push('No official learning standard was used.');
  Object.values(D.chars).forEach(c => { if (!c.d.zh) return; const n = nick(c.d.name), Z = c.d.zh, bits = Z.length < 3 ? [Z] : [...Z.slice(1)].map((x, i) => Z[i] + x), hit = lines.concat(prose).filter(l => new RegExp('\\b' + n + '\\b').test(l.en)), miss = hit.filter(l => !bits.some(b => l.zh.includes(b))); if (miss.length > 1 && miss.length > hit.length / 2) R.push(`${c.d.name} is ${Z} in Mandarin, and some lines use another name.`); });
  const all = JSON.stringify(s); if (/(?<![木配玩人])偶(?!然|尔|像|数|遇)|(?<![大小玉虾厘毫分千])米有|\b(?:color|neighbor|favorite|center)\b/i.test(all)) R.push('There is internet Mandarin or American spelling.');
  return R;
}
const HOUSE = 'A pupil never sits in a class of another form: use unnamed classmates there. Each clue stays exactly the same in every scene. Use a catchphrase only where it really fits. Mandarin must be ordinary, natural school Mandarin.';

/* ---------- saving the place ---------- */
async function load() { st = Object.assign({ on: false, cap: 60, used: null, log: [], bad: {}, row: 0, n: 0, why: '', run: '', beat: 0 }, await app.get(PATH) || {}); return st; }
async function save(o) { Object.assign(st, o); const far = await app.get(PATH); if (live && far && !o.run) { if (!far.on) st.on = false; if (far.run !== ME && far.run) st.run = far.run; if (far.cap) st.cap = far.cap; } if (live && st.run === ME) st.beat = Date.now(); await app.store.set(PATH, st); show(); }
/* Losing the connection for a moment must not lose the place: the next save writes everything again. */
const keep = o => save(o).catch(e => { console.warn(e); show(); });
/* Run before every request: is the run still on, is this the window that does it, and is there money left? */
async function guard(task, size) {
  const far = await app.get(PATH); if (!far || !far.on) throw halt('Paused.'); if (far.run !== ME) throw halt('Another window has taken over.', { quiet: true }); st.cap = far.cap;
  D.use = await app.get(usagePath()) || {}; const set = await app.get('settings/studio'); if (set) { Object.assign(D.set.limits, set.limits); D.set.stopAI = !!set.stopAI; }
  const cost = I.textGuess(BQ.server.me.provider.model, size, task); if (st.used + cost * D.set.limits.fx > st.cap) throw halt(`Finished: this run has reached its RM${st.cap}.`, { done: true });
  const k = I.gate(D.set, D.use, '', 1, undefined, cost); if (!k.ok) throw /^Today/.test(k.why) ? halt(k.why, { wait: true }) : halt(k.why);
}
/* A sleep that notices Pause and keeps this window's place. Browsers slow timers in hidden tabs to one a minute, which is enough here. */
async function rest(ms, why) { const end = Date.now() + ms; await keep({ why }); let n = Date.now(); while (Date.now() < end) { await new Promise(r => setTimeout(r, Math.min(15e3, Math.max(50, end - Date.now())))); if (!st.on) throw halt('Paused.'); if (Date.now() - n > 12e4) { n = Date.now(); await keep({}); if (!st.on) throw halt('Paused.'); if (st.run !== ME) throw halt('Another window has taken over.', { quiet: true }); } } }
const midnight = () => { const t = Date.now() + 288e5; return 864e5 - t % 864e5 + 6e4; };   // Malaysian midnight, plus a minute
async function request(task, prompt, o) {
  for (let i = 0; ; i++) {
    try { await guard(task, prompt.length + (o.system || '').length); } catch (e) { if (!e.halt) { if (i > 9) throw e; await rest(6e4, 'The studio did not answer. Trying again soon.'); continue; } if (!e.wait) throw e; if (o.nowait) throw new Error(e.message); await rest(midnight(), e.message + ' It goes on by itself after midnight.'); i--; continue; }
    if (app.engine.busy) { await rest(1e4, 'Waiting for your own AI request to finish.'); i--; continue; }
    const was = I.spent(D.use).all, m = usagePath();
    try { return await app.engine.ask(task, prompt, o); }
    catch (e) { if (e.code === 'aborted') throw halt('Stopped.'); if (e.code === 'invalid_json' || /no deck|incomplete/.test(e.message) || i > 4) throw e; await rest(Math.min(6e5, 3e4 * 2 ** i), 'Google did not answer. Trying again soon.'); }
    finally { const d = I.spent(D.use).all - (m === usagePath() ? was : 0); st.used = Math.round((st.used + Math.max(0, d) * D.set.limits.fx) * 1e4) / 1e4; await keep({}); }
  }
}

/* ---------- one lesson ---------- */
async function story(l, list) {
  const old = list.find(p => p.lesson === l.id), codes = l.sp.filter(c => { const s = BQ.CUR[l.form].std.find(x => x.c === c); return s && !s.none; }), own = Object.values(D.chars).filter(c => String(c.d.form || '').startsWith('Form ' + l.form));
  const m = app.newMeta({ ...(old || {}), form: l.form, week: l.w, lesson: l.id, topic: l.u + ': ' + l.t, title: l.t, battle: st.n % 3 === 2, scenes: 6, auto: true });
  const titles = list.filter(p => p.cover).slice(0, 25).map(p => p.title), idea = [old && old.idea, 'Invent the plot. It must teach the lesson topic through what the characters do and say.', own.length ? `${own[st.n % own.length].d.name} is an important character.` : '', titles.length ? 'It must be clearly different from these earlier stories: ' + titles.join('; ') + '.' : '', HOUSE].filter(Boolean).join(' ');
  const base = I.P.script({ schoolZh: BQ.WORLD.zh, school: BQ.WORLD.school, about: BQ.WORLD.about, form: l.form, script: m.script, scenes: 6, topic: m.topic, idea, action: m.battle, codes }, { chars: D.chars });
  const make = async (p, nowait) => { const s = I.cleanScript(await request('script', p, { json: true, nowait }), l.form, D.chars); return { s, bad: faults(s, l.form, 6) }; };
  await keep({ why: `Writing the story for Form ${l.form}, ${l.t}.` }); let r, stop, fixed = null;
  try { r = await make(base); } catch (e) { if (e.halt) throw e; r = null; }
  if (!r || r.bad.length) { await keep({ why: `Writing it once more, because the check found ${r ? r.bad.length + ' faults' : 'an incomplete answer'}.` }); const t = r ? '\nAn earlier try had these faults. Write a complete new version without them:\n- ' + r.bad.join('\n- ') : '\nAn earlier answer was cut off. Keep the JSON complete.'; try { const q = await make(base + t, !!r); if (!r || q.bad.length < r.bad.length) r = q; } catch (e) { if (!r) throw e; if (e.halt) stop = e; } }
  await keep({ why: `Checking the language of “${r.s.title}”.` }); if (!stop) try { fixed = await proofread(r.s, l.form); } catch (e) { stop = e; } const s = r.s, left = faults(s, l.form, 6);
  Object.assign(m, { title: s.title, titleZh: s.titleZh });
  if (old) { const i = D.projects.findIndex(p => p.id === m.id); if (i >= 0) D.projects.splice(i, 1); }
  await app.create(m, G => { G.put({ type: 'brief', d: { topic: m.topic, idea: '' } }); K.fromScript(G, s, { by: 'ai' }); G.put({ type: 'plan', by: 'studio', d: { steps: K.clone(K.PLAN) } }); K.complete(G); });
  const back = await app.get('graphs/' + m.id); if (!back || Object.values(back.nodes).filter(n => n.type === 'scene').length !== s.scenes.length) throw new Error('The story was not saved in full.');
  return { pid: m.id, title: s.title, left: fixed == null ? ['The language was not checked by the AI', ...left] : fixed ? [`${fixed} lines corrected`, ...left] : left, stop };   // stop: Pause or a limit came in between, and the story is safe
}
/* Gemini reads its own story as an editor. Small corrections go in; anything that would rewrite a line is left alone. */
async function proofread(s, form) {
  const at = {}, L = []; s.scenes.forEach((c, i) => { c.lines.forEach((l, j) => { at[`s${i}.${j}`] = l; }); c.prose.forEach((p, j) => { at[`s${i}.p${j}`] = p; }); }); Object.entries(at).forEach(([id, l]) => L.push({ id, who: /p/.test(id) ? 'Story book' : l.who || 'Narrator', en: l.en, zh: l.zh }));
  let o; try { o = await request('check', I.P.check(L, form, D.chars) + '\n' + HOUSE, { json: true, nowait: true }); } catch (e) { if (e.halt) throw e; return null; }
  let n = 0; const near = (a, b) => b.length > a.length * .5 && b.length < a.length * 1.8; (Array.isArray(o.issues) ? o.issues : []).slice(0, 40).forEach(x => { const l = at[x.id]; if (!l) return; const en = I.str(x.en, 1600), zh = I.str(x.zh, 1600); let y = 0; if (en && en !== l.en && near(l.en, en)) { l.en = en; y = 1; } if (zh && zh !== l.zh && near(l.zh, zh)) { l.zh = zh; y = 1; } n += y; }); return n;
}
async function slides(l) { await keep({ why: `Making the slides for Form ${l.form}, ${l.t}.` }); const r = await BQ.slidemaker.make(l.id, q => request('slides', q.prompt, { system: q.system, fmt: 'json' }), HOUSE); const now = await app.get('decks/' + l.id); if (hasDeck(now, l.id)) return []; await app.saveDeck(l.id, Object.assign({ deck: null, old: [] }, now, { draft: r.deck, opts: r.opts, at: Date.now() })); return r.bad; }

/* ---------- the run ---------- */
async function next() { const list = await app.store.list('projects'), decks = Object.fromEntries((await app.store.list('decks')).map(d => [d.id, d])), open = app.project && app.project(); for (const l of ORDER()) { if (st.bad[l.id] || open && open.m.lesson === l.id) continue; const s = !written(list, l.id), k = !hasDeck(decks[l.id], l.id); if (s || k) return { l, s, k, list: list.sort((a, b) => b.at - a.at) }; } return null; }
async function work() {
  live = true;
  try {
    await save({ run: ME, dev: DEV, on: true, why: 'Starting.' });
    for (;;) {
      let j; for (let i = 0; !j; i++) try { j = await next(); if (!j) break; } catch (e) { if (i > 30) throw e; await rest(6e4, 'The studio did not answer. Trying again soon.'); } if (!j) throw halt('Finished: every lesson in the plan has a story and slides.'); const e = { id: j.l.id, form: j.l.form, w: j.l.w, t: j.l.t, at: 0, notes: [] };
      try { if (j.s) { const r = await story(j.l, j.list); Object.assign(e, { pid: r.pid, title: r.title }); e.notes.push(...r.left); st.n++; if (r.stop) throw r.stop; } if (j.k) { const b = await slides(j.l); e.deck = 1; e.notes.push(...b.map(x => 'Slides: ' + x)); } st.row = 0; }
      catch (x) { if (x.halt) { if (e.pid) st.log = [Object.assign(e, { at: Date.now() }), ...st.log].slice(0, 60); throw x; } console.warn(x); e.fail = x.message; st.bad[j.l.id] = (st.bad[j.l.id] || 0) + 1; st.row++; }
      e.at = Date.now(); e.notes = e.notes.slice(0, 6); st.log = [e, ...st.log].slice(0, 60); await keep({});
      if (st.row > 1) { st.row = 0; throw halt('Paused, because two lessons in a row failed. The last reason: ' + e.fail); }
    }
  } catch (e) { if (!e.halt) console.warn(e); if (!e.quiet) { let why = e.halt ? e.message : 'Paused, because something went wrong: ' + e.message; if (e.done && D.set.limits.day > I.LIMITS.day) { const set = await app.get('settings/studio'); if (set && set.limits) { D.set.limits.day = set.limits.day = I.LIMITS.day; await app.save('settings/studio', set); why += ` The daily limit is back to ${I.LIMITS.day} requests.`; } } try { await save({ on: false, run: '', why }); } catch (x) { Object.assign(st, { on: false, why }); } } }
  finally { live = false; show(); }
}
/* One window at a time. The lock also asks the browser not to put this tab to sleep. */
function run() { const L = navigator.locks; return L ? L.request('bq-auto', { ifAvailable: true }, k => k ? work() : toast('Another tab is already making lessons.')) : work(); }
const elsewhere = () => st && st.on && !live && st.dev !== DEV && Date.now() - st.beat < FRESH;
app.autoInit = async () => { if (!BQ.server) return; await load(); if (!st.on || !BQ.server.me.provider) return show(); if (elsewhere()) { await new Promise(r => setTimeout(r, FRESH - (Date.now() - st.beat) + 5e3)); await load(); if (!st.on || elsewhere()) return show(); } run(); };
act.autogo = async () => { await load(); if (elsewhere()) return toast('It is already running in another window.'); D.use = await app.get(usagePath()) || {}; if (st.used == null) st.used = Math.round(spentRm() * 100) / 100; st.row = 0; st.bad = {}; run(); };
act.autostop = async () => { st.on = false; const far = await app.get(PATH) || {}; await app.save(PATH, Object.assign(far, { on: false, why: 'Paused.' })); st.why = 'Pausing. The step it is on finishes first.'; app.render(); };
act.autoload = async () => { await load(); app.render(); };
chg.autocap = async v => { const cap = Math.max(1, Math.min(D.set.limits.rm, Math.round(+v || 60))); st.cap = cap; const far = await app.get(PATH) || K.clone(st); await app.save(PATH, Object.assign(far, { cap })); app.render(); };

/* ---------- the page ---------- */
const money = () => `RM${(st.used == null ? spentRm() : st.used).toFixed(2)} of RM${st.cap}`;
app.autoBar = () => st && st.on ? `<section class="next"><div><b>${live ? 'Gemini is making lessons' : 'Automatic lessons are on'}</b><p>${h(st.why)} ${money()} used.</p></div>${btn('Show me', 'nav', { v: 'auto' }, 's')}</section>` : '';
app.views.auto = () => {
  if (!BQ.server || !BQ.server.me.provider) return `<h1>Automatic lessons</h1><div class="card"><p>Add your Gemini key in Usage and limits first.</p></div>`; if (!st) { load().then(() => app.render()); return '<p>Opening…</p>'; }
  const used = st.used == null ? spentRm() : st.used, away = st.on && !live && st.run !== ME && Date.now() - st.beat < FRESH, O = ORDER(), n = O.filter(l => written(D.projects, l.id)).length, k = O.filter(l => hasDeck(D.decks[l.id], l.id)).length, u = D.use, L = D.set.limits;
  return `<h1>Automatic lessons</h1><section class="card stack"><p>Gemini goes through your weekly plan by itself. For each lesson it invents a story, checks it, writes it again if it has faults, corrects the language, and makes the slides. Lessons you already have are skipped.</p>
  <div class="row"><b>${st.on ? live ? 'Working' : away ? 'Working in another window' : 'Waiting to go on' : 'Not running'}</b><span class="sp"></span>${st.on ? btn('Pause', 'autostop', {}, 'go') : btn(st.log.length ? 'Go on' : 'Start', 'autogo', {}, 'go')}${away ? btn('Refresh', 'autoload', {}) : ''}</div>${st.why ? `<p role="status">${h(st.why)}</p>` : ''}
  <div class="row"><b>${money()}</b><span class="sp"></span><small>Today ${(u.days || {})[I.today()] || 0} of ${L.day} requests, this month ${u.calls || 0} of ${L.month}</small></div><div class="bar ${used / st.cap >= .8 ? 'warn' : ''}"><i style="width:${Math.min(100, used / st.cap * 100)}%"></i></div>
  <div class="row"><label class="f">Stop this run at (RM)<input type="number" min="1" max="${L.rm}" id="autocap" data-c="autocap" value="${st.cap}"></label>${btn('Change the daily limit', 'nav', { v: 'use' }, 's')}</div>
  <small>Keep this tab open and the computer awake. You can use other tabs. If the tab closes, open the studio again and it goes on from the same lesson. A lesson usually takes 3 to 5 requests, and at the daily limit it waits until after midnight. Everything stays a draft until you approve it. No voices, music or video are made.</small></section>
  <section class="card stack"><div class="row"><h2>Made so far</h2><span class="sp"></span><small>${n} stories and ${k} slide decks of ${O.length} lessons</small></div>${st.log.length ? st.log.map(e => `<div class="row"><div><b>${h(e.title || e.t)}</b><br><small>Form ${e.form}, Week ${e.w}, ${time(e.at)}. ${e.fail ? 'Not finished: ' + h(e.fail) : [e.pid && 'Story', e.deck && 'Slides'].filter(Boolean).join(' and ') + '.'} ${h(e.notes.join('. '))}</small></div><span class="sp"></span>${e.pid ? btn('Open', 'open', { id: e.pid }, 's') : ''}${e.deck ? btn('Slides', 'maker', { id: e.id }, 's') : ''}</div>`).join('') : '<p class="soft">Nothing yet.</p>'}</section>`;
};
BQ.auto = { faults, order: ORDER };
})(typeof globalThis !== 'undefined' ? globalThis : window);
