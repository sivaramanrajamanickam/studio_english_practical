/* Topic slides, Form 4. */
(function (g) {
const D = (g.BQ = g.BQ || {}).DECKS = (g.BQ.DECKS || {});
D.L4006 = {
  goal: ['I can explain the causes and effects of my phone habits.', '我能说明手机习惯的原因和影响。'],
  slides: [
    { k: 'open', min: .5, bg: 'corridor', time: 'morning', cast: [['daniel', 'think', 'think', 960], ['hao', 'sorry', 'sad', 1330]],
      hook: ['It is 7.30 a.m. and Zi Hao can hardly open his eyes. Why?', '早上七点半，子豪几乎睁不开眼睛。为什么？'],
      note: 'Collect two causes. Write them on the board and come back to them at the end.' },
    { k: 'vote', min: 1, q: ['How long were you on your phone yesterday?', '你昨天用了多久手机？'],
      opts: [['Less than 1 hour', '少于1小时'], ['1 to 3 hours', '1至3小时'], ['3 to 5 hours', '3至5小时'], ['More than 5 hours', '超过5小时']],
      say: ['I spent about ___ hours on my phone, mainly ___ing.', '我大约用了……小时手机，主要是……'],
      note: 'No blame. The honest number makes the discussion better.' },
    { k: 'words', min: 1, items: [['habit', '习惯', 'Checking my phone is a habit.', '查看手机是一种习惯。'], ['notification', '通知', 'Notifications distract me.', '通知让我分心。'], ['scroll', '滑动浏览', 'I scroll before I sleep.', '我睡前会滑手机。'], ['addicted to', '对……上瘾', 'Some people are addicted to games.', '有些人对游戏上瘾。'], ['lack of', '缺乏', 'Lack of sleep makes you tired.', '缺乏睡眠使人疲倦。'], ['lead to', '导致', 'Stress can lead to headaches.', '压力可能导致头痛。']],
      note: 'Pupils explain each word in English to a partner before you turn the card.' },
    { k: 'scene', min: 1.5, bg: 'corridor', time: 'morning', cast: [['daniel', 'hips', 'neutral', 420], ['hao', 'sorry', 'sad', 800], ['kavi', 'point', 'think', 1180]],
      lines: [['daniel', 'You look exhausted. What’s going on?', '你看起来累坏了。怎么了？'], ['hao', 'I went to bed at two because I couldn’t stop scrolling.', '我两点才睡，因为我一直停不下来滑手机。'], ['kavi', 'And as a result, you fell asleep in Science.', '结果，你在科学课上睡着了。'], ['hao', 'My friends were chatting. I was afraid of missing something.', '我的朋友在聊天。我怕错过什么。'], ['daniel', 'So the real cause isn’t the phone. It’s the worry.', '所以真正的原因不是手机，而是那份担心。'], ['kavi', 'Leave it outside your room tonight. The chat will still be there.', '今晚把手机放在房间外面。聊天记录不会跑掉。']],
      ask: { q: ['According to Daniel, what is the real cause?', '丹尼尔认为，真正的原因是什么？'], opts: ['The phone', 'Fear of missing out', 'Too much Science homework'], ans: 1, why: ['He says “It’s the worry.”', '他说：“而是那份担心。”'] },
      note: 'Ask: do you agree with Daniel? One pupil for, one against.' },
    { k: 'rule', min: 1, title: ['Join a cause to its effect', '把原因和结果连起来'],
      rows: [['I was tired *because* I slept late.', '我很累，因为我晚睡。'], ['I was tired *because of* lack of sleep.', '因为缺乏睡眠，我很累。'], ['I slept late. *As a result*, I missed the bus.', '我晚睡。结果，我错过了巴士。'], ['Scrolling at night can *lead to* poor sleep.', '晚上滑手机可能导致睡眠不好。']],
      tip: ['because + sentence, because of + noun. Do not use because and so together.', 'because 接句子，because of 接名词。英语里 because 和 so 不能一起用。'],
      note: 'Mandarin uses 因为…所以… together. English uses only one of them. This is the key error to fix.' },
    { k: 'sort', min: 1, q: ['Cause or effect of too much screen time?', '这是过度使用手机的原因，还是影响？'], bins: [['Cause', '原因', 'Point behind you', '指向身后'], ['Effect', '影响', 'Point forward', '指向前方']],
      items: [['feeling bored', 0, '感到无聊'], ['sore eyes', 1, '眼睛酸痛'], ['constant notifications', 0, '不停的通知'], ['falling marks', 1, '成绩下滑'], ['fear of missing out', 0, '害怕错过'], ['less time with family', 1, '和家人相处的时间变少']],
      note: 'If a pupil can defend the other answer in English, praise it. Some can be both.' },
    { k: 'build', min: 1, items: [{ zh: '他的朋友还醒着，所以他一直在聊天。', words: ['His', 'friends', 'were', 'awake,', 'so', 'he', 'kept', 'chatting.'] }, { zh: '缺乏睡眠可能导致成绩不好。', words: ['Lack', 'of', 'sleep', 'can', 'lead', 'to', 'poor', 'marks.'] }],
      note: 'Point out that the first sentence has so, and no because.' },
    { k: 'quiz', min: 1.5, hero: 'q2', items: [
      { q: 'I was late ___ the traffic.', opts: ['because', 'because of', 'so'], ans: 1, why: ['“The traffic” is a noun.', 'the traffic 是名词，用 because of'] },
      { q: 'He forgot to charge his phone, ___ it died.', opts: ['because', 'so', 'because of'], ans: 1, why: ['The second part is the result.', '后半句是结果'] },
      { q: 'Too much screen time can lead ___ headaches.', opts: ['to', 'for', 'into'], ans: 0, why: ['lead to + effect', '固定搭配：lead to + 结果'] },
      { q: 'Which sentence is correct?', opts: ['Because I was tired, so I slept.', 'Because I was tired, I slept.', 'I was tired because so I slept.'], ans: 1, why: ['One connector is enough.', '英语里只用一个连接词'] }],
      note: 'Give ten seconds of silent thinking before the fingers go up.' },
    { k: 'talk', min: 1, sec: 50, q: ['Should phones be allowed at recess? Give one cause and one effect.', '休息时间应该允许用手机吗？说一个原因和一个影响。'],
      frames: [['I think ___ because ___.', '我认为……，因为……'], ['This could lead to ___.', '这可能会导致……'], ['I see your point, but ___.', '我明白你的意思，但是……']],
      note: 'Groups of three: for, against, and a judge who sums up both sides.' },
    { k: 'exit', min: .5, q: ['Write one habit, its cause and its effect.', '写一个习惯、它的原因和影响。'], frame: ['I often ___ because ___. As a result, ___.', '我常常……，因为……。结果，……。'],
      model: ['I often check my phone at night because I feel bored. As a result, I wake up tired.', '我晚上常常看手机，因为我觉得无聊。结果，我醒来时很累。'], who: ['daniel', 'wave', 'happy'],
      note: 'This sentence can open the essay paragraph in the next writing lesson.' }
  ]
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
