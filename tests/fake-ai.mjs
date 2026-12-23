/* A stand-in for the Gemini API, for tests only. It costs nothing and always gives the same answers. */
import http from 'node:http'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url); need('../js/decks/form-2.js'); const deck = globalThis.BQ.DECKS.L2007;
export const seen = [];
const line = (who, en, zh, kind) => ({ who, kind: kind || 'speech', en, zh });
function script(n, form) {
  const ids = ['wei', 'q1', 'q2'], use = seen.ids || ids;
  return { title: 'The Missing Library Card', titleZh: '不见了的图书证', synopsis: 'A library card is missing. Two friends must tell the truth.', moral: 'Honesty makes a friendship stronger.', std: ['1.1.1', '9.9.9'], goals: ['Identify the main idea of a story.', 'Explain why a character tells the truth.'],
    scenes: Array.from({ length: n }, (_, i) => ({ title: ['In the library', 'A strange clue', 'The church garden', 'The truth', 'A new start', 'Together'][i % 6], loc: 'School', bg: ['library', 'classroom', 'church', 'nowhere'][i % 4], time: 'day', music: 'calm', sfx: '', move: 'pushin', fx: '', action: 'They talk.', cast: [{ id: use[0], pose: 'point', expr: 'happy', x: 420 }, { id: use[1], pose: 'think', expr: 'sad', x: 1180, flip: true }], props: [{ k: 'book', x: 800, y: 830 }],
      lines: [line(use[0], `I cannot find my card in place ${i + 1}.`, `我在第${i + 1}个地方找不到我的证。`), line(use[1], 'I am sorry. I took it by mistake.', '对不起，我拿错了。'), line(use[0], 'Why did I not ask first?', '我为什么没有先问呢？', 'thought'), line(use[1], 'Let us tell the librarian the truth.', '我们把真相告诉图书管理员吧。'), line(use[0], 'Good idea. We can go together.', '好主意，我们一起去。')] })),
    words: [{ w: 'mistake', pos: 'noun', zh: '错误', ipa: '/mɪˈsteɪk/', ex: 'Everyone makes a mistake.' }, { w: 'truth', pos: 'noun', zh: '真相', ipa: '/truːθ/', ex: 'Tell the truth.' }], grammar: [{ title: 'Past simple', en: 'We use it for finished actions.', zh: '用于已经完成的动作。', ex: [['I took it.', '我拿了。']], err: 'Not: I taked it. → I took it.' }],
    questions: [{ kind: 'mcq', q: 'What is missing?', zh: '什么不见了？', opts: ['A card', 'A dog', 'A shoe', 'A bus'], ans: 0, why: 'The card is missing.', skill: 'Reading', std: '1.1.1', level: 'support', from: ['1.1'] }, { kind: 'tf', q: 'The friend took it by mistake.', zh: '朋友拿错了。', opts: ['True', 'False'], ans: true, why: 'He says so.', skill: 'Reading', std: '1.1.1', level: 'core', from: ['1.2'] }, { kind: 'open', q: 'Would you tell the truth?', zh: '你会说真话吗？', opts: ['Yes, because it is right.'], ans: 0, why: 'Any good reason.', skill: 'Speaking', std: '', level: 'challenge', from: [] }],
    next: [['The second card', 'Another card goes missing.'], ['The letter', 'A letter arrives.'], ['The test', 'A test is near.']], notes: 'Ask pupils to act scene 2.' };
}
function answer(p) {
  let m; if (/Exactly (\d+) scenes/.test(p)) { m = /Characters \(use these ids\):\n([\s\S]*?)\nOfficial/.exec(p); seen.ids = m && m[1].split('\n').map(x => x.split(':')[0].trim()).slice(0, 2); return script(+/Exactly (\d+)/.exec(p)[1]); }
  if (/study a reference/.test(p)) return { summary: 'A unit about honesty. It has reading and speaking tasks.', topic: 'Honesty', level: 'A2', words: ['truth', 'honest'], grammar: ['Past simple'], std: ['1.1.1'], themes: ['Honesty'], recs: ['The Missing Library Card', 'The Broken Bell', 'The Secret Note'].map(t => ({ title: t, text: 'An original story at our school. Two friends learn to be honest.', use: 'story', page: 1 })).concat([{ title: 'Truth words', text: 'A word game.', use: 'words', page: 1 }, { title: 'Quick quiz', text: 'A quiz.', use: 'quiz', page: 1 }]) };
  if (/^Translate each/.test(p)) return { tr: JSON.parse(/<data>\n([\s\S]*?)\n<\/data>/.exec(p)[1]).map(l => ({ id: l.id, zh: '翻译好的句子。' })) };
  if (/^Rewrite this Form/.test(p)) { const n = JSON.parse(/<data>\n([\s\S]*?)\n<\/data>/.exec(p)[1]).length; const s = script(n); s.title = 'The Missing Card, Retold'; return s; }
  if (/different next chapters/.test(p)) return { next: [['A', 'One. Two.'], ['B', 'One. Two.'], ['C', 'One. Two.']] };
  if (/You are the assistant/.test(p)) return { reply: 'I suggest a shorter first line.', edits: [] };
  if (/questions for this Form/.test(p)) return { questions: script(1).questions }; if (/checking a bilingual/.test(p)) return { issues: [] }; if (/choose 8 useful words/.test(p)) return { words: script(1).words, grammar: script(1).grammar };
  if (/^Write a character for/.test(p)) return { name: 'Test Goalkeeper', zh: '测试守门员', role: 'Pupil', form: 'Form 4', person: 'Silent and exact.', goal: 'To read one poem aloud', fear: 'The stage', strong: 'Focus', weak: 'Silence', catch: 'I saw that coming.', catchZh: '我早就看到了。', past: 'He writes poems in his gloves.', power: 'Quiet Catch', ties: 'Plays with Aiman', talk: 'Few words', level: 'B1', grow: 'Reads on stage', look: { hair: 'swept', outfit: 'sport', build: 'tall', skin: '#c98d5e', hairColor: '#241c22', accent: '#3d8a54', eyes: 'bad', glasses: false } };
  return { ok: true };
}
export const start = port => new Promise(res => { const s = http.createServer((q, r) => { let b = ''; q.on('data', c => b += c).on('end', () => {
  r.setHeader('content-type', 'application/json'); if (q.headers['x-goog-api-key'] !== 'test-key-0123456789') { r.statusCode = 403; return r.end('{"error":"bad key"}'); }
  if (q.method === 'GET') return r.end(JSON.stringify({ models: [{ name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] }, { name: 'models/gemini-3.8-flash-tts', supportedGenerationMethods: ['generateContent'] }] }));
  const d = JSON.parse(b), p = d.contents[0].parts.at(-1).text; seen.push({ url: q.url, p, sys: d.systemInstruction }); r.end(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(d.systemInstruction ? deck : answer(p)) }] } }], usageMetadata: { totalTokenCount: 1234 } })); }); }); s.listen(port, '127.0.0.1', () => res(s)); });
if (process.argv[2] === 'serve') start(+process.argv[3] || 8799);
