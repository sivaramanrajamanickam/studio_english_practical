/* What each unit is about, for the AI. Facts only, in our own words: never text from a textbook.
   Form 1 follows the 2027 textbook. Forms 2 and 3 follow the contents of their textbooks. Form 4 follows published lists of the modules of its textbook.
   Form 5 has Units 1 to 3 of its textbook. Units 4 to 12 use the weekly plan, which names their pages, grammar and writing. */
(function (g) {
const BQ = g.BQ = g.BQ || {};
const UNITS = { 1: {
  1: 'Theme: People and Culture. Skills: a club announcement, feelings and interests, a flyer and a diary entry, an email about school. Grammar: present simple, comparative adjectives. Words: adventure, confident, success, habit.',
  2: 'Theme: Science and Technology. Skills: a radio show and fact sheets on Malaysian inventors, describing an invention and its use. Grammar: present simple, past simple. Words: practical, inventor, invention, device.',
  3: 'Theme: Health and Environment. Skills: an audio journal, rainforest plants and animals, planning a trip, an essay on a gallery walk. Grammar: past simple. Words: environment, habitat, protect, wildlife, rare.',
  4: 'Theme: Consumerism and Financial Awareness. Skills: a money talk, needs and wants, planning a budget, a journal entry on a financial plan. Grammar: future simple. Words: needs, wants, budget, balanced, allowance.',
  5: 'Theme: People and Culture. Skills: advertisements for Malaysian festivals, customs and traditions, a letter describing a festival. Grammar: present continuous. Words: celebration, event, decoration, tradition, multicultural.',
  6: 'Theme: Science and Technology. Skills: a podcast on digital Malaysia, gadgets, suggestions with reasons, smart cities, a postcard on a digital detox. Grammar: modal verbs. Words: digital, gadget, smartphone, cashless, technology.',
  7: 'Theme: Health and Environment. Skills: a recount of an outdoor trip, planning a trip, a diary and an online review, an essay on a nature park. Grammar: past simple, past continuous. Words: hiking, trail, forest, waterfall, picnic.',
  8: 'Theme: Consumerism and Financial Awareness. Skills: a talk about the 3Rs, reusing and reducing, a short essay on recycling. Grammar: adverbs of manner and sequence. Words: reduce, reuse, recycle, waste, landfill.',
  9: 'Theme: People and Culture. Skills: bus terminal announcements, places and travel experiences, an essay on a place of interest. Grammar: prepositions of place, superlative adjectives, sequence connectors. Words: departure, arrival, passenger, delayed, pedestrian.',
  10: 'Theme: Science and Technology. Skills: a talk on online safety, a news article about AI, digital responsibility, a narrative on online safety. Grammar: imperatives, modal verbs. Words: chatting, source, cyberbullying, privacy, trusted.' },
2: {
  6: 'Subject: jobs, chores, pocket money, second-hand shopping. Skills: money-making tips, asking a favour, an informal letter. Grammar: be going to, will, future time expressions, would like to.',
  7: 'Subject: transport, movement, travel in the modern world. Skills: station announcements, asking for travel information. Grammar: present perfect, positive, negative and questions.',
  8: 'Subject: superstitions, luck, sport, health and first aid. Skills: a magazine article, a radio interview, talking about health. Grammar: present perfect with for and since, present perfect or past simple.',
  9: 'Subject: safety, feelings, cyberbullying, survival. Skills: an information leaflet, a helpline call, expressing feelings. Grammar: should, must, review of present, past and future.' },
3: {
  1: 'Subject: family relations, generations, ancestors. Skills: describing photos, an invitation email. Grammar: present simple or continuous, stative verbs, countable nouns, quantifiers.',
  2: 'Subject: food and ways of cooking. Skills: numbers and dates in listening, describing food, a restaurant review. Grammar: past simple or continuous, used to and would.',
  3: 'Subject: landscape, coral reefs, conservation. Skills: discussing the environment, an informal email. Grammar: present perfect simple or continuous, articles.',
  4: 'Subject: relationships, people and dogs, feelings. Skills: solving problems, giving advice, a story. Grammar: relative clauses, time clauses.',
  5: 'Subject: homes. Skills: extending a topic in conversation, an informal letter that accepts or declines. Grammar: future forms for plans and predictions.',
  6: 'Subject: sport. Skills: opinions, agreeing and disagreeing. Grammar: zero and first conditional.',
  7: 'Subject: extreme situations. Skills: describing photos, a story with suspense. Grammar: past perfect simple or continuous.',
  8: 'Subject: free time. Skills: making decisions, talking about options, a postcard. Grammar: modals and semi-modals.' },
4: {
  1: 'Theme: Science and Technology. Subject: phones, computers and social networks. Skills: feedback on phone habits, an informal email. Grammar: present simple or continuous, used to, be used to, comparatives, quantifiers.',
  2: 'Theme: People and Culture. Subject: professions, people we admire, accidents and brave acts. Skills: a story. Grammar: past simple or continuous, relative clauses.',
  3: 'Theme: Consumerism and Financial Awareness. Subject: online shopping, discount shops, retailers. Skills: a formal or informal letter, comparing offers. Grammar: present perfect simple or continuous, modal verbs.',
  4: 'Theme: People and Culture. Subject: teenage problems, education, popular culture, feelings. Skills: advice, a short argument. Grammar: future forms, zero, first and second conditional.',
  5: 'Theme: People and Culture. Subject: travel, transport, travel idioms. Skills: an account of a true event, an informal email. Grammar: past perfect simple and continuous, reported speech.',
  6: 'Theme: Health and Environment, with leisure. Subject: animals, town and country, places in Southeast Asia, television and film. Skills: an article on a place, a letter to an editor, a film review. Grammar: the passive, clauses of result, concession and purpose.' },
5: {
  1: 'Theme: People and Culture. Subject: kinds of families, household chores, personality, feelings. Skills: giving advice, an informal email. Grammar: present simple or continuous, stative verbs, relative clauses.',
  2: 'Subject: legends, ghost stories, strange places. Skills: comparing, a story. Grammar: past simple or continuous, used to and would, be used to and get used to.',
  3: 'Subject: how athletes earn money, sports venues, fitness. Skills: a radio sports report, comparing two photographs, an opinion essay. Grammar: present perfect simple or continuous, past simple or present perfect.' } };
/* l: a lesson of the weekly plan */
BQ.unitNote = l => { if (!l || !l.u) return ''; const f = +l.form, W = BQ.SCHEME && BQ.SCHEME[f] ? BQ.SCHEME[f].weeks.flatMap(w => w.l) : [], n = (/^Unit (\d+)/.exec(l.u) || [])[1], same = [...new Set(W.filter(x => n ? (/^Unit (\d+)/.exec(x.u) || [])[1] === n : x.u === l.u).filter(x => x.id !== l.id).map(x => x.t.replace(/ \(p\. [^)]*\)/g, '')))].slice(0, 14), t = UNITS[f] && UNITS[f][n];
  return `Unit: ${l.u}. Subtopic of this lesson, and the one thing it must teach: ${l.t}.${t ? `\nThe textbook unit covers: ${t} Stay inside this theme and level, but write everything new. Where the subtopic names other grammar, the subtopic wins.` : ''}${same.length ? `\nOther lessons of the unit, taught on other days, so only touch on them: ${same.join('; ').slice(0, 700)}.` : ''}`; };
BQ.UNITS = UNITS;
})(typeof globalThis !== 'undefined' ? globalThis : window);
