/* Runs in the teacher's own Google account, not in the studio. The studio puts the private address and js/backuplib.js with it.
   "start" makes the first backup and sets the monthly timer. When a lesson has changed, the last copy of its data is kept
   beside the new one as "(previous)", and its old PDF goes to the Drive bin. Nothing else is removed. */
const PLACE = 'English Quest Studio Backups', LIMIT = 4.2 * 60 * 1000, INDEX = 'Backup list.json', GROWS = ['Shared voices and music', 'Shared pictures'];

function start() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('monthly').timeBased().onMonthDay(1).atHour(3).create();
  run_();
}
function monthly() { run_(); }
function goOn() { run_(); }

function ask_(body) {
  for (let i = 0; ; i++) {
    const r = UrlFetchApp.fetch(ADDRESS, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body || {}), muteHttpExceptions: true }), c = r.getResponseCode();
    if (c === 200) return r;
    if (c === 404) throw new Error('This backup was stopped in the studio, or the address is old. Set it up again in Settings and backup.');
    if (i > 2) throw new Error('The studio did not answer (' + c + '). The backup goes on next time.');
    Utilities.sleep(3000 * (i + 1));
  }
}
function run_() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'goOn').forEach(t => ScriptApp.deleteTrigger(t));
    const t0 = Date.now(), lib = BQ.backuplib, P = PropertiesService.getScriptProperties(), root = root_(P), old = file_(root, INDEX);
    const index = old ? JSON.parse(old.getBlob().getDataAsString()) : { app: lib.MARK, v: 3, folders: {}, ids: {} }, M = JSON.parse(ask_({}).getContentText()), where = lib.placer(M.projects, M.books), box = {};
    M.items.forEach(x => { const i = x[0].indexOf('/'), dir = where(x[0].slice(0, i), x[0].slice(i + 1)); (box[dir] = box[dir] || []).push(x); });
    let saved = +(P.getProperty('saved') || 0), left = 0; const save = () => { index.at = new Date().toISOString(); index.items = M.items.length; write_(root, INDEX, JSON.stringify(index), 'application/json'); };
    Object.keys(box).sort().forEach(dir => {
      const sign = box[dir].map(x => x[0] + ':' + x[1]).sort().join('|'), sum = sum_(sign); if (index.folders[dir] === sum) return;
      if (Date.now() - t0 > LIMIT) { left++; return; }
      if (GROWS.indexOf(dir) >= 0) { if (!grow_(root, index, dir, box[dir], t0)) { left++; return; } } else folder_(root, index, dir, box[dir]);
      index.folders[dir] = sum; saved++; if (saved % 10 === 0) save();
    });
    save(); P.setProperty('saved', String(saved));
    if (left) { ScriptApp.newTrigger('goOn').timeBased().after(60 * 1000).create(); console.log(left + ' folders are left. The script goes on by itself in a minute.'); return; }
    const n = Object.keys(box).length; P.deleteProperty('saved'); ask_({ done: { saved: saved, same: n - Math.min(n, saved) } }); console.log('Finished. ' + saved + ' folders were new or changed. Look in your Drive: ' + root.getUrl());
  } finally { lock.releaseLock(); }
}
/* one lesson, one chapter or one group: ask only for what is in it */
function folder_(root, index, dir, items) {
  const lib = BQ.backuplib, F = path_(root, index, dir), L = []; let batch = [], size = 0;
  const get = () => { if (batch.length) L.push.apply(L, JSON.parse(ask_({ paths: batch }).getContentText()).items); batch = []; size = 0; };
  items.forEach(x => { if (batch.length && (size + x[2] > 1.2e6 || batch.length >= 80)) get(); batch.push(x[0]); size += x[2]; }); get();
  const names = {}, name = t => { names[t] = (names[t] || 0) + 1; return t + (names[t] > 1 ? ' ' + names[t] : ''); }, read = (t, html) => pdf_(F, index, dir + '/' + t, t, html), put = (t, s, type) => write_(F, t, s, type, true);
  L.forEach(it => { const c = it.p.split('/')[0], d = it.d;
    if (c === 'packs') read(name(lib.storyName(dir)), lib.story(d));
    if (c === 'decks' && (d.deck || d.draft)) read(name(d.id + ' slides'), lib.slides(d.id + ' slides', d.deck || d.draft));
    if (c === 'films' && d.state === 'ready') { it.file = lib.clip(d); if (!file_(F, it.file)) { let b = []; for (let n = 0; n < d.parts; n++) b = b.concat(Utilities.base64Decode(ask_({ film: [d.id, n] }).getContentText())); F.createFile(Utilities.newBlob(b, d.mime || 'video/mp4', it.file)); } } });
  if (dir === 'Classes and points') read('Classes', lib.classes(L.map(x => x.d), ADDRESS.replace(/\/backup\/.*$/, '')));
  let part = [], n = 0, k = 0; const flush = () => { if (part.length) put(lib.base(dir) + ' (data' + (k++ ? ' ' + k : '') + ').json', '{"app":"' + lib.MARK + '","items":[' + part.join(',') + ']}', 'application/json'); part = []; n = 0; };
  L.forEach(it => { const t = JSON.stringify(it); if (n + t.length > 3e6) flush(); part.push(t); n += t.length; }); flush();
}
/* voices and pictures: many, and they do not change, so only new ones are added, in a new file */
function grow_(root, index, dir, items, t0) {
  const lib = BQ.backuplib, F = path_(root, index, dir), have = (index.have = index.have || {})[dir] = index.have[dir] || {}, fresh = items.filter(x => have[x[0]] !== x[1]);
  while (fresh.length) {
    if (Date.now() - t0 > LIMIT) return false; const part = []; let size = 0; while (fresh.length && part.length < 80 && (!part.length || size + fresh[0][2] < 1.2e6)) { size += fresh[0][2]; part.push(fresh.shift()); }
    const n = index.next = (index.next || 0) + 1; F.createFile(Utilities.newBlob('{"app":"' + lib.MARK + '","items":' + JSON.stringify(JSON.parse(ask_({ paths: part.map(x => x[0]) }).getContentText()).items) + '}', 'application/json', lib.base(dir) + ' (data ' + ('0000' + n).slice(-5) + ').json')); part.forEach(x => { have[x[0]] = x[1]; });
  }
  return true;
}
/* Drive shows a PDF as pages, but a web page only as code */
function pdf_(F, index, key, name, html) {
  const s = sum_(html), was = (index.pages = index.pages || {}), old = file_(F, name + '.pdf'); if (old && was[key] === s) return;
  let b; try { b = Utilities.newBlob(html, 'text/html', name + '.html').getAs('application/pdf').setName(name + '.pdf'); } catch (e) { write_(F, name + '.html', html, 'text/html'); return; }
  F.createFile(b); if (old) old.setTrashed(true); was[key] = s;
}
function sum_(t) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t, Utilities.Charset.UTF_8)); }
function root_(P) { const id = P.getProperty('root'); if (id) try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* made again below */ } const f = DriveApp.createFolder(PLACE); P.setProperty('root', f.getId()); return f; }
function path_(root, index, dir) { let f = root, p = ''; dir.split('/').forEach(n => { p += '/' + n; const id = index.ids[p]; let g = null; if (id) try { g = DriveApp.getFolderById(id); if (g.isTrashed()) g = null; } catch (e) { g = null; } if (!g) { const it = f.getFoldersByName(n); g = it.hasNext() ? it.next() : f.createFolder(n); index.ids[p] = g.getId(); } f = g; }); return f; }
function file_(F, name) { const it = F.getFilesByName(name); while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; } return null; }
function write_(F, name, text, type, keep) {
  const now = file_(F, name); if (!now) { F.createFile(Utilities.newBlob(text, type, name)); return; }
  if (keep) { const was = now.getBlob().getDataAsString(); if (was === text) return; if (type === 'application/json') { const p = name.replace(/(\.\w+)$/, ' (previous)$1'), old = file_(F, p); if (old) old.setContent(was); else F.createFile(Utilities.newBlob(was, type, p)); } }
  now.setContent(text);
}
