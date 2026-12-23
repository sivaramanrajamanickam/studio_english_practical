/* Topic slides, Form 1. One 10-minute deck per weekly lesson. Titles and standards are looked up in the scheme by id. */
(function (g) {
const D = (g.BQ = g.BQ || {}).DECKS = (g.BQ.DECKS || {});
D.L1008 = {
  goal: ['I can say what I like and what I don’t like.', '我会说我喜欢什么、不喜欢什么。'],
  slides: [
    { k: 'open', min: .5, bg: 'canteen', time: 'day', cast: [['jun', 'idle', 'worried', 960], ['aiman', 'wave', 'laugh', 1330]],
      hook: ['Jun Wei is new. He wants a friend. What can he say?', '俊伟是新生。他想交朋友。他可以说什么？'],
      note: 'Ask the question and take two answers. Mandarin answers are fine here.' },
    { k: 'vote', min: 1, q: ['Which one do you like best?', '你最喜欢哪一个？'],
      opts: [['Football', '足球'], ['Video games', '电子游戏'], ['Drawing', '画画'], ['Music', '音乐']],
      say: ['I like ___ best.', '我最喜欢……'],
      note: 'Pupils put up their hands. Tap + to count. Each pupil says the sentence before the hand counts.' },
    { k: 'words', min: 1, items: [['like', '喜欢', 'I like music.', '我喜欢音乐。'], ['love', '很喜欢；热爱', 'I love football!', '我非常喜欢足球！'], ['don’t like', '不喜欢', 'I don’t like durian.', '我不喜欢榴梿。'], ['enjoy', '享受；喜欢做', 'I enjoy fixing things.', '我喜欢修东西。'], ['hobby', '爱好', 'My hobby is drawing.', '我的爱好是画画。'], ['interested in', '对……感兴趣', 'I am interested in planes.', '我对飞机感兴趣。']],
      note: 'Say the word together, guess the meaning, then tap the card to check.' },
    { k: 'scene', min: 1.5, bg: 'canteen', time: 'day', cast: [['jun', 'hold', 'happy', 420], ['aiman', 'point', 'laugh', 800], ['mei', 'think', 'neutral', 1180]],
      lines: [['aiman', 'Hi, Jun Wei! What do you like doing?', '嗨，俊伟！你喜欢做什么？'], ['jun', 'I like making model planes.', '我喜欢做模型飞机。'], ['aiman', 'Cool! I love football. Do you like football?', '真酷！我非常喜欢足球。你喜欢足球吗？'], ['jun', 'Yes, I do. But I don’t like running!', '喜欢。可是我不喜欢跑步！'], ['mei', 'Me too! I don’t like running. I enjoy reading.', '我也是！我不喜欢跑步。我喜欢看书。'], ['aiman', 'Really? I love running!', '真的吗？我最爱跑步！']],
      ask: { q: ['Who agrees with Jun Wei about running?', '关于跑步，谁和俊伟的想法一样？'], opts: ['Aiman', 'Mei Ling', 'Nobody'], ans: 1, why: ['Mei Ling says “Me too!”', '美玲说“我也是！”'] },
      note: 'Listen once without stopping. Then three pupils read the parts.' },
    { k: 'rule', min: 1, title: ['After like, love and enjoy, add -ing to the verb', '在 like、love、enjoy 后面，动词要加 -ing'],
      rows: [['I like *playing* games.', '我喜欢玩游戏。'], ['She enjoys *reading*.', '她喜欢看书。'], ['He doesn’t like *running*.', '他不喜欢跑步。'], ['Do you like *drawing*?', '你喜欢画画吗？']],
      tip: ['He, she, it: likes, loves, enjoys.', '主语是 he、she、it 时，动词要加 s。'],
      note: 'Reveal one line at a time. Pupils say the bold word louder.' },
    { k: 'sort', min: 1, q: ['Listen, then show it with your arms!', '听一听，用手臂表示！'], bins: [['Like', '喜欢', 'Both hands up', '举起双手'], ['Don’t like', '不喜欢', 'Cross your arms', '双手交叉']],
      items: [['I enjoy cooking.', 0, '我喜欢煮东西。'], ['I don’t like loud music.', 1, '我不喜欢吵闹的音乐。'], ['I’m not interested in chess.', 1, '我对国际象棋不感兴趣。'], ['I love my school club!', 0, '我非常喜欢我的学会！'], ['I hate getting up early.', 1, '我讨厌早起。'], ['I’m interested in robots.', 0, '我对机器人感兴趣。']],
      note: 'Pupils move first. Then you tap the box they chose.' },
    { k: 'build', min: 1, items: [{ zh: '我喜欢打篮球。', words: ['I', 'like', 'playing', 'basketball.'] }, { zh: '她不喜欢游泳。', words: ['She', 'doesn’t', 'like', 'swimming.'] }, { zh: '你喜欢看漫画吗？', words: ['Do', 'you', 'like', 'reading', 'comics?'] }],
      note: 'Pupils stay seated. The class calls out the next word and you tap it.' },
    { k: 'quiz', min: 1.5, hero: 'q1', items: [
      { q: 'I like ___ badminton.', opts: ['play', 'playing', 'plays'], ans: 1, why: ['like + verb-ing', 'like 后面的动词加 -ing'] },
      { q: 'He ___ like cats.', opts: ['don’t', 'doesn’t', 'isn’t'], ans: 1, why: ['He goes with doesn’t.', 'he 要用 doesn’t'] },
      { q: '“I love music.” “Me ___!”', opts: ['too', 'also', 'same'], ans: 0, why: ['Me too! means you agree.', 'Me too! 表示“我也是”'] },
      { q: 'I’m interested ___ planes.', opts: ['on', 'at', 'in'], ans: 2, why: ['We always say interested in.', '固定搭配：interested in'] }],
      note: 'Pupils show 1, 2 or 3 fingers together. Tap the answer most of them chose.' },
    { k: 'talk', min: 1, sec: 45, q: ['Find a friend who likes the same thing as you.', '找一个和你有相同爱好的朋友。'],
      frames: [['Do you like ___ing?', '你喜欢……吗？'], ['Yes, I do. / No, I don’t.', '喜欢。／不喜欢。'], ['Me too! / Really? I don’t.', '我也是！／真的吗？我不喜欢。']],
      note: 'Pupils stay seated and ask the people beside, in front and behind. Start the timer.' },
    { k: 'exit', min: .5, q: ['Write one like and one dislike.', '写一件你喜欢的事和一件你不喜欢的事。'], frame: ['I like ___, but I don’t like ___.', '我喜欢……，但是我不喜欢……。'],
      model: ['I like making model planes, but I don’t like running.', '我喜欢做模型飞机，但是我不喜欢跑步。'], who: ['jun', 'cheer', 'happy'],
      note: 'Collect the slips at the door, or let pupils read theirs to a partner.' }
  ]
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
