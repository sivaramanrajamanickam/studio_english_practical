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
| `classes/<id>` | Name, form, points, log, classroom code |
| `characters`, `resources`, `texts`, `images`, `audio` | Characters, references and uploads |
| `films/<id>` | Paid clips: price, state, released or not. The video itself is in the table `films`, in pieces |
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
| `POST /api/film`, `/api/film/set`, `GET, PUT /api/film/<id>/<n>`, `GET /api/film/<id>/raw` | Paid clips (Gemini Omni). The caller must send the agreed price, and the monthly US dollar budget is checked first. Prices are in `js/ai.js` (`FILM`) |
| `POST /api/claude` | Create or remove the private Claude address |
| `GET /api/pupil/<code>` and `/items`, `/lesson/<id>`, `/slides/<id>`, `/film/<id>/<n>` (level 6, released clips) | **No sign-in.** Read only, one class, approved work only, teacher notes removed |
| `/mcp/<token>` | Claude: classes, points, lesson list, slide drafts, themes. Characters, stories and line changes go to `proposals`, which the teacher accepts on Home. It cannot approve, publish, delete or read the AI key |

## Safety

- The AI key is encrypted (AES-GCM) with a key made from `TEACHER_PASSWORD`.
- Limits are checked on the server before each request is sent, and a failed request still counts.
- AI answers are cut down to known places, poses, codes and shapes. A curriculum code that is not in the official list is removed.
- Points belong to whole classes. No pupil names are stored.

## Story book, comic frames and movement

- Each scene keeps `prose`, a list of `{en, zh}` paragraphs. Levels 1 to 3 show it as a book; without prose they show the dialogue cards. `K.quality` checks its length and Mandarin.
- `K.frames(G, scene, cut)` chooses comic frames: `short`, automatic, or `long`. `k` is the camera: `wide`, `two`, `solo`, `close`, `react` or `act`. `K.comicPages` lays them out for the screen and the PDF.
- A head is drawn in three layers (`.hb` back hair, `.ft` face, `.hf` front hair) inside `.rig`. `life()` in `js/player.js` turns, nods and blinks it, and `shape()` picks the mouth from the letter that `BQ.sound.pos()` says is being spoken.
