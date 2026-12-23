/* Topic slides, Form 2. */
(function (g) {
const D = (g.BQ = g.BQ || {}).DECKS = (g.BQ.DECKS || {});
D.L2007 = {
  goal: ['I can use borrow, lend, save and spend correctly.', '我会正确使用 borrow、lend、save 和 spend。'],
  slides: [
    { k: 'open', min: .5, bg: 'canteen', time: 'day', cast: [['aiman', 'shrug', 'worried', 960], ['kavi', 'hips', 'think', 1330]],
      hook: ['Aiman has no money for lunch again. Where did it go?', '艾曼又没有钱吃午餐了。钱去哪里了？'],
      note: 'Let pupils guess for 20 seconds. Accept any sensible idea.' },
    { k: 'vote', min: 1, q: ['You get RM20. What do you do first?', '你有20令吉。你会先做什么？'],
      opts: [['Save it all', '全部存起来'], ['Buy food', '买吃的'], ['Buy a game', '买游戏'], ['Help someone', '帮助别人']],
      say: ['First, I will ___.', '首先，我会……'],
      note: 'Count hands with +. Ask one pupil from each group why.' },
    { k: 'words', min: 1, items: [['save', '存钱；节省', 'I save RM2 every day.', '我每天存2令吉。'], ['spend', '花（钱）', 'He spends too much on snacks.', '他花太多钱买零食。'], ['borrow', '（向别人）借入', 'Can I borrow your pen?', '我可以借你的笔吗？'], ['lend', '借出（给别人）', 'I can lend you my pen.', '我可以把笔借给你。'], ['pay back', '还钱', 'I will pay you back on Friday.', '我星期五还你钱。'], ['afford', '买得起', 'I can’t afford new shoes.', '我买不起新鞋。']],
      note: 'In Mandarin, borrow and lend are both 借. Make this clear: the direction is different.' },
    { k: 'scene', min: 1.5, bg: 'canteen', time: 'day', cast: [['aiman', 'sorry', 'worried', 420], ['kavi', 'hips', 'think', 800], ['mei', 'hold', 'neutral', 1180]],
      lines: [['aiman', 'Kavitha, can I borrow five ringgit?', '卡薇塔，我可以向你借五令吉吗？'], ['kavi', 'Again? I lent you money on Monday!', '又来？我星期一才借过钱给你！'], ['aiman', 'Sorry. I spent it on football cards.', '对不起。我把钱花在足球卡上了。'], ['mei', 'Why don’t you save two ringgit a day?', '你为什么不每天存两令吉呢？'], ['aiman', 'Good idea. Then I can pay Kavitha back next week.', '好主意。那我下星期就可以把钱还给卡薇塔。'], ['kavi', 'Fine. I will lend you five, but this is the last time!', '好吧。我借你五令吉，但这是最后一次！']],
      ask: { q: ['What does Mei Ling suggest?', '美玲建议什么？'], opts: ['Borrow more money', 'Save a little every day', 'Sell the football cards'], ans: 1, why: ['She says “Why don’t you save two ringgit a day?”', '她说：“你为什么不每天存两令吉呢？”'] },
      note: 'Play it once with eyes closed, then once with the text. Ask: how much, when, why, who?' },
    { k: 'rule', min: 1, title: ['Borrow takes. Lend gives.', 'borrow 是“借来”，lend 是“借给”'],
      rows: [['Can I *borrow* RM5 *from* you?', '我可以向你借5令吉吗？'], ['Can you *lend* RM5 *to* me?', '你可以借5令吉给我吗？'], ['I *spend* money *on* food.', '我花钱买食物。'], ['I am *saving up for* a bicycle.', '我正在存钱买脚踏车。']],
      tip: ['Borrow from, lend to, spend on, save up for.', '把动词和它的介词一起记。'],
      note: 'Hand gesture: pull the hand in for borrow, push it out for lend.' },
    { k: 'sort', min: 1, q: ['Which way does it go? Show with your hands!', '方向是哪边？用手势表示！'], bins: [['Borrow', '借入', 'Pull your hands in', '双手往回拉'], ['Lend', '借出', 'Push your hands out', '双手往外推']],
      items: [['You need a ruler. Your friend has one.', 0, '你需要尺，朋友有一把。'], ['Your friend forgot his money. You have RM10.', 1, '朋友忘了带钱，你有10令吉。'], ['You take a book home from the library.', 0, '你从图书馆把书带回家。'], ['You give your umbrella to Mei Ling until tomorrow.', 1, '你把雨伞给美玲用到明天。'], ['You use your sister’s phone for one day.', 0, '你用姐姐的手机一天。'], ['You let Aiman use your bicycle.', 1, '你让艾曼用你的脚踏车。']],
      note: 'Read the card aloud. Everyone shows the gesture, then you tap their answer.' },
    { k: 'build', min: 1, items: [{ zh: '我可以向你借一支笔吗？', words: ['Can', 'I', 'borrow', 'a', 'pen', 'from', 'you?'] }, { zh: '他把所有的钱都花在游戏上。', words: ['He', 'spends', 'all', 'his', 'money', 'on', 'games.'] }],
      note: 'Pairs whisper the answer first, then one pair calls it out and you tap.' },
    { k: 'quiz', min: 1.5, hero: 'q2', items: [
      { q: 'Can you ___ me two ringgit?', opts: ['borrow', 'lend', 'spend'], ans: 1, why: ['The money goes out from you to me.', '钱从你那里给我，用 lend'] },
      { q: 'She spends her money ___ books.', opts: ['on', 'for', 'to'], ans: 0, why: ['spend money on something', '固定搭配：spend … on'] },
      { q: 'I’m ___ up for a new phone.', opts: ['spending', 'borrowing', 'saving'], ans: 2, why: ['save up for = collect money to buy it', 'save up for：为了买东西而存钱'] },
      { q: 'I ___ RM5 from Kavitha yesterday.', opts: ['lent', 'borrowed', 'paid'], ans: 1, why: ['“From” tells you the money came in.', '看到 from，就知道是借入'] }],
      note: 'Everyone answers together from their seat: A, B or C with 1, 2 or 3 fingers.' },
    { k: 'talk', min: 1, sec: 45, q: ['Partner A needs something. Partner B decides.', 'A 需要一样东西。B 来决定借不借。'],
      frames: [['Can I borrow your ___, please?', '请问我可以借你的……吗？'], ['Sure. Please give it back by ___.', '可以。请在……之前还给我。'], ['Sorry, I can’t. Why don’t you ___?', '对不起，不行。你为什么不……？']],
      note: 'Swap roles when the timer ends. Listen for borrow and lend.' },
    { k: 'exit', min: .5, q: ['Write one promise about your money this week.', '写下这个星期你对金钱的一个承诺。'], frame: ['This week I will save ___ and I won’t spend money on ___.', '这个星期我会存……，不会花钱买……。'],
      model: ['This week I will save RM5 and I won’t spend money on football cards.', '这个星期我会存5令吉，不会花钱买足球卡。'], who: ['aiman', 'cheer', 'laugh'],
      note: 'Keep the slips. Ask next week: who kept the promise?' }
  ]
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
