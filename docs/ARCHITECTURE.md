# Architecture

Plain JavaScript, no build step. `worker/` runs on Cloudflare. `js/` runs in the browser. `js/core.js` and `js/ai.js` run in both, so the point rules and spending limits exist once.

| File | Job |
|---|---|
| `js/core.js` | Project graph, asset hashes and versions, stages, quality checks, points and levels, subtitles, pupil copy |
| `js/anime.js` | The anime design themes. `art.js` picks the theme, this file draws it. A new built-in theme is one entry in `TH`, one in `WASH` and one in `THEMES`. The teacher's own themes are data (collection `themes`), checked by `clean()` and added by `add()` |
| `js/art.js`, `js/world.js`, `js/sound.js` | Drawn characters and places, the fictional school, music and effects |
| `js/player.js` | The six levels, words, act it out, quiz and battle |
| `js/app.js`, `js/project.js` | The teacher's studio |
| `js/ai.js` | Prompts, spending limits, cleaning of AI answers |
| `js/movie.js`, `js/moviestudio.js`, `js/drive-video.js`, `worker/movie.js` | Video Animation: the plan of a film, its page, the script in the teacher's Google account, and the server |
| `js/store.js` | Saved data: the server, a claude.ai page, or this browser |
| `js/class.js`, `js/points.js` | Class screen and phone screen |
| `js/slides.js`, `js/slidemaker.js`, `js/decks/` | Slide player, generator and samples |
| `worker/index.js`, `providers.js`, `mcp.js` | Server, AI companies, Claude connection |

## The asset graph

Every item (scene, line, translation, panel, question) is a node with an identity, a content hash, a version, a status and the hashes of what it was made from. When a source changes, everything made from it becomes **Outdated** and nothing else does. An approved item is never overwritten without the teacher's confirmation.

## Data (D1)

One table: `docs(path TEXT PRIMARY KEY, coll TEXT, data TEXT, rev INTEGER, at INTEGER)`. `data` is JSON. `rev` stops two changes from overwriting each other.

| Path | Holds |
|---|---|
| `projects/<id>`, `graphs/<id>` | Project details, and its graph |
| `history/<id>`, `snaps/<id>` | Older versions |
| `packages/<id>`, `packs/<id>` | Library card, and the approved pupil copy |
| `decks/<lesson>` | Slides: `deck` (approved), `draft`, `old` |
| `classes/<id>` | Name, form, points, log, classroom code, `week`, `from` (points count from this week), `open` (opened early) |
| `characters`, `resources`, `texts`, `images`, `audio` | Characters, references and uploads |
| `films/<id>` | Paid clips: price, state, released or not. The video itself is in the table `films`, in pieces |
| `movies/<id>`, `reels/<id>` | Films of Video Animation: the plan with `classes` and `pub` (what those classes see), and a small record for each video with its Drive file. The videos are only in Google Drive |
| `usage/<month>`, `settings/studio`, `log` | Request counts, limits and level points, activity |
| `meta/*` | Encrypted AI key, sign-in attempts, classroom codes. The browser API cannot read these |

## API

All need the teacher's cookie unless marked. Changes must come from the same site.

| Call | Use |
|---|---|
| `POST /api/login`, `/api/logout`, `GET /api/me` | Sign in. Eight wrong passwords cause a 15-minute wait |
| `GET, PUT, DELETE /api/doc?p=`, `GET /api/list?c=` | Saved data. Saving a class never changes its points |
| `POST /api/award {id, pts, why}`, `/api/step {id, dir}`, `/api/needs {needs}` | Points and levels |
| `POST /api/now {id, kind, item}`, `/api/code {id}` | Choose what the class screen shows. Replace the classroom link |
| `POST /api/ai`, `/api/provider`, `/api/models` | AI requests. The key goes in and never comes out |
| `POST /api/ai/job` | The answer of a half-price request (`half: true` on `/api/ai`, Gemini only). It uses Google's Flex service in the background: `{job}` first, then `{wait}` until the answer is there. The guess is on the meter from the start and is settled once, at half the price. When Flex is full the code is `busy`, nothing is charged, and Automatic lessons waits and tries again. It never moves to the full price by itself |
| `POST /api/film`, `/api/film/own` (a video the teacher uploads, free), `/api/film/set`, `GET, PUT /api/film/<id>/<n>`, `GET /api/film/<id>/raw` | Paid clips (Gemini Omni). The caller must send the agreed price, and the monthly ringgit maximum is checked first (`moneyGate` in `js/ai.js`, where all prices are) |
| `POST /api/movie/connect {url}`, `/clip`, `/own`, `/save`, `/allow {id, classes, pk}`, `GET, PUT /api/movie/<video>/<n>` | Video Animation. `clip` needs the agreed price and a working Drive connection. Only `allow` changes who may watch; an ordinary save cannot |
| `POST /api/speech`, `/api/tune` | Optional Google voices and music (`worker/audio.js`). They count toward the same monthly maximum. Google's answer passes straight to the browser, which shrinks it to MP3 (`vendor/lamejs.js`, LGPL) and saves it once under `audio/` |
| `POST /api/claude` | Create or remove the private Claude address |
| `GET /api/pupil/<code>` and `/items`, `/lesson/<id>`, `/lesson/<id>/clips/<page>` (saved voices and music, from level 3), `/slides/<id>`, `/film/<id>/<n>` (level 6, released clips) | **No sign-in.** Read only, one class, approved work only, teacher notes removed |
| `/mcp/<token>` | Claude: classes, points, lesson list, slide drafts, themes. Characters, stories and line changes go to `proposals`, which the teacher accepts on Home. It cannot approve, publish, delete or read the AI key |

## Backup

- `js/backup.js` (Settings) makes one zip and restores it. `js/backuplib.js` decides the folder of every item (`Form 1/Week 01/L1002`, `Literature/<book>/Chapter 01`, `Classes and points`, `Settings`, shared voices and pictures) and makes the pages to read. It is shared by the studio, the Worker and the Google script.
- Every `(data).json` file is `{app, items: [{p: 'collection/id', d}]}`, so restoring does not depend on folder names, and several zips can be read together. By default only missing items go back (`GET /api/list?c=…&keys=1`, then `PUT /api/doc?p=…&restore=1`). With `restore=1` a class keeps its points and gets its old link code back when no other class has it.
- What the automatic writers are doing (`RUNNING`) is not put back, so an old backup cannot start paid work. `meta/*` (AI key, sign-in, connector addresses) is never in a backup.
- `js/drive-backup.js` runs in the teacher's own Google account on the 1st of each month. `POST /api/drive` makes its address (`/backup/<secret>`, only the hash is kept, read-only, `worker/backup.js`). It compares each folder's items and save times with `Backup list.json` in Drive, copies only folders that changed, and goes on in a new run when Google's time limit is near.

## Safety

- The AI key is encrypted (AES-GCM) with a key made from `TEACHER_PASSWORD`.
- Limits are checked on the server before each request is sent, and a failed request still counts.
- AI answers are cut down to known places, poses, codes and shapes. A curriculum code that is not in the official list is removed.
- Points belong to whole classes. No pupil names are stored.
- Approved work is grey for a class until the teacher has chosen its week and the class has the points (`lockOf` in `js/core.js`, enforced by the server for lessons, voices, slides and videos). Lesson n of the year needs (n − 1) × `per` points, counted from the class's `from` week; a Literature book is grey until the teacher chooses it for the class (`book`, `POST /api/book {id, book, all}`), then chapter n needs (n − 1) × `per` points earned since that day (`base[book]`). `per` is in `settings/studio`, 5 by default. Showing a locked lesson from the phone opens it for that class. Routes: `POST /api/week {id, week, all, from}`, `/api/open {id, key, on}`, `/api/per {per}`.

## Story book, comic frames and movement

- Each scene keeps `prose`, a list of `{en, zh}` paragraphs. Levels 1 to 3 show it as a book; without prose they show the dialogue cards. `K.quality` checks its length and Mandarin.
- `K.frames(G, scene, cut)` chooses comic frames: `short`, automatic, or `long`. `k` is the camera: `wide`, `two`, `solo`, `close`, `react` or `act`. `K.comicPages` lays them out for the screen and the PDF.
- A head is drawn in three layers (`.hb` back hair, `.ft` face, `.hf` front hair) inside `.rig`. `life()` in `js/player.js` turns, nods and blinks it, and `shape()` picks the mouth from the letter that `BQ.sound.pos()` says is being spoken.
- The animation video (`clip`) is made only when the teacher presses the button: `K.complete(G, ['clip'])`. Without it, level 6 shows the animated comic. Nothing in `worker/mcp.js` can make voices, music or video.
- A Google voice has `src: 'google'`. Like a recording, it is never replaced by itself. Its id is made from the words, voice and style, so the same line is paid for once.
- Money: `usage/<month>` keeps `text` and `film` (voices, music and video) in US dollars. A careful guess is added before each request and corrected afterwards. Limits are `rm`, `media` and `fx`.
- Automatic lessons: `js/auto.js`, state in `settings/auto`. The limits are read again before every request. A web lock and a heartbeat keep it to one window.
- Checks: `js/review.js`. `pictures` works by rule and costs nothing; `storyPrompt` and `deckPrompt` are one request each. The result is kept as `review` on the project and the deck.
- Unit notes: `js/units.js`. `BQ.unitNote(lesson)` gives Gemini the unit, the subtopic, what the textbook covers (own words, facts only) and the other lessons of the unit. It goes into the story, slide and check prompts. Every unit of the weekly plan has a note. Never put textbook text in the repository.
- Repair: a check that still has open faults is sent back once with those faults. `review.v` is the version of the check; a draft with an older one is read again. The check also returns one general rule, kept in `settings/auto` as `learn` (at most 8) and given to the writer. Five new stories in a row with open faults pause the run.
- Richness: `BQ.review.rich` counts story words, places and action by rule. `redo` faults need a new story, `fix` faults (moral, writing guide) are filled in by the check. Gemini also judges the plot (`PLOT`). A draft that falls short is written again once (`redone` on the project); the earlier story is in `snaps` and the earlier slides in `old`. Lessons with approved, published or teacher-edited parts are left alone, unless the teacher presses Make again and confirms.
- References: `js/refs.js` is the fixed list on the Reference library page (curriculum documents, textbooks, weekly plans, original works). Add new sources there: names and own notes only, no text and no files.
- Guide for Gemini: `js/guide.js`. The studio's rules are `RULES` in `js/ai.js`; prompts read them by id through `BQ.guide.get`, and `BQ.guide.extra(kind, form)` adds learnt rules and the teacher's own rules at the end. The teacher's changes are in `settings/guide`, read again before each lesson.
- Length: `V.length` counts the story book. When it is short, `lengthen` in `js/auto.js` asks only for the short scenes again, and the count decides. `review.len` keeps the count; a lesson without it is counted once, at no cost.
- Hard words: `js/level.js` counts them by form (`MOST`). Too many are sent to the check with their line numbers; far too many mean a new story.
- `settings/auto`: `only` limits a run to a few lessons (a trial), `again` lists lessons to make again.
- Writing guide: node type `guide` (`kind, zh, task, steps, phrases, model, check`), wanted when `BQ.writes(lesson)`. `BQ.ai.CLASSICS` lists the old, copyright-free stories whose ideas may be used; three are offered for each lesson.

## Video Animation

- A film is a plan of scenes made from approved lessons, chapters of one book, or other material. `BQ.movie.prompt` is what the director (Gemini or Claude) reads, with the rules of the group Films in the Guide for Gemini. `BQ.movie.clean` keeps only scenes, people and places that belong to the source. `BQ.movie.pack` turns the plan into an ordinary pupil copy.
- Teacher's requests: `idea` when planning, `act.mvredo` changes a plan (`BQ.movie.told` gives the present plan to the director; unchanged scenes keep their id and video), `ask` on the film and on a scene goes to the video model. The rules `filmlook`, `filmvoice` and `filmacting` go to the video model with every clip; `BQ.guide.panel` shows the group Films on the page.
- Flow: `scene.join` (on, soft, flash, dark) and `scene.bridge` (a line in both languages) say how a scene joins the one before. `on` sends the last picture of that clip as `<FIRST_FRAME>` and the drawn picture as `<IMAGE_REF_0>` (Google's tags). New clips are asked for without music (`reel.dry`), and `BQ.player.reel` plays one track (`movie.music`) under them all. `BQ.movie.reel` makes the player's list for the studio and for classes.
- `how: comic` is the animated comic of the player and costs nothing. It can also be recorded in the browser. `how: video` is one paid clip for each scene, starting from the drawn picture.
- Drive: `js/drive-video.js` is a second file in the same Google script as the monthly backup, published as a web app. The studio calls it with a key that is the hash of the backup address (`meta/drive`), and its address is in `meta/filmdrive`. For a paid clip the script fetches it from `/backup/<token>` with `{reel}`, so the video goes from Google to Drive without the database or the browser. Setting up the backup again changes the key, so the first file of the script must then be pasted again.
- The Drive files stay private. A class gets the pieces through the server, which checks `classes` each time.
- Claude has `list_animations`, `animation_sources` and `save_animation_plan`: plans only, no paid clip and no permission for a class.
- Tests: `npm run test:movie` with `tests/fake-script.mjs` as the Google script.

## Literature

- A section of its own, open to every form. The automatic lessons never touch it, and playing a chapter calls no paid service.
- One book is one file in `js/books`, registered with `BQ.lit.add`. `BQ.lit.chapter(book, n)` turns a chapter into the ordinary lesson copy, with `lit` added: theme, heroes, narrator, opening and closing. `js/player.js` reads `pk.lit`.
- `js/litart.js` (London) and `js/litart-arthur.js` (King Arthur) hold the worlds of the books: clothes, hair, hats, places, colours. They are hidden (non-enumerable), so ordinary lessons and the AI never pick them. Each book gets a look of its own time and place.
- Publishing saves `packs/lit-…` and `packages/lit-…` with `form: 0` and `lit`. `forClass` in `worker/index.js` opens those to every class, at the level that the class has unlocked.
- Retell only works out of copyright, in our own words. For Chinese classics work from the Chinese original, because the famous English translations may still be protected.
- The teacher corrects a chapter on the book page (`js/litedit.js`). Only changed texts are kept while typing and put into the newest saved text. The result is `settings/lit-<book>-<n>`, also for a chapter that is written by hand in `js/books`; that saved text then wins over the file. "Save and send to classes" also makes the class copy again.
- A book may pass its story on to another narrator (`tellers: { 5: 'gent' }` means from chapter 5) and tie people to certain chapters (`only: { postman: [10, 10] }`), so that the writer is not told about people who do not belong there yet. Father Brown uses both.
- `worker/litopen.js` carries out the teacher's two orders of 25 December 2026, each once and a few chapters a minute: approve every chapter written by then, and the Father Brown book when it was finished. Later drafts wait for the Approve button.
- Gemini can write a chapter (`js/litwrite.js`), only when the teacher presses the button on the book page or asks Claude for it. A chapter can be written when its events are set down in the book (`beats`), its places are drawn (`places`) and the chapter before it exists. One request writes the scenes, one checks and corrects by address (`2.p1`, `2.l3`, `2.n`, `q4`, `q4.o2`, `q4.why`, `w3`), and one makes the words and questions from the corrected text; the counted checks cost nothing. The rules are the group Literature in the Guide for Gemini. How quality is kept: every part of the writing gets a scene written by hand as its model, never a draft; a chapter with many faults is checked in two halves; `apply(…, true)` throws away a correction by Gemini that takes a scene under 150 words or takes the last “I” of the narrator out of it; `tidy` cleans asterisks, quotation marks round a bubble, pinyin and Traditional characters for free; `names` in a book fixes the Mandarin of places and things.
- A draft is saved as `settings/lit-<book>-<n>`, never in this repository, and waits for approval like any other chapter. Over Claude's connection one answer may take a minute at most, so `write_literature_chapter` works in six steps and keeps its parts in `settings/litpart-<book>-<n>`.
- `worker/litqueue.js` is the queue that writes chapters without anybody pressing a button. Cloudflare wakes it once a minute (`triggers` in `wrangler.jsonc`); it takes one step of one chapter, so at most three books are in work together. It is off until it is started (the shelf has a pause button, Claude has `literature_queue`). `settings/litqueue` holds the switch and the books, `settings/litjob-<book>` the state of each. The next step is always read from what is saved, so a lost answer costs one step and nothing else. The AI’s answer is kept in `settings/litraw-<book>-<chapter>-<step>` until its step is done, so a run that Cloudflare cuts off is not paid for twice. A failed step is tried twice more, then that book pauses and says why. It tries once more after an hour, three times at most for a chapter. When Google refuses the city from which Cloudflare sends the request (Hong Kong, for example), that is not a failed try: the step is sent again a minute later. The monthly limit and an empty AI account stop the whole queue. A Claude with an older tool list steers it through the wish of `write_literature_chapter` (“queue: pause”); that way takes back only its own pause, never the teacher's. Approved chapters are never changed, and hand-corrected ones are not checked again. When a correction by hand takes three or more words of the word list out of a finished draft (`stale`), the queue makes the words and questions again, once, five minutes after the last correction. A story with a scene under 150 words gets a second check, and if it stays short the book pauses before the words and questions are made, until a correction by hand has made the scenes long enough.
- `js/litart-china.js`, `litart-tales.js`, `litart-sea.js`, `litart-heaven.js`, `litart-greece.js` and `litart-world.js` hold the other worlds.
- `tests/lit.test.js` checks every chapter: both languages everywhere, speakers present in the scene, all pictures drawable.
