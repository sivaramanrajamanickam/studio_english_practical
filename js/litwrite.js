/* Writing a literature chapter with Gemini. Only the teacher's press on the book page starts it, with the price shown first.
   Three requests: one writes the scenes, one checks them and sends corrections by address, and one makes the words and questions from the corrected text, so that they always fit it.
   Addresses: "2.p1" is paragraph 1 of scene 2, "2.l3" a line, "2.n" a note, "q4" a question, "q4.o2" its second option, "q4.why" its reason, "w3" the example and the Mandarin of word 3.
   Claude's connection has no more than a minute for one answer, so there the scenes are written in four parts (PARTS), two scenes each.
   What this file counts by itself costs nothing. A draft is saved as settings/lit-<book>-<n> and waits for approval like any chapter.
   The rules sit in RULES in ai.js, group Literature, so the teacher can change them in the Guide for Gemini. */
(function (g) {
'use strict';
const BQ = g.BQ, A = BQ.art, I = BQ.ai, L = BQ.lit, str = I.str, arr = x => Array.isArray(x) ? x : [], han = /[\u4e00-\u9fff]/, words = t => (String(t).match(/\S+/g) || []).length;
const POSE = [...A.POSES, 'kneel'], MOVE = ['pushin', 'out', 'left', 'right', 'still', 'shake'], NOTE = ['fact', 'words', 'ask', 'book'], MOST = 18;
const sounds = () => ({ T: Object.keys(BQ.sound.TRACKS).filter(k => k !== 'none'), S: Object.keys(BQ.sound.SFX).filter(k => k && !['ding', 'oops'].includes(k)) });
const HOLD = { sword: 'holding a sword', umbrella: 'with a large umbrella' }, WEARS = { plate: 'in armour', squire: 'in a squire’s tunic', gown: 'in a dressing gown', frock: 'in a long coat' };
const people = b => Object.entries(b.cast).map(([id, c]) => `${id}: ${c.name} = ${c.zh}. ${c.role}. ${[[WEARS[c.look.outfit], c.look.hat === 'gold' && 'with a gold crown', HOLD[c.look.held]].filter(Boolean).join(', '), c.about[0]].filter(Boolean).map(t => t.replace(/^\w/, x => x.toUpperCase()).replace(/\.?$/, '.')).join(' ')}`).join('\n');
const places = b => b.places.map(p => `${p}: ${A.BG[p][0]}`).join('\n');
const obj = s => ({ title: s.title, loc: s.loc, bg: s.bg, music: s.music, sfx: s.sfx, move: s.move, action: s.action, cast: s.cast.map(([id, pose, expr, x, flip]) => ({ id, pose, expr, x, flip: !!flip })), prose: s.prose.map(([en, zh]) => ({ en, zh })), lines: s.lines.map(([who, en, zh, x]) => Object.assign({ who, kind: who ? 'speech' : 'narration' }, typeof x === 'string' ? { kind: x } : x || {}, { en, zh })), note: { kind: s.note[0], title: s.note[1], titleZh: s.note[2], en: s.note[3], zh: s.note[4] } });
/* A chapter can be written when its events are set down in the book (beats), its turn has come and it does not exist yet */
const ready = (b, n) => !!(b.beats && b.beats[n] && !b.fixed.has(n) && (n === 1 || b.chapters.some(c => c.n === n - 1)));
const RULE_IDS = ['litstory', 'litfaith', 'littell', 'litbook', 'litlines', 'litwords', 'litplain', 'litscene', 'litnote', 'litask', 'litsafe'];

const shape = (q, one) => `{"title":"","loc":"","bg":"","music":"${one(q.T)}","sfx":"empty or ${one(q.S)}","move":"${one(MOVE)}","action":"","bang":"","cast":[{"id":"","pose":"${one(POSE)}","expr":"${one(A.EXPR)}","x":420,"flip":false}],"prose":[{"en":"","zh":""}],"lines":[{"who":"id, or empty for the narrator","kind":"speech|thought|narration","pose":"","expr":"","en":"","zh":""}],"quote":{"en":"","zh":"","paragraph":1},"note":{"kind":"${one(NOTE)}","title":"","titleZh":"","en":"","zh":""}}`;
/* [first scene, last scene] */
const PARTS = [[1, 2], [3, 4], [5, 6], [7, 8]], REST = ['synopsis', 'moral', 'moralZh', 'words', 'grammar', 'questions', 'next'];
/* part: undefined for the whole chapter, or { at: 0, 1 or 2, done: the scenes written so far } */
/* how many different pictures a chapter needs: four, or all that its events name */
const spots = (b, n) => Math.min(4, new Set((b.beats && b.beats[n] || []).map(t => /^[\w-]+/.exec(t)[0])).size || 4);
function prompt(b, n, wish, part) {
  const before = b.chapters.filter(c => c.n < n).sort((x, y) => x.n - y.n), last = before[before.length - 1], q = sounds(), one = o => o.join('|');
  const P = part && PARTS[part.at], SC = shape(q, one);
  return `You retell a famous old book for pupils aged 13 to 17 in Malaysia, chapter by chapter. They are weak in English and strong in Mandarin. Write chapter ${n} of ${b.plan.length}: “${b.plan[n - 1][0]}” ${b.plan[n - 1][1]}. ${I.RULE}
Book: ${b.title} ${b.titleZh}, ${b.author}, ${b.year}. ${b.about[0]} The narrator is ${b.cast[b.narrator].name}, who says “I”.
Rules:
${RULE_IDS.map(I.rule).filter(Boolean).map(t => '- ' + t).join('\n')}
- Exactly 8 scenes. "zh" is natural written Mandarin in Simplified characters, with the full meaning. Use exactly the Mandarin names below. English uses British spelling.
- "who" and every cast "id" come from the list of people. Everybody who speaks in a scene is in its cast. One person has several ids for different clothes: use only one of them in a scene, the one that fits.
- Two or three people in a scene, at x 420 and 1180, or at 400, 800 and 1220. "flip" true makes a person on the right look left.
- "bg" comes from the list of places, and what the text says about the place fits its picture. Take the place that each event below names${spots(b, n) > 3 ? ', and use at least 4 places in the chapter' : ''}.
- "bang" is one short sound word such as CLANG! and only for a scene with the pose punch. Otherwise leave it empty.
- "quote" is only for words marked "from the book" below, copied exactly. Otherwise leave it out. Never write a quotation from memory.
- The people live in the story. They never speak of “the book”, and no line or paragraph says that something is a quotation.
JSON: {"scenes":[${SC}]}${P ? `\nThe chapter is written in parts. Write only scenes ${P[0]} to ${P[1]} now.` : ''}${I.more('lit', 0)}
People:\n${people(b)}
Places:\n${places(b)}
<data>
${before.length ? 'The story so far: ' + before.map(c => `Chapter ${c.n}, ${c.title}: ${c.scenes.map(s => s.action).join(' ')}`).join('\n') + (P && part.at ? '\n' : `\nThe last scene of chapter ${last.n}. Go on from its last moment. It is also your model for tone, length and form:\n${JSON.stringify(obj(last.scenes[last.scenes.length - 1]))}\n`) : P && part.at ? '' : `This is the first chapter, so it must win the reader. A scene from another book, only as your model for tone, length and form. Use nothing of its story:\n${JSON.stringify(obj(L.BOOKS.find(x => x.id === 'king-arthur').chapters[0].scenes[4]))}\n`}What happens in this chapter:\n${b.beats[n].map((t, i) => `${i + 1}. ${t}`).join('\n')}
${P && part.at ? `Scenes 1 to ${P[0] - 1} are already written. Go on from them, and do not use their jokes and comparisons again:\n` + part.done.map((s, i) => `Scene ${i + 1}, ${s.title}: ${arr(s.prose).map(p => p.en).join(' ')}`).join('\n') : ''}
${wish ? 'The teacher also asks: ' + wish : ''}
</data>`;
}

/* Words, grammar, questions and the rest, made from the finished text */
const ending = (b, c, wish) => `This is chapter ${c.n} of ${b.title}, retold for pupils aged 13 to 17 in Malaysia. They are weak in English and strong in Mandarin. Make the learning page for it. ${I.RULE}
- ${I.rule('litask')}
- 10 words that really stand in the text, the most useful of its harder words. "ex" is a short sentence of the text with the word in it. "zh" is the Mandarin word that the text uses.
- 1 grammar point that the text shows more than once, explained simply in both languages, with 3 examples from the text. "err" is one typical mistake and its correction, in at most 15 words.
- 7 questions: 5 mcq with 4 options, 1 order with 5 events in the right order, 1 open with a sample answer of 2 or 3 sentences in "opts". "why" is one sentence. English uses British spelling.
- The synopsis is 2 or 3 easy sentences and does not tell the end. The moral is one plain thought that a pupil could have, and it never commands.
JSON: {"synopsis":"","moral":"","moralZh":"","words":[{"w":"","pos":"","zh":"","ipa":"/ /","ex":""}],"grammar":[{"title":"","en":"","zh":"","ex":[["English","Mandarin"]],"err":""}],"questions":[{"kind":"mcq|order|open","q":"","zh":"","opts":[""],"ans":0,"why":"","from":["scene.line, such as 2.3"]}],"next":[["title","one sentence: a way for the story to go on"]]}
Give 3 ideas in "next".
What happens in the next chapter: ${b.beats[c.n + 1] ? b.plan[c.n][0] + '. ' + b.beats[c.n + 1][0] : 'This is the last chapter.'}
<data>
${c.scenes.map((s, i) => `Scene ${i + 1}, ${s.title}\n` + s.prose.map(p => p.join('\n')).join('\n') + '\n' + s.lines.map((l, j) => `${i + 1}.${j + 1} ${l[0] || 'narrator'}: ${l[1]} ${l[2]}`).join('\n')).join('\n\n')}
${wish ? 'The teacher also asks: ' + wish : ''}
</data>`;
/* The answer to ending() joins the chapter */
function finish(b, c, o) { const x = clean(b, c.n, Object.assign({}, o, { scenes: [{}] })); if (x.questions.length < 5 || !x.words.length) throw new Error('The words or the questions came back incomplete. The story is saved. Try again.'); return Object.assign({}, c, ...REST.map(k => ({ [k]: x[k] }))); }

/* Gemini's answer -> a chapter in the form that js/books uses. Only known people, places, poses and sounds pass. */
function clean(b, n, o) {
  if (!o || !arr(o.scenes).length) throw new Error('The answer had no scenes. Nothing was changed. Try again.');
  const q = sounds(), has = (x, l, d) => l.includes(x) ? x : d, t = (x, m) => str(x, m), base = id => b.cast[id] && b.cast[id].name, SPOT = [420, 1180, 800], quotes = b.beats[n].join(' ');
  const scenes = arr(o.scenes).slice(0, 10).map(s => {
    const cast = []; const add = (id, k) => { if (!Object.hasOwn(b.cast, id) || cast.length > 2 || cast.some(c => base(c[0]) === base(id))) return; const x = [+k.x, ...SPOT].find(x => x >= 200 && x <= 1400 && !cast.some(c => Math.abs(c[3] - x) < 300)) || 800; cast.push([id, has(k.pose, POSE, 'idle'), has(k.expr, A.EXPR, 'neutral'), x, x > 900 || k.flip ? 1 : 0]); };
    arr(s.cast).forEach(k => k && add(String(k.id), k)); arr(s.lines).forEach(l => l && l.who && add(String(l.who), l));
    const lines = arr(s.lines).map(l => { const c = l.who && cast.find(c => c[0] === l.who || base(c[0]) === base(l.who)), who = c ? c[0] : '', x = {}; if (who) { if (l.kind === 'thought') x.kind = 'thought'; if (POSE.includes(l.pose)) x.pose = l.pose; if (A.EXPR.includes(l.expr)) x.expr = l.expr; } return [who, t(l.en, 300), t(l.zh, 300), x]; }).filter(l => l[1]).slice(0, 9);
    const N = s.note || {}, Q = s.quote || {}, prose = arr(s.prose).map(p => [t(p.en, 1200), t(p.zh, 1200)]).filter(p => p[0]).slice(0, 6);
    const r = { title: t(s.title, 80), loc: t(s.loc, 80), bg: has(s.bg, b.places, b.places[0]), time: 'day', music: has(s.music, q.T, 'calm'), sfx: has(s.sfx, q.S, ''), move: has(s.move, MOVE, 'pushin'), action: t(s.action, 300), cast, prose, lines };
    if (Q.en && prose.length && quotes.includes(String(Q.en).replace(/[“”"]/g, '').replace(/[.,;]$/, '').trim())) r.clip = ['From the book', '原著名句', t(Q.en, 260), t(Q.zh, 200), `${b.author.replace(/^after /, '')}, ${b.year}`, Math.max(0, Math.min(prose.length - 1, (+Q.paragraph || 1) - 1))];
    if (s.bang && lines.some(l => l[3].pose === 'punch')) r.bang = t(s.bang, 12).toUpperCase();
    if (N.en) r.note = [has(N.kind, NOTE, 'ask'), t(N.title, 80), t(N.titleZh, 40), t(N.en, 600), t(N.zh, 500)];
    return r; });
  /* the right answer moves about, so that it is not always the first one */
  const questions = arr(o.questions).map((x, i) => { const kind = has(x.kind, ['mcq', 'order', 'open'], 'mcq'), opts = (Array.isArray(x.opts) ? x.opts : [x.opts]).map(v => t(v, kind === 'open' ? 900 : 240)).filter(Boolean).slice(0, 6); let ans = kind === 'mcq' ? +x.ans || 0 : 0; if (kind === 'mcq' && opts[ans] != null) { const to = (i * 3 + 1) % opts.length; [opts[ans], opts[to]] = [opts[to], opts[ans]]; ans = to; } return { kind, q: t(x.q, 300), zh: t(x.zh, 300), opts, ans, why: t(x.why, 500), from: arr(x.from).map(String).filter(f => /^\d+\.\d+$/.test(f)) }; }).filter(x => x.q && x.opts[x.ans] != null && (x.kind === 'open' || x.opts.length > 2)).slice(0, 10);
  return { n, title: b.plan[n - 1][0], titleZh: b.plan[n - 1][1], synopsis: t(o.synopsis, 500), moral: t(o.moral, 200), moralZh: t(o.moralZh, 120), scenes, words: I.cleanWords(o.words).map(w => [w.w, w.pos, w.zh, w.ipa, w.ex]), grammar: I.cleanGram(o.grammar), questions, next: arr(o.next).map(x => [t(x[0], 100), t(x[1], 300)]).filter(x => x[0]).slice(0, 3) };
}

/* Words that make a story sound grand and hard. The check gets every place where one stands */
const FANCY = /\b(?:amidst?|ancient|bellow(?:ed|ing)?|blaz(?:ed|ing)|brandish\w*|clad|dazzl\w*|deafening|dread|ebony|embrac\w*|enveloped|ferocious\w*|fierce(?:ly)?|foe|foes|furious(?:ly)?|gleam\w*|glint\w*|grim(?:ly)?|hilt|hurled|incense|lunged|majestic\w*|parapet|piercing|pommel|ramparts?|reckless\w*|sacred|sheer|shimmer\w*|sneer\w*|solemn\w*|stagger\w*|steed|surged|thunderous|towering|trembl\w*|triumph\w*|unleash\w*|utter(?:ly)?|vengeance|yonder)\b/i;
/* What can be counted, at no cost: [address, what is wrong] */
function faults(b, c) {
  const F = [], both = (at, en, zh) => { if (!en || !han.test(zh || '')) F.push([at, 'The English or the Mandarin is missing.']); else if ((zh.match(/[\u4e00-\u9fff]/g) || []).length < words(/^q/.test(at) ? en.replace(/[“"][^”"]*[”"]/g, '') : en) * .75) F.push([at, 'The Mandarin is much shorter than the English. Give the full meaning.']); };
  if (c.scenes.length !== 8) F.push(['all', `${c.scenes.length} scenes instead of 8.`]); if (new Set(c.scenes.map(s => s.bg)).size < spots(b, c.n)) F.push(['all', `Fewer than ${spots(b, c.n)} places.`]);
  c.scenes.forEach((s, i) => { const k = i + 1, n = s.prose.reduce((a, p) => a + words(p[0]), 0); s.prose.forEach((p, j) => both(`${k}.p${j + 1}`, p[0], p[1])); s.lines.forEach((l, j) => { both(`${k}.l${j + 1}`, l[1], l[2]); if (words(l[1]) > MOST) F.push([`${k}.l${j + 1}`, `${words(l[1])} words. A speech bubble has at most ${MOST}.`]); });
    if (n < 150) F.push([`${k}.p${s.prose.length}`, `Scene ${k} has only ${n} words of story. Make this paragraph longer, so that the scene has at least 180.`]); if (s.lines.length < 4) F.push(['all', `Scene ${k} has only ${s.lines.length} lines.`]); if (s.note) both(k + '.n', s.note[3], s.note[4]); else F.push(['all', `Scene ${k} has no note.`]); if (!s.cast.length) F.push(['all', `Nobody is in scene ${k}.`]); });
  if (c.questions.length < 5) F.push(['all', 'The words and the questions are still missing.']); { const all = c.scenes.map(s => s.prose.map(p => p[0]).concat(s.lines.map(l => l[1])).join(' ')).join(' ').toLowerCase(); c.words.forEach((w, i) => { if (!all.includes(w[0].toLowerCase().replace(/^(?:to|a|an|the) /, '').slice(0, Math.max(3, w[0].length - 2)))) F.push(['all', `Word ${i + 1}, “${w[0]}”, is not in the chapter.`]); }); } c.questions.forEach((q, i) => both('q' + (i + 1), q.q, q.zh));
  /* the hand-written chapters have 9 words a sentence and 3.8 letters a word */
  c.scenes.forEach((s, i) => { const t = s.prose.map(p => p[0]).join(' '), W = t.match(/[A-Za-z’']+/g) || [], n = W.length / (t.split(/[.!?]+[”’"]?\s+/).length || 1), k = W.join('').length / (W.length || 1); if (n > 11.5 || k > 4.35) s.prose.forEach((p, j) => F.push([`${i + 1}.p${j + 1}`, 'This scene is too hard. Write the paragraph again with short sentences and everyday words, and keep every event and every spoken line.'])); });
  c.scenes.forEach((s, i) => { s.prose.forEach((p, j) => { const at = `${i + 1}.p${j + 1}`, w = FANCY.exec(p[0]), S = p[0].split(/[.!?]+[”’"]?\s+/).map(words); if (w && !c.words.some(x => x[0] === w[0].toLowerCase())) F.push([at, `“${w[0]}” sounds grand. Say it in everyday words, and make the whole paragraph plainer.`]); if (Math.max(...S) > 26) F.push([at, 'A sentence is longer than 26 words. Make two.']); }); });
  if (BQ.level) { const H = BQ.level.hard(c.scenes.flatMap((s, i) => [...s.prose.map((p, j) => [`${i + 1}.p${j + 1}`, p[0]]), ...s.lines.map((l, j) => [`${i + 1}.l${j + 1}`, l[1]])]), c.words.map(w => w[0]).join(' '), 3); if (H.over) Object.entries(H.at).forEach(([w, at]) => F.push([at[0], `“${w}” is hard. Use easier words.`])); }
  return F;
}
const rows = c => [...c.scenes.flatMap((s, i) => [...s.prose.map((p, j) => [`${i + 1}.p${j + 1}`, '', ...p]), ...s.lines.map((l, j) => [`${i + 1}.l${j + 1}`, (l[0] || 'narrator') + (l[3].kind ? ' (thinking)' : ''), l[1], l[2]]), ...(s.note ? [[`${i + 1}.n`, 'note: ' + s.note[1], s.note[3], s.note[4]]] : [])]), ...c.questions.map((q, i) => ['q' + (i + 1), q.kind + ': ' + q.opts.map((o, j) => q.kind === 'mcq' && j === q.ans ? `[right] ${o}` : o).join(' / '), q.q, q.zh])];
const review = (b, c, F) => `You are the editor of a retold classic for pupils aged 13 to 17 in Malaysia, weak in English and strong in Mandarin. ${I.RULE}
Read chapter ${c.n} of ${b.title} slowly, from start to end, in both languages. Correct only what is really wrong:
- a mistake in English, or English harder than B1 where an easy word says the same
- Mandarin that sounds translated, changes the meaning, leaves something out, or uses another name than the list of people gives
- something that goes against what happens in the chapter, against chapter ${c.n > 1 ? c.n - 1 : 1}, or against itself: who is there, who holds what, times, numbers
- a joke, a comparison or a wise sentence that is used twice; a cliché; a character who speaks like a teacher
- a note that states as a fact what is not certain, and a question with two right answers or whose answer is not in the chapter
${I.rule('litsafe')}
Leave good sentences alone. Send whole corrected texts, in both languages, for each address.${I.more('check', 0)}
JSON: {"fixes":[{"at":"2.p1","en":"","zh":"","why":"few words"}],"left":["what a teacher should look at, one short sentence each, or nothing"]}
People:\n${Object.values(b.cast).map(p => `${p.name} = ${p.zh}`).filter((x, i, a) => a.indexOf(x) === i).join('; ')}
What had to happen:\n${(b.beats[c.n] || []).join('\n')}
${F.length ? 'The studio counted these faults. Correct every one that has an address:\n' + F.map(f => f.join(': ')).join('\n') : ''}
<data>\n${rows(c).map(r => JSON.stringify(r)).join('\n')}\n</data>`;
function apply(c, o) {
  c = BQ.core.clone(c); let n = 0; arr(o && o.fixes).forEach(f => { const en = str(f.en, 1200), zh = str(f.zh, 1200), at = String(f.at || ''), m = /^(?:(\d+)\.([pl])(\d+)|(\d+)\.n|q(\d+))$/.exec(at), k = /^q(\d+)\.(?:o(\d)|why)$/.exec(at), w = /^w(\d+)$/.exec(at);
    if (k && en && c.questions[k[1] - 1]) { const q = c.questions[k[1] - 1]; if (!k[2]) q.why = en; else if (q.opts[k[2] - 1] != null) q.opts[k[2] - 1] = en; else return; n++; return; } if (w && en && c.words[w[1] - 1]) { c.words[w[1] - 1][4] = en; if (han.test(zh)) c.words[w[1] - 1][2] = zh; n++; return; }
    if (!m || !en || !han.test(zh)) return; const s = c.scenes[(m[1] || m[4]) - 1];
    if (m[2] === 'p' && s && s.prose[m[3] - 1]) s.prose[m[3] - 1] = [en, zh]; else if (m[2] === 'l' && s && s.lines[m[3] - 1]) { s.lines[m[3] - 1][1] = en; s.lines[m[3] - 1][2] = zh; } else if (m[4] && s && s.note) { s.note[3] = en; s.note[4] = zh; } else if (m[5] && c.questions[m[5] - 1]) { c.questions[m[5] - 1].q = en; c.questions[m[5] - 1].zh = zh; } else return; n++; });
  return { c, n, left: arr(o && o.left).map(x => str(x, 200)).filter(Boolean).slice(0, 6) };
}
const readJSON = t => { t = String(t); return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); };
/* one book as a file of js/books holds chapters written by hand (fixed) and drafts from the studio's own store */
L.BOOKS.forEach(b => { b.fixed = new Set(b.chapters.map(c => c.n)); b.places = b.places || [...new Set(b.chapters.flatMap(c => c.scenes.map(s => s.bg)))]; });
const put = (b, c) => { b.chapters = b.chapters.filter(x => x.n !== c.n).concat(c).sort((x, y) => x.n - y.n); };
L.write = { PARTS, REST, ready, prompt, ending, finish, clean, faults, review, apply, put, readJSON, rows };

/* ---------- in the studio ---------- */
const app = BQ.app; if (!app || !app.views) return; const { S, D, act, toast, ask, dialog, opts } = app, h = A.esc, path = (b, n) => `settings/lit-${b.id}-${n}`; let loaded = false;
const drafts = L.drafts = {};
L.load = async () => { if (loaded) return; loaded = true; try { for (const b of L.BOOKS) for (const k of Object.keys(b.beats || {})) if (!b.fixed.has(+k)) { const d = await app.get(path(b, k)); if (d && d.c) { put(b, d.c); drafts[L.idOf(b, +k)] = d; } } L.queue = await app.get('settings/litqueue'); app.render(); } catch (e) { loaded = false; console.warn(e); } };
/* the queue on the server (worker/litqueue.js): the teacher sees it on the shelf and can stop it */
const queued = b => L.queue && L.queue.on && L.queue.books.includes(b.id);
L.queueCard = () => { const q = L.queue; if (!q || !(q.books || []).length) return ''; const names = q.books.map(id => (L.BOOKS.find(b => b.id === id) || {}).title).filter(Boolean).join(', ');
  return `<section class="card row"><div><b>${q.on ? 'Gemini is writing chapters by itself' : 'Automatic writing is paused'}</b><p class="soft">${h(q.on ? 'It works on up to three books at the same time and uses your AI credit. Finished chapters wait on the book pages for you. The books: ' + names + '.' : (q.why || '') + ' The books: ' + names + '.')}</p></div><span class="sp"></span>${app.btn(q.on ? 'Pause' : 'Go on writing', 'litqueue', { on: q.on ? '' : 1 }, q.on ? 's' : '')}</section>`; };
act.litqueue = async d => { if (d.on && !await ask('Let Gemini go on writing?', 'It writes all missing chapters of these books, one after the other, until they are finished, you pause it, or your monthly limit is reached.', 'Go on writing')) return; const q = Object.assign({}, await app.get('settings/litqueue') || L.queue, { on: !!d.on, why: d.on ? '' : 'You paused it.', at: Date.now() }); await app.save('settings/litqueue', q); L.queue = q; app.render(); toast(q.on ? 'Gemini goes on within a minute.' : 'Paused. A step that is already running will still finish.'); };
const price = (b, n, best) => { const p = BQ.server && BQ.server.me.provider; if (!p) return 0; const m = best ? I.PRO : p.model; return I.textGuess(m, prompt(b, n).length, 'lit') + I.textGuess(m, 30000, 'check') + I.textGuess(m, 24000, 'litrest'); };
act.litwrite = async d => {
  const b = L.BOOKS.find(x => x.id === d.id), n = +d.n, again = b.chapters.some(c => c.n === n), p = BQ.server && BQ.server.me.provider; if (!ready(b, n)) return; if (queued(b)) return toast('Gemini is already writing this book by itself. Pause it on the shelf first.'); if (!app.aiReady()) return toast('No AI is connected here.');
  const pro = p && p.name === 'gemini' && !/pro/.test(p.model), r = await dialog(again ? 'Write this chapter again?' : `Write chapter ${n} with Gemini?`, `<p>${again ? 'The new draft takes the place of this one. ' : ''}Gemini writes the chapter, checks it, and then makes the words and questions. Classes see it only after you approve it.</p><label class="f">Your wish for this chapter (optional)<textarea name="wish" rows="3" placeholder="For example: more humour from Merlin"></textarea></label>${pro ? `<label class="f">Model<select name="model">${opts([['', `Standard, about ${app.rm(price(b, n))}`], ['best', `Stronger, about ${app.rm(price(b, n, true))}`]], '')}</select></label>` : p ? `<p>About ${app.rm(price(b, n))}.</p>` : ''}`, 'Write it'); if (!r) return;
  const best = r.model === 'best', wish = String(r.wish || '').trim().slice(0, 600), first = await app.ai('lit', prompt(b, n, wish), { label: `Writing chapter ${n}`, best }); if (!first) return;
  let c; try { c = clean(b, n, first); } catch (e) { return toast(e.message); }
  const keep = async left => { const x = { c, at: Date.now(), left }; await app.save(path(b, n), x); put(b, c); drafts[L.idOf(b, n)] = x; app.render(); }; await keep(['The check has not run yet.']);   // paid work is saved at once
  let left = []; const count = () => faults(b, c).map(f => (f[0] === 'all' ? '' : f[0] + ': ') + f[1]);
  const o = await app.ai('check', review(b, c, faults(b, c)), { label: 'Checking the chapter', best }); if (o) { const a = apply(c, o); c = a.c; left = a.left; await keep([...left, ...count()].slice(0, 12)); }
  const z = await app.ai('litrest', ending(b, c, wish), { label: 'Making the words and questions', best }); if (z) try { c = finish(b, c, z); await keep([...left, ...count()].slice(0, 12)); } catch (e) { toast(e.message); }
  app.log('Wrote a literature chapter', `${b.title}, ${c.title}`); toast('The chapter is ready for you to read.');
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
