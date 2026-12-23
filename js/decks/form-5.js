/* Topic slides, Form 5. */
(function (g) {
const D = (g.BQ = g.BQ || {}).DECKS = (g.BQ.DECKS || {});
D.L5013 = {
  goal: ['I can find details in a long text and use them to support my view.', '我能在长文中找出细节，并用来支持自己的观点。'],
  slides: [
    { k: 'open', min: .5, bg: 'library', time: 'night', cast: [['ethan', 'think', 'think', 960], ['grace', 'hold', 'surprised', 1330]],
      hook: ['A ship is found at sea. Nobody is on board. What happened?', '海上发现了一艘船，船上空无一人。发生了什么事？'],
      note: 'This is a true story. Do not give the date or the name yet.' },
    { k: 'vote', min: 1, q: ['You see an empty ship. Your first thought?', '你看见一艘空船。你的第一个想法是什么？'],
      opts: [['Pirates', '海盗'], ['A storm', '暴风雨'], ['Mutiny', '船员叛变'], ['An accident', '意外']],
      say: ['It could have been ___, because ___.', '可能是……，因为……'],
      note: 'Remember the numbers. You will vote again in your head after the text.' },
    { k: 'words', min: 1, items: [['on board', '在船上', 'Ten people were on board.', '船上有十个人。'], ['cargo', '货物', 'The cargo was still there.', '货物还在船上。'], ['abandon', '弃（船）；抛弃', 'They abandoned the ship.', '他们弃船了。'], ['lifeboat', '救生艇', 'The lifeboat was missing.', '救生艇不见了。'], ['logbook', '航海日志', 'The logbook stopped suddenly.', '航海日志突然中断。'], ['theory', '推测；理论', 'There are many theories.', '有许多种推测。']],
      note: 'Pupils guess from the example sentence first. This is the exam skill.' },
    { k: 'read', min: 2, title: ['The ship with nobody on board', '空无一人的船'],
      paras: [['In November 1872, the Mary Celeste left New York for Italy. Captain Benjamin Briggs was on board with his wife, his young daughter and seven sailors.', '1872年11月，玛丽·赛勒斯特号离开纽约前往意大利。船长本杰明·布里格斯带着妻子、年幼的女儿和七名水手同行。'],
        ['About a month later, another ship found her in the Atlantic Ocean. She was still sailing, but nobody was there. The lifeboat was missing.', '大约一个月后，另一艘船在大西洋上发现了她。她仍在航行，船上却没有人。救生艇不见了。'],
        ['The mystery grew. There was plenty of food and water, and most of the cargo, barrels of alcohol, had not been touched. The last entry in the logbook was nine days old.', '谜团越来越大。船上有充足的食物和水，大部分货物，也就是一桶桶酒精，都没有被动过。航海日志的最后一条记录是九天前写的。'],
        ['One theory is that the captain feared an explosion and ordered everyone into the lifeboat. No one knows for certain. The ten people were never seen again.', '有一种推测认为，船长担心发生爆炸，便命令所有人登上救生艇。没有人能确定。那十个人从此再也没有出现过。']],
      ask: { q: ['Which detail makes pirates unlikely?', '哪一个细节说明不太可能是海盗？'], opts: ['The lifeboat was missing', 'The cargo had not been touched', 'The logbook was nine days old'], ans: 1, why: ['Pirates would have taken the cargo.', '如果是海盗，他们会抢走货物。'] },
      note: 'One paragraph per group. Each group says its paragraph in one sentence. Then ask the question.' },
    { k: 'rule', min: 1, title: ['Support a view with evidence from the text', '用文中的证据支持观点'],
      rows: [['*According to the text*, the lifeboat was missing.', '根据文章，救生艇不见了。'], ['*This suggests that* they left the ship themselves.', '这表明他们是自己离开船的。'], ['It is *unlikely* to be pirates, *since* the cargo was safe.', '不太可能是海盗，因为货物还在。'], ['*However*, we cannot be certain.', '然而，我们不能确定。']],
      tip: ['Detail first, then what it suggests.', '先说细节，再说它说明了什么。'],
      note: 'This is the move from “what” to “so what”. Use it in Paper 1 and in essays.' },
    { k: 'sort', min: 1, q: ['Does the text say it, or is it only a theory?', '这是文章的事实，还是只是推测？'], bins: [['Fact', '事实', 'Hand on your book', '把手放在书上'], ['Theory', '推测', 'Shrug', '耸耸肩']],
      items: [['Seven sailors were on board.', 0, '船上有七名水手。'], ['The captain feared an explosion.', 1, '船长担心发生爆炸。'], ['There was plenty of food.', 0, '船上有充足的食物。'], ['Everyone got into the lifeboat.', 1, '所有人都上了救生艇。'], ['The logbook stopped.', 0, '航海日志中断了。']],
      note: 'Pupils must quote the words that prove it.' },
    { k: 'quiz', min: 1.5, hero: 'q3', items: [
      { q: 'How many people were on the ship?', opts: ['Seven', 'Nine', 'Ten'], ans: 2, why: ['Captain, wife, daughter and seven sailors', '船长、妻子、女儿，加七名水手'] },
      { q: '“Had not been touched” means the cargo was…', opts: ['still there', 'heavy', 'stolen'], ans: 0, why: ['Nobody had taken it.', '没有人动过'] },
      { q: 'Which word shows we are not sure?', opts: ['plenty', 'theory', 'entry'], ans: 1, why: ['A theory is an idea, not proof.', 'theory 是推测，不是证据'] },
      { q: 'What is the writer’s purpose?', opts: ['To sell trips', 'To give safety advice', 'To describe an unsolved mystery'], ans: 2, why: ['The last lines leave the question open.', '结尾没有给出答案'] }],
      note: 'Ask for the paragraph number with every answer.' },
    { k: 'talk', min: 1.5, sec: 75, q: ['What do you think happened? Use two details from the text.', '你认为发生了什么？用文中的两个细节说明。'],
      frames: [['In my view, ___.', '我的看法是……'], ['The text says that ___, which suggests ___.', '文章说……，这表明……'], ['That’s possible, but what about ___?', '有可能，但是……又怎么解释呢？']],
      note: 'Pairs first, then turn to the pair behind. Compare with the vote at the start.' },
    { k: 'exit', min: .5, q: ['Write your theory and one piece of evidence.', '写下你的推测和一个证据。'], frame: ['I believe ___, since the text says that ___.', '我认为……，因为文章说……'],
      model: ['I believe they left in a hurry, since the text says that the lifeboat was missing.', '我认为他们匆忙离开，因为文章说救生艇不见了。'], who: ['ethan', 'point', 'happy'],
      note: 'Read three slips aloud next lesson and let the class judge the evidence.' }
  ]
};
})(typeof globalThis !== 'undefined' ? globalThis : window);
