/* The studio's own editor. Two parts:
   1. By rule, at no cost: everybody who speaks is in the picture, nobody stands on top of anybody else, and no comic bubble
      leaves its panel, covers another bubble or covers a face. Faults are put right here.
   2. By Gemini, one request for a story and one for a slide deck: topic, official standards, level, Mandarin, pictures and answers. */
(function (g) {
const BQ = g.BQ, K = BQ.core, A = BQ.art, I = BQ.ai, FLOOR = 868, SCALE = .98;
const SPOT = { 1: [800], 2: [420, 1180], 3: [400, 800, 1200], 4: [270, 620, 980, 1330] };
const stdText = (f, c) => (BQ.CUR[f].std.find(s => s.c === c && !s.none) || {}).t || '';

/* ---------- pictures ---------- */
function tidyCast(cast, speakers) {
  const seen = new Set(); let L = cast.filter(c => !seen.has(c.id) && seen.add(c.id)).map(c => Object.assign({}, c)); const add = [...new Set(speakers)].filter(w => !seen.has(w)); if (L.length + add.length > 4) L = L.filter(c => speakers.includes(c.id)); add.slice(0, Math.max(0, 4 - L.length)).forEach(id => L.push({ id, pose: 'idle', expr: 'neutral', x: 800, flip: false }));
  L = L.slice(0, 4).sort((a, b) => a.x - b.x); const close = L.some((c, i) => i && c.x - L[i - 1].x < 230) || L.some(c => c.x < 200 || c.x > 1400); if (add.length || close) L.forEach((c, i) => { c.x = SPOT[L.length][i]; });
  if (L.length > 1) { L[0].flip = false; L[L.length - 1].flip = true; } return L;
}
const num = (s, k) => +(new RegExp(`\\b${k}="(-?[\\d.]+)"`).exec(s) || [])[1];
/* Draws a panel and measures it: what is wrong with its bubbles? */
function panelFaults(art, f, chars, size, full) {
  const s = A.panel(art, f, chars, size[0], size[1], { lang: 'both', fs: size[2], full }), V = /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number), R = [], B = [...s.matchAll(/<g class="bub"[^>]*>([\s\S]*?)<\/g>/g)].map(m => { const r = /<rect[^>]*>/.exec(m[1])[0]; return { x: num(r, 'x'), y: num(r, 'y'), w: num(r, 'width'), h: num(r, 'height') }; });
  B.forEach((b, i) => { if (b.y + b.h > V[1] + V[3] + 2 || b.x < V[0] - 2 || b.x + b.w > V[0] + V[2] + 2) R.push('leaves the panel'); B.slice(i + 1).forEach(c => { if (Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x) > 6 && Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y) > 6) R.push('covers another bubble'); });
    (art.cast || []).forEach(c => { const look = ((chars[c.id] || chars['ch:' + c.id] || {}).d || {}).look || {}, eyes = FLOOR - (look.hair === 'ink' ? 270 : 480) * SCALE; if (c.x > b.x + 20 && c.x < b.x + b.w - 20 && b.y < eyes && b.y + b.h > eyes) R.push('covers a face'); }); });
  return [...new Set(R)];
}
const SIZES = [[900, 760, 30], [1180, 700, 34]];
function comicFaults(G, chars, full) { const R = []; G.all('panel').forEach(p => { const a = K.byScene(G, 'art', p.d.scene); if (a) (p.d.frames || []).forEach(f => { if (!f.b.length) return; const w = [...new Set(SIZES.flatMap(z => panelFaults(a.d, f, chars, z, full)))]; if (w.length) R.push({ scene: p.d.scene, f, w }); }); }); return R; }
/* A long line becomes two lines, at the end of a sentence in both languages */
const parts = (t, r) => (t.match(r) || []).map(x => x.trim()).filter(Boolean);
function split(G, id) { const l = G.get(id), t = l && K.trOf(G, id); if (!l || l.st === 'approved' || !t) return false; const e = parts(l.d.en, /[^.!?…]+[.!?…]+["”’']*/g), z = parts(t.d.zh, /[^。！？…]+[。！？…]+[”’"]*/g); if (e.length < 2 || e.length !== z.length || e.join('').replace(/\s/g, '') !== l.d.en.replace(/\s/g, '') || z.join('') !== t.d.zh.replace(/\s/g, '')) return false; const n = Math.ceil(e.length / 2);
  const m = G.put({ type: 'line', o: l.o + .5 / (1 + (l.o % 1 ? 3 : 0)), by: l.by, st: l.st, d: Object.assign({}, l.d, { en: e.slice(n).join(' ') }), deps: K.clone(l.deps) }); G.put({ type: 'tr', o: m.o, by: t.by, st: t.st, d: { line: m.id, zh: z.slice(n).join(''), note: '' }, deps: [G.dep(m.id, 'text')] }); G.edit(id, { en: e.slice(0, n).join(' ') }, { by: l.by, st: l.st }); G.edit(t.id, { zh: z.slice(0, n).join('') }, { by: t.by, st: t.st, deps: [G.dep(id, 'text')] }); return true; }
/* After a change every picture, voice and panel is made again, and the rest is marked as read */
function settle(G) { K.complete(G); K.sync(G, null, n => n.st !== 'approved'); K.impact(G).forEach(x => { const n = G.get(x.id); if (n && n.st !== 'approved') G.rebase(x.id); }); }
function pictures(G, chars) {
  let fixed = 0; G.all('scene').forEach(s => { if (s.st === 'approved') return; const L = K.lineIds(G, s.id).map(l => l.d.who).filter(w => w && G.get('ch:' + w)), c = tidyCast(s.d.cast, L); if (JSON.stringify(c) !== JSON.stringify(s.d.cast)) { G.edit(s.id, { cast: c }, { by: s.by, st: s.st }); fixed++; } }); if (fixed) settle(G);
  /* First a long line is split. Where that is not possible, the panel makes the words a little smaller by itself. */
  let bad = comicFaults(G, chars, true); for (let i = 0; i < 3 && bad.length; i++) { const ids = [...new Set(bad.flatMap(b => b.f.b.slice().sort((x, y) => y.en.length - x.en.length).slice(0, 1).map(x => x.line)))], n = ids.filter(id => split(G, id)).length; if (!n) break; fixed += n; settle(G); bad = comicFaults(G, chars, true); }
  if (bad.length) bad = comicFaults(G, chars);
  return { fixed, left: bad.map(b => `Comic, scene ${G.all('scene').findIndex(s => s.id === b.scene) + 1}: a bubble ${b.w.join(' and ')}`) };
}

/* ---------- is the story rich enough? counted here, at no cost ---------- */
const MOVE = new Set(['walk', 'punch', 'block', 'kick', 'power', 'fall', 'cheer']), FAST = new Set(['speed', 'impact', 'beam', 'shield']), words = t => String(t || '').split(/\s+/).filter(Boolean).length;
/* redo: only a new story can put it right. fix: the check can add it. */
const rowsOf = G => G.all('scene').flatMap((s, i) => [...K.lineIds(G, s.id).map((x, j) => [`s${i}.l${j}`, x.d.en]), ...(s.d.prose || []).map((p, j) => [`s${i}.p${j}`, p.en])]);
const level = (G, l) => BQ.level.hard(rowsOf(G), [l.t, l.u, BQ.unitNote ? BQ.unitNote(l) : '', ...G.all('word').map(w => w.d.w), ...G.all('gram').map(w => JSON.stringify(w.d))].join(' '), l.form);
/* A speaker who is not in the picture is added. A line in the first person with no speaker is reported. */
function speakers(G) { let n = 0; G.all('scene').forEach(s => { if (s.st === 'approved') return; const c = K.clone(s.d.cast); let y = 0; K.lineIds(G, s.id).forEach(x => { if (x.d.who && x.d.kind !== 'narration' && I.addCast(c, x.d.who, x.d)) y = 1; }); if (y && G.edit(s.id, { cast: c }, { by: s.by, st: s.st })) n++; }); if (n) settle(G); return n; }
const lost = G => G.all('scene').flatMap((s, i) => K.lineIds(G, s.id).map((x, j) => [x, `s${i}.l${j}`]).filter(([x]) => !x.d.who && I.ME.test(x.d.en.replace(/[“"][^”"]*[”"]/g, ''))).map(([, id]) => `Line ${id} has no speaker, but somebody says it. Give the name of the speaker in "who".`));
/* The length of the story book. bad is empty when it is long enough, and only a new count can clear it. */
/* A note about the studio's own names for things, such as q2 or agent_aiman, says nothing about the lesson */
const inner = t => /\w_\w|\bids?\b|\bq\d\b|\b[sp]\d+\.[lp]?\d|\bcharacter code|\bpersonas?\b/i.test(String(t || ''));
/* The new title goes into the story itself, because the lesson takes its title from there */
const rename = (G, t, zh) => { const s = G.one('story'); if (s && s.st !== 'approved') { G.edit(s.id, { title: t, titleZh: zh }, { by: 'ai' }); settle(G); } };
const wordsIn = P => (P || []).reduce((b, p) => b + words(p.en), 0);
function length(G, l) { const n = G.all('scene').reduce((a, s) => a + wordsIn(s.d.prose), 0), need = Math.round(I.BOOK[l.form][0] * 6 * .9); return { n, need, bad: n < need ? `The story book has ${n} words in all, and Form ${l.form} needs at least ${need}.` : '' }; }
/* The scenes that may be written longer. What the teacher changed or approved is left out. */
const thin = (G, l) => G.all('scene').map((s, i) => ({ s, id: 's' + i })).filter(({ s }) => s.st !== 'approved' && s.by !== 'teacher' && wordsIn(s.d.prose) < I.BOOK[l.form][0]).map(({ s, id }) => ({ id, title: s.d.title, place: s.d.loc, time: s.d.time, action: s.d.action, lines: K.lineIds(G, s.id).map(x => [x.d.who || 'narrator', x.d.en]), prose: (s.d.prose || []).map(p => [p.en, p.zh]) }));
function applyLonger(G, l, o) { const S = G.all('scene'), T = new Set(thin(G, l).map(t => t.id)); let n = 0; (Array.isArray(o && o.scenes) ? o.scenes : []).forEach(x => { if (!x || !T.has(x.id)) return; const s = S[+x.id.slice(1)], P = I.cleanProse(x.prose); if (P.length && P.every(p => /[\u4e00-\u9fff]/.test(p.zh)) && wordsIn(P) > wordsIn(s.d.prose)) { G.edit(s.id, { prose: P }, { by: 'ai' }); n++; } }); if (n) settle(G); return n; }
function rich(G, l) {
  const S = G.all('scene'), redo = [], fix = [], at = k => new Set(S.map(s => String(s.d[k] || '').toLowerCase().trim())).size, acts = S.filter(s => FAST.has(s.d.fx) || s.d.cast.some(c => MOVE.has(c.pose)) || K.lineIds(G, s.id).some(x => MOVE.has(x.d.pose))).length, st = G.one('story');
  if (at('bg') < 3 && at('loc') < 3) redo.push('The story stays in fewer than three places. Move it, and let something happen that changes the plan.'); if (acts < 3) redo.push(`Only ${acts} scenes have physical action, and at least 3 are needed.`);
  const h = level(G, l); if (h.far) redo.push(`There are ${h.words.length} words that are too hard for Form ${l.form}, and at most ${BQ.level.MOST[l.form]} are allowed. Use everyday words in place of these: ${h.words.slice(0, 60).join(', ')}.`);
  else if (h.over) fix.push(`There are ${h.words.length} words that are too hard for Form ${l.form}, and at most ${BQ.level.MOST[l.form]} are allowed. Give corrected English with everyday words in "issues" for the lines named here, all of them, even when that is more than 20, and correct the Mandarin only if the meaning changes: ${h.words.slice(0, 60).map(w => `${w} (${h.at[w].slice(0, 6).join(', ')})`).join('; ')}.`);
  fix.push(...lost(G));
  if (!st || !st.d.moral || !/[\u4e00-\u9fff]/.test(st.d.moralZh || '')) fix.push('The moral value is missing in English or in Mandarin.'); if (BQ.writes && BQ.writes(l) && !G.one('guide')) fix.push('This lesson teaches writing, and it has no writing guide.'); return { redo, fix };
}
/* More comic panels: one line at a time, with reactions and moments of action */
function morePanels(G) { G.all('panel').forEach(p => { if (p.st !== 'approved' && p.d.cut !== 'long' && (!p.d.cut || p.d.cut === 'auto')) { G.edit(p.id, { cut: 'long' }, { by: p.by, st: p.st }); K.refresh(G, p.id); } }); }
/* Has the teacher changed or approved something in this lesson? Then the studio leaves it as it is. */
const touched = G => Object.values(G.n).some(n => n.st === 'approved' || n.st === 'review' || n.by === 'teacher' && !['brief', 'std'].includes(n.type));
const PLOT = { problem: 'The main character wants something and has a real problem with something to lose', turn: 'A choice of a character makes it worse in the middle', solve: 'The characters solve it themselves, with the language point or skill of the lesson', action: 'Things happen that a picture can show, and it is not only talk', moral: 'One clear moral value is shown by what somebody does' };

/* ---------- what Gemini reads ---------- */
/* open: faults that an earlier check could not put right. rule: what the writer should do differently next time */
const OPEN = (open, how) => open && open.length ? `\nAn earlier check left these faults open. Repair every one that is a real fault, changing as little as possible, and ignore the others. ${how}\n- ${open.join('\n- ')}\nJudge the lesson as it is after your repairs.` : '';
const VERDICT = `"rule":"one short rule about language, facts or level that is true for every lesson and would stop the worst fault next time, or empty. Never about a code, a standard or one lesson","topic":{"fits":"yes|partly|no","why":""},"level":{"fits":"yes|partly|no","why":""},"standards":[{"code":"","fits":"yes|partly|no|unsure","why":"few words"}]`;
const about = (l, codes, chars) => `Lesson for Form ${l.form}. ${BQ.unitNote ? BQ.unitNote(l) : l.u + ': ' + l.t}
Level: ${I.LEVELS[l.form]}.
Official standards for this lesson, in the exact official wording:\n${codes.length ? codes.map(c => c + ' ' + stdText(l.form, c)).join('\n') : 'None is listed. It is a grammar lesson, so judge the grammar point in the topic, and leave "standards" empty.'}
Judge a standard only by this wording. ${I.STRAND} Say "yes" only when a task makes pupils do what the wording says, and "unsure" when you cannot tell. Never add another code.
The school, its pupils and Agency Q are invented on purpose, and in the story they are real: never report that or write a rule about it.
House rules: ${I.HOUSE} ${I.rule('terms')} In Mandarin, ${I.YEARS}. A pupil never sits in a class of another form or says so: inside a St Aidan's classroom only the boy of that form has a name. If a scene breaks this, set its "bg" to library and correct its lines so that it is a Quest Club meeting there. Each fact and clue stays the same everywhere. ${I.nameRule(chars)}
Speakers and cast are given by name. An agent and the pupil behind the mask are two entries, and both are right. Never write about ids, names of fields or the form of the data. Report only real faults, never taste, and at most the 20 most important. Keep each "why" and "msg" under 15 words. ${I.RULE}${I.more('check', l.form)}`;
const same = (a, b) => { const k = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return !!k(a) && (k(a) === k(b) || k(a).length > 14 && k(b).includes(k(a))); };
function storyPrompt(G, l, codes, chars, open, title, rename) {
  const nm = id => ((chars['ch:' + id] || {}).d || {}).name || id;
  const name = same(title, l.t) || rename;
  const S = G.all('scene').map((s, i) => ({ id: 's' + i, title: s.d.title, place: s.d.loc, bg: s.d.bg, time: s.d.time, cast: s.d.cast.map(c => ({ id: nm(c.id), pose: c.pose, expr: c.expr })), action: s.d.action, lines: K.lineIds(G, s.id).map((x, j) => [`s${i}.l${j}`, x.d.who ? nm(x.d.who) : 'narrator', x.d.en, (K.trOf(G, x.id) || { d: {} }).d.zh || '']), book: (s.d.prose || []).map((p, j) => [`s${i}.p${j}`, p.en, p.zh]) }));
  return `Check this bilingual story lesson as a strict editor for a Malaysian secondary school, and correct it.\n${about(l, codes, chars)}
Check: topic and standards; level; grammar and spelling; Mandarin that is natural and keeps the full meaning; facts that contradict each other; content not suitable for a school; questions with a wrong answer. Compare each Mandarin text with its English, sentence by sentence: it must say the same, with nothing missing and nothing added. A thing keeps its number, colour and material in every scene. An order question lists its options in the order of the story, and “Listen to Scene 4” names the scene that really holds the answer. ${I.rule('order')} ${I.rule('catch')} Correct the lines that break this. Also check that each key term has one Mandarin translation everywhere, and that there is no real brand or product name. Compare each picture with its text: place, time of day, and the pose and face of each person.${OPEN(open, 'When a standard is not really practised, add one question or speaking or writing task for it in "add", with that code.')}
Judge the story by these rules, and say "no" when a rule is really broken:\n${Object.entries(PLOT).map(([k, t]) => `- ${k}: ${t}.`).join('\n')}
${BQ.writes && BQ.writes(l) ? I.guideRule(l.form) + ' When the guide in the data is missing, too hard, or wrong, give a whole new one in "guide". Otherwise "guide" is null.\n' : ''}${name ? (rename ? `The title is too close to these earlier titles: ${rename}. ` : 'The title only repeats the name of the lesson. ') + 'Give the story its own title that makes pupils curious, in "title" and "titleZh".\n' : ''}JSON: {${VERDICT},${name ? '"title":"","titleZh":"",' : ''}"story":[{"rule":"${Object.keys(PLOT).join('|')}","fits":"yes|partly|no","why":""}],"moral":"only if missing or wrong","moralZh":"only if missing or wrong",${BQ.writes && BQ.writes(l) ? `"guide":null or ${I.GSHAPE},` : ''}"issues":[{"id":"line or paragraph id","msg":"","en":"the whole corrected English, or empty","zh":"the whole corrected Mandarin. When you change en, give it too, so that both say the same. Empty when the old one still fits","who":"only when the speaker is missing or wrong: the full name"}],"pictures":[{"scene":"s0","msg":"","bg":"only if wrong, one of: ${Object.keys(A.BG).join(', ')}","time":"only if wrong, one of: ${Object.keys(A.TIMES).join(', ')}","cast":[{"id":"","pose":"one of: ${A.POSES.join(', ')}","expr":"one of: ${A.EXPR.join(', ')}"}]}],"questions":[{"id":"q0","msg":"","ans":0,"new":null}],"add":[${I.QSHAPE}]}
In "pictures", list only scenes that must change. In "questions", list only wrong ones; "ans" is the number of the right option, counted from 0. When the words of a question are wrong, or it does not practise the skill of its code, give the whole new question in "new", with its right "skill" and code, in the shape used under "add". "add" is for at most 4 new questions, and only when a standard has no task. Keep at least two Reading questions: add a listening or speaking task beside them and do not turn them into one. In "from", scenes and lines are counted from 1.
<data>\n${JSON.stringify({ moral: [(G.one('story') || { d: {} }).d.moral, (G.one('story') || { d: {} }).d.moralZh], ...(G.one('guide') ? { guide: G.one('guide').d } : {}), goals: (G.one('std') || { d: {} }).d.goals, scenes: S, questions: G.all('q').map((q, i) => ({ id: 'q' + i, q: q.d.q, opts: q.d.opts, ans: q.d.ans, why: q.d.why, kind: q.d.kind, skill: q.d.skill, std: q.d.std })) })}\n</data>`;
}
/* The exact form of the slides that are short or missing: an empty list does not show Gemini what belongs in it */
const shapes = (deck, open) => { const M = BQ.slidemaker, t = (open || []).join('\n'), k = new Set([...t.matchAll(/\bSlide (\d+)/g)].map(m => (deck.slides[m[1] - 1] || {}).k)); Object.keys(M.SHAPE).forEach(x => { if (t.includes('Missing slide: ' + BQ.slides.NAME[x])) k.add(x); }); const L = [...k].filter(x => M.SHAPE[x]); return L.length ? `\nThe form of these slides:\n${L.map(x => M.SHAPE[x]).join('\n')}\nFill an empty list. For a missing slide, give "n" ${deck.slides.length}.` : ''; };
const deckPrompt = (deck, l, codes, chars, open) => `Check this bilingual slide deck as a strict editor for a Malaysian secondary school, and correct it.\n${about(l, codes, chars)}
Check: topic and standards; level; grammar and spelling; Mandarin that is natural and keeps the full meaning, with one translation for each key term; real brand names; wrong answers; a standard with no slide that practises it, where the words of the talk, scene or quiz slide must change; sorting cards in the wrong bin; ${BQ.writes && BQ.writes(l) ? 'no easy guide to the writing (steps, useful phrases and a short model); ' : ''}a hook, story or question that has nothing to do with the topic.${OPEN(open, 'Change the words of questions, tasks and notes so that pupils practise the topic and the standards.')}
JSON: {${VERDICT},"fixes":[{"path":"","msg":"","text":"the whole corrected text"}],"slides":[{"n":0,"slide":{}}]}
"path" is the slide number, counted from 0, and then the place in it, for example "2.lines.0.1" for the English of the first line on slide 2, or "6.items.1.ans" for a right option. Use "slides" only when a slide needs more cards, lines or questions, or must be rewritten: "n" is its number, and "slide" is the whole new slide with the same "k" and the same fields.${shapes(deck, open)}
<data>\n${JSON.stringify(deck)}\n</data>`;
const YES = x => ['yes', 'partly', 'no', 'unsure'].includes(x) ? x : 'unsure';
function verdict(o, l, codes) {
  const v = x => ({ ok: YES(x && x.fits), why: I.str(x && x.why, 200) }), S = Array.isArray(o.standards) ? o.standards : [], topic = v(o.topic), level = v(o.level), std = codes.map(c => Object.assign({ c }, v(S.find(s => s && s.code === c)))), notes = [];
  if (topic.ok !== 'yes') notes.push(`Topic: ${topic.ok}. ${topic.why}`); if (level.ok !== 'yes') notes.push(`Level: ${level.ok}. ${level.why}`); const some = std.some(s => s.ok === 'yes'); std.forEach(s => { if (s.ok === 'no' || s.ok !== 'yes' && !some) notes.push(`Standard ${s.c}: ${s.ok === 'unsure' ? 'not sure' : s.ok}. ${s.why}`); });
  const weak = std.filter(s => s.ok !== 'yes').map(s => `Standard ${s.c} is not clearly practised: ${s.why}`); const plot = Array.isArray(o.story) ? Object.keys(PLOT).map(k => Object.assign({ k }, v(o.story.find(s => s && s.rule === k)))) : []; plot.forEach(s => { if (s.ok === 'no') notes.push(`Story: ${PLOT[s.k]}: no. ${s.why}`); }); const flat = plot.some(s => s.ok === 'no' && s.k !== 'moral'); return { plot, flat, topic, level, std, notes, weak, rule: I.str(o.rule, 160), bad: topic.ok === 'no' || level.ok === 'no' || !!std.length && std.every(s => s.ok === 'no') };
}
const near = (a, b) => b.length > a.length * .5 && b.length < a.length * 1.8;
function applyStory(G, o, form, codes, chars) {
  const pid = w => chars ? I.person(w, chars) : w;
  if (chars) (Array.isArray(o.issues) ? o.issues : []).forEach(x => { if (x && x.who) x.who = pid(x.who); });
  let n = 0; const left = [], done = new Set(), S = G.all('scene'), Q = G.all('q'), ids = S.map(s => K.lineIds(G, s.id)), arr = x => Array.isArray(x) ? x.filter(Boolean) : [];
  arr(o.issues).slice(0, 60).forEach(x => { const m = /^s(\d+)\.([lp])(\d+)$/.exec(x.id || ''), s = m && S[m[1]], en = /[\u4e00-\u9fff]/.test(x.en) ? '' : I.str(x.en, 1600), zh = I.str(x.zh, 1600); if (!s) return; let y = 0;
    if (m[2] === 'l') { const l = ids[m[1]][m[3]], t = l && K.trOf(G, l.id); if (!l || l.st === 'approved') return; if (en && en !== l.d.en && near(l.d.en, en)) { G.edit(l.id, { en }, { by: 'ai' }); y = 1; } if (t && t.st !== 'approved' && zh && zh !== t.d.zh && near(t.d.zh, zh)) { G.edit(t.id, { zh }, { by: 'ai', deps: [G.dep(l.id, 'text')] }); y = 1; } if (x.who && x.who !== l.d.who && G.get('ch:' + x.who) && s.st !== 'approved') { const c = K.clone(s.d.cast); if (I.addCast(c, x.who, l.d)) G.edit(s.id, { cast: c }, { by: 'ai' }); if (c.some(k => k.id === x.who)) { G.edit(l.id, { who: x.who, kind: l.d.kind === 'narration' ? 'speech' : l.d.kind }, { by: 'ai' }); y = 1; } } }
    else { const L = K.clone(s.d.prose || []), p = L[m[3]]; if (!p || s.st === 'approved') return; if (en && en !== p.en && near(p.en, en)) { p.en = en; delete p.cen; y = 1; } if (zh && zh !== p.zh && near(p.zh || '', zh)) { p.zh = zh; delete p.czh; y = 1; } if (y) G.edit(s.id, { prose: L }, { by: 'ai' }); }
    if (y) n++; else if (x.msg && !(en || zh) && !inner(x.msg)) left.push(`Scene ${+m[1] + 1}: ${I.str(x.msg, 160)}`); });
  const sy = G.one('story'); if (sy && sy.st !== 'approved') { const d = {}, m = I.str(o.moral, 300), z = I.str(o.moralZh, 200); if (m) d.moral = m; if (/[\u4e00-\u9fff]/.test(z)) d.moralZh = z; if (Object.keys(d).length && G.edit(sy.id, d, { by: 'ai' })) n++; }
  const g0 = G.one('guide'), g1 = I.cleanGuide(o.guide); if (g1 && (!g0 || g0.st !== 'approved')) { g0 ? G.edit(g0.id, g1, { by: 'ai' }) : G.put({ type: 'guide', by: 'ai', st: 'suggested', d: g1 }); n++; }
  arr(o.pictures).forEach(x => { const s = S[(/^s(\d+)$/.exec(x.scene || '') || [])[1]]; if (!s || s.st === 'approved') return; const d = {}; if (Object.hasOwn(A.BG, x.bg || '')) d.bg = x.bg; if (Object.hasOwn(A.TIMES, x.time || '')) d.time = x.time; const c = K.clone(s.d.cast); arr(x.cast).forEach(k => { const p = c.find(z => z.id === pid(k.id)); if (p) { if (A.POSES.includes(k.pose)) p.pose = k.pose; if (A.EXPR.includes(k.expr)) p.expr = k.expr; } }); d.cast = c; if (G.edit(s.id, d, { by: 'ai' })) n++; });
  const extra = [], SK = { 1: 'Listening', 2: 'Speaking', 3: 'Reading', 4: 'Writing' }, mark = d => { if (d.std && (!SK[d.std[0]] || SK[d.std[0]] === d.skill)) done.add(d.std); };
  arr(o.questions).forEach(x => { const q = Q[(/^q(\d+)$/.exec(x.id || '') || [])[1]]; if (!q || q.st === 'approved') return; const w = x.new && I.cleanQs([x.new], form)[0]; if (w) { const { from, ...d } = w; if (!codes.includes(d.std)) d.std = q.d.std;
      /* a story keeps two reading questions: the new task then comes beside the old question */
      if (q.d.skill === 'Reading' && d.skill !== 'Reading' && G.all('q').filter(y => y.d.skill === 'Reading').length < 3) { extra.push(w); if (q.d.std && q.d.std[0] !== '3') { G.edit(q.id, { std: '' }, { by: 'ai' }); n++; } return; }
      G.edit(q.id, d, { by: 'ai' }); mark(d); n++; return; }
    if (q.d.kind === 'mcq' && Number.isInteger(x.ans) && q.d.opts[x.ans] && x.ans !== q.d.ans) { G.edit(q.id, { ans: x.ans }, { by: 'ai' }); n++; } else if (x.msg) left.push(`Question “${q.d.q.slice(0, 50)}”: ${I.str(x.msg, 120)}`); });
  const have = Q.map(q => q.d.q), add = I.cleanQs(arr(o.add).concat(extra), form).filter(q => q.q && !have.includes(q.q) && (!q.std || codes.includes(q.std))).slice(0, 4); if (add.length) { add.forEach(mark); K.addQs(G, add, r => { const m = /^(\d+)\.(\d+)$/.exec(String(r)), x = m && ids[m[1] - 1]; return x && x[m[2] - 1] ? x[m[2] - 1].id : null; }, 'ai'); n += add.length; }
  if (n) settle(G); return { n, left, done };
}
function applyDeck(id, deck, o, opts) {
  const M = BQ.slidemaker, d = K.clone(deck); let n = 0; (Array.isArray(o.fixes) ? o.fixes : []).slice(0, 60).forEach(x => { const m = /^(\d+)\.([\w.]+)$/.exec(x && x.path || ''), s = m && d.slides[m[1]]; if (!s) return;
    if (/(^|\.)ans$/.test(m[2])) { try { const k = +x.text, p = m[2].split('.').slice(0, -1).reduce((a, b) => a[b], s); if (Number.isInteger(k) && p.opts[k] && p.ans !== k) { p.ans = k; n++; } } catch (e) { /* no such question */ } return; }
    const f = M.fields(s).find(y => y[0] === m[2]), t = I.str(x.text, 500); if (!f || !t || t === f[1] || /(^|\.)words$/.test(m[2]) || !near(f[1], t)) return; M.setAt(s, m[2], t); n++; });
  (Array.isArray(o.slides) ? o.slides : []).slice(0, 6).forEach(x => { if (!x || !x.slide) return; const s = d.slides[x.n];
    if (!s) { if (x.n !== d.slides.length || d.slides.some(y => y.k === x.slide.k)) return; const e = K.clone(d); e.slides.splice(-1, 0, x.slide); try { const c = M.clean(e); if (c.slides.length === e.slides.length) { d.slides = c.slides; n++; } } catch (z) { /* not usable */ } return; }
    if (x.slide.k !== s.k) return; const was = s; d.slides[x.n] = Object.assign({}, was, x.slide); let c; try { c = M.clean(K.clone(d)); } catch (e) { c = null; } if (c && c.slides.length === d.slides.length && c.slides.every(y => M.fields(y).length)) n++; else d.slides[x.n] = was; });
  if (!n) return { deck, n }; const c = M.balance(M.clean(d), opts.mins); return M.problems(id, c, opts).length > M.problems(id, deck, opts).length ? { deck, n: 0 } : { deck: c, n };
}
/* Tasks that this round wrote count: Gemini judged the lesson as it was before them */
function credit(v, done) { v.std.forEach(s => { if (done.has(s.c)) Object.assign(s, { ok: 'yes', why: 'A task was added.' }); }); const keep = t => ![...done].some(c => t.startsWith('Standard ' + c)); v.notes = v.notes.filter(keep); v.weak = v.weak.filter(keep); return v; }
BQ.review = { rename, inner, length, thin, applyLonger, level, speakers, lost, rich, morePanels, touched, PLOT, credit, same, tidyCast, panelFaults, comicFaults, pictures, split, settle, storyPrompt, deckPrompt, verdict, applyStory, applyDeck };
})(typeof globalThis !== 'undefined' ? globalThis : window);
