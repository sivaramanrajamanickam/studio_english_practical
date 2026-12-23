# Topic slides: the deck format

One deck per weekly lesson, keyed by its lesson id: `BQ.DECKS.L1008 = { goal, slides }`. A deck is plain JSON-safe data, so a person, Claude or another model can write it. Run `BQ.slides.check(id)` on every deck before it is shown; it returns a list of problems and must return `[]`.

Text is always a pair: `[English, Simplified Chinese]`. The minutes (`min`) of a deck add up to 10. Every slide has a teacher `note`; pass `notes: false` to `BQ.slides.open` on pupil screens. Titles, weeks and standards are looked up in `BQ.SCHEME`, never copied. Decks never touch discipline points.

| k | What it is | Fields |
|---|---|---|
| open | Title picture | bg, time, cast `[[id, pose, face, x]]` at x 960 and 1330, hook |
| vote | Hands-up vote with counters | q, opts (4 pairs), say |
| words | Six word cards | items `[[word, zh, example, zh]]` |
| scene | Voiced dialogue, then a question | bg, time, cast, lines `[[who, en, zh]]`, ask `{q, opts, ans, why}` |
| read | Text shown two paragraphs at a time | title, paras (pairs, 45 words or fewer), ask |
| rule | Four examples shown one by one | title, rows (key part in `*stars*`), tip |
| sort | Pupils answer with a gesture | q, bins `[[en, zh, gesture, zh]]`, items `[[text, bin, zh]]` |
| build | Put words in order | items `[{zh, words}]`; only one correct order may be possible |
| quiz | Beat the Smudge | hero q1, q2 or q3, items `[{q, opts (3), ans, why}]` |
| talk | Pair talk with a timer | sec, q, frames (3 pairs) |
| exit | One written sentence | q, frame, model, who |

Rules: pupils stay seated and never come to the smartboard. Base a deck on the topic, not on textbook text. Check true facts against a source. Characters come from `BQ.CAST`.

## Slide maker

`BQ.slidemaker.open(el, {lessonId, ask, engine, load, save, onClose})` in `js/slidemaker.js`. The host supplies `ask({system, prompt, signal})`, which returns the answer as text, so the screen never sees an API key. Without `ask` the teacher copies the prompt into any AI and pastes the answer back.

`save(lessonId, record)` receives `{deck, draft, old, opts, at}`: `deck` is the approved deck or null, `draft` waits for approval, `old` holds up to five earlier versions. Only `deck` may go to pupils, with every `note` removed. One generation is one request, plus one more when the check finds a mistake.
