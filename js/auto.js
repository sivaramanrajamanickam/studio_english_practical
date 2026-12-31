/* Automatic lessons: Gemini goes through the weekly plan by itself and writes a story and slides for each lesson.
   For every lesson: write the story, check it by rule and with Gemini (js/review.js), correct it, write it once more if it does
   not teach the topic, then make and check the slides. Lessons made before are checked too. Everything stays a draft, and what
   still fails is marked for the teacher. No voices, music or video are ever made here.
   The place it has reached is kept in settings/auto, so it goes on from there after a closed tab. */
(function (g) {
const BQ = g.BQ, K = BQ.core, I = BQ.ai, V = BQ.review, app = BQ.app, { S, D, act, chg, btn, toast, time } = app, h = BQ.art.esc;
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
  if (s.scenes.length < scenes) R.push(`There are ${s.scenes.length} scenes, and at least ${scenes} are needed.`);
  s.scenes.forEach((c, i) => { if (c.lines.length < 4) R.push(`Scene ${i + 1} has only ${c.lines.length} lines.`); if (!c.prose.length) R.push(`Scene ${i + 1} has no story book text.`); });
  const noZh = lines.concat(prose).filter(x => !zh.test(x.zh)).length; if (noZh) R.push(`${noZh} lines or paragraphs have no Mandarin.`);
  const long = lines.filter(l => l.en.split(/[.!?…]+/).some(x => words(x) > F.max)).length; if (long > lines.length / 5) R.push(`${long} lines have a sentence of more than ${F.max} words.`);
  const per = prose.reduce((a, p) => a + words(p.en), 0) / Math.max(1, s.scenes.length); if (per < I.BOOK[form][0] * .3) R.push(`The story book text has about ${Math.round(per)} words a scene, and it needs at least ${I.BOOK[form][0]}.`);
  if (s.questions.length < 4) R.push(`Only ${s.questions.length} questions are usable.`); if (s.words.length < 5) R.push(`Only ${s.words.length} vocabulary words are given.`); if (!s.std.length) R.push('No official learning standard was used.');
  s.scenes.forEach((c, i) => { if (c.bg !== 'classroom' || /club/i.test(c.loc + c.title)) return; const F = new Set([...c.cast.map(k => k.id), ...c.lines.map(l => l.who)].map(id => ((D.chars['ch:' + id] || {}).d || {}).form).filter(f => /^Form/.test(f || ''))); if (F.size > 1) R.push(`Scene ${i + 1}: pupils of different forms or schools are in one classroom.`); });
  Object.values(D.chars).forEach(c => { if (!c.d.zh) return; const n = nick(c.d.name), Z = c.d.zh, bits = Z.length < 3 ? [Z] : [...Z.slice(1)].map((x, i) => Z[i] + x), hit = lines.concat(prose).filter(l => new RegExp('\\b' + n + '\\b').test(l.en)), miss = hit.filter(l => !bits.some(b => l.zh.includes(b))); if (miss.length > 1 && miss.length > hit.length / 2) R.push(`${c.d.name} is ${Z} in Mandarin, and some lines use another name.`); });
  const all = JSON.stringify(s); if (/(?<![木配玩人])偶(?!然|尔|像|数|遇)|(?<![大小玉虾厘毫分千])米有|\b(?:color|neighbor|favorite|center)\b/i.test(all)) R.push('There is internet Mandarin or American spelling.');
  return R;
}
const HOUSE = 'A pupil never sits in a class of another form: inside a St Aidan\'s classroom only the boy of that form has a name, and the others meet him at the Quest Club, the library or the church.'
  + ' Each clue stays exactly the same in every scene. Use a catchphrase only where it really fits. Mandarin must be ordinary, natural school Mandarin.';

const WISH = () => [HOUSE, I.HOUSE, I.STRAND, I.EASYWORDS, I.rule('slides')].filter(Boolean).join(' ');

/* ---------- saving the place ---------- */
async function load() { st = Object.assign({ on: false, cap: 60, used: null, log: [], bad: {}, row: 0, n: 0, why: '', run: '', beat: 0 }, await app.get(PATH) || {}); return st; }
async function save(o) { Object.assign(st, o); const far = await app.get(PATH); if (live && far && !o.run) { if (!far.on) st.on = false; if (far.run !== ME && far.run) st.run = far.run; if (far.cap) st.cap = far.cap; st.half = far.half; st.only = far.only || []; st.again = (far.again || []).filter(x => !done.has(x)); if (far.forgot) { st.forgot = far.forgot; st.learn = (st.learn || []).filter(t => !far.forgot.includes(t)); } } if (live && st.run === ME) st.beat = Date.now(); await app.store.set(PATH, st); show(); }
/* Losing the connection for a moment must not lose the place: the next save writes everything again. */
const keep = o => save(o).catch(e => { console.warn(e); show(); });
/* Run before every request: is the run still on, is this the window that does it, and is there money left? */
async function guard(task, size) {
  const far = await app.get(PATH); if (!far || !far.on) throw halt('Paused.'); if (far.run !== ME) throw halt('Another window has taken over.', { quiet: true }); st.cap = far.cap; st.half = far.half;
  D.use = await app.get(usagePath()) || {}; const set = await app.get('settings/studio'); if (set) { Object.assign(D.set.limits, set.limits); D.set.stopAI = !!set.stopAI; }
  const cost = I.textGuess(BQ.server.me.provider.model, size, task, half()), fx = D.set.limits.fx; if (st.used + cost * fx > st.cap) throw halt(`The money for this run is used up: RM${st.used.toFixed(2)} of RM${st.cap}. Raise the amount to go on.`, { money: true });
  const k = I.gate(D.set, D.use, cost); if (!k.ok) throw halt(k.why, { money: !D.set.stopAI }); if (!st.near && st.used >= st.cap * .8) { st.near = true; tell(`This run has used RM${st.used.toFixed(2)} of its RM${st.cap}.`); }
}
/* A sleep that notices Pause and keeps this window's place. Browsers slow timers in hidden tabs to one a minute, which is enough here. */
async function rest(ms, why) { const end = Date.now() + ms; await keep({ why }); let n = Date.now(); while (Date.now() < end) { await new Promise(r => setTimeout(r, Math.min(15e3, Math.max(50, end - Date.now())))); if (!st.on) throw halt('Paused.'); if (Date.now() - n > 12e4) { n = Date.now(); await keep({}); if (!st.on) throw halt('Paused.'); if (st.run !== ME) throw halt('Another window has taken over.', { quiet: true }); } } }
/* An alert: on every studio page, in the tab's title, and as a notice from the computer when the teacher allowed it */
const TITLE = typeof document === 'undefined' ? '' : document.title;
function tell(t) { st.alert = t; document.title = '❗ ' + TITLE; try { if (g.Notification && Notification.permission === 'granted') new Notification('English Quest Studio', { body: t, tag: 'bq-auto', requireInteraction: true }); } catch (e) { /* phones do not allow it from a page */ } show(); app.chrome && app.chrome(); }
app.alertBtn = () => st && st.alert ? btn('❗ ' + h(st.alert.split(/[:.] /)[0]), 'autoseen', {}, 's go') : ''; act.autoseen = async () => { const t = st.alert; st.alert = ''; document.title = TITLE; app.go('auto'); const far = await app.get(PATH); if (far) await app.save(PATH, Object.assign(far, { alert: '' })); toast(t); };
/* An agent's id is not a name: “Q3 smiled” becomes “Mei smiled”. The ids themselves are written small, so they stay. */
const AGENTS = { Q1: 'Jun', Q2: 'Aiman', Q3: 'Mei' }, called = r => typeof r === 'string' ? r.replace(/\b(?:Agent )?(Q[123])\b/g, (t, q) => (t[0] === 'A' ? 'Agent ' : '') + AGENTS[q]) : r && typeof r === 'object' ? JSON.parse(called(JSON.stringify(r))) : r;
const half = () => st.half !== false && BQ.server.me.provider.name === 'gemini';
async function request(task, prompt, o) {
  for (let i = 0, full = 0; ; i++) {
    try { await guard(task, prompt.length + (o.system || '').length); } catch (e) { if (!e.halt) { if (i > 9) throw e; await rest(6e4, 'The studio did not answer. Trying again soon.'); continue; } throw e; }
    if (app.engine.busy) { await rest(1e4, 'Waiting for your own AI request to finish.'); i--; continue; }
    const was = I.spent(D.use).all, m = usagePath();
    try { return called(await app.engine.ask(task, prompt, Object.assign({ half: half() }, o))); }
    catch (e) { if (e.code === 'aborted') throw halt('Stopped.'); if (e.code === 'credit') throw halt(e.message, { money: true }); if (e.code === 'limit') { i--; continue; } if (e.code === 'busy') { if (++full > 240) throw halt('Google’s half-price service has been full for hours. Go on later, or switch to the normal price.'); i--; await rest(Math.min(6e4, 15e3 * 2 ** Math.min(2, full - 1)), 'Google’s half-price service is full. Trying again soon. This costs nothing.'); continue; } if (e.code === 'slow' || e.code === 'invalid_json' || /no deck|incomplete/.test(e.message) || i > 4) throw e; await rest(Math.min(6e5, 3e4 * 2 ** i), 'Google did not answer. Trying again soon.'); }
    finally { D.use = await app.get(usagePath()).catch(() => null) || D.use; const d = I.spent(D.use).all - (m === usagePath() ? was : 0); st.used = Math.round((st.used + Math.max(0, d) * D.set.limits.fx) * 1e4) / 1e4; await keep({}); }
  }
}

/* ---------- one lesson ---------- */
const official = l => l.sp.filter(c => { const s = BQ.CUR[l.form].std.find(x => x.c === c); return s && !s.none; });
/* v: 3 is the check that also asks for a real problem, action, a moral, length and a writing guide. Drafts with an older check are read again, and written again when they fall short. */
const NOW = 3;
const checked = (v, left) => ({ at: Date.now(), v: NOW, ok: !left.length, plot: (v.plot || []).map(s => [s.k, s.ok]), notes: left.slice(0, 8), std: v.std.map(s => [s.c, s.ok]) });
/* Reads and corrects. What is still open goes back to Gemini once more, and only what is left after that reaches the teacher. */
/* A learnt rule is short advice about faults that come back. Refused: codes, ids, levels and numbers of options, because those are fixed or differ by lesson.
   Two rules about the same thing count as one. A rule that came from a level fault is kept for that form only: it starts with "For Form 2:". */
const usable = r => !!r && r.length > 24 && !V.inner(r) && !/\d\.\d|\b(?:codes?|standards?|house rules?|DSKP|json|scene \d|fictional|fictitious|invented|imaginary|CEFR|[ABC][12])\b|\b(?:\d+|two|three|four|five|six)\b[^.]{0,30}\b(?:options?|choices|answers?)\b/i.test(r);
const DULL = new Set('always never must should that with from this they them their when have each every make sure use used using avoid only and the for not are keep give given include provide ensure both into form lesson story stories'.split(' ')), gist = t => new Set(String(t).toLowerCase().replace(/^for form \d:/, '').split(/[^a-z\u4e00-\u9fff]+/).filter(w => w.length > 2 && !DULL.has(w) || /[\u4e00-\u9fff]/.test(w)).map(w => w.replace(/(?:ing|ed|es|s)$/, '').slice(0, 6))), forForm = t => (/^For Form (\d):/.exec(t) || [])[1] || '';
const alike = (a, b) => { if (forForm(a) && forForm(b) && forForm(a) !== forForm(b)) return false; const A = gist(a), B = gist(b), n = [...A].filter(w => B.has(w)).length; return n > 1 && n >= Math.min(A.size, B.size) * .5; };
const tidy = L => L.reduce((a, t) => usable(t) && !a.some(x => alike(x, t)) ? [...a, t] : a, []).slice(0, 10);
const learn = (t, form, level) => { const L = st.learn = st.learn || [], r = usable(t) && level && level.ok !== 'yes' && form && !forForm(t) ? `For Form ${form}: ${t}` : t; if (usable(t) && ![...(st.forgot || []), ...L].some(x => x === r || alike(x, r))) L.unshift(r); st.learn = L.slice(0, 10); };
/* An earlier title that shares its special word, such as two stories "in the Static" */
const PLAIN = new Set('school story secret great first night morning lost missing mystery day time club quest agency case library church english under before after about their there where with from that this'.split(' ')), bits = t => String(t || '').toLowerCase().match(/[a-z]{4,}/g) || [];
const clash = (t, id) => { const b = bits(t).filter(w => !PLAIN.has(w)); return D.projects.filter(p => p.cover && p.lesson !== id && bits(p.title).some(w => b.includes(w))).slice(0, 5).map(p => p.title).join('; '); };
async function readStory(G, l, open, title) {
  let name = null; V.speakers(G); const near = clash(title, l.id);
  const once = async op => { const o = await request('check', V.storyPrompt(G, l, official(l), D.chars, op, name ? name[0] : title, name ? '' : near), { json: true }), v = V.verdict(o, l, official(l)), a = V.applyStory(G, o, l.form, official(l), D.chars), t = I.str(o.title, 120), tz = I.str(o.titleZh, 120); if (t && tz && (V.same(title, l.t) || near) && !V.same(t, l.t)) { name = [t, tz]; V.rename(G, t, tz); } learn(v.rule, l.form, v.level); return { v, name, n: a.n, left: a.left, done: a.done }; };
  const short = V.rich(G, l); if (short.fix.length) open = [...(open || []), ...short.fix];
  if (G.all('q').filter(q => q.d.skill === 'Reading').length < 2) open = [...(open || []), 'Fewer than two Reading questions are left. Add Reading questions until there are two.'];
  const r = await once(open), more = [...r.v.notes, ...r.v.weak, ...r.left, ...V.rich(G, l).fix]; if (r.v.bad || !more.length) return r;
  try { const q = await once(more); V.credit(q.v, q.done); return Object.assign(q, { n: q.n + r.n }); } catch (e) { if (e.halt) throw e; console.warn(e); return r; }
}
async function story(l, list, redo) {
  const old = list.find(p => p.lesson === l.id), codes = official(l), own = Object.values(D.chars).filter(c => String(c.d.form || '').startsWith('Form ' + l.form));
  const m = app.newMeta({ ...(old || {}), form: l.form, week: l.w, lesson: l.id, topic: l.u + ': ' + l.t, title: l.t, battle: st.n % 2 === 1, scenes: 8, auto: true, review: undefined, ...(redo ? { redone: Date.now() } : {}) });
  const spots = [...new Set(list.filter(p => p.lesson !== l.id && p.places).slice(0, 4).flatMap(p => p.places))].slice(0, 16), titles = list.filter(p => p.cover && p.lesson !== l.id).slice(0, 25).map(p => p.title), idea = [old && old.idea, 'Invent the plot. It must teach the lesson topic through what the characters do and say, and pupils must practise every standard the teacher wants.', redo && redo.length ? `An earlier story for this lesson fell short, so write a completely new and better one. It fell short because: ${redo.join(' ')}` : '', own.length ? `${own[st.n % own.length].d.name} is an important character.` : '', titles.length ? 'It must be clearly different from these earlier stories, and its title must share no special word with theirs: ' + titles.join('; ') + '.' : '', spots.length ? 'Recent stories happened here, so choose other main places and another kind of problem: ' + spots.join('; ') + '.' : '', HOUSE].filter(Boolean).join(' ');
  const base = I.P.script({ schoolZh: BQ.WORLD.zh, school: BQ.WORLD.school, about: BQ.WORLD.about, form: l.form, script: m.script, scenes: 8, guide: BQ.writes(l), classic: ORDER().findIndex(x => x.id === l.id), topic: m.topic, unit: BQ.unitNote(l), idea, action: m.battle, codes }, { chars: D.chars });
  const make = async p => { const s = I.cleanScript(await request('script', p, { json: true }), l.form, D.chars); if (codes.length) s.std = codes; const G = new K.Graph({}, app.char); G.put({ type: 'brief', d: { topic: m.topic, idea: '' } }); K.fromScript(G, s, { by: 'ai' }); G.put({ type: 'plan', by: 'studio', d: { steps: K.clone(K.PLAN) } }); K.complete(G); V.morePanels(G); return { s, G, bad: [...faults(s, l.form, 7), ...V.rich(G, l).redo] }; };
  const again = r => '\nAn earlier try had these faults. Write a complete new version without them:\n- ' + r.bad.join('\n- ');
  let r = null, seen = null, stop = null, tries = 0, grown = 0;
  const attempt = async extra => { tries++; await keep({ why: `${tries > 1 ? 'Writing it once more' : 'Writing the story'} for Form ${l.form}, ${l.t}.` }); const q = await make(base + extra); if (!r || q.bad.length < r.bad.length || r.off) { r = q; seen = null; } };
  try { await attempt(''); } catch (e) { if (e.halt) throw e; }
  try {
    if (!r) await attempt('\nAn earlier answer was cut off. Keep the JSON complete.'); else if (r.bad.length) await attempt(again(r));
    for (;;) { grown += await lengthen(r.G, l); await keep({ why: `Checking “${r.s.title}” against its topic, standards, level, Mandarin and pictures.` }); seen = await readStory(r.G, l, r.bad, r.s.title); if (seen.name) [r.s.title, r.s.titleZh] = seen.name; if (!(seen.v.bad || seen.v.flat) || tries > 1) break; r.off = true; r.bad = seen.v.notes; await attempt(again(r)); }
  } catch (e) { if (!r) throw e; if (e.halt) stop = e; else console.warn(e); }
  V.morePanels(r.G); const pic = V.pictures(r.G, D.chars), left = [...(seen ? [...seen.v.notes, ...seen.left] : []), ...(r.off ? [] : r.bad.filter(t => { const m = /^Scene (\d+): pupils of different/.exec(t); return !m || r.G.all('scene')[m[1] - 1].d.bg === 'classroom'; })), ...V.rich(r.G, l).fix, V.length(r.G, l).bad, ...pic.left].filter(Boolean), s = r.s;
  Object.assign(m, { title: s.title, titleZh: s.titleZh, places: [...new Set(s.scenes.map(c => c.loc).filter(Boolean))].slice(0, 5) }); if (seen) m.review = Object.assign(checked(seen.v, left), { len: V.length(r.G, l).n });
  if (redo && old) { const g = await app.get('graphs/' + old.id); if (g) { await app.save('snaps/' + old.id, { nodes: g.nodes, at: Date.now() }); m.snap = Date.now(); } }
  const i = old ? D.projects.findIndex(p => p.id === m.id) : -1; if (i >= 0) D.projects.splice(i, 1); await app.create(m, G => { Object.assign(G.n, r.G.n); });
  const back = await app.get('graphs/' + m.id); if (!back || Object.values(back.nodes).filter(n => n.type === 'scene').length !== s.scenes.length) throw new Error('The story was not saved in full.');
  return { pid: m.id, title: s.title, fixed: (seen ? seen.n : 0) + grown, left, stop };   // stop: Pause or a limit came in between. The story is safe, and its check comes next time
}
/* A lesson from before. What the teacher changed or approved stays as it is. A story that falls short is written again once,
   and the earlier one is kept in snaps. Any other draft gets the same check and the same corrections. */
const patch = async (p, d) => { const m = Object.assign({}, p, d); await app.save('projects/' + p.id, m); const i = D.projects.findIndex(x => x.id === p.id); if (i >= 0) D.projects[i] = m; return m; };
/* Longer story book text for the short scenes only, in at most two requests. The count decides, not Gemini. Returns how many scenes changed. */
async function lengthen(G, l) {
  let n = 0; for (let i = 0; i < 2 && V.length(G, l).bad; i++) { const T = V.thin(G, l); if (!T.length) break; await keep({ why: `Making the story book longer for Form ${l.form}, ${l.t}.` });
    try { const k = V.applyLonger(G, l, await request('longer', I.P.longer(T, l.form, D.set.script, D.chars), { json: true })); n += k; if (!k) break; } catch (e) { if (e.halt) throw e; console.warn(e); break; } }
  return n;
}
/* Has nobody counted the words of this story yet? Counting is free. */
const uncounted = p => p.review && p.review.len == null;
async function recheck(l, p, list, force) {
  await keep({ why: `Checking “${p.title}”, which was made before.` }); const g0 = await app.get('graphs/' + p.id); if (!g0) throw new Error('This lesson did not load.'); const G = new K.Graph(g0.nodes, app.char); if (!force && V.touched(G)) { await patch(p, { review: Object.assign({ at: Date.now(), ok: true, notes: [], std: [] }, p.review, { v: NOW, len: V.length(G, l).n }) }); return { pid: p.id, title: p.title, fixed: 0, left: [], own: true, quiet: !todo(p.review) }; }
  if (!force && !todo(p.review) && !V.length(G, l).bad) { await patch(p, { review: Object.assign({}, p.review, { len: V.length(G, l).n }) }); return { pid: p.id, title: p.title, fixed: 0, left: [], quiet: true }; }
  const again = async why => { if (app.project && app.project() && app.project().m.id === p.id) throw new Error('This lesson is open, so it was left for later.'); return Object.assign(await story(l, list, why), { redo: true }); }, poor = V.rich(G, l); if (force || poor.redo.length && !p.redone) return again(poor.redo);
  const grown = await lengthen(G, l), r = await readStory(G, l, p.review ? p.review.notes : null, p.title); if (r.v.flat && !p.redone) return again(r.v.notes);
  V.morePanels(G); const pic = V.pictures(G, D.chars), size = V.length(G, l), left = [...r.v.notes, ...r.left, ...V.rich(G, l).fix, size.bad, ...pic.left].filter(Boolean);
  const far = await app.get('graphs/' + p.id), o = app.project && app.project(); if (!far || far.rev !== g0.rev || o && o.m.id === p.id) throw new Error('You were changing this lesson, so its check was left for later.');
  const m = Object.assign({}, p, { review: Object.assign(checked(r.v, left), { len: size.n }) }, r.name ? { title: r.name[0], titleZh: r.name[1] } : {}); await app.save('graphs/' + p.id, { nodes: G.n, rev: (g0.rev || 1) + 1 }); app.summary(m, G); await app.save('projects/' + p.id, m); const i = D.projects.findIndex(x => x.id === p.id); if (i >= 0) D.projects[i] = m; return { pid: p.id, title: m.title, fixed: r.n + pic.fixed + grown, left };
}
const askDeck = l => q => request('slides', q.prompt + I.more('slides', l.form), { system: q.system, fmt: 'json' });
async function readDeck(l, deck, opts, open) {
  const once = async (d, op) => { const o = await request('check', V.deckPrompt(d, l, official(l), D.chars, op), { json: true }), v = V.verdict(o, l, official(l)), a = V.applyDeck(l.id, d, o, opts); learn(v.rule, l.form, v.level); return { v, deck: a.deck, n: a.n }; };
  const r = await once(deck, [...(open || []), ...BQ.slidemaker.problems(l.id, deck, opts)]), more = [...r.v.notes, ...r.v.weak, ...BQ.slidemaker.problems(l.id, r.deck, opts)]; if (r.v.bad || !more.length) return r;
  try { const q = await once(r.deck, more); return Object.assign(q, { n: q.n + r.n }); } catch (e) { if (e.halt) throw e; console.warn(e); return r; }
}
/* The slides use the same Mandarin for the key words as the story */
const guide = g => { const q = Object.values(g.nodes).find(n => n.type === 'guide'); return q ? ` The lesson teaches pupils to write this text: ${q.d.kind} (${q.d.zh}). Lead them there in easy steps: the rule slide shows the steps, one slide shows a short model of their level, and the build and talk slides practise these phrases: ${q.d.phrases.slice(0, 6).map(p => p[0]).join('; ')}.` : ''; };
const terms = async pid => { const g = pid && await app.get('graphs/' + pid), W = g ? Object.values(g.nodes).filter(n => n.type === 'word' && n.d.zh).slice(0, 10).map(n => `${n.d.w} = ${n.d.zh}`) : []; return W.length ? ` The story of this lesson uses these words, so use the same Mandarin for them: ${W.join('; ')}.` + guide(g) : ''; };
async function slides(l, pid, redo) {
  /* An answer with broken JSON is asked for once more */
  const deck = async w => { try { return await BQ.slidemaker.make(l.id, askDeck(l), w); } catch (e) { if (e.halt || !(e.code === 'invalid_json' || /no deck|incomplete/.test(e.message))) throw e; await keep({ why: 'The slides came back incomplete. Asking once more.' }); return BQ.slidemaker.make(l.id, askDeck(l), w + ' Keep the JSON complete, and close every bracket.'); } };
  const WORDS = await terms(pid);
  await keep({ why: `Making the slides for Form ${l.form}, ${l.t}.` }); let r = await deck(WISH() + WORDS), c = null, stop = null;
  try { c = await readDeck(l, r.deck, r.opts); if (c.v.bad) { r = await deck(WISH() + WORDS + ' An earlier deck failed for these reasons: ' + c.v.notes.join(' ')); c = null; c = await readDeck(l, r.deck, r.opts); } } catch (e) { if (e.halt) stop = e; else console.warn(e); }
  const now = await app.get('decks/' + l.id); const again = redo && now && now.draft && !now.deck; if (!again && hasDeck(now, l.id)) return { left: [], fixed: 0, stop }; const left = c ? [...c.v.notes, ...BQ.slidemaker.problems(l.id, c.deck, r.opts)] : r.bad;
  await app.saveDeck(l.id, Object.assign({ old: [] }, now, again ? { old: [now.draft, ...(now.old || [])].slice(0, 5) } : {}, { deck: null, draft: c ? c.deck : r.deck, opts: r.opts, at: Date.now() }, c ? { review: checked(c.v, left) } : {})); return { left, fixed: c ? c.n : 0, stop };
}
async function recheckDeck(l, d) {
  if (mine(d)) { const { id, ...rec } = d; await app.saveDeck(l.id, Object.assign(rec, { review: Object.assign({}, d.review, { ok: true, v: NOW, at: Date.now() }) })); return { left: [], fixed: 0 }; }
  await keep({ why: `Checking the slides for Form ${l.form}, ${l.t}, which were made before.` }); const opts = Object.assign({}, BQ.slidemaker.START, d.opts), c = await readDeck(l, d.draft, opts, d.review ? d.review.notes : null), left = [...c.v.notes, ...BQ.slidemaker.problems(l.id, c.deck, opts)], now = await app.get('decks/' + l.id); if (!now || JSON.stringify(now.draft) !== JSON.stringify(d.draft)) throw new Error('You were changing these slides, so their check was left for later.');
  const { id, ...rec } = d; await app.saveDeck(l.id, Object.assign(rec, { draft: c.deck, review: checked(c.v, left) }, c.n ? { old: [d.draft, ...(d.old || [])].slice(0, 5) } : {})); return { left, fixed: c.n };
}

/* ---------- the run ---------- */
const todo = v => !v || v.v !== NOW;
/* done: lessons that this window has made again. mine: the teacher changed these slides after the check. */
const done = new Set(), mine = d => !!(d && d.review && d.at > d.review.at + 5e3);
async function next() { const list = await app.store.list('projects'), decks = Object.fromEntries((await app.store.list('decks')).map(d => [d.id, d])), open = app.project && app.project(); const only = st.only || []; for (const l of ORDER()) { const f = (st.again || []).includes(l.id); if (only.length && !only.includes(l.id) || st.bad[l.id] || open && open.m.lesson === l.id) continue; const p = list.find(p => p.lesson === l.id && p.cover), d = decks[l.id], j = { l, s: !p, k: !hasDeck(d, l.id), f, d, rs: p && (f || todo(p.review) || uncounted(p)) && !p.pub && !p.sample ? p : null, rk: d && d.draft && !d.deck && todo(d.review) ? d : null }; if (f && !j.s && !j.rs) { done.add(l.id); st.again = st.again.filter(x => x !== l.id); } if (j.s || j.k || j.rs || j.rk) return Object.assign(j, { list: list.sort((a, b) => b.at - a.at) }); } return null; }
/* One row for each lesson: slides that come in a later round join the row of their story */
const logged = (L, e) => { const x = e.deck && !e.pid && L.find(x => x.id === e.id), old = x && x.pid && !x.deck ? x : null; return [old ? Object.assign({}, old, { deck: 1, late: 1, at: e.at, notes: [...(old.notes || []), ...e.notes].slice(0, 8), rm: (old.rm || 0) + e.rm, fail: e.fail || '' }) : e, ...L.filter(x => x !== old)].slice(0, 60); };
async function work() {
  live = true;
  try {
    await save({ run: ME, dev: DEV, on: true, why: 'Starting.' });
    /* Notes and rules about ids from older checks are not faults. They go, at no cost. */
    st.learn = tidy(st.learn || []);
    for (const p of await app.store.list('projects')) if (p.review && (p.review.notes || []).some(V.inner)) { const notes = p.review.notes.filter(t => !V.inner(t)); await patch(p, { review: Object.assign({}, p.review, { notes, ok: !notes.length }) }); }
    for (;;) {
      let j; for (let i = 0; !j; i++) try { j = await next(); if (!j) break; } catch (e) { if (i > 30) throw e; await rest(6e4, 'The studio did not answer. Trying again soon.'); } if (!j && (st.only || []).length) throw halt('Finished: the chosen lessons are ready to read.'); if (!j) throw halt('Finished: every lesson in the plan has a story and slides.'); const e = { id: j.l.id, form: j.l.form, w: j.l.w, t: j.l.t, at: 0, notes: [] };
      const from = st.used; const note = (r, what) => { if (r.fixed) e.notes.push(`${what}: ${r.fixed} corrected`); e.notes.push(...r.left); if (r.stop) throw r.stop; };
      try { await BQ.guide.load(); if (j.s || j.rs) { const r = j.s ? await story(j.l, j.list) : await recheck(j.l, j.rs, j.list, j.f); Object.assign(e, { pid: r.pid, title: r.title }); if (j.f) { done.add(j.l.id); st.again = (st.again || []).filter(x => x !== j.l.id); }
          if (r.quiet && !j.k && !j.rk) continue;
          if (r.redo) { e.redo = 1; st.n++; if (j.d && j.d.draft && !j.d.deck && (j.f || !mine(j.d))) j.k = 'redo'; } if (j.s) { st.n++; st.poor = r.left.length && !r.stop ? (st.poor || 0) + 1 : 0; } else e.re = 1; note(r, 'Story'); } if (j.k || j.rk) { const r = j.k ? await slides(j.l, e.pid || (j.list.find(p => p.lesson === j.l.id && p.cover) || {}).id, j.k === 'redo') : await recheckDeck(j.l, j.rk); e.deck = 1; note(r, 'Slides'); } st.row = 0; }
      catch (x) { if (x.halt) { e.rm = st.used - from; if (e.pid || e.deck) st.log = logged(st.log, Object.assign(e, { at: Date.now() })); throw x; } console.warn(x); e.fail = x.message; st.bad[j.l.id] = (st.bad[j.l.id] || 0) + 1; st.row++; }
      e.at = Date.now(); e.rm = st.used - from; e.notes = e.notes.slice(0, 8); st.log = logged(st.log, e); await keep({});
      if (st.poor > 4) { st.poor = 0; throw halt('Paused, because the last five new stories all still had faults after repair. Please read them before going on. The quality may have dropped.'); }
      if (st.row > 2) { st.row = 0; throw halt('Paused, because three lessons in a row failed. The last reason: ' + e.fail); }
    }
  } catch (e) { if (!e.halt) console.warn(e); if (!e.quiet) { let why = e.halt ? e.message : 'Paused, because something went wrong: ' + e.message; if (e.money || !e.halt || /^Paused, because|^Finished/.test(why)) tell(why); try { await save({ on: false, run: '', why }); } catch (x) { Object.assign(st, { on: false, why }); } } }
  finally { live = false; show(); }
}
/* One window at a time. The lock also asks the browser not to put this tab to sleep. */
function run() { const L = navigator.locks; return L ? L.request('bq-auto', { ifAvailable: true }, k => k ? work() : toast('Another tab is already making lessons.')) : work(); }
const elsewhere = () => st && st.on && !live && st.dev !== DEV && Date.now() - st.beat < FRESH;
app.autoInit = async () => { if (!BQ.server) return; await load(); if (!st.on || !BQ.server.me.provider) return show(); if (elsewhere()) { await new Promise(r => setTimeout(r, FRESH - (Date.now() - st.beat) + 5e3)); await load(); if (!st.on || elsewhere()) return show(); } run(); };
act.autogo = async () => { await load(); if (elsewhere()) return toast('It is already running in another window.'); D.use = await app.get(usagePath()) || {}; if (st.used == null) st.used = Math.round(spentRm() * 100) / 100; st.row = 0; st.bad = {}; st.alert = ''; st.near = false; document.title = TITLE; try { if (g.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* not offered here */ } run(); };
act.autostop = async () => { st.on = false; const far = await app.get(PATH) || {}; await app.save(PATH, Object.assign(far, { on: false, why: 'Paused.' })); st.why = 'Pausing. The step it is on finishes first.'; app.render(); };
act.autoload = async () => { await load(); app.render(); };
chg.autohalf = async v => { st.half = !!v; const far = await app.get(PATH) || K.clone(st); await app.save(PATH, Object.assign(far, { half: st.half })); app.render(); };
chg.autocap = async v => { const cap = Math.max(1, Math.min(D.set.limits.rm, Math.round(+v || 60))); st.cap = cap; const far = await app.get(PATH) || K.clone(st); await app.save(PATH, Object.assign(far, { cap })); app.render(); };

/* ---------- the page ---------- */
const money = () => `RM${(st.used == null ? spentRm() : st.used).toFixed(2)} of RM${st.cap}`;
app.autoBar = () => st && st.alert ? `<section class="next"><div><b>Automatic lessons</b><p>${h(st.alert)}</p></div>${btn('Show me', 'autoseen', {}, 'go')}</section>` : st && st.on ? `<section class="next"><div><b>${live ? 'Gemini is making lessons' : 'Automatic lessons are on'}</b><p>${h(st.why)} ${money()} used.</p></div>${btn('Show me', 'nav', { v: 'auto' }, 's')}</section>` : '';
/* What the check could not put right waits here for the teacher */
const line = v => v.notes.map(n => `<li>${h(n)}</li>`).join('');
const needs = () => { const P = D.projects.filter(p => p.review && !p.review.ok && !todo(p.review) && !p.pub), K2 = Object.entries(D.decks).filter(([, d]) => d.draft && d.review && !d.review.ok && !todo(d.review)); const wait = D.projects.filter(p => p.review && !p.review.ok && todo(p.review) && !p.pub).length + Object.values(D.decks).filter(d => d.draft && d.review && !d.review.ok && todo(d.review)).length, soon = wait ? `<section class="card"><p>${wait} earlier results are waiting for Gemini to repair them. Only what it cannot repair will be shown here.</p></section>` : ''; if (!P.length && !K2.length) return soon; return soon + `<section class="card stack"><h2>Needs your eye (${P.length + K2.length})</h2>${P.slice(0, 40).map(p => `<div class="row"><div><b>${h(p.title)}</b> <small>Form ${p.form}, Week ${p.week}</small><ul>${line(p.review)}</ul></div><span class="sp"></span>${btn('Open', 'open', { id: p.id }, 's')}${btn('It is fine', 'autook', { id: p.id }, 's')}</div>`).join('')}${K2.slice(0, 40).map(([id, d]) => `<div class="row"><div><b>Slides: ${h((app.lesson(id) || {}).t || id)}</b> <small>${h(id)}</small><ul>${line(d.review)}</ul></div><span class="sp"></span>${btn('Slides', 'maker', { id }, 's')}${btn('It is fine', 'autook', { deck: id }, 's')}</div>`).join('')}</section>`; };
act.autoforget = async d => { const t = st.learn[+d.i], far = await app.get(PATH) || K.clone(st); st.forgot = [t, ...(st.forgot || [])].slice(0, 40); st.learn = st.learn.filter(x => x !== t); await app.save(PATH, Object.assign(far, { learn: st.learn, forgot: st.forgot })); app.render(); };
/* Write one lesson again, or run only a few lessons as a trial */
act.autoredo = async d => { const p = D.projects.find(p => p.lesson === d.id && p.cover); if (!p) return; if (p.pub) return toast('Pupils can see this lesson. Withdraw it first.'); const g = await app.get('graphs/' + p.id); if (g && V.touched(new K.Graph(g.nodes, app.char)) && !await app.ask('Make this lesson again?', 'You changed or approved parts of it. The new story replaces them, and the earlier one can be brought back on the Story page.', 'Make it again')) return; const far = await app.get(PATH) || K.clone(st); done.delete(d.id); st.again = [...new Set([...(far.again || []), d.id])]; await app.save(PATH, Object.assign(far, { again: st.again })); toast(st.on ? 'It will be made again soon.' : 'Press Go on, and it will be made again.'); app.render(); };
chg.autoonly = async v => { const ok = new Set(ORDER().map(l => l.id)), L = [...new Set(v.toUpperCase().split(/[^A-Z0-9]+/).filter(x => ok.has(x)))], far = await app.get(PATH) || K.clone(st); st.only = L; await app.save(PATH, Object.assign(far, { only: L })); app.render(); };
/* The teacher has looked: take it off the list */
act.autook = async d => { if (d.deck) { const r = K.clone(D.decks[d.deck]); Object.assign(r.review, { ok: true, v: NOW }); await app.saveDeck(d.deck, r); } else { const o = app.project && app.project(), m = o && o.m.id === d.id ? o.m : D.projects.find(p => p.id === d.id); m.review = Object.assign({}, m.review, { ok: true, v: NOW }); await app.save('projects/' + m.id, m); const i = D.projects.findIndex(p => p.id === m.id); if (i >= 0) D.projects[i] = m; } app.render(); };
app.reviewBox = m => m.review && !m.pub ? `<details class="card"${m.review.ok ? '' : ' open'}><summary>${m.review.ok ? 'Gemini and the studio checked this lesson and found nothing left to correct' : 'The check found things for you to look at'}</summary><p>${m.review.std.map(([c, ok]) => `${h(c)}: ${({ yes: 'covered', partly: 'partly covered', no: 'not covered', unsure: 'not sure' })[ok]}`).join('. ') || 'This grammar lesson has no listed standard'}.</p>${(m.review.plot || []).length ? `<p>${m.review.plot.map(([k, ok]) => `${h(({ problem: 'Real problem', turn: 'Turn in the middle', solve: 'Solved by the characters', action: 'Action', moral: 'Moral value' })[k])}: ${({ yes: 'yes', partly: 'partly', no: 'no', unsure: 'not sure' })[ok]}`).join('. ')}.</p>` : ''}${m.review.notes.length ? `<ul>${line(m.review)}</ul>` : ''}<small>${time(m.review.at)}. Please still read it before you approve it.</small></details>` : '';
app.views.auto = () => {
  if (!BQ.server || !BQ.server.me.provider) return `<h1>Automatic lessons</h1><div class="card"><p>Add your Gemini key in Usage and limits first.</p></div>`; if (!st) { load().then(() => app.render()); return '<p>Opening…</p>'; }
  const used = st.used == null ? spentRm() : st.used, away = st.on && !live && st.run !== ME && Date.now() - st.beat < FRESH, O = ORDER(), n = O.filter(l => written(D.projects, l.id)).length, k = O.filter(l => hasDeck(D.decks[l.id], l.id)).length, u = D.use, L = D.set.limits;
  return `<h1>Automatic lessons</h1><section class="card stack"><p>Gemini goes through your weekly plan by itself. For each lesson it writes a story and slides, checks both against the topic, the official DSKP standards, the level and the Mandarin, and corrects them. The studio also measures every comic panel, so that no bubble covers a face or leaves the picture. Stories need a real problem, action, a moral value and enough length for the form, and writing lessons get an easy writing guide. A draft that falls short is made again once, and the earlier version is kept. Lessons you changed, approved or published are left alone.</p>
  <div class="row"><b>${st.on ? live ? 'Working' : away ? 'Working in another window' : 'Waiting to go on' : 'Not running'}</b><span class="sp"></span>${st.on ? btn('Pause', 'autostop', {}, 'go') : btn(st.log.length ? 'Go on' : 'Start', 'autogo', {}, 'go')}${away ? btn('Refresh', 'autoload', {}) : ''}</div>${st.why ? `<p role="status">${h(st.why)}</p>` : ''}
  <div class="row"><b>${money()}</b><span class="sp"></span><small>${u.calls || 0} requests this month, with no limit on the number</small></div><div class="bar ${used / st.cap >= .8 ? 'warn' : ''}"><i style="width:${Math.min(100, used / st.cap * 100)}%"></i></div>
  <div class="row"><label class="f">Stop this run at (RM)<input type="number" min="1" max="${L.rm}" id="autocap" data-c="autocap" value="${st.cap}"></label><label class="f">Only these lessons, for a trial (empty means all)<input id="autoonly" data-c="autoonly" value="${h((st.only || []).join(', '))}" placeholder="L4004, L4005"></label></div>${BQ.server.me.provider.name === 'gemini' ? `<label class="ck"><input type="checkbox" id="autohalf" data-c="autohalf" ${half() ? 'checked' : ''}> Use Google’s half-price service</label><small>The same Gemini model writes at half the price. It may wait for a free moment at Google, so a lesson can take longer.</small>` : ''}
  <small>Keep this tab open and the computer awake. You can use other tabs. If the tab closes, open the studio again and it goes on from the same lesson. When the money is nearly used up, and when it stops, you get an alert here and a notice on this computer. Everything stays a draft until you approve it. No voices, music or video are made.</small></section>
  ${needs()}<div class="card row"><div><b>Guide for Gemini</b><br><small>All rules that go with its work${(st.learn || []).length ? `, and ${st.learn.length} it has learnt by itself` : ''}. You can read, add and change them.</small></div><span class="sp"></span>${btn('Open the guide', 'nav', { v: 'guide' }, 's')}</div><section class="card stack"><div class="row"><h2>Made so far</h2><span class="sp"></span><small>${n} stories and ${k} slide decks of ${O.length} lessons</small></div>${st.log.length ? st.log.map(e => `<div class="row"><div><b>${h((D.projects.find(p => p.id === e.pid) || e).title || e.t)}</b><br><small>Form ${e.form}, Week ${e.w}, ${time(e.at)}${e.rm ? `, RM${e.rm.toFixed(2)}` : ''}. ${e.fail ? 'Not finished: ' + h(e.fail) : [e.pid && 'Story', e.deck && (e.late ? 'Slides made on the second try' : 'Slides')].filter(Boolean).join(' and ') + (e.redo ? ', made again. The earlier version is kept.' : e.re ? ', checked again.' : '.')} ${h(e.notes.map(x => x.replace(/\.$/, '')).join('. '))}</small></div><span class="sp"></span>${e.pid ? btn('Open', 'open', { id: e.pid }, 's') + ((st.again || []).includes(e.id) ? '<small>Will be made again</small>' : btn('Make again', 'autoredo', { id: e.id }, 's')) : ''}${e.deck ? btn('Slides', 'maker', { id: e.id }, 's') : ''}</div>`).join('') : '<p class="soft">Nothing yet.</p>'}</section>`;
};
BQ.auto = { called, logged, learnt: () => st && st.learn || [], useful: r => { const was = st; st = { learn: [] }; learn(r); const L = st.learn; st = was; return L.length > 0; }, tidy, taughtBy: (L, r, form, level) => { const was = st; st = { learn: [...L] }; learn(r, form, level); const x = st.learn; st = was; return x; }, faults, order: ORDER };
})(typeof globalThis !== 'undefined' ? globalThis : window);
