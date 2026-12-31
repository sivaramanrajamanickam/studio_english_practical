# The Flaming Mountain: 30-minute hall event

One offline HTML file for about 200 pupils (Forms 1 to 3), ten squads, one teacher. It stands alone and uses nothing from the studio.

- `content.js`: story, questions, song words, squads. Change words here.
- `app.js`: player, sound, battle, vote, scores, teacher window.
- `alive.js`: the living picture and all transitions.
- `event.css`, `teacher.css`, `print.css`, `print.html`: looks, teacher window, answer cards and guide.
- `build.mjs`: `node event/build.mjs <media folder> <output.html>`.

The media (pictures, clips, voices, music, fonts) are not in this repository. They are in the project files, `anime-quest/media`. Voices are found by "speaker|exact English line" in `voices.json`: a changed line has no voice until a new one is recorded, and is then shown long enough to read.

Pictures: every spoken line has its own panel, `a_<step>_<line>` (for example `a_s1_3`). A line without one uses the picture of its step. `l_<name>.mp4` is the silent loop of a painting and is used once only.

`alive.js` draws every picture on one WebGL canvas, so that nothing stands still. A panel needs `k_<name>.webp` (mask, white = figures) and an entry in `faces.json` (boxes of heads, mouths and eyes, 0 to 1000, and the sky line); `mask.py` and `ann.py` in `anime-quest/making` make both, almost for free. The shader makes depth, breathing, wind, fire, smoke, blinking, and mouths that follow the voice. `flow()` in `app.js` chooses the transition: 0 camera glide, 1 push-through, 2 smoke, 3 wind. Films use the same canvas. Without WebGL the old pictures with a moving camera are shown.

The battle: `round(right, wrong, n)` plays one round. `HERO` and `EVIL` hold the moves; each move uses `mv` (a figure moves), `ring`, `slash`, `zap`, `crack` (drawn effects) and `knock` (the other one is hit). No quick repeated white flashes: some pupils are sensitive to them, so call `boom(x, y, 1)` for a second blow. Always find a figure with `fig('mk')`, never `.mk`: its shadows have the same class.

The words of the last test are `WORDS` in `content.js`.

Rules for Gemini when it draws a panel (learnt on 2027-01-01): name who is in the picture and say who is not. With the line-up of all characters as a reference it otherwise puts everybody in the background.

Rules for Gemini when it animates a painting (learnt on 2027-01-01):
- Send the painting as the first frame; ask for one shot, a still camera, and nobody leaving the picture.
- Say that every person, weapon and fan exists once and stays in the same hands. Without this a second fan appeared and the fan changed hands.
- Ask for small movements that end near the start, so that the loop has no jump.
- Say what must not happen as a fact ("The fire is OUT"), and name the movement of each figure, the cloth, the light and the air.
- Look at six frames of every clip before it goes in.
