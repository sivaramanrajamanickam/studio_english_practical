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
/* the people who may appear in a chapter: all, unless the book ties some to certain chapters (only: { who: [first, last] }) */
const folk = (b, n) => Object.entries(b.cast).filter(([id]) => { const o = b.only && b.only[id]; return !o || n >= o[0] && n <= o[1]; }), told = (b, n) => b.cast[L.teller(b, n)];
const calls = (b, n) => folk(b, n).map(x => `${x[1].name} = ${x[1].zh}`).filter((x, i, a) => a.indexOf(x) === i).join('; ');
/* a Western name in an English question whose Mandarin has another spelling of it: [name, the right Mandarin] */
const TITLE = /^(?:The|Mr|Mrs|Miss|Dr|Sir|Lady|Lord|Colonel|Captain|Father|Old|King|Queen|Monsieur|Madam)$/, RANK = /(?:先生|太太|夫人|小姐|上校|船长|博士|医生|爵士|神父|乡绅|警官|王后|王|的鬼魂)$/;
const misnamed = (b, n, en, zh) => b.shelf === 'Chinese classics' ? [] : folk(b, n).map(x => x[1]).filter(p => !/^The /.test(p.name)).flatMap(p => { const E = p.name.split(' ').filter(w => /^[A-Z]/.test(w) && !TITLE.test(w)), Z = p.zh.replace(RANK, '').split('·'); if (E.length !== Z.length && Z.length > 1) return []; const at = E.map(w => new RegExp(`\\b${w}\\b`).test(en)); return at.some(Boolean) && !Z.some(z => zh.includes(z) || Z.length === 1 && zh.includes(z.slice(-2))) ? [[E[at.indexOf(true)], p.zh]] : []; });
/* somebody whose part in the story is a surprise (unveil: { who: [chapter, scene] }) has no place in the scenes before that one */
const veiled = (b, id, n, k) => { const u = b.unveil && b.unveil[id]; return !!u && (n < u[0] || n === u[0] && k < u[1]); };
const people = (b, n, upto) => folk(b, n).filter(([id]) => !veiled(b, id, n, upto || 8)).map(([id, c]) => `${id}: ${c.name} = ${c.zh}. ${veiled(b, id, n, 1) ? `(Not in the scenes before scene ${b.unveil[id][1]}, and nobody tells or hints who it is before that.) ` : ''}${c.role}. ${[[WEARS[c.look.outfit], c.look.hat === 'gold' && 'with a gold crown', HOLD[c.look.held]].filter(Boolean).join(', '), c.about[0]].filter(Boolean).map(t => t.replace(/^\w/, x => x.toUpperCase()).replace(/\.?$/, '.')).join(' ')}`).join('\n');
const places = b => b.places.map(p => `${p}: ${A.BG[p][0]}`).join('\n');
const obj = s => ({ title: s.title, loc: s.loc, bg: s.bg, music: s.music, sfx: s.sfx, move: s.move, action: s.action, cast: s.cast.map(([id, pose, expr, x, flip]) => ({ id, pose, expr, x, flip: !!flip })), prose: s.prose.map(([en, zh]) => ({ en, zh })), lines: s.lines.map(([who, en, zh, x]) => Object.assign({ who, kind: who ? 'speech' : 'narration' }, typeof x === 'string' ? { kind: x } : x || {}, { en, zh })), note: { kind: s.note[0], title: s.note[1], titleZh: s.note[2], en: s.note[3], zh: s.note[4] } });
/* A chapter can be written when its events are set down in the book (beats), its turn has come and it does not exist yet */
const ready = (b, n) => !!(b.beats && b.beats[n] && !b.fixed.has(n) && (n === 1 || b.chapters.some(c => c.n === n - 1)));
const RULE_IDS = ['litstory', 'litfaith', 'littell', 'litsecret', 'litbook', 'litlines', 'litwords', 'litplain', 'litflow', 'litscene', 'litnote', 'litask', 'litsafe'];

const shape = (q, one) => `{"title":"","loc":"","bg":"","music":"${one(q.T)}","sfx":"empty or ${one(q.S)}","move":"${one(MOVE)}","action":"","bang":"","cast":[{"id":"","pose":"${one(POSE)}","expr":"${one(A.EXPR)}","x":420,"flip":false}],"prose":[{"en":"","zh":""}],"lines":[{"who":"id, or empty for the narrator","kind":"speech|thought|narration","pose":"","expr":"","en":"","zh":""}],"quote":{"en":"","zh":"","paragraph":1},"note":{"kind":"${one(NOTE)}","title":"","titleZh":"","en":"","zh":""}}`;
/* [first scene, last scene] */
const PARTS = [[1, 2], [3, 4], [5, 6], [7, 8]], REST = ['synopsis', 'moral', 'moralZh', 'words', 'grammar', 'questions', 'next'];
/* part: undefined for the whole chapter, or { at: 0, 1 or 2, done: the scenes written so far } */
/* how many different pictures a chapter needs: four, or all that its events name */
const spots = (b, n) => Math.min(4, new Set((b.beats && b.beats[n] || []).map(t => /^[\w-]+/.exec(t)[0])).size || 4);
/* The model of style is always a scene written by hand, never a draft: a weak draft would hand on its faults. Each part gets another one, the scenes with the most of the narrator first. */
const own = s => s.prose.map(p => p[0].replace(/“[^”]*”/g, ' ')).join(' '), me = s => (own(s).match(/\b(?:I|me|my)\b/g) || []).length, storyWords = s => s.prose.reduce((a, p) => a + words(p[0]), 0);
const model = (b, at) => { const x = b.fixed.has(1) ? b : L.BOOKS.find(x => x.id === 'king-arthur'), M = x.chapters.find(c => c.n === 1).scenes.filter(s => storyWords(s) >= 175 && s.prose.length === 4).sort((p, q) => me(q) - me(p)); return M[at % M.length]; };
/* names of places and things that must be the same in every chapter of a book */
const named = b => b.names ? '\nPlaces and things, always with this Mandarin name: ' + Object.entries(b.names).map(x => x.join(' = ')).join('; ') : '';
/* what a book never changes: the family, the clothes, who can be where */
const facts = b => b.facts ? '\nFacts that never change: ' + b.facts.join('; ') + '.' : '';
function prompt(b, n, wish, part) {
  const before = b.chapters.filter(c => c.n < n).sort((x, y) => x.n - y.n), last = before[before.length - 1], q = sounds(), one = o => o.join('|'), at = part ? part.at : 0, told = c => c.scenes.map((s, i) => s.action || (b.beats[c.n] || [])[i] || s.title).join(' ');
  const used = [...before.flatMap(c => c.scenes), ...(part ? part.done : [])].map(s => s.note && (Array.isArray(s.note) ? s.note[2] : s.note.titleZh)).filter(Boolean);
  const P = part && PARTS[part.at], SC = shape(q, one);
  return `You retell a famous old book for pupils aged 13 to 17 in Malaysia, chapter by chapter. They are weak in English and strong in Mandarin. Write chapter ${n} of ${b.plan.length}: “${b.plan[n - 1][0]}” ${b.plan[n - 1][1]}. ${I.RULE}
Book: ${b.title} ${b.titleZh}, ${b.author}, ${b.year}. ${b.about[0]} The narrator is ${b.cast[L.teller(b, n)].name}, who says “I”.
Rules:
${RULE_IDS.map(I.rule).filter(Boolean).map(t => '- ' + t).join('\n')}
- Exactly 8 scenes. "zh" is natural written Mandarin in Simplified characters, with the full meaning. Take the Mandarin names from the lists below and invent no others. English uses British spelling and holds no Chinese characters: a name is written in English there. Only the notes may show Chinese characters in the English.
- "who" and every cast "id" come from the list of people. Everybody who speaks in a scene is in its cast. One person has several ids for different clothes: use only one of them in a scene, the one that fits.
- Two or three people in a scene, at x 420 and 1180, or at 400, 800 and 1220. "flip" true makes a person on the right look left.
- "bg" comes from the list of places, and what the text says about the place fits its picture. Take the place that each event below names${spots(b, n) > 3 ? ', and use at least 4 places in the chapter' : ''}.
- "action" is one plain sentence: what the picture of the scene shows. "loc" is the place in easy words, and never an id.
- "bang" is one short sound word such as CLANG! and only for a scene with the pose punch. Otherwise leave it empty.
- "quote" is only for words marked "from the book" below, copied exactly. Otherwise leave it out. Never write a quotation from memory.
- The people live in the story. They never speak of “the book”, and no line or paragraph says that something is a quotation.
JSON: {"scenes":[${SC}]}${P ? `\nThe chapter is written in parts. Write only scenes ${P[0]} to ${P[1]} now.` : ''}${I.more('lit', 0)}
People:\n${people(b, n, P && P[1])}${named(b)}${facts(b)}
Places:\n${places(b)}
<data>
A scene that shows how every scene must sound: its length, its easy words, its humour, and a narrator who says “I”. Use nothing of its story and none of its jokes:
${JSON.stringify(obj(model(b, at)))}
${before.length ? 'The story so far: ' + before.map(c => `Chapter ${c.n}, ${c.title}: ${told(c)}`).join('\n') + '\n' : ''}${at ? '' : last ? `The last scene of chapter ${last.n}. Go on from its last moment, on the same day and in the same season unless the first event says something else. When the first event below does not fit it, for example because somebody has already left, say in one sentence how they came to be there:\n${last.scenes[last.scenes.length - 1].prose.map(p => p[0]).join(' ')}\n` : 'This is the first chapter, so it must win the reader.\n'}${used.length ? 'Titles of the notes so far. Do not use these sayings and subjects again: ' + used.join('; ') + '\n' : ''}What happens in this chapter:\n${b.beats[n].map((t, i) => `${i + 1}. ${t}`).join('\n')}
${P && part.at ? `Scenes 1 to ${P[0] - 1} are already written. Go on from them, and do not use their jokes and comparisons again:\n` + part.done.map((s, i) => `Scene ${i + 1}, ${s.title}: ${arr(s.prose).map(p => p.en).join(' ')}`).join('\n') : ''}
${wish ? 'The teacher also asks: ' + wish : ''}
</data>`;
}

/* Words, grammar, questions and the rest, made from the finished text */
const ending = (b, c, wish) => `This is chapter ${c.n} of ${b.title}, retold for pupils aged 13 to 17 in Malaysia. They are weak in English and strong in Mandarin. Make the learning page for it. ${I.RULE}
${['litask', 'litsecret'].map(I.rule).filter(Boolean).map(t => '- ' + t).join('\n')}
- 10 words that really stand in the text, the most useful of its harder words. "ex" is a short sentence of the text with the word in it. "zh" is the meaning that a good dictionary gives for the word in this sense, in the same part of speech: an adjective ends in 的, a verb is a verb. Never cut a phrase out of the Mandarin story for it. Wrong: despair = 放弃, expensive = 大方的, coward = 没用的东西. Right: despair = 绝望, expensive = 昂贵的, coward = 胆小鬼.
- 1 grammar point that the text shows more than once, explained simply in both languages, with 3 examples from the text. "err" is one typical mistake and its correction, in at most 15 words.
- When a question quotes an English sentence, its "zh" gives that sentence in Mandarin and leaves no English in it.
- 7 questions: 5 mcq with 4 options, 1 order with 5 events that stand in "opts" in the order of the story, with the place of each one in "from", 1 open with a sample answer of 2 or 3 sentences in "opts". "why" is one sentence. English uses British spelling.
- The synopsis is 2 or 3 easy sentences and does not tell the end. The moral is one plain thought that a pupil could have, and it never commands.
JSON: {"synopsis":"","moral":"","moralZh":"","words":[{"w":"","pos":"","zh":"","ipa":"/ /","ex":""}],"grammar":[{"title":"","en":"","zh":"","ex":[["English","Mandarin"]],"err":""}],"questions":[{"kind":"mcq|order|open","q":"","zh":"","opts":[""],"ans":0,"why":"","from":["scene.line, such as 2.3"]}],"next":[["title","one sentence: a way for the story to go on"]]}
Give 3 ideas in "next".
People, always with this Mandarin name or its usual short form: ${calls(b, c.n)}${named(b)}
${facts(b).trim()}
What happens in the next chapter, for you alone and not for the questions: ${b.beats[c.n + 1] ? b.plan[c.n][0] + '. ' + b.beats[c.n + 1][0] : 'This is the last chapter.'}
<data>
${c.scenes.map((s, i) => `Scene ${i + 1}, ${s.title}\n` + s.prose.map(p => p.join('\n')).join('\n') + '\n' + s.lines.map((l, j) => `${i + 1}.${j + 1} ${l[0] || 'narrator'}: ${l[1]} ${l[2]}`).join('\n')).join('\n\n')}
${wish ? 'The teacher also asks: ' + wish : ''}
</data>`;
/* The answer to ending() joins the chapter */
/* The events of an "order" question stand in the order of the story: that is its answer. Where Gemini names the place of each event, the studio puts them right */
const inOrder = q => { const at = arr(q.from).map(f => /^(\d+)\.(\d+)$/.exec(String(f))); if (q.kind !== 'order' || at.length !== q.opts.length || !at.every(Boolean)) return q; const I = at.map((m, i) => [m[1] * 100 + +m[2], i]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[1]); return Object.assign({}, q, { opts: I.map(i => q.opts[i]), from: I.map(i => q.from[i]) }); };
function finish(b, c, o) { const x = clean(b, c.n, Object.assign({}, o, { scenes: [{}] })); if (x.questions.length < 5 || !x.words.length) throw new Error('The words or the questions came back incomplete. The story is saved. Try again.'); x.questions = x.questions.map(inOrder); return Object.assign({}, c, ...REST.map(k => ({ [k]: x[k] }))); }

/* Small things that need no AI. Marks of formatting, quotation marks round a whole speech bubble, pinyin beside its characters, Traditional characters */
const TRAD = '謙谦遜逊國国學学說说話话語语請请誰谁們们個个來来時时會会對对沒没後后還还過过這这與与為为裡里裏里見见長长門门問问間间開开關关東东車车馬马鳥鸟魚鱼龍龙風风飛飞電电雲云無无義义禮礼樂乐書书畫画詩诗詞词讀读寫写聽听聲声頭头臉脸淚泪愛爱親亲歲岁當当動动勞劳勇勇勝胜敗败戰战劍剑騎骑將将軍军王王葉叶樹树紅红綠绿藍蓝黃黄銀银鐵铁錢钱財财貴贵賤贱買买賣卖貧贫窮穷麗丽夢梦覺觉醫医藥药師师場场處处廳厅樓楼園园圓圆塊块壞坏報报幫帮廣广應应廟庙強强彈弹張张從从復复徑径憂忧懷怀恥耻慮虑憐怜懼惧戲戏戶户擊击擔担據据擇择擋挡斷断舊旧晝昼曉晓暫暂條条樣样機机橋桥歡欢歷历歸归殺杀氣气決决況况準准溫温滅灭滿满漢汉潔洁濟济濕湿災灾燈灯煙烟熱热營营爭争爺爷牆墙獨独獸兽獵猎獻献現现環环產产異异療疗發发盜盗盡尽監监盤盘眾众矚瞩禍祸離离種种稱称積积穩稳筆笔節节範范築筑簡简糧粮約约紀纪級级純纯紙纸細细終终組组結结給给絕绝統统經经維维緊紧線线練练緣缘編编縣县總总織织繞绕繼继續续羅罗習习聖圣聞闻聯联聰聪職职膽胆臨临舉举興兴艱艰莊庄萬万蘭兰蟲虫術术衛卫補补裝装規规視视觀观計计訂订記记訪访許许訴诉評评試试誠诚誤误課课調调談谈論论諾诺講讲謝谢識识證证議议護护譽誉變变讓让豐丰負负貨货責责費费資资賞赏賢贤質质賭赌贈赠贏赢趕赶趙赵跡迹踐践輕轻輛辆輝辉輩辈輪轮輸输轉转農农進进遊游運运達达遠远適适選选遺遗鄉乡鄰邻鄭郑醜丑釋释鈴铃鋒锋錯错鍋锅鎖锁鏡镜鐘钟閃闪閉闭陣阵陰阴陳陈陸陆陽阳隊队階阶際际隨随險险隱隐雙双雖虽雞鸡難难靈灵靜静韓韩響响頁页頂顶項项順顺須须預预領领頓顿題题顏颜願愿類类顧顾顯显飯饭飲饮飽饱館馆饑饥驗验驚惊鬥斗鬧闹鬱郁鮮鲜鳴鸣麼么點点齊齐齒齿兒儿兩两凍冻劃划劇剧務务區区協协參参叢丛嗎吗嚇吓嚴严圍围執执壓压壯壮夠够奪夺奮奋婦妇孫孙實实寬宽審审寫写寶宝尋寻導导屬属島岛嶺岭幣币幹干庫库彎弯徹彻恆恒惡恶惱恼態态慣惯慶庆憑凭憤愤懶懒戀恋掃扫掛挂採采揚扬換换損损搖摇搶抢撿捡擁拥擠挤攔拦敵敌數数於于傑杰傳传傷伤價价儀仪億亿優优偉伟備备僅仅側侧倫伦';
const HANS = {}; for (let i = 0, a = [...TRAD]; i < a.length; i += 2) if (a[i] !== a[i + 1]) HANS[a[i]] = a[i + 1];
const TONE = /[āēīōūǖǎěǐǒǔǚ]/i, LET = "a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ’'", SYL = `[a-z]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][${LET}]*`, RUN = `${SYL}(?:,? (?:${SYL}|[a-z]{1,4}(?=,? ${SYL})))*`;
const plain = t => String(t).replace(/\s*["”]?\s*\b[a-zA-Z][\w-]*=["“”](?:[\w-]*["”])?/g, '').replace(/\*+/g, '').replace(/(^|\s)_([^_]+)_(?=\W|$)/g, '$1$2').replace(/ {2,}/g, ' ').trim();
/* pinyin goes where the characters stand beside it. English words without tone marks stay */
const gone = keep => (m, a) => TONE.test(m) ? keep ? a : '' : m, noPin = t => !TONE.test(t) ? t : t.replace(new RegExp(` ?[(（][${LET},， ]+[)）]`, 'gi'), gone()).replace(new RegExp(`([\\u4e00-\\u9fff][”’"]?),? ${RUN}`, 'gi'), gone(1)).replace(new RegExp(`${RUN},? (?=[(（“"]?[\\u4e00-\\u9fff])`, 'gi'), gone());
const EN = t => noPin(plain(t)).replace(/[\u4e00-\u9fff]/g, c => HANS[c] || c), ZH = EN, bare = t => t.replace(/^[“"「]([^“”"「」]*)[”"」]([.!?。！？]?)$/, '$1$2');
/* British spelling, the words that keep coming back */
const SPELL = [[/\b(g)ray(er|est|ish)?\b/gi, '$1rey$2'], [/\b(arm|col|fav|harb|hon|hum|lab|neighb|rum|vap|behavi)or(s|ed|ing|able|ful|less|hood|ly|y|ite|ites)?\b/gi, '$1our$2'], [/\b(cent|theat)er(s|ed)?\b/gi, (x, r, e) => r + (e === 'ed' ? 'red' : 're' + (e || ''))], [/\b(wool)en\b/gi, '$1len'], [/\b(travel|quarrel|marvel|signal|jewel|cancel)(ed|ing|er|ers|ous)\b/gi, '$1l$2'], [/\b(j)ewelry\b/gi, '$1ewellery'], [/\b(m)ustache/gi, '$1oustache'], [/\b(p)low(s|ed|ing)?\b/gi, '$1lough$2']];
const british = t => SPELL.reduce((t, [r, x]) => t.replace(r, x), String(t));
function tidy(c) {
  c.scenes.forEach(s => { s.title = british(s.title || ''); s.prose.forEach(p => { p[0] = british(p[0]); }); s.lines.forEach(l => { l[1] = british(l[1]); }); if (s.note) { s.note[1] = british(s.note[1]); s.note[3] = british(s.note[3]); } }); c.words.forEach(w => { w[0] = british(w[0]); w[4] = british(w[4]); }); c.questions.forEach(q => { q.q = british(q.q); q.why = british(q.why || ''); q.opts = q.opts.map(british); });
  c.scenes.forEach(s => { s.prose = s.prose.map(p => [EN(p[0]), ZH(p[1])]); s.lines.forEach(l => { l[1] = bare(EN(l[1])); l[2] = bare(ZH(l[2])); }); if (s.note) s.note = [s.note[0], EN(s.note[1]), ZH(s.note[2]), EN(s.note[3]).replace(/^(?:note: ?)+/i, '').replace(s.note[1] + ' ', (x, i) => i ? x : ''), ZH(s.note[4]).replace(/^(?:note: ?)+/i, '')]; if (BQ.art.BG[s.loc]) s.loc = BQ.art.BG[s.loc][0]; });
  c.questions.forEach(q => { q.q = EN(q.q); q.zh = ZH(q.zh); }); return c;
}
/* Gemini's answer -> a chapter in the form that js/books uses. Only known people, places, poses and sounds pass. */
function clean(b, n, o) {
  if (!o || !arr(o.scenes).length) throw new Error('The answer had no scenes. Nothing was changed. Try again.');
  const q = sounds(), has = (x, l, d) => l.includes(x) ? x : d, t = (x, m) => str(x, m), base = id => b.cast[id] && b.cast[id].name, SPOT = [420, 1180, 800], quotes = b.beats[n].join(' ');
  const scenes = arr(o.scenes).slice(0, 10).map((s, i) => {
    const cast = []; const add = (id, k) => { if (!Object.hasOwn(b.cast, id) || veiled(b, id, n, i + 1) || cast.length > 2 || cast.some(c => base(c[0]) === base(id))) return; const x = [+k.x, ...SPOT].find(x => x >= 200 && x <= 1400 && !cast.some(c => Math.abs(c[3] - x) < 300)) || 800; cast.push([id, has(k.pose, POSE, 'idle'), has(k.expr, A.EXPR, 'neutral'), x, x > 900 || k.flip ? 1 : 0]); };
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
  return tidy({ n, title: b.plan[n - 1][0], titleZh: b.plan[n - 1][1], synopsis: t(o.synopsis, 500), moral: t(o.moral, 200), moralZh: t(o.moralZh, 120), scenes, words: I.cleanWords(o.words).map(w => [w.w, w.pos, w.zh, w.ipa, w.ex]), grammar: I.cleanGram(o.grammar), questions, next: arr(o.next).map(x => [t(x[0], 100), t(x[1], 300)]).filter(x => x[0]).slice(0, 3) });
}

/* Words that make a story sound grand and hard. The check gets every place where one stands */
const FANCY = /\b(?:amidst?|ancient|bellow(?:ed|ing)?|blaz(?:ed|ing)|brandish\w*|clad|dazzl\w*|deafening|desolate|dread|ebony|embrac\w*|enveloped|ferocious\w*|fierce(?:ly)?|foe|foes|furious(?:ly)?|gleam\w*|glint\w*|grim(?:ly)?|hilt|hurled|incense|lunged|majestic\w*|parapet|piercing|pommel|ramparts?|reckless\w*|sacred|scorn\w*|shadowless|sheer|shimmer\w*|sneer\w*|solemn\w*|stagger\w*|steed|surged|thunderous|towering|trembl\w*|triumph\w*|unleash\w*|utter(?:ly)?|vengeance|yonder)\b/i;
const SHORT = 150, short = c => c.scenes.map((s, i) => [i + 1, storyWords(s)]).filter(x => x[1] < SHORT);
/* The rhythm of a scene. In the hand-written ones a quarter to a half of the sentences have 11 words or more, and there is a joining word in every second sentence */
const rhythm = t => { const S = t.split(/(?<=[.!?][”’"]?)\s+/).map(words).filter(Boolean), n = S.length || 1; return { n, long: S.filter(x => x > 10).length / n, join: (t.match(/\b(?:and|but|so|because|when|while|until|who|which|where|if|as|before|after|that|then)\b/gi) || []).length / n }; };
/* the places in the list of the words that no longer stand in the text */
const lost = c => { const all = c.scenes.map(s => s.prose.map(p => p[0]).concat(s.lines.map(l => l[1])).join(' ')).join(' ').toLowerCase(); return c.words.map((w, i) => all.includes(w[0].toLowerCase().replace(/^(?:to|a|an|the) /, '').slice(0, Math.max(3, w[0].length - 2))) ? -1 : i).filter(i => i >= 0); };
const nameOf = (b, n) => { const T = told(b, n).name.replace(/^(?:The|Dr|Mr|Mrs|Sir) /, '').replace(/^Old /, ''); return new RegExp(`\\b${T}\\b`); };
/* What can be counted, at no cost: [address, what is wrong] */
function faults(b, c) {
  const F = [], both = (at, en, zh) => { if (!en || !han.test(zh || '')) F.push([at, 'The English or the Mandarin is missing.']); else if ((zh.match(/[\u4e00-\u9fff]/g) || []).length < words(/^q/.test(at) ? en.replace(/[“"][^”"]*[”"]/g, '') : en) * .75) F.push([at, 'The Mandarin is much shorter than the English. Give the full meaning.']); };
  if (c.scenes.length !== 8) F.push(['all', `${c.scenes.length} scenes instead of 8.`]); if (new Set(c.scenes.map(s => s.bg)).size < spots(b, c.n)) F.push(['all', `Fewer than ${spots(b, c.n)} places.`]);
  c.scenes.forEach((s, i) => { const k = i + 1, n = s.prose.reduce((a, p) => a + words(p[0]), 0); s.prose.forEach((p, j) => both(`${k}.p${j + 1}`, p[0], p[1])); s.lines.forEach((l, j) => { both(`${k}.l${j + 1}`, l[1], l[2]); if (words(l[1]) > MOST) F.push([`${k}.l${j + 1}`, `${words(l[1])} words. A speech bubble has at most ${MOST}.`]); });
    if (n < SHORT) { const each = Math.ceil(190 / (s.prose.length || 1)); s.prose.forEach((p, j) => { if (words(p[0]) < Math.min(each, 45)) F.push([`${k}.p${j + 1}`, `Scene ${k} has only ${n} words of story, and this paragraph ${words(p[0])}. Write it again with about ${each} words: what the narrator thinks, what people say, one small thing one can see. No new events.`]); }); } if (s.lines.length && s.lines.filter(l => l[0]).length < 2) F.push(['all', `Almost nobody speaks in scene ${k}. Give lines to the people.`]); if (s.lines.length < 4) F.push(['all', `Scene ${k} has only ${s.lines.length} lines.`]); if (s.note) both(k + '.n', s.note[3], s.note[4]); else F.push(['all', `Scene ${k} has no note.`]); if (!s.cast.length) F.push(['all', `Nobody is in scene ${k}.`]); });
  if (c.questions.length < 5) F.push(['all', 'The words and the questions are still missing.']); lost(c).forEach(i => F.push(['all', `Word ${i + 1}, “${c.words[i][0]}”, is not in the chapter.`])); c.questions.forEach((q, i) => both('q' + (i + 1), q.q, q.zh)); c.questions.forEach((q, i) => { if (/[A-Za-z’']+(?:[ ,]+[A-Za-z’']+){3,}/.test(q.zh)) F.push(['q' + (i + 1), 'An English sentence stands in the Mandarin question. Give it in Mandarin.']); });
  c.questions.forEach((q, i) => misnamed(b, c.n, q.q, q.zh).slice(0, 1).forEach(([e, z]) => F.push(['q' + (i + 1), `The Mandarin name of “${e}” is ${z}.`])));
  /* the hand-written chapters have 9 words a sentence and 3.8 letters a word */
  c.scenes.forEach((s, i) => { const t = s.prose.map(p => p[0]).join(' '), W = t.match(/[A-Za-z’']+/g) || [], n = W.length / (t.split(/[.!?]+[”’"]?\s+/).length || 1), k = W.join('').length / (W.length || 1); if (n > 11.5 || k > 4.35) s.prose.forEach((p, j) => F.push([`${i + 1}.p${j + 1}`, `This scene is too hard: ${n.toFixed(0)} words in a sentence on average, and 9 is right. Write the paragraph again in everyday words. Cut only the long sentences: most have 6 to 14 words, a few are shorter, and “and”, “but”, “because” and “when” stay. It has ${words(p[0])} words now and must not become shorter. Keep every event, every spoken line, every joke and the narrator’s “I”.`]));
    else { const r = rhythm(t); if (r.n > 9 && (r.long < .18 || r.join < .35)) s.prose.forEach((p, j) => F.push([`${i + 1}.p${j + 1}`, `This scene is chopped into short sentences. Join sentences that belong together with and, but, so, because, when, while or who, so that about every third sentence has 11 to 16 words. No sentence has more than 20, and the average stays near 9. Leave no fact out and add no new ones. The Mandarin flows by itself and does not follow the English full stops.`])); } });
  c.scenes.forEach((s, i) => { s.prose.forEach((p, j) => { const at = `${i + 1}.p${j + 1}`, w = FANCY.exec(p[0]), S = p[0].split(/[.!?]+[”’"]?\s+/).map(words); if (w && !c.words.some(x => x[0] === w[0].toLowerCase())) F.push([at, `“${w[0]}” sounds grand. Say it in everyday words, and make the whole paragraph plainer.`]); if (Math.max(...S) > 26) F.push([at, 'A sentence is longer than 26 words. Make two.']); }); });
  c.scenes.forEach((s, i) => s.cast.forEach(k => { if (veiled(b, k[0], c.n, i + 1)) F.push(['all', `${b.cast[k[0]].name} (${k[0]}) is in scene ${i + 1}, but the story shows who that is only in scene ${b.unveil[k[0]][1]}.`]); }));
  const own1 = nameOf(b, c.n), said = [];
  c.scenes.forEach((s, i) => {
    s.prose.forEach((p, j) => { const at = `${i + 1}.p${j + 1}`; if (own1.test(p[0].replace(/“[^”]*”/g, ' ').replace(/(?:name (?:is|was)|I am|call(?:s|ed)? me) [A-Z]\w+(?: [A-Z]\w+)?/g, ' '))) F.push([at, `The narrator is ${told(b, c.n).name}. He or she says “I” or “me” here, and never the name.`]); });
    [...s.prose.map((p, j) => ['p' + (j + 1), p[0]]), ...s.lines.map((l, j) => ['l' + (j + 1), l[1]])].forEach(([k, en]) => { const z = /[\u4e00-\u9fff]+/.exec(en); if (z) F.push([`${i + 1}.${k}`, `“${z[0]}” stands in the English. Write it in English.`]); });
    /* 时辰 is two hours of old China, 小时 one hour of the West */
    { const old = b.shelf === 'Chinese classics', bad = z => old ? /小时(?!候)/.test(z) : /时辰/.test(z), say = old ? '小时 is a modern word. In old China one hour is 半个时辰, and 一个时辰 is two hours.' : '时辰 belongs to old China and means two hours. Here one hour is 一个小时.'; s.prose.forEach((p, j) => bad(p[1]) && F.push([`${i + 1}.p${j + 1}`, say])); s.lines.forEach((l, j) => bad(l[2]) && F.push([`${i + 1}.l${j + 1}`, say])); }
    if (s.note && /\b(?:later on|(?:next|later|coming) chapters?|later in (?:the|this|our) (?:story|book)|(?:we|you) will (?:soon )?(?:see|learn|meet|find out))\b/i.test(s.note[3])) F.push([`${i + 1}.n`, 'The note tells or promises something of a later chapter. Take that out, and in the Mandarin too.']);
    s.prose.forEach((p, j) => { if (!/[“”"‘]/.test(p[0]) && /[,?!] (?:(?:he|she|I|they) |(?:[A-Z][\w’]+ ){1,3})?(?:said|asked|whispered|shouted|replied|answered|cried)\b(?! about)/.test(p[0])) F.push([`${i + 1}.p${j + 1}`, 'Somebody speaks here without quotation marks. Put the spoken words between “ and ” in the English and in the Mandarin.']); });
    s.lines.forEach((l, j) => { if (!l[0] && own1.test(l[1])) F.push([`${i + 1}.l${j + 1}`, `The narrator, ${told(b, c.n).name}, says this line. Say “I” or “me”, and never the name.`]); });
    [...s.prose.map((p, j) => [`p${j + 1}`, p[0], p[1]]), ...s.lines.map((l, j) => [`l${j + 1}`, l[1], l[2]])].forEach(([k, en, zh]) => Object.entries(b.names || {}).forEach(([e, z]) => { if (en.includes(e) && !zh.includes(z)) F.push([`${i + 1}.${k}`, `The Mandarin name of “${e}” is ${z}.`]); }));
    /* somebody whom the event leaves alone has nobody to talk to */
    const ev = (b.beats[c.n] || [])[i] || ''; if (/\b(?:rides?|walks?|goes|sits?|stands?|waits?|sails?|climbs?|sleeps?) (?:[a-z]+ ){0,2}alone\b/.test(ev) && c.scenes.length === 8) s.lines.forEach((l, j) => { const x = l[0] && b.cast[l[0]]; if (x && !ev.includes(l[0]) && !x.name.split(' ').some(w => w.length > 2 && ev.includes(w)) && !(l[0] === L.teller(b, c.n) && /\b(?:I|me|my)\b/.test(ev))) F.push([`${i + 1}.l${j + 1}`, `The event does not name ${x.name}. If ${x.name} is not there, give this line to the narrator with "who":"" and write it as telling.`]); });
    if (!s.note) return; const N = s.note, W = N[3].match(/[A-Za-z’']+/g) || [], n = W.length / (N[3].split(/[.!?]+[”’")]?\s+/).length || 1), at = `${i + 1}.n`;
    if (n > 17 || W.join('').length / (W.length || 1) > 4.9) F.push([at, 'This note is too hard. Write it again with short sentences and everyday words.']); if (TONE.test(N[3] + N[4])) F.push([at, 'No pinyin. Give the Chinese characters and the meaning.']);
    const S = [...new Set((N[2] + ' ' + N[3]).match(/[\u4e00-\u9fff]{4,}/g) || [])], twice = S.find(x => said.includes(x)); if (twice) F.push([at, `“${twice}” is already in an earlier note. Write about something else, and send a new "title" and "titleZh" with it.`]); said.push(...S);
  });
  if (BQ.level) { const H = BQ.level.hard(c.scenes.flatMap((s, i) => [...s.prose.map((p, j) => [`${i + 1}.p${j + 1}`, p[0]]), ...s.lines.map((l, j) => [`${i + 1}.l${j + 1}`, l[1]])]), c.words.map(w => w[0]).join(' '), 3); if (H.over) Object.entries(H.at).forEach(([w, at]) => F.push([at[0], `“${w}” is hard. Use easier words.`])); }
  return F;
}
const rows = c => [...c.scenes.flatMap((s, i) => [...s.prose.map((p, j) => [`${i + 1}.p${j + 1}`, '', ...p]), ...s.lines.map((l, j) => [`${i + 1}.l${j + 1}`, (l[0] || 'narrator') + (l[3] && l[3].kind ? ' (thinking)' : ''), l[1], l[2]]), ...(s.note ? [[`${i + 1}.n`, 'note', s.note[3], s.note[4], { title: s.note[1], titleZh: s.note[2] }]] : [])]), ...c.questions.map((q, i) => ['q' + (i + 1), q.kind + ': ' + q.opts.map((o, j) => q.kind === 'mcq' && j === q.ans ? `[right] ${o}` : o).join(' / '), q.q, q.zh])];
/* A chapter with many faults is checked in two halves at the same time: whoever must write everything again in one answer begins to cut */
const reviews = (b, c) => { const F = faults(b, c), n = F.filter(f => f[0] !== 'all').length, first = f => /^[1-4]\./.test(f[0]); return n > 8 && c.scenes.length === 8 ? [review(b, c, F.filter(f => f[0] === 'all' || first(f)), 'scenes 1 to 4'), review(b, c, F.filter(f => f[0] === 'all' || !first(f)), 'scenes 5 to 8 and the questions')] : [review(b, c, F)]; };
const review = (b, c, F, only) => `You are the editor of a retold classic for pupils aged 13 to 17 in Malaysia, weak in English and strong in Mandarin. ${I.RULE}
Read chapter ${c.n} of ${b.title} slowly, from start to end, in both languages. Correct only what is really wrong:
- a mistake in English, or English harder than B1 where an easy word says the same
- Mandarin that sounds translated, changes the meaning, leaves something out, or uses another name than the list of people gives
- something that goes against what happens in the chapter, against chapter ${c.n > 1 ? c.n - 1 : 1}, or against itself: who is there, who holds what, times, numbers
- a joke, a comparison or a wise sentence that is used twice; a cliché; a character who speaks like a teacher
- a note that states as a fact what is not certain, and a question with two right answers or whose answer is not in the chapter
${['littell', 'litsecret', 'litplain', 'litflow', 'litsafe'].map(I.rule).filter(Boolean).map(t => '- ' + t).join('\n')}
Leave good sentences alone. Send whole corrected texts, in both languages, for each address.${only ? ` Somebody else corrects the rest: send corrections only for ${only}.` : ''}
Never shorten the story. A corrected paragraph has at least as many words as before, and keeps the “I” of the narrator, the jokes, the spoken lines and the small details. To make a hard paragraph easy, take everyday words and cut only the sentences that are really long. Never chop a paragraph into a row of short sentences. The studio throws away a correction that makes a scene short.${I.more('check', 0)}
When the wrong person says a line, add "who" to its correction: the id of somebody in that scene, or "" for the narrator. When a note gets another subject, add its new "title" and "titleZh".
JSON: {"fixes":[{"at":"2.p1","en":"","zh":"","why":"few words"}],"left":["what a teacher should look at, one short sentence each, or nothing"]}
People:\n${calls(b, c.n)}${named(b)}${facts(b)}
The narrator is ${told(b, c.n).name}. In the story text the narrator says “I” and never uses this name.
What had to happen:\n${(b.beats[c.n] || []).join('\n')}
${F.length ? 'The studio counted these faults. Correct every one that has an address:\n' + F.map(f => f.join(': ')).join('\n') : ''}
<data>\n${rows(c).map(r => JSON.stringify(r)).join('\n')}\n</data>`;
/* Joining chopped sentences can go too far. A paragraph may have 13 words in a sentence on average, and 26 in one */
const endless = t => { const S = String(t).split(/(?<=[.!?][”’"]?)\s+/).map(words).filter(Boolean); return Math.max(0, ...S) > 26 || S.reduce((a, x) => a + x, 0) / (S.length || 1) > 13; };
/* strict: Gemini's own corrections. One that leaves a scene too short, or takes the last “I” of the narrator out of it, is thrown away */
function apply(c, o, strict, b) {
  c = BQ.core.clone(c); let n = 0; const refused = []; const worse = (s, j, en) => { const old = s.prose[j][0]; if (endless(en) && !endless(old)) return true; const a = storyWords(s), z = a - words(old) + words(en); if (words(en) < words(old) && z < Math.max(SHORT, Math.min(a, 175) - 10)) return true; if (!me(s)) return false; const t = { prose: s.prose.map((p, i) => i === j ? [en] : p) }; return !me(t); }; arr(o && o.fixes).forEach(f => { if (!f) return; const en = str(f.en, 1200), zh = str(f.zh, 1200), turn = /^(\d+\.l\d+)>(\w*)$/.exec(String(f.at || '').replace(/\s/g, '')), at = turn ? turn[1] : String(f.at || ''), m = /^(?:(\d+)\.([pl])(\d+)|(\d+)\.n|q(\d+))$/.exec(at), k = /^q(\d+)\.(?:o(\d)|why)$/.exec(at), w = /^w(\d+)$/.exec(at);
    if (k && en && c.questions[k[1] - 1]) { const q = c.questions[k[1] - 1]; if (!k[2]) q.why = en; else if (q.opts[k[2] - 1] != null) q.opts[k[2] - 1] = en; else return; n++; return; } if (w && en && c.words[w[1] - 1]) { c.words[w[1] - 1][4] = en; if (han.test(zh)) c.words[w[1] - 1][2] = zh; n++; return; }
    if (!m || !en || !han.test(zh)) return; const s = c.scenes[(m[1] || m[4]) - 1];
    if (m[2] === 'p' && s && s.prose[m[3] - 1]) { if (strict && worse(s, m[3] - 1, en)) return refused.push(at); s.prose[m[3] - 1] = [en, zh]; } else if (m[2] === 'l' && s && s.lines[m[3] - 1]) { const l = s.lines[m[3] - 1], was = l[0]; if (turn) f = Object.assign({}, f, { who: turn[2] }); l[1] = en; l[2] = zh;
      if (typeof f.who === 'string' && f.who !== was) {
        const there = !f.who || s.cast.some(k => k[0] === f.who), spot = [400, 1220, 800].find(x => !s.cast.some(k => Math.abs(k[3] - x) < 300)), pose = POSE.includes(f.pose) ? f.pose : 'idle', expr = A.EXPR.includes(f.expr) ? f.expr : 'neutral';
        /* Gemini may not turn a scene into narration; a person may also bring somebody into the picture */
        if (strict ? there && s.lines.filter(l => l[0]).length - (f.who ? 0 : 1) >= 3 : there || b && Object.hasOwn(b.cast, f.who) && spot && s.cast.length < 3) {
          if (!there) s.cast.push([f.who, pose, expr, spot, spot > 900 ? 1 : 0]); l[0] = f.who; l[3] = f.who ? { pose, expr } : {}; if (s.cast.length > 1 && !s.lines.some(l => l[0] === was)) s.cast = s.cast.filter(k => k[0] !== was); } } } else if (m[4] && s && s.note) { if (f.title) s.note[1] = str(f.title, 80); if (han.test(f.titleZh || '')) s.note[2] = str(f.titleZh, 40); else { /* a saying that left the text leaves the title too */ const T = s.note[2], was = s.note[3] + s.note[4], x = /^[\u4e00-\u9fff]{4,}$/.test(T) && was.includes(T) && !(en + zh).includes(T) && (/[\u4e00-\u9fff]{4,}/.exec(en) || /“([\u4e00-\u9fff]{4,12})”/.exec(zh)); if (x) s.note[2] = x[1] || x[0]; } s.note[3] = en; s.note[4] = zh; } else if (m[5] && c.questions[m[5] - 1]) { c.questions[m[5] - 1].q = en; c.questions[m[5] - 1].zh = zh; } else return; n++; });
  return { c: tidy(c), n, refused, left: arr(o && o.left).map(x => str(x, 200)).filter(Boolean).slice(0, 6) };
}
/* Gemini sometimes sends the bare list of scenes, a comma too many, or a line break inside a text */
/* Gemini sometimes closes one bracket too many or too few at the end of a long answer. Outside the texts: a closer that fits nothing open is left out, one that skips a level closes that level first, and nothing after the end counts. A text that is not finished stays an error */
const LOSTQ = /^\s*(?:\}\s*(?:,\s*\{\s*"|\]\s*[,}])|,\s*"[a-zA-Z]{1,9}"\s*:)/;
const mend = x => { let out = '', open = [], inText = false; for (let i = 0; i < x.length; i++) { const c = x[i]; if (inText) { if (c === '\\') { out += c + (x[++i] || ''); continue; } const rest = x.slice(i, i + 60);
  /* a “ ” took the place of the closing ", so the next part of the answer follows inside a text */
  if (LOSTQ.test(rest)) { const at = out.lastIndexOf('"') + 1, t = out.slice(at); if (/”\s*$/.test(t) && t.split('”').length > t.split('“').length) out = out.replace(/”\s*$/, ''); out += '"'; inText = false; i--; continue; }
  /* a " in the middle of a text is one of its own quotation marks */
  if (c === '"' && !/^"\s*(?:[,:}\]]|$)/.test(rest)) { out += '\\"'; continue; } out += c; if (c === '"') inText = false; continue; } if (c === '"') inText = true; else if (c === '{' || c === '[') open.push(c === '{' ? '}' : ']'); else if (c === '}' || c === ']') { if (!open.includes(c)) continue; while (open[open.length - 1] !== c) out += open.pop(); open.pop(); } out += c; if (!open.length && (c === '}' || c === ']')) return out; } return inText ? x : out + open.reverse().join(''); };
const readJSON = t => { t = String(t).replace(/^\s*```(?:json)?|```\s*$/g, '').trim(); const list = t[0] === '[', x = list ? t.slice(0, t.lastIndexOf(']') + 1) : t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1); let o; try { o = JSON.parse(x); } catch (e) { const y = x.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*(?=[}\]])/g, ''); try { o = JSON.parse(y); } catch (_) { o = JSON.parse(mend(y)); } } return Array.isArray(o) ? o[0] && o[0].scenes ? { scenes: o.flatMap(y => y.scenes || []) } : { scenes: o } : o; };
/* one book as a file of js/books holds chapters written by hand (fixed) and drafts from the studio's own store */
L.BOOKS.forEach(b => { b.fixed = new Set(b.chapters.map(c => c.n)); b.places = b.places || [...new Set(b.chapters.flatMap(c => c.scenes.map(s => s.bg)))]; });
const put = (b, c) => { b.chapters = b.chapters.filter(x => x.n !== c.n).concat(c).sort((x, y) => x.n - y.n); };
L.write = { PARTS, REST, ready, prompt, ending, finish, clean, faults, review, reviews, apply, short, lost, tidy, put, readJSON, rows };

/* ---------- in the studio ---------- */
const app = BQ.app; if (!app || !app.views) return; const { S, D, act, toast, ask, dialog, opts } = app, h = A.esc, path = (b, n) => `settings/lit-${b.id}-${n}`; let loaded = false;
const drafts = L.drafts = {};
L.load = async () => { if (loaded) return; loaded = true; try { for (const b of L.BOOKS) for (const k of new Set([...b.fixed, ...Object.keys(b.beats || {}).map(Number)])) { const d = await app.get(path(b, k)); /* a chapter written by hand has a saved text only when the teacher corrected it */ if (d && d.c) { put(b, d.c); if (!b.fixed.has(k)) drafts[L.idOf(b, k)] = d; } } L.queue = await app.get('settings/litqueue'); app.render(); } catch (e) { loaded = false; console.warn(e); } };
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
  for (const p of reviews(b, c)) { const o = await app.ai('check', p, { label: 'Checking the chapter', best }); if (o) { const a = apply(c, o, true); c = a.c; left.push(...a.left); await keep([...left, ...count()].slice(0, 12)); } }
  const z = await app.ai('litrest', ending(b, c, wish), { label: 'Making the words and questions', best }); if (z) try { c = finish(b, c, z); await keep([...left, ...count()].slice(0, 12)); } catch (e) { toast(e.message); }
  app.log('Wrote a literature chapter', `${b.title}, ${c.title}`); toast('The chapter is ready for you to read.');
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
