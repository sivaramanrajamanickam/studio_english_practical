/* The Flaming Mountain: a 30-minute English quest for one hall. Retold from Journey to the West, Chapter 10 of the studio's book.
   Everything that is said, asked and shown is here. Lines are [who, English, Mandarin, how to say it]. */
(function (g) {
const N = 'narr', M = 'wukong', T = 'tang', P = 'bajie', S = 'sandy', F = 'fanlady', B = 'bull';
const CAST = {
  narr: ['White Dragon', '小白龙', '#8fd3e8'], wukong: ['Sun Wukong', '孙悟空', '#ffc531'], tang: ['Tang Sanzang', '唐三藏', '#ff9f7a'], bajie: ['Zhu Bajie', '猪八戒', '#8fb4ff'],
  sandy: ['Sha Wujing', '沙悟净', '#ff8a70'], fanlady: ['Princess Iron Fan', '铁扇公主', '#7fe0a0'], bull: ['Bull Demon King', '牛魔王', '#d9a6ff'], host: ['Quest Master', '主持人', '#ffffff']
};
const SQUADS = [['Cloud Riders', '筋斗云队', '#3aa0ff'], ['Golden Staffs', '金箍棒队', '#f2b01e'], ['White Dragons', '白龙队', '#cfe6f2'], ['Stone Monkeys', '石猴队', '#b98a5a'], ['Iron Fans', '铁扇队', '#2fbf71'], ['River Guards', '流沙队', '#22b8c8'], ['Fire Eyes', '火眼队', '#ff5a36'], ['Jade Eagles', '玉鹰队', '#8fd14f'], ['Moon Runners', '追月队', '#b48cff'], ['Thunder Drums', '雷鼓队', '#ff6fae']];

/* sec: planned length in seconds. The control panel compares it with the clock. */
const q = (id, form, topic, topicZh, en, zh, opts, ans, why, whyZh, x) => Object.assign({ k: 'quiz', id, form, topic, topicZh, en, zh, opts, ans, why, whyZh, time: 20, sec: 63 }, x);
const b = (...a) => q(...a, { fight: 1, time: 15, sec: 45 });
const say = (id, img, music, lines, x) => Object.assign({ k: 'story', id, img, music, lines, sec: Math.round(lines.reduce((t, l) => t + l[1].split(' ').length / 2.3 + 1.1, 0)) }, x);
const act = (n, en, zh, sub, subZh, min, music) => ({ k: 'act', id: 'act' + n, n, en, zh, sub, subZh, min, music, sec: 9 });

const STEPS = [
  { k: 'lobby', id: 'lobby', img: 'poster', music: 'theme', sec: 0, tip: 'Pupils come in and sit with their squads. Press Next when everybody is ready. The clock starts then.' },
  { k: 'rules', id: 'rules', img: 'poster', music: 'theme', sec: 50, tip: 'Read the three rules aloud. Try one practice: “Show me A!”' },

  act(1, 'The Awakening', '觉醒', 'Listen well. The first questions are about this story.', '仔细听，等一下会考你！', 5, 'story'),
  { k: 'video', id: 'v1', src: 'v1', music: 'story', sec: 24, over: [[N, 'My name is White Dragon. I look like a horse, but I was once a prince.', '我叫小白龙。我看起来是一匹马，但我曾经是一位王子。', 'dry, warm storyteller, a little proud'], [N, 'For fourteen years we walked to the West. No day was hotter than this one.', '我们向西走了十四年。没有哪一天比这一天更热。', 'storyteller, slow and mysterious']] },
  say('s1', 'road', 'story', [
    [P, 'It is autumn! Why is it so hot? I am a roast pig with shoes on!', '都秋天了，怎么还这么热？我成了一只穿鞋的烤猪！', 'whining, comic, out of breath'],
    [S, 'The rocks are red. Even the river has gone.', '石头都红了，连河也干了。', 'deep, quiet, worried'],
    [T, 'That is the Flaming Mountain. Our road goes through the fire.', '那就是火焰山。我们的路要穿过大火。', 'gentle, serious'],
    [P, 'Then let us go home! There is food at home!', '那我们回家吧！家里有好吃的！', 'pleading, comic'],
    [T, 'And where are the holy books, Bajie?', '八戒，那真经在哪里呢？', 'calm, kind'],
    [P, 'Behind the fire.', '在大火的后面。', 'small, sulky'],
    [T, 'Then that is where we must go.', '那我们就必须去那里。', 'quiet and brave']]),
  say('s2', 'rock', 'story', [
    [M, 'Every fire has an end, Master! Who can put this one out?', '师父，再大的火也有灭的时候！谁能灭掉它？', 'cocky, bright, fearless young hero'],
    [T, 'Only Princess Iron Fan. Her magic fan is stronger than any fire. But she hates visitors.', '只有铁扇公主。她的宝扇比什么火都厉害。可是她讨厌客人。', 'worried'],
    [M, 'A fan? Easy! I will borrow it and be back before lunch!', '一把扇子？小意思！我去借来，午饭前就回来！', 'laughing, over-confident'],
    [N, 'I said nothing. But I knew something that Monkey had forgotten.', '我什么也没说。但我知道一件悟空忘了的事。', 'low, thoughtful, to himself'],
    [N, 'The princess had a son. And Monkey was the reason he was gone.', '公主有一个儿子。而他离开家，正是因为悟空。', 'low, sad']]),
  q('q1', 'Forms 1 to 3', 'Listening', '听力', 'Why must the travellers cross the Flaming Mountain?', '他们为什么必须翻过火焰山？', ['They are looking for food.', 'The princess invited them.', 'The holy books are behind the fire.', 'They have lost their horse.'], 2, 'Bajie said the books are “behind the fire”.', '八戒说：真经“在大火的后面”。'),
  q('q2', 'Form 1', 'Vocabulary', '词汇', 'Monkey wants to BORROW the fan. What does “borrow” mean?', '悟空想 borrow 扇子。borrow 是什么意思？', ['to use something and give it back', 'to pay money for something', 'to break something', 'to take something and keep it'], 0, 'Borrow 借入: you use it, and then you return it.', 'borrow 是“借”：用完要还。拿走不还叫 steal。'),

  act(2, 'The Knowledge Trials', '智慧试炼', 'Strong words open the gate.', '用有力的英语打开大门！', 7, 'mystery'),
  say('s3', 'gate', 'mystery', [
    [F, 'Stop! Who is knocking at my gate?', '站住！是谁在敲我的门？', 'proud, sharp, commanding woman'],
    [M, 'Sister, it is me, Sun Wukong! Can I have your fan?', '嫂子，是我，孙悟空！扇子能给我吗？', 'cheerful, careless'],
    [F, 'You! You took my son away from me. Now you want my fan too?', '是你！你害我和儿子分开，现在还想要我的扇子？', 'furious, voice shaking']], { cut: F }),
  say('s4', 'mother', 'sad', [
    [M, 'He is safe, sister. He lives on a beautiful island now.', '嫂子，他很平安。他现在住在一座美丽的岛上。', 'softer, unsure'],
    [F, 'Safe? Every night I put three bowls on the table. Every morning, one bowl is still full.', '平安？每天晚上，我在桌上放三只碗。每天早上，总有一碗还是满的。', 'very quiet, holding back tears'],
    [N, 'For the first time in his life, Monkey had no clever answer.', '悟空生平第一次，说不出一句俏皮话。', 'soft, slow'],
    [F, 'Words are easy, monkey. Answer my trials. If your words are strong, my gate will open.', '说话容易，猴子。来接受我的试炼吧。你的话够有力，我的门就会开。', 'cold and proud again']]),
  q('q3', 'Form 1', 'Vocabulary', '词汇', 'The princess is FURIOUS. She is…', '公主 furious，她……', ['very tired', 'very angry', 'very hungry', 'very shy'], 1, 'Furious is stronger than angry. 愤怒的', 'furious 比 angry 更强烈：愤怒至极。'),
  q('q4', 'Form 1', 'Comparing', '比较级', 'Complete: “This fire is ____ than the sun!”', '填空：这火比太阳还热！', ['hot', 'more hot', 'hottest', 'hotter'], 3, 'Short word + er + than: hot, hotter than.', '短的形容词加 -er，再用 than：hotter than。'),
  q('q5', 'Form 1', 'Past simple', '一般过去时', 'Fix it: “Yesterday we WALK for ten hours.”', '改错：昨天我们走了十个小时。', ['walked', 'walking', 'walks', 'will walk'], 0, '“Yesterday” tells us it is past: walk, walked.', '看到 yesterday，动词用过去式：walked。'),
  q('q6', 'Forms 1 and 2', 'Polite requests', '礼貌请求', 'Which sentence is the most POLITE?', '哪一句话最有礼貌？', ['Give me your fan!', 'I want your fan now.', 'Could I borrow your fan, please?', 'Your fan. Quickly.'], 2, '“Could I …, please?” is polite. Monkey should try it!', '“Could I …, please?” 最礼貌。悟空该学学！'),
  q('q7', 'Forms 2 and 3', 'Present perfect', '现在完成时', 'Complete: “I ____ my son for three years.”', '填空：我已经三年没有见到儿子了。', ['am not see', 'haven’t seen', 'not seen', 'hasn’t seen'], 1, 'I have not seen → I haven’t seen … for three years.', '从过去一直到现在：I haven’t seen …。'),
  q('q8', 'Form 3', 'First conditional', '第一条件句', 'Complete: “If you wave the fan, the fire ____ out.”', '填空：如果你扇一下，火就会灭。', ['went', 'going', 'gone', 'will go'], 3, 'If + present, … will + verb.', 'If + 一般现在时，后面用 will + 动词原形。'),

  act(3, 'Choose Your Destiny', '选择命运', 'You decide what happens next.', '下一步，由你们决定！', 6, 'mystery'),
  say('s5', 'gate', 'mystery', [
    [F, 'Your words are strong. The gate is open. But the fan is still mine.', '你的话很有力，门开了。但扇子还是我的。', 'proud, a little impressed'],
    [M, 'Hmm. What should I do now? Friends, help me!', '嗯……我现在该怎么办？朋友们，帮帮我！', 'thinking aloud, then calling to a big crowd']]),
  { k: 'vote', id: 'vote', img: 'gate', music: 'vote', sec: 110, en: 'What should Monkey do?', zh: '悟空该怎么做？', frame: 'We should ____ because ____.', frameZh: '我们应该……，因为……。',
    opts: [['Say sorry first', '先道歉', 'Listen to a mother’s pain.', '倾听一位母亲的伤心', '#2fbf71'], ['Play a trick', '用妙计', 'Turn into a fly and hide in her tea.', '变成小飞虫，钻进她的茶里', '#b48cff'], ['Stand and fight', '正面迎战', 'Face the wind of the magic fan.', '迎战宝扇的神风', '#ff5a36']],
    tip: 'Give 30 seconds to talk. Ask two or three spokespersons for a reason with the sentence on the screen (+50 each). Then all squads hold up A, B or C and you tap the count.' },
  { k: 'branch', id: 'branch', sec: 60, ways: [
    [say('a1', 'sorry', 'sad', [
      [M, 'I only said he was safe. I did not ask how you felt. I am sorry, sister.', '我只说他平安，却从没问过你的感受。嫂子，对不起。', 'honest, quiet, ashamed'],
      [F, 'Three years. And you are the first one to say it.', '三年了。你是第一个对我说这句话的人。', 'surprised, moved, close to tears'],
      [M, 'When the road is open, I will carry your letter to him myself.', '等路通了，我亲自把你的信带给他。', 'sincere, warm']]),
     { k: 'video', id: 'va', src: 'va', music: 'sad', sec: 12, over: [[F, 'Then take the fan. But hurry, before my husband…', '那你拿去吧。快一点，别等我丈夫……', 'soft, then suddenly afraid']] },
     say('a2', 'bullcome', 'battle', [
      [B, 'WHO MADE MY WIFE CRY?', '是谁把我妻子弄哭了？', 'giant monster roar, enraged']], { gift: ['Power of Kindness', '善良之力', 'The ultimate attack starts at 30%.', '必杀技从 30% 开始。', 'kind'] })],
    [say('b1', 'tea', 'fun', [
      [M, 'I am a tiny fly in your teacup, sister. Drink up!', '嫂子，我是你茶杯里的一只小飞虫。快喝吧！', 'tiny, giggling, naughty'],
      [F, 'What is that voice? Oh! My stomach!', '什么声音？哎哟！我的肚子！', 'startled, then in comic pain'],
      [M, 'Lend me the fan, and I will stop dancing!', '把扇子借我，我就不跳舞了！', 'laughing, sing-song'],
      [F, 'Take it! Take it and go!', '拿去！拿了快走！', 'desperate']]),
     { k: 'video', id: 'vb', src: 'vb', music: 'battle', sec: 12, over: [[M, 'One wave! Wait, the fire is bigger! This fan is a fake!', '扇一下！等等，火更大了！这把扇子是假的！', 'triumphant, then shocked and shouting']] },
     say('b2', 'bullcome', 'battle', [
      [N, 'He had tricked her. So she had tricked him.', '他骗了她，所以她也骗了他。', 'dry, amused'],
      [B, 'WHO PLAYED GAMES IN MY HOUSE?', '是谁在我家里捣乱？', 'giant monster roar, enraged']], { gift: ['Quick Mind', '机智之力', 'The Bull starts with less power.', '牛魔王一开始就少了一截体力。', 'trick'] })],
    [{ k: 'video', id: 'vc', src: 'vc', music: 'battle', sec: 12, over: [[F, 'Fly away, little leaf!', '飞走吧，小树叶！', 'fierce shout'], [M, 'Whoa! Stop blowing!', '哇！别扇了！', 'yelling, being blown far away']] },
     say('c1', 'gate', 'fun', [
      [N, 'He flew all night. Far away, an old hermit gave him a pill that no wind can move.', '他飞了整整一夜。在很远的地方，一位老仙人给了他一颗定风丹。', 'storyteller, amused'],
      [M, 'I am back, sister! Blow again! See? I am not moving!', '嫂子，我回来啦！再扇一次！看，我一动不动！', 'cheeky, triumphant'],
      [B, 'THEN TRY TO MOVE ME!', '那你来推推我试试！', 'giant monster roar, enraged']], { gift: ['Iron Feet', '定风之力', 'A shield stops the Bull’s first attack.', '护盾能挡住牛魔王的第一次攻击。', 'shield'] })]] },
{ k: 'moves', id: 'moves', music: 'fun', sec: 28, en: 'Learn the moves', zh: '先学动作', pick: [2, 3, 4, 7], tip: 'Everybody stands. Press Next for each move and do it with them, four times each.' },
  { k: 'song', id: 'song', sec: 82, en: 'Wave the Fan!', zh: '扇一扇！', tip: 'Everybody sings and moves. The song charges Monkey’s power for the battle. Press Next to end it early.' },

  act(4, 'The Ultimate Battle', '终极决战', 'More right answers: Monkey strikes. More wrong answers: the Bull strikes!', '答对的队多，悟空出招；答错的队多，牛魔王出招！', 8, 'battle'),
  { k: 'video', id: 'v2', src: 'v2', music: 'battle', sec: 20, over: [[B, 'You broke my family, little brother. Now you will never pass!', '小兄弟，你拆散了我的家。现在，你休想过去！', 'huge, deep, slow menace'], [M, 'We were brothers once. Please, let us pass.', '我们曾经是兄弟。请让我们过去吧。', 'brave, sad'], [B, 'NO!', '休想！', 'giant roar']] },
  b('f1', 'Form 1', 'Opposites', '反义词', 'The opposite of WEAK is…', 'weak 的反义词是……', ['small', 'strong', 'slow', 'soft'], 1, 'weak 弱 ↔ strong 强', ''),
  b('f2', 'Form 1', 'Present continuous', '现在进行时', '“Look! The Bull ____!”', '看！牛魔王正冲过来！', ['is coming', 'are coming', 'coming', 'come'], 0, 'Now: is + coming.', '正在发生：is + 动词 -ing。'),
  b('f3', 'Form 1', 'Sequence words', '顺序词', '“First, he ran. ____, he jumped.”', '他先跑，然后跳。', ['Because', 'But', 'Or', 'Then'], 3, 'First … Then … Finally …', '讲故事的顺序：First、Then、Finally。'),
  b('f4', 'Forms 1 and 2', 'Modal verbs', '情态动词', '“You ____ touch the fire! It is dangerous!”', '你绝对不可以碰火！很危险！', ['can', 'should', 'mustn’t', 'must'], 2, 'mustn’t = do not do it! 禁止', ''),
  { k: 'video', id: 'v3', src: 'v3', music: 'boss', sec: 14, phase: 2, over: [[B, 'ENOUGH! NOW YOU WILL SEE MY TRUE FORM!', '够了！现在让你看看我的真身！', 'giant roar, growing bigger']] },
  b('f5', 'Forms 1 and 2', 'Superlatives', '最高级', '“He is the ____ demon in the land!”', '他是天下最强的妖王！', ['strong', 'stronger', 'strongest', 'more strong'], 2, 'the + strongest: number one of all.', '三者以上比较：the + -est。'),
  b('f6', 'Forms 2 and 3', 'For or since', 'for 还是 since', '“We have walked ____ ten years.”', '我们已经走了十年。', ['for', 'since', 'ago', 'from'], 0, 'for + how long. since + when it began.', 'for 加一段时间；since 加起点。'),
  b('f7', 'Form 2', 'Passive voice', '被动语态', '“The village ____ by the fire last night.”', '昨晚，村子被大火烧毁了。', ['burning', 'burn', 'is burn', 'was burnt'], 3, 'The village did nothing: was + burnt.', '被动：was + 过去分词。'),
  b('f8', 'Form 3', 'Adverbs of manner', '方式副词', '“Monkey fought ____.”', '悟空勇敢地战斗。', ['brave', 'bravely', 'bravery', 'braver'], 1, 'How did he fight? brave + ly = bravely.', '修饰动词用副词：bravely。'),
  { k: 'result', id: 'res', img: 'arena', music: 'charge', sec: 14, tip: 'The leader of the battle needs fewer words in the last test.' },
  say('s6', 'tired', 'sad', [
    [M, 'My arms are heavy. My staff is heavy. He is so strong.', '我的手臂好重，金箍棒也好重。他太强了。', 'exhausted, breathing hard, whispering to himself'],
    [T, 'Wukong! Look behind you. You are not alone.', '悟空！看看你身后。你不是一个人。', 'calling out, full of trust'],
    [M, 'Two hundred friends! Then lend me your words, all of you!', '两百位朋友！那就把你们记住的单词借给我！', 'hope rising to a heroic shout']]),
  { k: 'recall', id: 'recall', img: 's6_2', music: 'charge', sec: 100, en: 'Word power!', zh: '单词之力！', lead: 'Say an English word from our story. Every new word is power for his staff!', leadZh: '说出故事里的一个英文单词。每个新单词，都给金箍棒加一份力量！', tip: 'Set the number of words and the time, then press Start. Point at one squad after another: one pupil, one word, no word twice. Press +1 (or Space) for every good word. The leader of the battle needs fewer words.' },
  { k: 'branch', id: 'last', on: 'win', sec: 20, ways: [[  { k: 'video', id: 'v4', src: 'v4', music: 'boss', sec: 16, ko: 1, over: [[M, 'TAKE THIS! GREAT SAGE, EQUAL TO HEAVEN!', '接招！齐天大圣在此！', 'epic heroic battle shout']] }],
    [say('lo', 'lo_0', 'sad', [
      [B, 'IS THAT ALL, MONKEY?', '猴子，你就这点本事吗？', 'giant monster roar, laughing, clear words'],
      [M, 'I have no more strength. But I do not want to fight you, brother.', '我没有力气了。可是大哥，我不想和你打。', 'exhausted, honest, sad'],
      [N, 'The Bull lifted his hoof. And then, somebody ran between them.', '牛魔王抬起了蹄子。就在这时，有人冲到了他们中间。', 'tense, then surprised']], { lost: 1 })]] },

  act(5, 'The Legendary Ending', '传奇结局', 'One fire is out. One is still burning.', '一场火灭了，还有一场在心里。', 4, 'warm'),
  say('s7', 'beg', 'sad', [
    [F, 'Stop! Please! I have lost a son. I will not lose a husband too.', '住手！求求你！我已经失去了儿子，不能再失去丈夫。', 'running, desperate, crying out'],
    [B, 'I was so angry that I forgot to be sad with you.', '我只顾着生气，忘了陪你一起难过。', 'deep, broken, gentle'],
    [F, 'Here is the real fan. Wave it, and let it rain for everyone.', '这是真正的宝扇。扇吧，让大家都淋到这场雨。', 'calm, tired, kind']]),
  { k: 'count', id: 'count', img: 'fanup', music: 'charge', sec: 25, en: 'Wave with Monkey!', zh: '和悟空一起扇！', lead: 'Wave your arms and count with him.', leadZh: '挥动双臂，一起数！', words: ['ONE!', 'TWO!', 'THREE!'], tip: 'Everybody waves both arms. Press Next (or Space) for each wave: one, two, three.' },
  { k: 'video', id: 'v5', src: 'v5', music: 'warm', sec: 18, over: [[N, 'And then, for the first time in a hundred years, it rained.', '然后，一百年来第一次，下雨了。', 'full of quiet wonder']], },
  { k: 'video', id: 'v6', src: 'v6', music: 'warm', sec: 12, loop: 1, ask: ['Make the rain! Tap two fingers on your hand.', '一起“下雨”！用两根手指轻拍手心。'], tip: 'Start softly with two fingers, then the whole hand, then softly again. Press Next to go on.' },
  say('s8', 'back', 'warm', [
    [M, 'Your fan, sister. I said “borrow”. So I am bringing it back.', '嫂子，你的扇子。我说的是“借”，所以我来还了。', 'respectful, warm'],
    [F, 'You kept your word, Sun Wukong. Thank you.', '你说话算数，孙悟空。谢谢你。', 'gentle, forgiving'],
    [N, 'She walked home. And that night, she left the door open.', '她走回家去。那天晚上，她没有关门。', 'soft, slow, final']]),
  q('q9', 'Forms 1 to 3', 'The message', '故事的道理', 'What did Monkey learn?', '悟空学到了什么？', ['Kind words can open a closed door.', 'A trick is always the best way.', 'Never ask anybody for help.', 'The strongest person is always right.'], 0, 'And he kept his promise: he brought the fan back.', '善意的话能打开紧闭的门；答应的事要做到。', { time: 12, sec: 45 }),
  { k: 'words', id: 'words', img: 'back', music: 'warm', sec: 25, en: 'Words you won today', zh: '今天赢得的单词', list: [['borrow', '借（入）'], ['furious', '愤怒的'], ['hotter than', '比……更热'], ['could I …, please?', '我可以……吗？'], ['mustn’t', '绝对不可以'], ['the strongest', '最强的'], ['bravely', '勇敢地'], ['keep your word', '说话算数']], tip: 'Say each word once. Everybody repeats it. Then tell a neighbour your favourite one.' },
  { k: 'board', id: 'board', img: 'poster', music: 'drum', sec: 45, final: 1, tip: 'Press Next for third place, second place, and the champions.' },
  { k: 'secret', id: 'secret', need: .5, sec: 20, step: say('x1', 'corn', 'fun', [
    [P, 'What? The fire is out? But my corn is only half cooked!', '什么？火灭了？可我的玉米才烤到一半！', 'outraged, comic'],
    [S, 'Brother, you are still holding the fake fan.', '师兄，你手里还拿着那把假扇子呢。', 'deadpan'],
    [P, 'Oh! Then one little wave…', '哦！那就轻轻扇一下……', 'sly, delighted'],
    [M, 'BAJIE! NO!', '八戒！不要！', 'screaming in the distance']]) },
  { k: 'end', id: 'end', img: 'poster', music: 'theme', sec: 10, en: 'Quest complete', zh: '任务完成', sub: 'Keep your word. Be kind. Speak bravely.', subZh: '说话算数，心怀善意，勇敢开口。' }
];
/* words of the story for the last test: for the teacher, and shown when the time is over */
const WORDS = [['fire', '火'], ['mountain', '山'], ['fan', '扇子'], ['princess', '公主'], ['monkey', '猴子'], ['road', '路'], ['river', '河'], ['rock', '岩石'], ['autumn', '秋天'], ['hot', '热'], ['borrow', '借'], ['visitor', '客人'], ['gate', '大门'], ['son', '儿子'], ['husband', '丈夫'], ['wife', '妻子'], ['brother', '兄弟'], ['family', '家'], ['safe', '平安'], ['island', '岛'], ['bowl', '碗'], ['table', '桌子'], ['answer', '回答'], ['strong', '强'], ['weak', '弱'], ['furious', '愤怒'], ['sorry', '对不起'], ['letter', '信'], ['trick', '计谋'], ['voice', '声音'], ['stomach', '肚子'], ['dance', '跳舞'], ['wind', '风'], ['demon', '妖怪'], ['fight', '战斗'], ['bravely', '勇敢地'], ['dangerous', '危险'], ['village', '村子'], ['heavy', '重'], ['friend', '朋友']];
/* questions kept back for a tie, or when there is time left */
const SPARE = [
  q('x9', 'Form 3', 'Already or yet', 'already 还是 yet', '“Monkey has ____ found the fan. It is in his hand!”', '悟空已经找到扇子了，就在他手里！', ['yet', 'already', 'ago', 'ever'], 1, 'already = before now. yet comes at the end of “not” sentences and questions.', 'already 表示“已经”；yet 多用在否定句和疑问句句末。'),
  q('x10', 'Forms 1 and 2', 'Much or many', 'much 还是 many', '“There isn’t ____ water in the river.”', '河里没有多少水了。', ['many', 'a', 'much', 'few'], 2, 'Water cannot be counted: much water.', 'water 不可数，用 much。'),
  q('x11', 'Form 2', 'Going to', 'be going to', '“Dark clouds! It ____ rain.”', '乌云来了！快要下雨了。', ['is going to', 'going to', 'are going to', 'goes to'], 0, 'We can see it coming: is going to rain.', '看得出马上要发生：is going to。')];
/* The song, one entry for every two bars (3.75 s): [starts at, English, Mandarin, move, first word of the move in both languages] */
const MOVES = [['March!', '踏步走！'], ['Wipe your face!', '擦擦汗！'], ['Wave the fan!', '挥扇子！'], ['Stamp your feet!', '踩踩脚！'], ['Punch the sky!', '拳头冲天！'], ['Hand on heart!', '手放心上！'], ['Open your arms!', '张开双手！'], ['Make the rain!', '手指下雨！']];
const T0 = 7.5, BAR2 = 3.75, SONG = [['March, march, march to the west!', '', 0], ['', '走走走，我们向西走！', 0], ['Hot, hot, hot, but we do our best!', '', 1], ['', '热热热，也不会回头！', 1],
  ['Wave, wave, wave the fan!', '扇一扇，扇一扇！', 2], ['Stamp your feet, yes, you can!', '踩踩脚，你最棒！', 3], ['Punch the sky and shout it loud: we are brave and we are proud!', '', 4], ['', '我们勇敢，我们最强！', 4],
  ['Hand on heart, say “I’m sorry.”', '', 5], ['', '手放心上，说对不起。', 5], ['Open arms, end the worry.', '', 6], ['', '张开双手，我们在一起。', 6],
  ['Wave, wave, wave the fan!', '扇一扇，扇一扇！', 2], ['Stamp your feet, yes, you can!', '踩踩脚，你最棒！', 3], ['Punch the sky and shout it loud: we are brave and we are proud!', '', 4], ['', '我们勇敢，我们最强！', 4],
  ['Rain, rain, rain come down!', '下雨啦！', 7], ['Rain, rain, rain come down!', '下雨啦！', 7]].map((l, i) => [T0 + i * BAR2 - .3, ...l]);
/* where a face is in a picture, from 0 to 1, so that the camera can go to whoever speaks */
const FACES = { road: { wukong: [.36, .45], tang: [.6, .2], bajie: [.7, .44], sandy: [.82, .3] }, rock: { wukong: [.28, .2], narr: [.72, .42] }, gate: { wukong: [.28, .38], fanlady: [.7, .28] }, mother: { fanlady: [.37, .27], narr: [.6, .6] }, sorry: { wukong: [.41, .45], fanlady: [.66, .22] }, tea: { wukong: [.34, .35], fanlady: [.67, .4] }, bullcome: { bull: [.62, .3], wukong: [.29, .48] }, tired: { wukong: [.51, .25], tang: [.22, .55] }, beg: { fanlady: [.55, .28], bull: [.74, .32], wukong: [.25, .22] }, back: { wukong: [.42, .42], fanlady: [.61, .3], narr: [.82, .45] }, corn: { bajie: [.39, .36], sandy: [.66, .22], wukong: [.84, .22] } };
const HOST = { win: ['Correct!', 'Well done!', 'Brilliant!'], hello: ['Welcome to the Flaming Mountain! Squads, are you ready?', '欢迎来到火焰山！各队准备好了吗？'], show: ['Three, two, one, show!', '三、二、一，举牌！'], ult: ['Ultimate attack!', '必杀技！'], champ: ['And the champions are…', '冠军就是……'] };
g.QUEST = { SONG, MOVES, FACES, title: 'The Flaming Mountain', titleZh: '火焰山大冒险', CAST, SQUADS, STEPS, SPARE, HOST, WORDS };
})(typeof globalThis !== 'undefined' ? globalThis : window);
