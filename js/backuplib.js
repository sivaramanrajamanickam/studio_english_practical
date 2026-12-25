/* The folders and the pages of a backup. Shared by the studio (js/backup.js) and by the script in the teacher's Google account
   (js/drive-backup.js), so it uses nothing but plain JavaScript. */
(function (g) {
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), z2 = n => String(n).padStart(2, '0');
/* never put back: they say what the automatic writers are doing, and an old copy could start paid work again */
const RUNNING = /^settings\/(auto|litqueue|litorder|litjob-.*|litpart-.*|litraw-.*|backup)$/;
const safe = t => String(t || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 70) || 'No name';
const lessonDir = id => { const m = /^L([1-5])(\d{3})$/.exec(id || ''); return m ? `Form ${m[1]}/Week ${z2(Math.ceil(+m[2] / 3))}/${id}` : ''; };
/* the folder of every item. T: titles of the books and lessons */
function placer(P, books) {
  const dir = Object.fromEntries(P.map(p => [p.id, lessonDir(p.lesson) || `Form ${+p.form || 0}/Other lessons/${safe(p.title)}`])), ids = Object.keys(dir).sort((a, b) => b.length - a.length), of = id => dir[id] || dir[ids.find(p => id.startsWith(p + '_'))];
  return (c, id) => { const L = /^lit(?:raw|part|job)?-([a-z-]+?)-(\d+)$/.exec(id); if (L && /^(settings|packs|packages|snaps|history|films)$/.test(c)) return `Literature/${safe(books[L[1]] || L[1])}/Chapter ${z2(L[2])}`;
    if (c === 'decks') return lessonDir(id) || 'Other/Slides'; if (['projects', 'graphs', 'history', 'snaps', 'packs', 'packages', 'films'].includes(c)) return of(id) || 'Other/Lessons that were deleted';
    return { classes: 'Classes and points', movies: 'Video Animation plans', reels: 'Video Animation plans', resources: 'Reference library', texts: 'Reference library', audio: 'Shared voices and music', images: 'Shared pictures', characters: 'Characters and themes', themes: 'Characters and themes' }[c] || 'Settings'; };
}
/* pages to read */
const page = (t, b) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${h(t)}</title><style>body{font:17px/1.6 'Trebuchet MS','Noto Sans SC','Microsoft YaHei',sans-serif;max-width:860px;margin:30px auto;padding:0 20px;color:#1d1733}h1,h2{line-height:1.25}.z{color:#8a1c3c}li{margin:6px 0}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px 10px;text-align:left}</style><h1>${h(t)}</h1>${b}</html>`;
const zh = t => t ? `<br><span class="z" lang="zh">${h(t)}</span>` : '', both = (e, z) => `${h(e)}${zh(z)}`;
const story = p => page(p.title, `<h2 class="z" lang="zh">${h(p.titleZh || '')}</h2>${(p.scenes || []).map((s, i) => `<h2>${i + 1}. ${h(s.title)}</h2>${(s.prose || []).map(x => `<p>${both(x.en, x.zh)}</p>`).join('')}<ul>${(s.lines || []).map(l => `<li><b>${h(((p.cast || {})[l.who] || {}).name || (l.who ? l.who : 'Narrator'))}:</b> ${both(l.en, l.zh)}</li>`).join('')}</ul>`).join('')}${(p.words || []).length ? `<h2>Words</h2><ul>${p.words.map(w => `<li><b>${h(w.w || '')}</b> ${h(w.zh || '')}</li>`).join('')}</ul>` : ''}${(p.qs || []).length ? `<h2>Questions</h2><ol>${p.qs.map(x => `<li>${both(x.q, x.zh)}${Array.isArray(x.opts) && x.opts.length ? `<ul>${x.opts.map(o => `<li>${h(typeof o === 'string' ? o : Object.values(o).filter(v => typeof v === 'string').join(' '))}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>` : ''}`);
const texts = o => typeof o === 'string' ? (/[ \u4e00-\u9fff]/.test(o) ? [o] : []) : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => k !== 'cast').flatMap(([, v]) => texts(v)) : [];
const slides = (t, d) => page(t, (d.slides || []).map((s, i) => `<h2>Slide ${i + 1}</h2>${texts(s).map(x => `<p>${h(x)}</p>`).join('')}`).join(''));
const classes = (L, site) => page('Classes and points', `<table><tr><th>Class</th><th>Points</th><th>Week</th><th>Link</th></tr>${[...L].sort((a, b) => a.form - b.form || (a.name < b.name ? -1 : 1)).map(c => `<tr><td>${h(c.name)}</td><td>${c.points || 0}</td><td>${c.week || 1}</td><td>${c.code ? h(site + '/class/' + c.code) : ''}</td></tr>`).join('')}</table>`);
const base = dir => dir.split('/').pop(), clip = d => `clip ${d.id.replace(/[^\w.-]/g, '_')}.${d.mime === 'video/webm' ? 'webm' : 'mp4'}`;
(g.BQ = g.BQ || {}).backuplib = { MARK: 'english-quest-studio', RUNNING, placer, lessonDir, story, slides, classes, base, clip, storyName: dir => (dir.startsWith('Literature/') ? 'Story' : base(dir) + ' story') };
})(typeof globalThis !== 'undefined' ? globalThis : window);
