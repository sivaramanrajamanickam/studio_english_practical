/* node event/build.mjs <folder with pictures, clips and sounds> <output.html>: puts everything into one file that needs no internet */
import fs from 'fs'; import path from 'path';
const [, , dir, out] = process.argv, here = path.dirname(new URL(import.meta.url).pathname), rd = f => fs.readFileSync(path.join(here, f), 'utf8');
const MIME = { webp: 'image/webp', mp4: 'video/mp4', mp3: 'audio/mpeg' }, V = JSON.parse(fs.readFileSync(path.join(dir, 'voices.json')));
const as = fs.readdirSync(dir).filter(f => MIME[f.split('.').pop()]).sort().map(f => `<script type="text/plain" id="as-${f.replace(/\.\w+$/, '')}" data-m="${MIME[f.split('.').pop()]}">${fs.readFileSync(path.join(dir, f)).toString('base64')}</script>`).join('\n');
const font = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')})}`;
fs.writeFileSync(out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Flaming Mountain: English Quest</title><style>${font('Bangers', 'bangers.woff2')}${fs.readFileSync(path.join(dir, 'mashan.css'), 'utf8')}
${rd('event.css')}
${rd('print.css')}</style><style id="pcss" media="not all">${rd('teacher.css')}</style></head><body>
<div id="screen"><div id="stage"><div id="cam"><img alt=""><img alt=""></div><video id="vid" playsinline hidden></video><div id="arena" hidden></div><div id="dim"></div><canvas id="fx" width="1920" height="1080"></canvas><div class="bar t"></div><div class="bar b"></div><div id="ui"></div><div id="over" style="position:absolute;inset:0;background:#0c0714e8;z-index:8" hidden></div><div id="strip" hidden></div><div id="flash"></div></div>
<div id="ctl"><button class="go" data-a="next">Next</button><button class="sp" data-a="special" hidden>SPECIAL ATTACK</button><button class="hd sp" data-hold="1" hidden>HOLD while they shout</button><span class="ch" hidden><button data-v="0,1">A +1</button> <button data-v="1,1">B +1</button> <button data-v="2,1">C +1</button></span><button data-a="back">Back</button><button class="pz" data-a="pause">Pause</button><button data-a="skip">Skip</button><button data-a="score">Scores</button><button data-a="win">Teacher window</button><button data-a="full">Full screen</button><button data-a="reset">Reset</button><span class="msg"></span></div>
<div id="box" hidden></div><div id="load">Opening the quest…</div></div>
${rd('print.html')}
${as}
<script>${rd('content.js')}</script><script>QUEST.V=${JSON.stringify(V)};</script><script>${rd('app.js')}</script></body></html>`);
console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
