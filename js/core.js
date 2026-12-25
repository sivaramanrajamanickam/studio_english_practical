/* Core: the asset graph. No screen code here, so tests can run it in Node.
   Every asset is a node: {id,type,t,st,v,at,by,d,deps:[{id,p,h}]}
   A dep records the hash of the PART of the upstream asset it was made from,
   so an asset is outdated only when that part changed. p:null is a link that never goes stale. */
(function (g) {
const BQ = g.BQ = g.BQ || {};
const clone = o => JSON.parse(JSON.stringify(o));
function hash(x) { // content hash (FNV-1a, two lanes)
  const s = typeof x === 'string' ? x : JSON.stringify(x);
  let a = 2166136261, b = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
let seq = 0;
const uid = p => p + '-' + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);

const TYPES = {
  brief: 'Project brief', std: 'Curriculum mapping', ref: 'Reference', story: 'Story outline', char: 'Character',
  scene: 'Scene', art: 'Illustration', line: 'English dialogue', tr: 'Mandarin translation', ven: 'English voice', vzh: 'Mandarin voice',
  sub: 'Subtitle', word: 'Vocabulary', gram: 'Grammar point', q: 'Question', panel: 'Comic panels', mus: 'Music and sound', clip: 'Animated scene', plan: 'Lesson plan', note: 'Teacher notes', guide: 'Writing guide'
};
// parts of a node that others may be built from
const PART = {
  line: { text: d => [d.en, d.who, d.kind], look: d => [d.expr || '', d.pose || ''] },
  tr: { text: d => [d.zh] },
  scene: { setting: d => [d.bg, d.time, d.cast, d.fx || ''], story: d => [d.title, d.action] },
  art: { pic: d => [d.bg, d.time, d.cast, d.props, d.img || '', d.fx || ''] },
  char: { look: d => d.look, voice: d => d.voice },
  ven: { time: d => [d.sec, d.src, d.clip || ''] }, vzh: { time: d => [d.sec, d.src, d.clip || ''] },
  sub: { text: d => [d.en, d.zh], time: d => [d.sec] },
  mus: { all: d => d }, story: { all: d => [d.title, d.synopsis] }, ref: { all: d => [d.id] }, std: { all: d => d.codes }
};
const hasWord = (text, w) => { const s = String(w).toLowerCase().replace(/[^a-z' -]/g, '').trim(); if (!s) return false;
  const stem = s.split(' ')[0].replace(/(e|y)$/, ''); return new RegExp('\\b' + stem.replace(/[-']/g, '.?') + '[a-z]*', 'i').test(text) || BQ.IRR && (BQ.IRR[s] || []).some(f => new RegExp('\\b' + f + '\\b', 'i').test(text)); };
BQ.IRR = { win: ['won'], lose: ['lost'], buy: ['bought'], break: ['broke', 'broken'], meet: ['met'], put: ['put'], spill: ['spilt'], fall: ['fell'], fly: ['flew', 'flown'], drive: ['drove'], spend: ['spent'], sell: ['sold'], lend: ['lent'], steal: ['stole', 'stolen'], find: ['found'], keep: ['kept'], hold: ['held'], swap: ['swapped'], drop: ['dropped'] };
function partHash(n, p) {
  if (p == null) return '';
  if (p.startsWith('has:')) return hash(String(hasWord(n.d.en || '', p.slice(4))));
  const f = (PART[n.type] || {})[p]; return hash(f ? f(n.d) : n.d);
}

/* ---- the graph of one project ---- */
class Graph {
  constructor(nodes, shared) { this.n = nodes || {}; this.shared = shared || (() => null); }
  get(id) { return this.n[id] || this.shared(id); }
  all(type) { return Object.values(this.n).filter(x => !type || x.type === type).sort((a, b) => (a.o || 0) - (b.o || 0) || (a.id < b.id ? -1 : 1)); }
  one(type) { return this.all(type)[0]; }
  dep(id, p) { const n = this.get(id); return { id, p: p == null ? null : p, h: n && p != null ? partHash(n, p) : '' }; }
  put(node) {
    const n = Object.assign({ v: 1, st: 'draft', by: 'teacher', at: Date.now(), deps: [] }, node);
    n.id = n.id || uid(n.type); this.n[n.id] = n; return n;
  }
  // change an asset; returns the previous version for the history
  edit(id, d, opt) {
    const n = this.n[id], o = opt || {}; if (!n) throw new Error('No such asset: ' + id);
    const next = Object.assign({}, n.d, d);
    if (JSON.stringify(next) === JSON.stringify(n.d) && !o.deps && !o.touch) return null;
    const old = { v: n.v, d: clone(n.d), st: n.st, at: n.at, by: n.by, deps: clone(n.deps) };
    n.d = next; n.v++; n.at = Date.now(); n.by = o.by || 'teacher'; n.st = o.st || (n.st === 'approved' ? 'review' : n.by === 'ai' ? 'suggested' : 'draft');
    if (o.deps) n.deps = o.deps; else if (o.touch) this.rebase(id);
    return old;
  }
  rebase(id) { const n = this.n[id]; n.deps = n.deps.filter(x => this.get(x.id)).map(x => this.dep(x.id, x.p)); }
  users(id) { return Object.values(this.n).filter(x => x.deps.some(d => d.id === id)); }
  // why is this asset outdated? [] means it is up to date
  reasons(id) {
    const n = this.n[id]; if (!n) return [];
    return n.deps.filter(d => d.p != null).map(d => {
      const u = this.get(d.id);
      if (!u) return { id: d.id, p: d.p, gone: 1, why: 'Its source was deleted' };
      return partHash(u, d.p) === d.h ? null : { id: d.id, p: d.p, why: (u.type === 'char' ? 'The character ' + (u.d.name || '') : 'The ' + TYPES[u.type].toLowerCase()) + ' changed' + (d.p.startsWith('has:') ? ' and "' + d.p.slice(4) + '" is no longer in it' : '') };
    }).filter(Boolean);
  }
  outdated(id) { return this.reasons(id).length > 0; }
  // waiting: up to date itself, but built from something that is outdated
  waiting(id, seen) {
    seen = seen || {}; if (seen[id]) return false; seen[id] = 1; const n = this.n[id]; if (!n) return false;
    return n.deps.some(d => d.p != null && this.n[d.id] && (this.outdated(d.id) || this.waiting(d.id, seen)));
  }
  stale() { return Object.values(this.n).filter(n => this.outdated(n.id)); }
  downstream(id) { const out = {}, go = i => this.users(i).forEach(u => { if (!out[u.id] && u.deps.some(d => d.id === i && d.p != null)) { out[u.id] = u; go(u.id); } }); go(id); return Object.values(out); }
  remove(id) { const n = this.n[id]; delete this.n[id]; return n; }
  status(id) { const n = this.n[id]; return !n ? 'none' : this.outdated(id) ? 'outdated' : n.st; }
}

/* ---- shapes the assets take ---- */
const enSec = t => Math.max(1.2, Math.round((String(t).trim().split(/\s+/).length / 2.3 + 0.6) * 10) / 10);
const zhSec = t => Math.max(1.2, Math.round((String(t).replace(/[^\u4e00-\u9fff]/g, '').length / 3.8 + 0.6) * 10) / 10);
const lineIds = (G, sid) => G.all('line').filter(l => l.d.scene === sid);
const trOf = (G, lid) => G.all('tr').find(t => t.d.line === lid);
const byLine = (G, type, lid) => G.all(type).find(t => t.d.line === lid);
const byScene = (G, type, sid) => G.all(type).find(t => t.d.scene === sid);

/* How a line is said. The writer (or the AI) may set a face and a pose on a line. If not, the words decide, so old lessons come alive too. */
const CALM = new Set(['', 'idle', 'walk', 'think', 'wave', 'point', 'hips', 'shrug', 'hold']);
const FEEL = [[/\b(sorry|apologi[sz]e|my (mistake|fault)|forgive)\b/, 'sad', 'sorry'], [/\b(ha ha|haha|funny|joke)\b/, 'laugh', ''], [/\b(we won|we did it|hooray|champions?!|well done|awesome|amazing|fantastic|yes!)/, 'laugh', 'cheer'], [/\b(stop|wrong|liar|how dare|never|leave (him|her|me|us)|not (true|fair))\b.*!/, 'angry', 'point'], [/\b(oh no|gone|vanished|disappeared|help|ouch|impossible)\b/, 'surprised', ''], [/\b(afraid|scared|worried|nervous|trouble|miss (him|her|them|home))\b/, 'worried', ''], [/^(hello|hi|good morning|welcome|goodbye|bye|see you)\b/, 'happy', 'wave'], [/^(look|there|over there|this way|follow me)\b/, '', 'point'], [/\b(thank|thanks|great|good idea|glad|happy|friend)\b/, 'happy', '']];
function feel(l, base) { base = base || {}; const t = String(l.en || '').toLowerCase(), B = base.expr || 'neutral', still = ['neutral', 'happy', 'think'].includes(B); let e = '', p = ''; const f = FEEL.find(x => x[0].test(t)); if (l.kind === 'thought') { e = f && f[1] || (still ? 'think' : ''); p = 'think'; } else if (f) { e = f[1]; p = f[2]; } else if (/\?\s*$/.test(t)) { e = still ? 'think' : ''; p = /^(why|how|what|who|where)\b/.test(t) ? 'shrug' : ''; } else if (/!\s*$/.test(t) && B === 'neutral') e = 'happy';
  return { expr: l.expr || e || B, pose: l.pose || (p && CALM.has(base.pose || '') ? p : base.pose || 'idle') }; }
const DOWN = new Set(['sad', 'worried', 'angry']), REACT = { angry: 'worried', surprised: 'surprised', laugh: 'happy', sad: 'worried', worried: 'think', happy: 'happy' }, HITS = { punch: 'POW!', kick: 'WHAM!', block: 'CLANG!', power: 'WHOOSH!', fall: 'THUD!' }, MOVES = Object.assign({ walk: 'TAP TAP!', cheer: 'HOORAY!' }, HITS);
/* Comic panels. short: up to two bubbles in a panel. auto: an opening view, one speaker at a time, faces that react, and action beats. long: a reaction after almost every line. */
function frames(G, sid, cut) {
  const out = [], bub = l => { const t = trOf(G, l.id); return { line: l.id, who: l.d.who, kind: l.d.kind, en: l.d.en, zh: t ? t.d.zh : '' }; }, L = lineIds(G, sid);
  if (cut === 'short') { let cur = null, sp = 0; for (const l of L) { const cap = l.d.kind === 'narration'; if (!cur || (!cap && sp >= 2) || (cap && cur.b.length)) { cur = { b: [] }; out.push(cur); sp = 0; } cur.b.push(bub(l)); if (!cap) sp++; } return out.length ? out : [{ b: [] }]; }
  const s = G.get(sid), cast = (s && s.d.cast) || [], base = id => cast.find(c => c.id === id), len = l => l.d.en.trim().split(/\s+/).length, hit = {}; let acts = 0, faces = 0; const maxFace = cut === 'long' ? 6 : 2;
  const one = (f, ...ls) => { ls.forEach(l => { if (!l.d.who || !base(l.d.who)) return; const x = feel(l.d, base(l.d.who)); (f.ex = f.ex || {})[l.d.who] = x.expr; (f.po = f.po || {})[l.d.who] = x.pose; }); f.b = ls.map(bub); out.push(f); return f; };
  let i = 0; if (L[0] && L[0].d.kind === 'narration') { one({ k: 'wide' }, L[0]); i = 1; } else out.push({ k: 'wide', cap: (s && (s.d.loc || s.d.title)) || '', b: [] });
  for (; i < L.length; i++) { const l = L[i], n = L[i + 1], c = base(l.d.who);
    if (l.d.kind === 'narration') { one({ k: 'wide' }, l); continue; }
    const mv = cut === 'long' && c && MOVES[l.d.pose] ? l.d.pose : c && HITS[c.pose] && !hit[c.id] ? c.pose : '';
    if (mv && !hit[c.id + mv] && acts < (cut === 'long' ? 3 : 2)) { hit[c.id] = hit[c.id + mv] = 1; acts++; out.push(Object.assign({ k: 'act', who: c.id, sfx: MOVES[mv], b: [] }, mv === c.pose ? {} : { po: { [c.id]: mv } })); }
    if (cut !== 'long' && n && l.d.kind === 'speech' && n.d.kind === 'speech' && c && base(n.d.who) && l.d.who !== n.d.who && len(l) <= 6 && len(n) <= 6) { one({ k: 'two' }, l, n); i++; continue; }
    const f = one({ k: c && len(l) <= 14 && (l.d.kind === 'thought' || /!/.test(l.d.en) || out.length % 2) ? 'close' : 'solo' }, l), mood = c ? f.ex[l.d.who] : '', o = cast.find(x => x.id !== l.d.who && (!n || x.id !== n.d.who)) || cast.find(x => x.id !== l.d.who);
    if (o && c && l.d.kind === 'speech' && faces < maxFace && !HITS[o.pose] && (cut === 'long' ? n : /!/.test(l.d.en) && REACT[mood])) { faces++; out.push({ k: 'react', who: o.id, b: [], ex: { [o.id]: DOWN.has(o.expr) ? o.expr : REACT[mood] || 'think' } }); } }
  return out;
}
/* Comic rows: wide views take a whole row, the others go two by two. Three rows make a page. */
function comicPages(F) { const rows = []; let r = null; F.forEach((f, i) => { const w = f.f ? f.f : f; if (w.k === 'wide') { r = null; rows.push([i]); } else if (r && r.length < 2) r.push(i); else { r = [i]; rows.push(r); } }); const out = []; for (let i = 0; i < rows.length; i += 3) out.push(rows.slice(i, i + 3)); return out; }
function cues(G, sid) { let t = .6; return lineIds(G, sid).map(l => { const s = byLine(G, 'sub', l.id), sec = s ? s.d.sec : enSec(l.d.en); const c = { line: l.id, sub: s ? s.id : null, at: Math.round(t * 10) / 10, sec }; t += sec + .5; return c; }); }

/* Build or rebuild the assets that need no AI. Returns the new {d,deps} for a node. */
const MAKE = {
  art(G, n) { const s = G.get(n.d.scene); return { d: { bg: s.d.bg, time: s.d.time, fx: s.d.fx || '', cast: clone(s.d.cast) }, deps: [G.dep(s.id, 'setting'), ...s.d.cast.map(c => G.dep('ch:' + c.id, 'look'))] }; },
  ven(G, n) { const l = G.get(n.d.line); return { d: { text: l.d.en, who: l.d.who, sec: enSec(l.d.en), src: 'device', clip: '' }, deps: [G.dep(l.id, 'text'), ...(G.get('ch:' + l.d.who) ? [G.dep('ch:' + l.d.who, 'voice')] : [])] }; },
  vzh(G, n) { const l = G.get(n.d.line), t = trOf(G, l.id); return { d: { text: t.d.zh, who: l.d.who, sec: zhSec(t.d.zh), src: 'device', clip: '' }, deps: [G.dep(t.id, 'text'), ...(G.get('ch:' + l.d.who) ? [G.dep('ch:' + l.d.who, 'voice')] : [])] }; },
  sub(G, n) { const l = G.get(n.d.line), t = trOf(G, l.id), v = byLine(G, 'ven', l.id); return { d: { en: l.d.en, zh: t ? t.d.zh : '', sec: v ? v.d.sec : enSec(l.d.en) }, deps: [G.dep(l.id, 'text'), ...(t ? [G.dep(t.id, 'text')] : []), ...(v ? [G.dep(v.id, 'time')] : [])] }; },
  panel(G, n) { const sid = n.d.scene, a = byScene(G, 'art', sid), f = frames(G, sid, n.d.cut), key = x => x.b.length ? x.b[0].line : (x.k || '') + (x.who || ''), old = Object.fromEntries((n.d.frames || []).map(x => [key(x), x]));
    f.forEach(x => { const o = old[key(x)]; if (o) { if (o.zoom) x.zoom = o.zoom; if (o.sfx) x.sfx = o.sfx; } });
    return { d: { frames: f }, deps: [...(a ? [G.dep(a.id, 'pic')] : []), ...lineIds(G, sid).flatMap(l => { const t = trOf(G, l.id); return [G.dep(l.id, 'text'), G.dep(l.id, 'look'), ...(t ? [G.dep(t.id, 'text')] : [])]; })] }; },
  clip(G, n) { const sid = n.d.scene, a = byScene(G, 'art', sid), m = byScene(G, 'mus', sid), c = cues(G, sid), last = c[c.length - 1];
    return { d: { cues: c, dur: last ? Math.round((last.at + last.sec + 1) * 10) / 10 : 4 }, deps: [...(a ? [G.dep(a.id, 'pic')] : []), ...c.filter(x => x.sub).map(x => G.dep(x.sub, 'time')), ...(m ? [G.dep(m.id, null)] : [])] }; }
};
const AUTO = Object.keys(MAKE);
const AINEED = ['tr', 'q', 'word', 'gram'];
const ORDER = ['art', 'ven', 'vzh', 'sub', 'panel', 'clip'];
function refresh(G, id, log) {
  const n = G.n[id]; if (!n || !MAKE[n.type]) return false;
  if ((n.type === 'vzh') && !trOf(G, n.d.line)) return false;
  const m = MAKE[n.type](G, n), old = G.edit(id, m.d, { by: 'studio', st: n.st === 'approved' ? 'review' : n.st, deps: m.deps });
  if (old && log) log(id, old); return true;
}
/* Which assets would a change touch? kind: auto (instant, free), ai (needs Claude), hand (teacher) */
function impact(G) {
  return G.stale().map(n => ({ id: n.id, type: n.type, why: G.reasons(n.id).map(r => r.why), kind: (n.type === 'ven' || n.type === 'vzh') && n.d.src !== 'device' ? 'hand' : AUTO.includes(n.type) ? 'auto' : AINEED.includes(n.type) ? 'ai' : 'hand' }))
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}
function sync(G, log, ids) { // refresh chosen instant assets in dependency order; repeats because one can feed another
  let done = []; const ok = typeof ids === 'function' ? ids : n => !ids || ids.includes(n.id) || done.length;
  for (let r = 0; r < 4; r++) { const s = impact(G).filter(x => x.kind === 'auto' && ok(G.n[x.id])); if (!s.length) break; s.forEach(x => { if (G.outdated(x.id) && refresh(G, x.id, log) && !done.includes(x.id)) done.push(x.id); }); }
  return done;
}
/* Create every derived asset that is missing. The animation video is made only when the teacher asks for it: want ['clip']. */
function complete(G, want, by) {
  const made = [], add = (type, d, o) => { const n = G.put({ type, d, o, by: 'studio', st: 'draft' }); const m = MAKE[type](G, n); Object.assign(n.d, m.d); n.deps = m.deps; made.push(n.id); return n; };
  const film = G.all('clip').length > 0, W = t => want ? want.includes(t) : t !== 'clip' || film;
  for (const s of G.all('scene')) {
    if (W('art') && !byScene(G, 'art', s.id)) add('art', { scene: s.id, props: s.d.props || [] }, s.o);
    if (W('mus') && !byScene(G, 'mus', s.id)) { const n = G.put({ type: 'mus', o: s.o, by: 'studio', d: { scene: s.id, track: s.d.music || 'calm', vol: .35, sfx: s.d.sfx || '' }, deps: [G.dep(s.id, null)] }); made.push(n.id); }
    for (const l of lineIds(G, s.id)) {
      if (W('ven') && !byLine(G, 'ven', l.id)) add('ven', { line: l.id }, l.o);
      if (W('vzh') && trOf(G, l.id) && !byLine(G, 'vzh', l.id)) add('vzh', { line: l.id }, l.o);
      if (W('sub') && trOf(G, l.id) && !byLine(G, 'sub', l.id)) add('sub', { line: l.id }, l.o);
    }
    if (W('panel') && !byScene(G, 'panel', s.id)) add('panel', { scene: s.id }, s.o);
    if (W('clip') && !byScene(G, 'clip', s.id)) add('clip', { scene: s.id, move: s.d.move || 'pushin', trans: 'fade' }, s.o);
  }
  return made;
}

/* Turn a script (from Claude, or a sample) into assets. */
function fromScript(G, sc, opt) {
  const o = opt || {}, by = o.by || 'ai', st = by === 'ai' ? 'suggested' : 'draft', src = o.sources || [];
  const story = G.put({ type: 'story', by, st, d: { title: sc.title, titleZh: sc.titleZh || '', synopsis: sc.synopsis || '', moral: sc.moral || '', moralZh: sc.moralZh || '', source: sc.source || '', next: sc.next || [], chapter: sc.chapter || 1 }, deps: src.map(i => G.dep(i, null)) });
  const map = [];
  (sc.scenes || []).forEach((s, i) => {
    const cast = (s.cast || []).map((c, k) => Array.isArray(c) ? { id: c[0], pose: c[1] || 'idle', expr: c[2] || 'happy', x: c[3] != null ? c[3] : 400 + k * 400, flip: !!c[4] } : c).filter(c => G.get('ch:' + c.id));
    const n = G.put({ type: 'scene', o: i, by, st, d: { title: s.title || 'Scene ' + (i + 1), loc: s.loc || '', bg: s.bg || 'classroom', time: s.time || 'day', action: s.action || '', music: s.music || 'calm', sfx: s.sfx || '', move: s.move || 'pushin', props: s.props || [], fx: s.fx || '', cast, aim: s.aim || '', prose: (s.prose || []).map(p => Array.isArray(p) ? { en: p[0], zh: p[1] || '' } : p) }, deps: [G.dep(story.id, null)] });
    const ids = [];
    (s.lines || []).forEach((l, k) => {
      const a = Array.isArray(l) ? { who: l[0], en: l[1], zh: l[2], kind: l[3] } : l;
      const who = a.kind === 'narration' || !G.get('ch:' + a.who) ? '' : a.who, kind = !who ? 'narration' : a.kind || 'speech';
      const ln = G.put({ type: 'line', o: i * 100 + k, by, st, d: Object.assign({ scene: n.id, who, kind, en: a.en }, who && a.expr ? { expr: a.expr } : {}, who && a.pose ? { pose: a.pose } : {}), deps: [G.dep(n.id, null)] }); ids.push(ln.id);
      if (a.zh) G.put({ type: 'tr', o: ln.o, by, st, d: { line: ln.id, zh: a.zh, note: '' }, deps: [G.dep(ln.id, 'text')] });
    });
    map.push(ids);
  });
  const pick = r => { const m = /^(\d+)\.(\d+)$/.exec(String(r)); return m && map[m[1] - 1] ? map[m[1] - 1][m[2] - 1] : null; };
  addWords(G, sc.words, by); addGram(G, sc.grammar, by); addQs(G, sc.questions, pick, by); if (sc.guide) G.put({ type: 'guide', by, st, d: sc.guide });
  if (sc.std) { const e = G.one('std'), d = { codes: sc.std, goals: sc.goals || [] }; e ? G.edit(e.id, d, { by, st }) : G.put({ type: 'std', by, st, d }); }
  if (sc.plan) G.put({ type: 'plan', by, st, d: { steps: sc.plan }, deps: [G.dep(story.id, null)] });
  if (sc.notes) G.put({ type: 'note', by, st, d: { text: sc.notes } });
  return story;
}
function addWords(G, ws, by) { (ws || []).forEach((w, i) => { const a = Array.isArray(w) ? { w: w[0], pos: w[1], zh: w[2], ipa: w[3], ex: w[4] } : w; const l = G.all('line').find(x => hasWord(x.d.en, a.w));
  G.put({ type: 'word', o: G.all('word').length, by, st: by === 'ai' ? 'suggested' : 'draft', d: { w: a.w, pos: a.pos || '', zh: a.zh || '', ipa: a.ipa || '', ex: a.ex || '', tip: a.tip || '' }, deps: l ? [G.dep(l.id, 'has:' + a.w)] : [] }); }); }
function addGram(G, gs, by) { (gs || []).forEach(a => G.put({ type: 'gram', by, st: by === 'ai' ? 'suggested' : 'draft', d: { title: a.title, en: a.en || '', zh: a.zh || '', ex: a.ex || [], err: a.err || '' } })); }
function addQs(G, qs, pick, by) { (qs || []).forEach(a => { const ev = (a.from || []).map(pick).filter(Boolean);
  G.put({ type: 'q', o: G.all('q').length, by, st: by === 'ai' ? 'suggested' : 'draft', d: { kind: a.kind || 'mcq', q: a.q, zh: a.zh || '', opts: a.opts || [], ans: a.ans == null ? 0 : a.ans, why: a.why || '', std: a.std || '', skill: a.skill || 'Reading', level: a.level || 'core' }, deps: ev.map(i => G.dep(i, 'text')) }); }); }

/* ---- the 22 production stages ---- */
const STAGES = [
  ['brief', 'Project brief', 'plan'], ['std', 'Curriculum mapping', 'plan'], ['goals', 'Learning objectives', 'plan'], ['ref', 'Reference materials', 'plan'],
  ['story', 'Story outline', 'story'], ['cast', 'Character selection', 'story'], ['scene', 'Storyboard', 'board'], ['art', 'Scene illustrations', 'board'],
  ['line', 'English dialogue', 'words'], ['tr', 'Mandarin translation', 'words'], ['vocab', 'Vocabulary and grammar', 'words'], ['voice', 'Audio and voices', 'sound'],
  ['q', 'Comprehension activities', 'quiz'], ['panel', 'Static comic', 'comic'], ['clip', 'Animation video', 'anim'], ['mus', 'Music and sound effects', 'sound'], ['sub', 'Subtitles', 'anim'],
  ['full', 'Paid video clip', 'anim'], ['plan', 'Classroom presentation', 'plan'], ['assess', 'Assessment', 'quiz'], ['note', 'Teacher notes', 'plan'], ['publish', 'Export and publishing', 'publish']];
const RANK = ['failed', 'outdated', 'none', 'suggested', 'review', 'draft', 'approved', 'published'];
function stageStatus(G, key, meta) {
  const L = { goals: 'std', vocab: 'word', voice: 'ven', assess: 'q' }, lines = G.all('line').length, sc = G.all('scene').length;
  if (key === 'full' || key === 'clip' && !G.all('clip').length) return 'later'; // both are the teacher's choice
  if (key === 'publish') return meta && meta.pub ? (meta.pub.hash === contentHash(G) ? 'published' : 'outdated') : 'none';
  if (key === 'cast') { const n = new Set(G.all('scene').flatMap(s => s.d.cast.map(c => c.id))).size; return n ? stageStatus(G, 'scene', meta) : 'none'; }
  if (key === 'goals') { const s = G.one('std'); return s && (s.d.goals || []).length ? s.st : 'none'; }
  const ns = G.all(L[key] || key); if (!ns.length) return 'none';
  if (key === 'tr' && ns.length < lines || key === 'voice' && ns.length < lines || key === 'sub' && ns.length < lines || ['art', 'panel', 'clip', 'mus'].includes(key) && ns.length < sc) return 'review';
  return ns.map(n => G.status(n.id)).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0];
}
const contentHash = G => hash(Object.values(G.n).filter(n => n.type !== 'note').map(n => [n.id, n.v]).sort((a, b) => a[0] < b[0] ? -1 : 1));

/* ---- what to do next ---- */
function nextSteps(G, meta) {
  const c = t => G.all(t).length, L = c('line'), S = c('scene'), out = [], add = (id, text, why, tab, act) => out.push({ id, text, why, tab, act });
  if (!S) { add('script', 'Create the story', 'Start from an idea, a textbook unit or an uploaded reference.', 'story', 'script'); return out; }
  const st = impact(G); if (st.length) add('stale', st.length === 1 ? 'Update 1 outdated item' : 'Update ' + st.length + ' outdated items', 'Something they were made from has changed.', 'publish', 'stale');
  const std = G.one('std'); if (!std || !std.d.codes.length) add('std', 'Choose learning standards', 'No official standard is linked to this lesson yet.', 'plan', 'tab');
  if (L > c('tr')) add('tr', 'Translate ' + (L - c('tr')) + ' lines into Mandarin', 'These English lines have no Mandarin yet.', 'words', 'translate');
  const nb = G.all('scene').filter(s => !(s.d.prose || []).length).length; if (nb) add('book', nb === S ? 'Write the story book' : 'Write the missing story book pages', 'Pupils on the first three levels read the lesson as a real story.', 'story', 'book');
  if (!c('word') || !c('gram')) add('lang', 'Add vocabulary and grammar', 'Pupils need the key words and one grammar point.', 'words', 'language');
  if (c('q') < 4) add('q', 'Create comprehension questions', c('q') ? 'Only ' + c('q') + ' so far. Four or more fills the challenge slot.' : 'There are none yet.', 'quiz', 'questions');
  const miss = []; if (c('art') < S) miss.push('pictures'); if (c('ven') < L) miss.push('voices'); if (c('panel') < S) miss.push('comic'); if (c('clip') && c('clip') < S) miss.push('animation');
  if (miss.length) add('media', 'Make the ' + miss.join(', ').replace(/, ([^,]*)$/, ' and $1'), 'These are drawn from your storyboard at once, at no AI cost.', 'comic', 'media');
  if (!G.one('plan')) add('plan', 'Add the 30-minute lesson plan', 'It uses the standard six-part structure.', 'plan', 'plan');
  const sug = Object.values(G.n).filter(n => ['suggested', 'review', 'draft'].includes(n.st)).length;
  if (!out.length && sug) add('approve', 'Review and approve ' + sug + ' items', 'Nothing reaches pupils until you approve it.', 'publish', 'tab');
  if (!out.length && stageStatus(G, 'publish', meta) !== 'published') add('pub', 'Publish the lesson', 'Everything is approved and up to date.', 'publish', 'tab');
  return out;
}
const PLAN = [[4, 'Story recap', 'Pupils say in one sentence what happened before, or predict from the cover picture.', 'Speaking'], [6, 'Comic or animated scene', 'Play the animated comic with bilingual subtitles, then once more in English only.', 'Listening'], [6, 'Listening and dialogue', 'Replay single lines. Pairs read the parts aloud from their seats.', 'Speaking'], [6, 'English challenge', 'Teach the key words and grammar point, then play the quiz in teams.', 'Reading'], [5, 'Character connection', 'Discuss what the character should do. Pupils write two sentences.', 'Writing'], [3, 'Assessment and recap', 'Three exit questions. Pupils show A, B, C or D with their fingers.', 'Reading']].map(a => ({ min: a[0], title: a[1], text: a[2], skill: a[3] }));

/* ---- quality check ---- */
const VERBS = /^(identify|describe|explain|list|match|order|sequence|retell|write|say|tell|use|ask|answer|compare|summari[sz]e|justify|infer|evaluate|analy[sz]e|predict|give|complete|choose|name|discuss|argue|report|state|recall|respond|express|create|read aloud|role-play|interpret|support|present)\b/i;
function quality(G, meta, refs) {
  const R = [], F = BQ.CUR[meta.form], add = (area, lvl, msg, fix, tab, id) => R.push({ area, lvl, msg, fix: fix || '', tab: tab || '', id: id || '' });
  const std = G.one('std'), codes = std ? std.d.codes : [], goals = std ? std.d.goals || [] : [], lines = G.all('line'), S = G.all('scene'), Q = G.all('q'), W = G.all('word');
  // curriculum
  if (!codes.length) add('Curriculum', 'fail', 'No learning standard is linked.', 'Choose at least one in Plan.', 'plan');
  const bad = codes.filter(c => !F.std.some(s => s.c === c && !s.none)); if (bad.length) add('Curriculum', 'fail', 'Not a Form ' + meta.form + ' standard: ' + bad.join(', '), 'Remove it, or choose the matching code from the official list.', 'plan');
  else if (codes.length) add('Curriculum', 'pass', codes.length + ' standards match the official Form ' + meta.form + ' document.');
  if (!goals.length) add('Curriculum', 'fail', 'There are no learning objectives.', 'Write one to three in Plan.', 'plan');
  else { const v = goals.filter(x => !VERBS.test(x.trim())); v.length ? add('Curriculum', 'warn', 'Hard to measure: "' + v[0] + '"', 'Start with an action pupils can show, such as describe, explain or list.', 'plan') : add('Curriculum', 'pass', 'Every objective starts with something pupils can show.'); }
  const sk = new Set(codes.map(c => (F.std.find(s => s.c === c) || {}).k).filter(Boolean)); if (codes.length && sk.size < 2) add('Lesson design', 'warn', 'Only one skill is covered: ' + [...sk][0], 'Add a standard from a second skill.', 'plan'); else if (sk.size) add('Lesson design', 'pass', 'Skills covered: ' + [...sk].join(', ') + '.');
  // English
  const long = lines.filter(l => l.d.en.split(/[.!?…]+/).some(s => s.trim().split(/\s+/).length > F.max));
  long.length ? long.slice(0, 5).forEach(l => add('English', 'warn', 'Long sentence for Form ' + meta.form + ': "' + l.d.en.slice(0, 70) + (l.d.en.length > 70 ? '…' : '') + '"', 'Split it. This studio suggests up to ' + F.max + ' words a sentence.', 'words', l.id)) : lines.length && add('English', 'pass', 'Sentence length suits Form ' + meta.form + '.');
  const punct = lines.filter(l => !/[.!?…"'”’]$/.test(l.d.en.trim())); punct.slice(0, 4).forEach(l => add('English', 'warn', 'No end punctuation: "' + l.d.en.slice(0, 50) + '"', 'Add a full stop, question mark or exclamation mark.', 'words', l.id));
  const all = lines.map(l => l.d.en).join(' '), off = W.filter(w => !hasWord(all, w.d.w)); if (off.length) add('English', 'warn', 'Not used in the story: ' + off.map(w => w.d.w).join(', '), 'Use the word in a line, or remove it.', 'words', off[0].id); else if (W.length) add('English', 'pass', 'Every vocabulary word appears in the story.');
  const PG = S.flatMap(s => (s.d.prose || []).map(p => [s, p])), noP = S.filter(s => !(s.d.prose || []).length); if (noP.length) add('Story book', 'review', noP.length === S.length ? 'There is no story book text. The first levels will show the dialogue only.' : noP.length + ' scenes have no story book text.', 'Press Write the story book in Story.', 'story'); else if (S.length) { const hard = PG.filter(([, p]) => p.en.split(/[.!?…]+/).some(x => x.trim().split(/\s+/).length > F.max + 6)), noz = PG.filter(([, p]) => !/[\u4e00-\u9fff]/.test(p.zh || '')); if (noz.length) add('Story book', 'fail', noz.length + ' paragraphs have no Mandarin.', 'Add it in Story.', 'story'); if (hard.length) add('Story book', 'warn', hard.length + ' paragraphs have a very long sentence for Form ' + meta.form + '.', 'Split it in Story.', 'story'); if (!noz.length && !hard.length) add('Story book', 'pass', PG.reduce((a, [, p]) => a + p.en.split(/\s+/).length, 0) + ' English words, with Mandarin for every paragraph.'); }
  if (!W.length) add('English', 'review', 'There is no vocabulary list.', 'Add key words in Words.', 'words');
  if (meta.lang && meta.lang.hash === langHash(G)) { meta.lang.issues.length ? meta.lang.issues.forEach(i => add('English and Mandarin', i.lvl === 'fail' ? 'review' : 'warn', i.msg, i.fix, 'words', i.id)) : add('English and Mandarin', 'pass', 'The AI read every line for grammar, natural dialogue and translation and found nothing to fix.'); }
  else add('English and Mandarin', 'review', 'Grammar, natural dialogue and translation meaning have not been read since the last change.', 'Press Check the language, or read every line yourself.', 'words');
  // Mandarin
  const no = lines.filter(l => !trOf(G, l.id)); if (no.length) add('Mandarin', 'fail', no.length + ' lines have no Mandarin.', 'Translate them in Words.', 'words', no[0].id);
  const notZh = G.all('tr').filter(t => !/[\u4e00-\u9fff]/.test(t.d.zh)); if (notZh.length) add('Mandarin', 'fail', notZh.length + ' translations contain no Chinese characters.', 'Correct them in Words.', 'words', notZh[0].d.line);
  const diff = G.all('sub').filter(s => { const l = G.get(s.d.line), t = l && trOf(G, l.id); return l && (s.d.en !== l.d.en || t && s.d.zh !== t.d.zh); }); if (diff.length) add('Mandarin', 'fail', diff.length + ' subtitles differ from the dialogue.', 'Update outdated items.', 'publish'); else if (lines.length && !no.length) add('Mandarin', 'pass', 'Every line has Mandarin, and subtitles match the dialogue.');
  // questions
  if (Q.length < 3) add('Questions', Q.length ? 'warn' : 'fail', Q.length ? 'Only ' + Q.length + ' questions.' : 'There are no questions.', 'Add some in Quiz.', 'quiz');
  let qb = 0; Q.forEach(q => { const d = q.d; if (d.kind === 'mcq' && (d.opts.length < 2 || !d.opts[d.ans])) { qb++; add('Questions', 'fail', 'No valid answer: "' + d.q.slice(0, 60) + '"', 'Pick the right option.', 'quiz', q.id); } else if (!d.why && d.kind !== 'open') { qb++; add('Questions', 'warn', 'No explanation: "' + d.q.slice(0, 60) + '"', 'Say why the answer is right.', 'quiz', q.id); }
    if (['mcq', 'tf'].includes(d.kind) && !q.deps.length && d.skill === 'Reading') { qb++; add('Questions', 'review', 'Not linked to a story line: "' + d.q.slice(0, 60) + '"', 'Check that pupils can answer it from the story.', 'quiz', q.id); }
    if (d.std && !F.std.some(s => s.c === d.std && !s.none)) { qb++; add('Curriculum', 'fail', 'A question uses ' + d.std + ', which is not a Form ' + meta.form + ' standard.', 'Choose another standard.', 'quiz', q.id); } });
  if (Q.length >= 3 && !qb) add('Questions', 'pass', Q.length + ' questions have valid answers, explanations and a source.');
  // media
  const stale = impact(G); stale.length ? add('Media', 'fail', stale.length + ' items are outdated.', 'Update them below.', 'publish') : S.length && add('Media', 'pass', 'Nothing is outdated.');
  const m = [['art', S.length, 'illustrations'], ['ven', lines.length, 'English voices'], ['panel', S.length, 'comic scenes'], ['clip', G.all('clip').length && S.length, 'animated scenes'], ['sub', lines.length, 'subtitles']].filter(a => G.all(a[0]).length < a[1]); m.forEach(a => add('Media', 'fail', (a[1] - G.all(a[0]).length) + ' ' + a[2] + ' are missing.', 'Press Make the missing media.', 'publish')); if (!m.length && S.length) add('Media', 'pass', 'Pictures, voices, comic and subtitles are all present.' + (G.all('clip').length ? ' So is the animation video.' : ' You have not asked for an animation video, so level 6 shows the animated comic.'));
  const crowd = G.all('sub').filter(s => s.d.en.length > 120); if (crowd.length) add('Media', 'warn', crowd.length + ' subtitles are long for a smartboard.', 'Split the line in two.', 'words', crowd[0].d.line);
  // lesson
  const P = G.one('plan'), tot = P ? P.d.steps.reduce((a, s) => a + (+s.min || 0), 0) : 0; !P ? add('Lesson design', 'fail', 'There is no lesson plan.', 'Add it in Plan.', 'plan') : Math.abs(tot - 30) > 5 ? add('Lesson design', 'warn', 'The plan takes ' + tot + ' minutes.', 'Aim for about 30.', 'plan') : add('Lesson design', 'pass', 'The plan takes ' + tot + ' minutes.');
  const film = G.all('clip').reduce((a, c) => a + c.d.dur, 0); if (film > 360) add('Lesson design', 'warn', 'The animation runs ' + Math.round(film / 60) + ' minutes.', 'The plan allows about 6.', 'anim');
  // compliance
  (refs || []).forEach(r => { if (r.rights === 'restricted') add('Compliance', 'fail', 'A linked reference is marked restricted: ' + r.name, 'Remove it, or change its rights in the Library.', 'plan'); else if (!r.rights || r.rights === 'unknown') add('Compliance', 'review', 'Rights are not confirmed for: ' + r.name, 'Set who owns it in the Library.', 'plan'); });
  if (!meta.ok) add('Compliance', 'review', 'You have not confirmed that the lesson is age-appropriate and names no real pupils.', 'Tick the confirmation below.', 'publish'); else add('Compliance', 'pass', 'You confirmed that the lesson is age-appropriate and names no real pupils.');
  const un = Object.values(G.n).filter(n => n.st !== 'approved'); if (un.length) add('Approval', 'review', un.length + ' items are not approved.', 'Review them, then approve.', 'publish'); else add('Approval', 'pass', 'You approved every item.');
  return R;
}
const langHash = G => { const P = G.all('scene').flatMap(s => s.d.prose || []); return hash(G.all('line').map(l => [l.d.en, (trOf(G, l.id) || { d: {} }).d.zh]).concat(P.map(p => [p.en, p.zh]))); };

/* ---- what pupils receive: a clean copy, with no notes, prompts, history or settings ---- */
function pack(G, meta, chars) {
  const cast = {}; const S = G.all('scene').map(s => { const a = byScene(G, 'art', s.id), c = byScene(G, 'clip', s.id), m = byScene(G, 'mus', s.id), p = byScene(G, 'panel', s.id); const A = a ? a.d : s.d; A.cast.forEach(x => { const k = chars['ch:' + x.id]; if (k) cast[x.id] = { name: k.d.name, zh: k.d.zh, look: k.d.look, voice: k.d.voice }; });
    const at = id => A.cast.find(c => c.id === id);
    return { title: s.d.title, prose: (s.d.prose || []).filter(p => p.en).map(p => Object.assign({ en: p.en, zh: p.zh || '' }, p.cen ? { cen: p.cen } : {}, p.czh ? { czh: p.czh } : {})), action: s.d.move === 'shake', art: { bg: A.bg, time: A.time, cast: A.cast, props: A.props || [], fx: A.fx || '', img: A.img || '' }, move: c ? c.d.move : 'pushin', trans: c ? c.d.trans : 'fade', music: m ? m.d.track : 'calm', vol: m ? m.d.vol : .35, sfx: m ? m.d.sfx : '',
      frames: p ? p.d.frames.map(f => Object.assign({ zoom: f.zoom || 0, sfx: f.sfx || '' }, f.k ? { k: f.k, who: f.who || '', cap: f.cap || '', ex: f.ex || {}, po: f.po || {} } : {}, { b: f.b.map(b => ({ who: b.who, kind: b.kind, en: b.en, zh: b.zh })) })) : [],
      lines: lineIds(G, s.id).map(l => { const u = byLine(G, 'sub', l.id), e = byLine(G, 'ven', l.id), z = byLine(G, 'vzh', l.id); if (l.d.who && !cast[l.d.who]) { const k = chars['ch:' + l.d.who]; if (k) cast[l.d.who] = { name: k.d.name, zh: k.d.zh, look: k.d.look, voice: k.d.voice }; }
        const F = at(l.d.who) ? feel(l.d, at(l.d.who)) : {};
        return { who: l.d.who, kind: l.d.kind, expr: F.expr || '', pose: F.pose || '', en: u ? u.d.en : l.d.en, zh: u ? u.d.zh : '', sec: u ? u.d.sec : enSec(l.d.en), cen: e && e.d.src !== 'device' ? e.d.clip : '', czh: z && z.d.src !== 'device' ? z.d.clip : '' }; }) }; });
  const st = G.one('story'); return { v: 1, title: st ? st.d.title : meta.title, titleZh: st ? st.d.titleZh : '', form: meta.form, week: meta.week, battle: !!(meta.battle), film: G.all('clip').length > 0, script: meta.script || 'hans', cast, scenes: S,
    words: G.all('word').map(w => clone(w.d)), grammar: G.all('gram').map(w => clone(w.d)), ...(G.one('guide') ? { guide: clone(G.one('guide').d) } : {}), ...(st && st.d.moral ? { moral: [st.d.moral, st.d.moralZh || ''] } : {}), qs: G.all('q').map(q => ({ kind: q.d.kind, q: q.d.q, zh: q.d.zh, opts: q.d.opts, ans: q.d.ans, why: q.d.why })) };
}
/* the saved sounds a class needs at a level */
const clipIds = (pk, lv) => [...new Set(pk.scenes.flatMap(s => [...(lv >= 3 ? s.lines.flatMap(l => [l.cen, l.czh]) : []), ...(lv === 3 ? (s.prose || []).flatMap(p => [p.cen, p.czh]) : []), ...(lv >= 3 && /^g_/.test(s.music || '') ? [s.music] : [])]).filter(Boolean))];
function subtitles(pk, lang, fmt) {
  let t = 0, i = 1, out = fmt === 'vtt' ? 'WEBVTT\n\n' : ''; const z = (n, k) => String(n).padStart(k || 2, '0'), f = s => { const ms = Math.round(s * 1000); return z(Math.floor(ms / 36e5)) + ':' + z(Math.floor(ms / 6e4) % 60) + ':' + z(Math.floor(ms / 1000) % 60) + (fmt === 'vtt' ? '.' : ',') + z(ms % 1000, 3); };
  t += TITLE; pk.scenes.forEach(s => { t += .6; s.lines.forEach(l => { const x = lang === 'en' ? l.en : lang === 'zh' ? l.zh : l.en + '\n' + l.zh; out += (fmt === 'vtt' ? '' : i + '\n') + f(t) + ' --> ' + f(t + l.sec) + '\n' + x + '\n\n'; i++; t += l.sec + .5; }); t += .5; }); return out;
}
const TITLE = 3;
/* The reward ladder: one lesson, six ways to show it. A class climbs with discipline points and can drop back. */
const LEVELS = [
  { n: 1, name: 'Story book', zh: '故事书', need: 0, text: 'The whole story in rich sentences, in both languages, with the dialogue to act out.' },
  { n: 2, name: 'Picture story book', zh: '图画故事书', need: 20, text: 'The same story book, with pictures on every page.' },
  { n: 3, name: 'Audio story', zh: '有声故事', need: 45, text: 'The story is read aloud, and every line can be heard.' },
  { n: 4, name: 'Comic', zh: '漫画', need: 75, text: 'Full comic pages with close-ups, reactions and speech bubbles.' },
  { n: 5, name: 'Animated comic', zh: '动态漫画', need: 110, text: 'Panels move, bubbles appear in time and characters speak.' },
  { n: 6, name: 'Animation video', zh: '动画片', need: 150, text: 'The full film with camera moves, fights and music.' }];
const levelFor = (pts, needs) => { let l = 1; LEVELS.forEach((x, i) => { if (pts >= (needs && needs[i] != null ? needs[i] : x.need)) l = x.n; }); return l; };
function award(cls, pts, why, needs) { // returns {cls, from, to}; points never go below zero
  const from = levelFor(cls.points || 0, needs), p = Math.max(0, (cls.points || 0) + pts), to = levelFor(p, needs);
  return { from, to, cls: Object.assign({}, cls, { points: p, level: to, log: [{ at: Date.now(), pts, why: why || '', p, from, to }].concat(cls.log || []).slice(0, 200) }) };
}
const stepLevel = (cls, dir, needs) => { const cur = levelFor(cls.points || 0, needs), t = Math.max(1, Math.min(6, cur + dir)), N = i => needs && needs[i] != null ? needs[i] : LEVELS[i].need; return N(t - 1) - (cls.points || 0); };
/* Approved work is grey for a class until two things are true: the teacher has chosen its week, and the class has the points for it.
   A lesson and its slides share one place in the weekly plan, which has three lessons a week. A Literature book is grey, Chapter 1 included, until the teacher chooses it (cls.book). Its chapters then open one after another with the points earned since that day (cls.base), so a new book always starts at Chapter 1.
   per: points for each next one (0: points do not matter). cls.week: the week the teacher chose. cls.from: points are counted from this week on. cls.open: opened early by the teacher. */
const PER = 5, lockKey = x => x.lesson || x.id, placeOf = x => { const m = /^L\d(\d{3})$/.exec(lockKey(x) || ''); return m ? +m[1] : 0; }, weekOf = x => x.lit ? 0 : placeOf(x) ? Math.ceil(placeOf(x) / 3) : +x.week || 0;
const needOf = (cls, x, per) => { const p = per == null ? PER : per, n = placeOf(x); return x.lit ? (+x.lit.n > 1 && p ? ((cls.base || {})[x.lit.book] || 0) + (+x.lit.n - 1) * p : 0) : n ? Math.max(0, n - 1 - ((cls.from || 1) - 1) * 3) * p : 0; };
/* a film is in the list only when the teacher allowed it for this class */
const lockOf = (cls, x, per) => x.kind === 'movie' || (cls.open || []).includes(lockKey(x)) ? '' : x.lit && x.lit.book !== cls.book ? 'book' : weekOf(x) > (cls.week || 1) ? 'week' : (cls.points || 0) < needOf(cls, x, per) ? 'points' : '', isOpen = (cls, x, per) => !lockOf(cls, x, per);
BQ.core = { PER, lockKey, weekOf, needOf, lockOf, isOpen, clone, hash, uid, TYPES, partHash, hasWord, Graph, MAKE, AUTO, enSec, zhSec, frames, feel, comicPages, cues, refresh, impact, sync, complete, fromScript, addWords, addGram, addQs, STAGES, stageStatus, contentHash, nextSteps, PLAN, quality, langHash, clipIds, pack, subtitles, TITLE, LEVELS, levelFor, award, stepLevel, lineIds, trOf, byLine, byScene };
})(typeof globalThis !== 'undefined' ? globalThis : window);
