/* Bilingual English Quest Studio: is the English too hard for the form? Counted here, at no cost.
   A hard word has 10 or more letters, or 4 or more syllables, and is neither an everyday school word nor taught in the lesson. */
(function (g) {
'use strict';
const BQ = g.BQ = g.BQ || {};
/* How many different hard words a whole story may have, by form */
const MOST = { 1: 6, 2: 8, 3: 10, 4: 12, 5: 20 };
const EASY = new Set(`everything everybody everywhere something themselves yourselves understand understood interest interesting interested information
competition basketball volleyball headmaster headmistress classmate classroom television impossible difference different difficult restaurant supermarket birthday
especially immediately finally carefully excitement experience afterwards afternoon photograph newspaper sentence vocabulary conversation paragraph discussion
necessary usually actually definitely certainly activity animal anybody community dictionary education electricity environment examination favourite february january
family history mathematics possible responsible responsibility situation technology temperature traditional university vegetable celebrate celebration
invitation introduce introduction decoration operation original particular important importance government independence comfortable uncomfortable unfortunate absolutely
completely beautiful strawberry grandfather grandmother grandparent neighbour neighbourhood playground motorcycle screwdriver programme instruction direction
question apologise apology embarrass disappoint disappointment disappear friendship frighten frightened surprise surprising successful opportunity prepare preparation presentation
announcement application communicate communication cooperate secondary attention adventure literature laboratory library librarian secretary military cafeteria
whisper remember discover discovery teammate schoolmate schoolbag somebody another eventually unbelievable video audio radio area idea material
american malaysian malaysia emergency scientist yesterday tomorrow underneath underground throughout background flashlight torchlight
handwriting homework imagine imagination honestly obviously quickly generally probably possibly normally extremely mysterious dangerous curiosity
noticeboard whiteboard blackboard storyteller skateboard thunderstorm lightning breakfast toothbrush raincoat sportsman gentleman strength straight
ordinary territory photography electrical electronic delivery memory battery every separately memorise organise recognise january
collection connection protection suggestion explanation description expression impression performance difficulty personality competitor supporter
continue continued complete completed organisation ingredient helicopter crocodile caterpillar umbrella goalkeeper footballer politely terrify terrified terrifying`.split(/\s+/));
/* The forms of a word that a pupil sees as the same word */
const roots = w => { const R = [w]; [[/ies$/, 'y'], [/ied$/, 'y'], [/ier$/, 'y'], [/ily$/, 'y'], [/es$/, ''], [/s$/, ''], [/ed$/, ''], [/ed$/, 'e'], [/ing$/, ''], [/ing$/, 'e'], [/ly$/, ''], [/ally$/, ''], [/(.)\1(?:ed|ing)$/, '$1']].forEach(([a, b]) => { if (a.test(w)) R.push(w.replace(a, b)); }); return R; };
const syllables = w => (w.replace(/ely$/, 'ly').replace(/(?:[^laeiouy]es|[^td]ed|[^laeiouy]e)$/, x => x[0]).replace(/^y/, '').match(/[aeiouy]{1,2}/g) || []).length + (/[^tscg]i[ao]/.test(w) ? 1 : 0);
const isHard = w => { const x = w.toLowerCase().replace(/’/g, "'").replace(/'(?:s|re|ve|ll|d|m|t)?$/, ''); return (x.length > 9 || syllables(x) > 3) && !roots(x).some(r => EASY.has(r)); };
const LIST = t => String(t || '').match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) || [];
/* rows: [[id, English]]. known: English that the lesson teaches. Words with a capital letter are taken as names. */
function hard(rows, known, form) {
  const ok = new Set(LIST(known).flatMap(w => roots(w.toLowerCase()))), at = {};
  rows.forEach(([id, t]) => LIST(t).forEach(w => { if (/^[A-Z]/.test(w) || !isHard(w)) return; const x = w.toLowerCase(); if (roots(x).some(r => ok.has(r))) return; (at[x] = at[x] || new Set()).add(id); }));
  const n = Object.keys(at).length; return { over: n > MOST[form], far: n > MOST[form] * 2.5, words: Object.keys(at), at: Object.fromEntries(Object.entries(at).map(([w, s]) => [w, [...s]])) };
}
BQ.level = { hard, isHard, MOST };
})(typeof globalThis !== 'undefined' ? globalThis : window);
