# The Flaming Mountain: 30-minute hall event

One offline HTML file for about 200 pupils (Forms 1 to 3), ten squads, one teacher. It stands alone and uses nothing from the studio.

- `content.js`: story, questions, song words, squads. Change words here.
- `app.js`: player, sound, battle, vote, scores, teacher window.
- `event.css`, `teacher.css`, `print.css`, `print.html`: looks, teacher window, answer cards and guide.
- `build.mjs`: `node event/build.mjs <media folder> <output.html>`.

The media (pictures, clips, voices, music, fonts) are not in this repository. They are in the project files, `anime-quest/media`. Voices are found by "speaker|exact English line" in `voices.json`: a changed line has no voice until a new one is recorded, and is then shown long enough to read.

Moving scenes: `a_<name>` is a painting, `l_<name>.mp4` is its silent loop (always forward, its last half second melts into the start), shown on top of it. A painting must not go in without its loop.

Rules for Gemini when it animates a painting (learnt on 2027-01-01):
- Send the painting as the first frame; ask for one shot, a still camera, and nobody leaving the picture.
- Say that every person, weapon and fan exists once and stays in the same hands. Without this a second fan appeared and the fan changed hands.
- Ask for small movements that end near the start, so that the loop has no jump.
- Say what must not happen as a fact ("The fire is OUT"), and name the movement of each figure, the cloth, the light and the air.
- Look at six frames of every clip before it goes in.
