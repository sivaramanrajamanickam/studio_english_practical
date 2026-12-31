/* node event/build.mjs <folder with pictures, clips and sounds> <output.html>: puts everything into one file that needs no internet */
import fs from 'fs'; import path from 'path';
/* with --web, <output.html> gets the page alone; the clips and packs of the small files go into a folder named media beside it */
const [, , dir, out, web] = process.argv, here = path.dirname(new URL(import.meta.url).pathname), rd = f => fs.readFileSync(path.join(here, f), 'utf8');
const MIME = { webp: 'image/webp', mp4: 'video/mp4', mp3: 'audio/mpeg' }, V = JSON.parse(fs.readFileSync(path.join(dir, 'voices.json')));
const files = fs.readdirSync(dir).filter(f => MIME[f.split('.').pop()]).sort(), as = web ? '<script>window.FILES=' + JSON.stringify(pack()) + '</script>' : files.map(f => `<script type="text/plain" id="as-${f.replace(/\.\w+$/, '')}" data-m="${MIME[f.split('.').pop()]}">${fs.readFileSync(path.join(dir, f)).toString('base64')}</script>`).join('\n');
const font = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')})}`;
fs.writeFileSync(out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Flaming Mountain: English Quest</title>${web ? '<meta name="claude:search" content="The Flaming Mountain, an interactive anime English quest for a school hall. A teacher plays voiced story scenes, quiz questions, a class vote, a bilingual song and a boss battle, and gives points to ten squads.">' : ''}<style>${font('Bangers', 'bangers.woff2')}${fs.readFileSync(path.join(dir, 'mashan.css'), 'utf8')}
${rd('event.css')}
${rd('print.css')}</style><style id="pcss" media="not all">${rd('teacher.css')}</style></head><body>
<div id="screen"><div id="stage"><div id="cam"><img alt=""><img alt=""><video id="live" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" muted playsinline></video><canvas id="gl" width="1600" height="900"></canvas></div><video id="vid" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" playsinline hidden></video><div id="arena" hidden></div><div id="dim"></div><canvas id="fx" width="1920" height="1080"></canvas><div class="bar t"></div><div class="bar b"></div><div id="ui"></div><div id="over" style="position:absolute;inset:0;background:#0c0714e8;z-index:8" hidden></div><div id="strip" hidden></div><div id="flash"></div></div>
<div id="ctl"><button class="go" data-a="next">Next</button><button class="sp" data-a="special" hidden>SPECIAL ATTACK</button><button data-a="back">Back</button><button class="pz" data-a="pause">Pause</button><button data-a="skip">Skip</button><button data-a="score">Scores</button><button data-a="win">Teacher window</button><button data-a="full">Full screen</button><button data-a="reset">Reset</button><span class="msg"></span></div>
<button id="nx" data-a="next" aria-label="Next">▶</button><div id="box" hidden></div><div id="load">Opening the quest…</div></div>
${rd('print.html')}
${as}
<script>${rd('content.js')}</script><script>QUEST.V=${JSON.stringify(V)};QUEST.FACE=${fs.readFileSync(path.join(dir, 'faces.json'), 'utf8')};</script><script>${rd('alive.js')}</script><script>${rd('app.js')}</script></body></html>`);
console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');

function pack() { const to = path.join(path.dirname(out), 'media'), names = []; fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to); let o = {}, size = 0; const put = () => { if (!size) return; const n = `pack${names.length}.json`; fs.writeFileSync(path.join(to, n), JSON.stringify(o)); names.push(n); o = {}; size = 0; };
  for (const f of files) { const e = f.split('.').pop(), b = fs.readFileSync(path.join(dir, f)); if (e === 'mp4') continue; o[f.replace(/\.\w+$/, '')] = [MIME[e], b.toString('base64')]; size += b.length; if (size > 25e5) put(); } put();
  for (const f of files) if (f.endsWith('.mp4')) { fs.copyFileSync(path.join(dir, f), path.join(to, f)); names.push(f); } return names; }
