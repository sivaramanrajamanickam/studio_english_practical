/* Bilingual English Quest Studio: the guide for Gemini.
   All rules that go with Gemini's work live here, so that they last. The studio's own rules are in ai.js (RULES).
   The teacher's changes are saved in settings/guide: { text: {id: changed text}, off: [id], own: [{id, t, use, form, on}] }.
   A prompt asks for a rule by id, and only the prompt that needs it carries it. */
(function (g) {
'use strict';
const BQ = g.BQ, app = BQ.app, I = BQ.ai, PATH = 'settings/guide';
const NEW = () => ({ text: {}, off: [], own: [] }); let G = NEW();
const fixed = id => /^level\d$/.test(id);                       // a form always needs a level
const std = id => (I.RULES.find(r => r[0] === id) || [])[3] || '';
const get = id => !fixed(id) && G.off.includes(id) ? '' : G.text[id] || std(id);
const USES = [['all', 'All work'], ['story', 'Stories and comics'], ['slides', 'Slides'], ['lit', 'Literature'], ['check', 'Checking and repair'], ['film', 'Films']];
const learnt = () => BQ.auto ? BQ.auto.learnt() : [];
const own = (kind, form) => G.own.filter(r => r.on && (r.use === 'all' || r.use === kind) && (!r.form || r.form === +form)).map(r => r.t);
/* What goes to the end of a prompt: first what Gemini learnt, then the teacher's own rules, which win */
function extra(kind, form) {
  const L = kind === 'check' || kind === 'lit' || kind === 'film' ? [] : learnt().filter(t => { const m = /^For Form (\d):/.exec(t); return !m || +m[1] === +form; }), T = own(kind, form);
  return (L.length ? '\nAvoid mistakes from earlier lessons: ' + L.join(' ') : '') + (T.length ? `\nThe teacher’s own rules. Where they differ from a rule above, they win, but the official standards and the JSON form stay as they are:\n- ${T.join('\n- ')}${kind === 'check' ? '\nReport and correct what breaks them.' : ''}` : '');
}
const load = async () => { G = Object.assign(NEW(), await app.get(PATH) || {}); return G; };
/* Read again before each change, so that a change made on another device is not lost */
const change = async f => { await load(); f(G); await app.save(PATH, G); app.render(); };
BQ.guide = { get, extra, own, load, set: x => { G = Object.assign(NEW(), x || {}); } };
if (!app || !app.views || !app.btn) return;

const { views: V, act, chg, btn, opts, toast } = app, h = BQ.art.esc;
const GROUPS = ['Stories', 'Words and level', 'English and Mandarin', 'Comics', 'Writing guides', 'DSKP', 'Slides', 'Literature', 'Films'];
const box = r => { const [id, , title] = r, on = !G.off.includes(id), edited = !!G.text[id]; return `<div class="stack"><div class="row">${fixed(id) ? `<b>${h(title)}</b>` : `<label class="ck"><input type="checkbox" id="gon-${id}" data-c="guideon" data-id="${id}" ${on ? 'checked' : ''}> <b>${h(title)}</b></label>`}${edited ? '<span class="tag">Changed by you</span>' : ''}<span class="sp"></span>${edited ? btn('Put back the first text', 'guideback', { id }, 'link s') : ''}</div><textarea id="gt-${id}" aria-label="${h(title)}" rows="${Math.min(7, 2 + Math.floor(get(id).length / 130))}" data-c="guidetext" data-id="${id}" ${on || fixed(id) ? '' : 'disabled'}>${h(G.text[id] || std(id))}</textarea></div>`; };
const mine = r => `<div class="stack"><div class="row"><label class="ck"><input type="checkbox" id="oon-${r.id}" data-c="ownon" data-id="${r.id}" ${r.on ? 'checked' : ''}> On</label><small>${h((USES.find(u => u[0] === r.use) || USES[0])[1])}, ${r.form ? 'Form ' + r.form : 'all forms'}</small><span class="sp"></span>${btn('Remove', 'owndel', { id: r.id }, 'link s bad')}</div><textarea id="ot-${r.id}" aria-label="Your rule" rows="2" data-c="owntext" data-id="${r.id}">${h(r.t)}</textarea></div>`;
/* the same rules of one group, shown on the page where they are used */
BQ.guide.panel = (group, use) => `${G.own.filter(r => r.use === use).map(mine).join('')}<div class="stack"><label class="f">Add your own rule<textarea id="onew" rows="2" placeholder="For example: Every film ends with a kind or funny line."></textarea></label><input type="hidden" id="ouse" value="${use}"><input type="hidden" id="oform" value="0"><div class="row">${btn('Add the rule', 'ownadd', {}, 'go')}</div></div>${I.RULES.filter(r => r[1] === group).map(box).join('')}`;
V.guide = () => {
  const L = learnt();
  return `<h1>Guide for Gemini</h1><p class="soft">These rules go with Gemini’s work, and it follows them without Claude. A change counts from the next lesson. The backup holds them too.</p>
  <section class="card stack"><h2>Your own rules</h2><p class="soft">Your rules win over all the others here. Short, clear rules work best.</p>
  ${G.own.map(mine).join('')}
  <div class="stack"><label class="f">New rule<textarea id="onew" rows="2" placeholder="For example: In every Form 2 story, one pupil thanks a teacher."></textarea></label><div class="row"><label class="f">Used for<select id="ouse">${opts(USES, 'all')}</select></label><label class="f">Form<select id="oform">${opts([[0, 'All forms'], ...[1, 2, 3, 4, 5].map(f => [f, 'Form ' + f])], 0)}</select></label>${btn('Add the rule', 'ownadd', {}, 'go')}</div></div></section>
  ${L.length ? `<section class="card stack"><h2>What Gemini has learnt</h2><p class="soft">The check wrote these after finding faults. The newest ten are sent with every story and slide deck. Keep a good one, and it stays for good as your own rule.</p>${L.map((t, i) => `<div class="row"><span style="flex:1 1 260px">${h(t)}</span>${btn('Keep', 'guidekeep', { i }, 's')}${btn('Remove', 'autoforget', { i }, 's')}</div>`).join('')}</section>` : ''}
  ${GROUPS.map(n => `<section class="card stack"><h2>${n}</h2>${I.RULES.filter(r => r[1] === n).map(box).join('')}</section>`).join('')}
  <section class="card stack"><h2>Always on</h2><p>These cannot be switched off: the official DSKP wording of the lesson’s standards, the textbook notes for its unit, the length for each form, the names and looks of your characters, school safety (no blood, weapons, romance, real people or shaming), and the rule that approved work is never changed. The studio also counts hard words, scenes, places and action by itself, at no cost.</p></section>`;
};
chg.guidetext = (v, d) => change(G => { const t = v.trim().slice(0, 2500); if (t && t !== std(d.id)) G.text[d.id] = t; else delete G.text[d.id]; });
chg.guideon = (v, d) => change(G => { G.off = G.off.filter(x => x !== d.id); if (!v) G.off.push(d.id); });
act.guideback = d => change(G => { delete G.text[d.id]; });
const add = (t, use, form) => change(G => { G.own = [...G.own, { id: 'r' + Date.now().toString(36), t: t.slice(0, 600), use, form, on: true }].slice(0, 40); });
act.ownadd = async () => { const $ = s => document.querySelector(s), t = $('#onew').value.trim(); if (t.length < 5) return toast('Write the rule first.'); await add(t, $('#ouse').value, +$('#oform').value); toast('Added. It counts from the next request.'); };
chg.owntext = (v, d) => change(G => { const r = G.own.find(r => r.id === d.id); if (r && v.trim()) r.t = v.trim().slice(0, 600); });
chg.ownon = (v, d) => change(G => { const r = G.own.find(r => r.id === d.id); if (r) r.on = !!v; });
act.owndel = d => change(G => { G.own = G.own.filter(r => r.id !== d.id); });
act.guidekeep = async d => { const t = learnt()[+d.i]; if (!t) return; const m = /^For Form (\d):\s*/.exec(t); await add(m ? t.slice(m[0].length) : t, 'all', m ? +m[1] : 0); await act.autoforget(d); toast('Kept as your own rule.'); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
