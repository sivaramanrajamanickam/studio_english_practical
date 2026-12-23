/* Topic slides, Form 3. */
(function (g) {
const D = (g.BQ = g.BQ || {}).DECKS = (g.BQ.DECKS || {});
D.L3018 = {
  goal: ['I can tell a story with the past continuous and the past simple.', '我会用过去进行时和一般过去时讲故事。'],
  slides: [
    { k: 'open', min: .5, bg: 'canteen', time: 'evening', cast: [['hao', 'cheer', 'surprised', 960], ['smudge', 'idle', 'happy', 1330]],
      hook: ['Zi Hao was frying noodles. Then something came out of the pan!', '子豪正在炒面。突然，有东西从锅里跑出来了！'],
      note: 'Ask: what was he doing? What happened? Do not correct tenses yet.' },
    { k: 'vote', min: 1, q: ['At 7 p.m. yesterday, what were you doing?', '昨天晚上七点，你正在做什么？'],
      opts: [['Eating', '吃饭'], ['Gaming', '打游戏'], ['Studying', '读书'], ['Something else', '做别的事']],
      say: ['At 7 p.m. I was ___ing.', '晚上七点，我正在……'],
      note: 'The hand counts only after the full sentence. This is already the target grammar.' },
    { k: 'words', min: 1, items: [['fry', '炒；煎', 'I was frying an egg.', '我正在煎蛋。'], ['boil', '煮沸', 'The water was boiling.', '水正在沸腾。'], ['chop', '切碎', 'She was chopping onions.', '她正在切洋葱。'], ['burn', '烧焦', 'I burnt the rice!', '我把饭烧焦了！'], ['spill', '洒出', 'He spilt the soup.', '他把汤洒了。'], ['smell', '闻到；气味', 'I smelt smoke.', '我闻到了烟味。']],
      note: 'Mime each verb. The class guesses the word before you turn the card.' },
    { k: 'scene', min: 1.5, bg: 'canteen', time: 'evening', cast: [['hao', 'shrug', 'worried', 420], ['grace', 'hips', 'surprised', 800], ['kavi', 'hold', 'think', 1180]],
      lines: [['grace', 'Zi Hao! What happened in here?', '子豪！这里发生了什么事？'], ['hao', 'I was frying noodles when my phone rang.', '我正在炒面的时候，手机响了。'], ['kavi', 'And while you were talking, the noodles burnt.', '你在讲电话的时候，面就烧焦了。'], ['hao', 'I wasn’t talking! I was watching a cooking video.', '我没在讲电话！我在看烹饪影片。'], ['grace', 'You were watching a cooking video and you burnt the food?', '你一边看烹饪影片，一边把食物烧焦？'], ['hao', 'Yes. The video was very good.', '对。那个影片真的很好看。']],
      ask: { q: ['What was Zi Hao doing when the noodles burnt?', '面烧焦的时候，子豪正在做什么？'], opts: ['Talking on the phone', 'Watching a video', 'Chopping onions'], ans: 1, why: ['He says “I was watching a cooking video.”', '他说：“我在看烹饪影片。”'] },
      note: 'After listening, ask pupils to find every was or were with -ing.' },
    { k: 'rule', min: 1, title: ['A long action was going on. A short action happened.', '长动作用 was/were + -ing，短动作用一般过去时'],
      rows: [['I *was cooking* when the phone *rang*.', '电话响的时候，我正在煮东西。'], ['They *were eating* when it *started* to rain.', '他们正在吃饭时，开始下雨了。'], ['While she *was chopping*, she *cut* her finger.', '她切菜的时候，切到了手指。'], ['*Were* you *sleeping* when I *called*?', '我打电话的时候，你正在睡觉吗？']],
      tip: ['Use while before the long action and when before the short one.', 'while 接长动作，when 常接短动作。'],
      note: 'Draw a long line for the long action and cut it with a cross for the short one.' },
    { k: 'sort', min: 1, q: ['Long action or short action?', '是长动作还是短动作？'], bins: [['Long', '正在进行', 'Stretch your arms wide', '张开双臂'], ['Short', '突然发生', 'Clap once', '拍一下手']],
      items: [['was boiling', 0, '正在煮沸'], ['dropped', 1, '掉了'], ['rang', 1, '响了'], ['were waiting', 0, '正在等待'], ['was raining', 0, '正在下雨'], ['broke', 1, '破了']],
      note: 'Go faster each time. The clap should sound like one clap.' },
    { k: 'build', min: 1, items: [{ zh: '他们正在吃饭时，灯熄了。', words: ['They', 'were', 'eating', 'when', 'the', 'lights', 'went', 'out.'] }, { zh: '我在煮汤的时候，我的弟弟打翻了牛奶。', words: ['While', 'I', 'was', 'cooking', 'soup,', 'my', 'brother', 'spilt', 'the', 'milk.'] }],
      note: 'Ask which part is the long action before anyone taps.' },
    { k: 'quiz', min: 1.5, hero: 'q3', items: [
      { q: 'I ___ dinner when you called.', opts: ['cooked', 'was cooking', 'am cooking'], ans: 1, why: ['Cooking was already going on.', '煮饭是正在进行的长动作'] },
      { q: 'We were eating when the bell ___.', opts: ['rang', 'was ringing', 'rings'], ans: 0, why: ['The bell is the short action.', '铃响是短动作'] },
      { q: 'What ___ you doing at 8 p.m.?', opts: ['was', 'did', 'were'], ans: 2, why: ['you goes with were', 'you 要用 were'] },
      { q: '___ she was chopping onions, she cried.', opts: ['While', 'During', 'Then'], ans: 0, why: ['while + a full sentence', 'while 后面接完整句子'] }],
      note: 'Agent Mei needs four correct answers. Pupils show 1, 2 or 3 fingers.' },
    { k: 'talk', min: 1, sec: 45, q: ['Tell your partner about a kitchen disaster. True or invented!', '告诉同伴一个厨房灾难。真的、编的都可以！'],
      frames: [['I was ___ing when ___.', '我正在……的时候，……'], ['While I was ___ing, my ___.', '我正在……时，我的……'], ['What happened next?', '接下来发生了什么？']],
      note: 'The listener must ask one question. Choose one story for the class.' },
    { k: 'exit', min: .5, q: ['Finish the story in one sentence.', '用一句话写完这个故事。'], frame: ['While Zi Hao was ___ing, a Smudge ___.', '子豪正在……的时候，一只墨渣怪……'],
      model: ['While Zi Hao was washing the pan, a Smudge ate all the noodles.', '子豪正在洗锅的时候，一只墨渣怪把面全吃光了。'], who: ['hao', 'shrug', 'laugh'],
      note: 'Check two things only: was + -ing, and a past simple verb.' }
  ]
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
