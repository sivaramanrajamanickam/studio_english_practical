/* Storage adapter. The studio only calls get, set, del and list, so another host can supply its own version.
   On claude.ai it uses the page's private database. Anywhere else it keeps the data in this browser. */
(function (g) {
const BQ = g.BQ = g.BQ || {};
const wait = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
const plain = o => JSON.parse(JSON.stringify(o));
BQ.use = async (name, ms) => { try { return g.claude && g.claude.use ? await wait(g.claude.use(name), ms || 10000, 'timeout') : null; } catch (e) { return null; } };

const MAX = 250000; // the database refuses documents over 256 KiB
function tooBig(path, d) { const n = new Blob([JSON.stringify(d)]).size; if (n > MAX) throw Object.assign(new Error('This item is too large to save (' + Math.round(n / 1024) + ' KB). Split it into two.'), { code: 'too_big' }); return n; }

function cloud(db) {
  const queue = {}; // one write at a time per document
  const line = (path, f) => { const p = (queue[path] || Promise.resolve()).catch(() => 0).then(f); queue[path] = p; return p; };
  return {
    kind: 'cloud', label: 'Saved in your private studio',
    async get(p) { const s = await wait(db.doc(p).get(), 12000, 'The saved data did not load in time.'); return s.exists ? plain(s.data()) : null; },
    async set(p, d) { tooBig(p, d); return line(p, () => db.doc(p).set(plain(d))); },
    async del(p) { return line(p, () => db.doc(p).delete()); },
    async list(c) { const s = await wait(db.collection(c).limit(1000).get(), 12000, 'The saved data did not load in time.'); return s.docs.map(d => Object.assign(plain(d.data()), { id: d.id })); }
  };
}
function local(ls) {
  const K = 'bq/'; let mem = {}, ok = true; try { ls.setItem(K + '_', '1'); ls.removeItem(K + '_'); } catch (e) { ok = false; }
  const keys = () => ok ? Object.keys(ls).filter(k => k.startsWith(K)).map(k => k.slice(K.length)) : Object.keys(mem);
  const get = p => { const s = ok ? ls.getItem(K + p) : mem[p]; return s ? JSON.parse(s) : null; };
  return {
    kind: ok ? 'browser' : 'memory', label: ok ? 'Saved in this browser only' : 'Not saved: this browser blocks storage',
    async get(p) { return get(p); },
    async set(p, d) { tooBig(p, d); const s = JSON.stringify(d); if (ok) { try { ls.setItem(K + p, s); } catch (e) { throw new Error('This browser is full. Download a backup, then delete old projects.'); } } else mem[p] = s; },
    async del(p) { if (ok) ls.removeItem(K + p); else delete mem[p]; },
    async list(c) { return keys().filter(k => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(k => Object.assign(get(k), { id: k.slice(c.length + 1) })); }
  };
}
/* The hosted studio: the same calls, answered by worker/index.js */
const call = async (path, o) => { let r; try { r = await fetch(path, Object.assign({ credentials: 'same-origin' }, o)); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('The studio cannot be reached. Check your internet connection.'); } const d = await r.json().catch(() => ({})); if (r.status === 401 && d.code === 'signin') { location.href = '/login.html'; throw new Error('Please sign in again.'); } if (!r.ok) throw Object.assign(new Error(d.error || 'The studio did not answer.'), { code: d.code }); return d; };
const post = (path, d, o) => call(path, Object.assign({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d || {}) }, o));
/* Gemini now and then drops a bracket or leaves a comma or a line break where JSON allows none. Those are put right here, at no cost.
   An answer that stops in the middle of a text is not mended. */
function mend(t) {
  let out = '', q = false, S = []; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '\\') { out += c + (t[++i] || ''); continue; } if (c === '"') q = false; out += c < ' ' ? ' ' : c; continue; }
    if (c === '"') q = true; else if (c === '{' || c === '[') S.push(c === '{' ? '}' : ']'); else if (c === '}' || c === ']') { if (!S.includes(c)) continue; while (S[S.length - 1] !== c) out = out.replace(/,\s*$/, '') + S.pop(); S.pop(); out = out.replace(/,\s*$/, ''); } out += c; }
  if (q || S.length > 3) throw new Error('incomplete'); return JSON.parse(out.replace(/,\s*$/, '') + S.reverse().join(''));
}
const parse = t => { try { return JSON.parse(t); } catch (e) { return mend(t); } };
function unwrap(t) { t = String(t).trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, ''); const a = t.search(/[[{]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); try { return parse(t.slice(a, z + 1)); } catch (e) { throw Object.assign(new Error('incomplete'), { code: 'invalid_json' }); } }
const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); });
async function hosted() {
  if (g.claude || !/^https?:$/.test(location.protocol)) return null; let me; try { const r = await fetch('/api/me', { credentials: 'same-origin' }); if (r.status === 401) { location.href = '/login.html'; await new Promise(() => 0); } if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return null; me = await r.json(); } catch (e) { return null; }
  /* half price: Google works in the background, and the answer is fetched when it is ready. A lost connection does not lose it */
  const fetchJob = async (id, signal) => { const end = Date.now() + 40 * 6e4; for (let bad = 0; ;) { await new Promise(y => setTimeout(y, 5000)); if (signal && signal.aborted) throw Object.assign(new Error('Stopped.'), { name: 'AbortError' }); let r; try { r = await post('/api/ai/job', { id }, { signal }); bad = 0; } catch (e) { if (e.name === 'AbortError' || e.code || ++bad > 20) throw e; continue; } if (!r.wait) return r; if (Date.now() > end) throw Object.assign(new Error('Google did not finish this half-price request in time.'), { code: 'slow' }); } };
  const run = async (prompt, o, json) => { const images = []; for (const b of o.images || []) images.push({ type: b.type, data: await b64(b) }); let r = await post('/api/ai', { task: o.task, project: o.project, system: o.system, prompt, json, images, best: !!o.best, half: !!o.half }, { signal: o.signal }); if (r.job) r = await fetchJob(r.job, o.signal); sample.usage = r.usage; if (r.cut) throw Object.assign(new Error('cut'), { code: 'invalid_json' }); return r.text; };
  const sample = async (p, o) => ({ text: await run(p, o || {}, !!(o && o.fmt === 'json')) }); sample.json = async (p, o) => unwrap(await run(p, o || {}, true)); sample.remote = true;
  BQ.server = { me, call, post, sample }; const q = encodeURIComponent;
  return { kind: 'server', label: 'Saved', async get(p) { return (await call('/api/doc?p=' + q(p))).d; }, async set(p, d) { const s = JSON.stringify(d); return (await call('/api/doc?p=' + q(p), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: s })).d; }, async del(p) { await call('/api/doc?p=' + q(p), { method: 'DELETE' }); }, async list(c, full) { let out = [], next = ''; do { const r = await call(`/api/list?c=${c}${full ? '&full=1' : ''}&after=${q(next)}`); r.docs.forEach(x => out.push(Object.assign({}, x.d, { id: x.id }))); next = r.next; } while (next); return out; } };
}
BQ.unwrap = unwrap; BQ.parse = parse;
BQ.openStore = async () => { const sv = await hosted(); if (sv) return sv; const db = await BQ.use('db', 15000); if (db) return cloud(db); let ls = null; try { ls = g.localStorage; } catch (e) { } return local(ls); };
BQ._stores = { cloud, local };
})(typeof globalThis !== 'undefined' ? globalThis : window);
