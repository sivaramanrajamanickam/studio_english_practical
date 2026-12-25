/* Second file of the teacher's own Google script (js/drive-backup.js is the first, and this one uses its ADDRESS, root_ and file_).
   Published as a web app, it lets the studio keep films in the teacher's Drive: save a clip, read it back in pieces, put it in the bin.
   Only the studio can use it: every request carries a key made from the private address. The files stay private in Drive. */
const FILMS = 'Video Animation', MARKED = 'Made by English Quest Studio', PIECE = 3000000;

function doPost(e) {
  let r; try { const q = JSON.parse(e.postData.contents); r = q.key === filmKey_() && FILM_DO[q.a] ? FILM_DO[q.a](q) : { error: 'refused' }; } catch (x) { r = { error: String(x && x.message || x).slice(0, 300) }; }
  return ContentService.createTextOutput(typeof r === 'string' ? r : JSON.stringify(r)).setMimeType(ContentService.MimeType.TEXT);
}
function filmKey_() { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ADDRESS.split('/').pop(), Utilities.Charset.UTF_8)).replace(/=+$/, ''); }
/* several pieces arrive at the same time, and they must all find the same folder: one at a time, and its id is remembered */
function sub_(F, name) {
  const P = PropertiesService.getScriptProperties(), key = F.getId() + '/' + name, known = () => { const id = P.getProperty(key); if (id) try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* made again below */ } return null; }, was = known(); if (was) return was;
  const lock = LockService.getUserLock(); lock.waitLock(30000); try { let f = known(); if (!f) { const it = F.getFoldersByName(name); while (!f && it.hasNext()) { const x = it.next(); if (!x.isTrashed()) f = x; } f = f || F.createFolder(name); P.setProperty(key, f.getId()); } return f; } finally { lock.releaseLock(); }
}
function films_() { return sub_(root_(PropertiesService.getScriptProperties()), FILMS); }
function mine_(id) { const f = DriveApp.getFileById(id); if (f.getDescription() !== MARKED) throw new Error('This file is not a film of the studio.'); return f; }
function keepFilm_(q, blob) { const F = sub_(films_(), q.folder), f = F.createFile(blob.setName(q.name)); f.setDescription(MARKED); return { ok: { file: f.getId(), url: f.getUrl(), size: f.getSize(), folder: F.getUrl() } }; }
const FILM_DO = {
  hello: () => ({ ok: { folder: films_().getUrl() } }),
  /* the clip comes from Google's video service through the studio, straight into Drive */
  save: q => { const r = UrlFetchApp.fetch(ADDRESS, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ reel: q.id }), muteHttpExceptions: true }), c = r.getResponseCode(); if (c === 202) return { ok: { wait: true } }; if (c !== 200) { let m = ''; try { m = JSON.parse(r.getContentText()).error; } catch (e) { /* no reason given */ } return { error: m || 'The clip did not arrive (' + c + ').' }; } return keepFilm_(q, r.getBlob()); },
  /* a video from the teacher's computer comes in pieces of text, which are joined and then removed */
  part: q => { const F = sub_(films_(), 'Uploading'), old = file_(F, q.id + '.' + q.n); if (old) old.setTrashed(true); F.createFile(Utilities.newBlob(q.data, 'text/plain', q.id + '.' + q.n)); return { ok: {} }; },
  join: q => { const F = sub_(films_(), 'Uploading'), P = []; for (let n = 0; n < q.parts; n++) { const f = file_(F, q.id + '.' + n); if (!f) return { error: 'Some pieces of the video did not arrive. Try again.' }; P.push(f); } const r = keepFilm_(q, Utilities.newBlob(Utilities.base64Decode(P.map(f => f.getBlob().getDataAsString()).join('')), q.mime, q.name)); P.forEach(f => f.setTrashed(true)); return r; },
  read: q => { const b = mine_(q.file).getBlob().getBytes(); return Utilities.base64Encode(b.slice(q.n * PIECE, (q.n + 1) * PIECE)); },
  bin: q => { let n = 0; q.files.forEach(id => { try { mine_(id).setTrashed(true); n++; } catch (e) { /* already gone */ } }); return { ok: { n: n } }; }
};
