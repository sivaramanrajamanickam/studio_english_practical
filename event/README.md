# The Flaming Mountain: 30-minute hall event

One offline HTML file for about 200 pupils (Forms 1 to 3), ten squads, one teacher. It stands alone and uses nothing from the studio.

- `content.js`: story, questions, song words, squads. Change words here.
- `app.js`: player, sound, battle, vote, scores, teacher window.
- `event.css`, `teacher.css`, `print.css`, `print.html`: looks, teacher window, answer cards and guide.
- `build.mjs`: `node event/build.mjs <media folder> <output.html>`.

The media (pictures, clips, voices, music, fonts) are not in this repository. They are in the project files, `anime-quest/media`. Voices are found by "speaker|exact English line" in `voices.json`: a changed line has no voice until a new one is recorded, and is then shown long enough to read.
