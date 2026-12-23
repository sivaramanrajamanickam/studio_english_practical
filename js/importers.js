/* Reference importers. Each returns {kind, text, pages, shots, note}. Files are read on the teacher's device. */
(function (g) {
const BQ = g.BQ = g.BQ || {}; const here = document.currentScript ? document.currentScript.src : '';
const CAP = 120000, MAXMB = 200; const clean = s => s.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const blobOf = (c, type, q) => new Promise(r => c.toBlob(r, type || 'image/jpeg', q || .8));
let lib; async function pdfjs() { if (!lib) { await import(new URL('../vendor/pdf.worker.js', here).href); lib = await import(new URL('../vendor/pdf.js', here).href); lib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.js', here).href; } return lib; }
async function pdf(file, o) { // o: {from,to,on}
  const L = await pdfjs(), doc = await L.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise, from = Math.max(1, o.from || 1), to = Math.min(doc.numPages, o.to || from + 39); let text = '', shots = [], thin = [];
  for (let i = from; i <= to; i++) { const p = await doc.getPage(i), c = await p.getTextContent(); let y = null, t = ''; c.items.forEach(x => { if (!('str' in x)) return; const ny = x.transform[5]; if (y != null && Math.abs(ny - y) > 3) t += '\n'; else if (t && !t.endsWith(' ')) t += ' '; t += x.str; y = ny; }); t = clean(t); if (t.length < 60) thin.push(i); text += `\n[page ${i}]\n${t}\n`; o.on && o.on(`Reading page ${i} of ${to}`); }
  for (const i of thin.slice(0, 4)) { const p = await doc.getPage(i), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 1300 / Math.max(v0.width, v0.height) }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; shots.push(await blobOf(c)); }
  return { kind: 'PDF', text: clean(text), pages: doc.numPages, range: [from, to], shots, note: thin.length ? `${thin.length} pages have little or no text, so they are probably scans. ${shots.length ? 'Claude will look at the first ' + shots.length + ' as pictures.' : ''}` : '' };
}
const xmlText = (x, para, run) => { const d = new DOMParser().parseFromString(x, 'application/xml'); return [...d.getElementsByTagName(para)].map(p => [...p.getElementsByTagName(run)].map(t => t.textContent).join('')).join('\n'); };
async function office(file, ext) {
  const z = await JSZip.loadAsync(file); const read = n => z.file(n) ? z.file(n).async('string') : ''; const num = n => +(/(\d+)\.xml$/.exec(n) || [0, 0])[1];
  if (ext === 'docx') return { kind: 'Word', text: clean(xmlText(await read('word/document.xml'), 'w:p', 'w:t')) };
  if (ext === 'pptx') { const S = Object.keys(z.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)); let t = ''; for (const n of S) t += `\n[slide ${num(n)}]\n` + xmlText(await read(n), 'a:p', 'a:t'); return { kind: 'PowerPoint', text: clean(t), pages: S.length }; }
  const ss = await read('xl/sharedStrings.xml'), sh = ss ? [...new DOMParser().parseFromString(ss, 'application/xml').getElementsByTagName('si')].map(s => [...s.getElementsByTagName('t')].map(t => t.textContent).join('')) : []; const S = Object.keys(z.files).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)); let t = '';
  for (const n of S) { const d = new DOMParser().parseFromString(await read(n), 'application/xml'); t += `\n[sheet ${num(n)}]\n` + [...d.getElementsByTagName('row')].map(r => [...r.getElementsByTagName('c')].map(c => { const v = c.getElementsByTagName('v')[0], i = c.getElementsByTagName('t')[0]; return c.getAttribute('t') === 's' && v ? sh[+v.textContent] : v ? v.textContent : i ? i.textContent : ''; }).filter(Boolean).join(' | ')).filter(Boolean).join('\n'); if (t.length > CAP) break; }
  return { kind: 'Excel', text: clean(t), pages: S.length };
}
async function image(file, max) { const u = URL.createObjectURL(file); try { const i = new Image(); await new Promise((y, n) => { i.onload = y; i.onerror = () => n(new Error('This picture could not be opened.')); i.src = u; }); const k = Math.min(1, (max || 1500) / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return await blobOf(c); } finally { URL.revokeObjectURL(u); } }
async function read(file, o) {
  o = o || {}; const ext = (file.name.split('.').pop() || '').toLowerCase(); if (file.size > MAXMB * 1048576) throw new Error(`This file is over ${MAXMB} MB. Save the pages you need as a smaller PDF.`); if (!file.size) throw new Error('This file is empty.'); let r;
  if (ext === 'pdf') r = await pdf(file, o); else if (['docx', 'pptx', 'xlsx'].includes(ext)) r = await office(file, ext); else if (['txt', 'md', 'csv'].includes(ext)) r = { kind: 'Text', text: clean(await file.text()) };
  else if (['srt', 'vtt'].includes(ext)) r = { kind: 'Subtitles', text: clean((await file.text()).replace(/^WEBVTT.*$/m, '').replace(/^\d+$/gm, '').replace(/^.*-->.*$/gm, '')) };
  else if (/^image\//.test(file.type) || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) r = { kind: 'Picture', text: '', shots: [await image(file)] };
  else if (/^(audio|video)\//.test(file.type)) throw new Error('The studio cannot listen to audio or video yet. Upload the transcript or subtitle file instead.');
  else throw new Error('This file type is not supported. Use PDF, Word, PowerPoint, Excel, text, subtitles or a picture. For older .doc, .ppt or .xls files, save a copy in the new format.');
  r.cut = r.text.length > CAP; r.text = r.text.slice(0, CAP); if (r.cut) r.note = ((r.note || '') + ' Only the first part was kept because the file is long.').trim(); return r;
}
BQ.importers = { read, image, ACCEPT: '.pdf,.docx,.pptx,.xlsx,.txt,.md,.csv,.srt,.vtt,image/*' };
})(typeof globalThis !== 'undefined' ? globalThis : window);
