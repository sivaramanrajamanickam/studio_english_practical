/* The queue that writes literature chapters without anybody pressing a button. It is off until the teacher, or Claude for the teacher, starts it.
   Cloudflare wakes it once a minute (triggers in wrangler.jsonc). Each time it takes ONE step of ONE chapter, so three books at most are in work at the same time
   and a slow answer has minutes, not one minute. Steps are those of write_literature_chapter; step 5 runs again once when many faults are left.
   settings/litqueue: { on, books, why, at }    settings/litjob-<book>: { n, step, tries, busy, wait, fives, stop, short, retry, rests, why, last }
   A book that failed three times rests for an hour and tries once more, three times at most for a chapter (retry, rests). One that stopped for short scenes (short: its chapter) goes on when a correction by hand has made them long enough.
   A finished draft whose words left the text with a correction by hand gets step 6 again, once, some minutes after the last correction.
   All money rules are those of ask(): the monthly limit stops the queue, and so does an empty account. */
import { db, Fault } from './index.js';
import { litBook, litWrite } from './mcp.js';
import { carryOut, ORDERS } from './litopen.js';
const LIT = globalThis.BQ.lit, CTL = 'settings/litqueue', jobPath = id => 'settings/litjob-' + id, SIDE = 3, LOST = 6 * 60e3, MANY = 8, TRIES = 3, UNCHECKED = 'The check has not run yet.';
const QUIET = 5 * 60e3, REST = 60 * 60e3, RESTS = 3;
export const STALE = 3;
const known = id => LIT.BOOKS.find(b => b.id === id && b.beats);
/* a book that has got more chapters since is not done */
const size = id => Object.keys(known(id).beats).length, done = (id, j) => !!j.done && j.of === size(id);
const busy = (j, now) => !!j && !!j.busy && now - j.busy < LOST;

/* the next chapter and step of a book, read from what is saved; null when every chapter has a finished draft, { until } when only a repair is left and somebody may still be correcting */
async function nextOf(env, b, job) {
  const N = Object.keys(b.beats).map(Number).filter(n => !b.fixed.has(n)).sort((x, y) => x - y), one = (p, q) => env.DB.prepare(`SELECT path, ${q} AS x, json_extract(data, '$.hand') AS hand, json_extract(data, '$.left[0]') AS note, json_extract(data, '$.stale') AS stale, json_extract(data, '$.at') AS at FROM docs WHERE path IN (${N.map(() => '?').join(',')})`).bind(...N.map(p)).all().then(r => Object.fromEntries(r.results.map(r => [r.path, r])));
  const draft = n => `settings/lit-${b.id}-${n}`, part = n => `settings/litpart-${b.id}-${n}`, pack = n => `packages/lit-${b.id}-${n}`;
  const D = await one(draft, "json_array_length(data, '$.c.questions')"), T = await one(part, "json_array_length(data, '$.scenes')"), O = await one(pack, '1');
  /* a chapter that waits for its second check goes first, because its job would forget that */
  const old = N.filter(n => { const d = D[draft(n)]; return !O[pack(n)] && d && d.x >= 5 && d.hand && d.stale >= STALE; }), due = old.find(n => D[draft(n)].at + QUIET <= Date.now()); if (due && !(job && job.again)) return { n: due, step: 6 };
  for (const n of N) { if (O[pack(n)]) continue; const d = D[draft(n)]; if (!d) { const t = T[part(n)]; return { n, step: Math.min(4, Math.floor((t && t.x || 0) / 2) + 1) }; } if (d.x >= 5) continue; return { n, step: !d.hand && (d.note === UNCHECKED || job && job.n === n && job.again) ? 5 : 6 }; }
  return old.length ? { until: Math.min(...old.map(n => D[draft(n)].at)) + QUIET } : null;
}
async function save(env, id, job) { await db(env).set(jobPath(id), job); }

export async function runQueue(env) {
  try { await carryOut(env); } catch (e) { console.error(e && e.stack || e); }
  const S = db(env), q = await S.get(CTL), now = Date.now(); if (!q || !q.d.on) return; const books = (q.d.books || []).filter(known), J = books.length ? await S.many(books.map(jobPath)) : {}, job = id => J[jobPath(id)] || {};
  if (books.filter(id => busy(job(id), now)).length >= SIDE) return;
  for (const id of books) {
    let j = job(id); if (j.stop && j.retry && j.retry <= now) j = Object.assign({}, j, { stop: false, retry: 0, rests: (j.rests || 0) + 1, tries: TRIES - 1, wait: 0 }); if (j.stop || done(id, j) || busy(j, now) || j.wait > now) continue; const b = known(id);
    /* a step that never came back counts as a failed try */
    if (j.busy) { j = fail(j, 'The step did not come back in time.', now); if (j.stop) { await save(env, id, j); continue; } }
    const w = await nextOf(env, b, j); if (!w) { await save(env, id, { done: now, of: size(id), last: j.last }); continue; } if (w.until) { await save(env, id, Object.assign(j, { busy: 0, again: false, wait: w.until })); continue; }
    if (j.n !== w.n) j = { n: w.n, tries: 0, fives: 0, last: j.last }; Object.assign(j, w, { busy: now }); if (!await claim(env, id, j, now)) return;
    try {
      const r = await litWrite(env, { book: id, chapter: w.n, step: w.step }); Object.assign(j, { busy: 0, tries: 0, why: '', last: now });
      if (w.step === 5) { j.fives = (j.fives || 0) + 1; j.again = j.fives < 2 && (r.short_scenes.length > 0 || r.faults.filter(f => f[0] !== 'all').length > MANY);
        /* words and questions are made only from a story that is long enough */
        if (!j.again && r.short_scenes.length) Object.assign(j, { stop: true, short: w.n, why: `Chapter ${w.n} is still too short after two checks: ` + r.short_scenes.map(s => `scene ${s[0]} has ${s[1]} words`).join(', ') + '. Make these scenes longer by hand. The queue then goes on by itself.' }); }
      await save(env, id, j);
    } catch (e) {
      const why = e instanceof Fault ? e.message : 'The studio had a problem.'; if (!(e instanceof Fault)) console.error(e && e.stack || e);
      if (['limit', 'credit', 'no_key'].includes(e.code)) { await save(env, id, Object.assign(j, { busy: 0 })); const c = await S.get(CTL); await S.set(CTL, Object.assign(c.d, { on: false, why, at: Date.now() })); return; }
      /* Cloudflare may wake us in a city that the AI company does not serve, such as Hong Kong. That costs nothing and says nothing about the book, so it is not a failed try */
      if (e.code === 'place') { await save(env, id, Object.assign(j, { busy: 0, why })); return; }
      await save(env, id, fail(j, why, Date.now()));
    }
    return;
  }
}
const fail = (j, why, now) => { const tries = (j.tries || 0) + 1; return Object.assign({}, j, { busy: 0, tries, why, wait: now + 2 * 60e3 }, tries >= TRIES ? { stop: true, retry: (j.rests || 0) < RESTS ? now + REST : 0 } : {}); };
/* two runs that wake together must not take the same step */
async function claim(env, id, j, now) {
  const p = jobPath(id), s = JSON.stringify(j), r = await env.DB.prepare("INSERT INTO docs (path, coll, data, rev, at) VALUES (?1, 'settings', ?2, 1, ?3) ON CONFLICT(path) DO UPDATE SET data = ?2, rev = rev + 1, at = ?3 WHERE COALESCE(json_extract(data, '$.busy'), 0) < ?4").bind(p, s, now, now - LOST).run(); return r.meta.changes === 1;
}
/* a correction in a book whose chapters are all written: the queue looks at the book again */
export async function wakeBook(env, id) { const S = db(env), j = await S.get(jobPath(id)); if (j && j.d.done) await S.set(jobPath(id), { last: j.d.last }); }
/* the scenes that stopped the book are long enough now */
export async function longEnough(env, id, n) { const S = db(env), j = await S.get(jobPath(id)); if (j && j.d.stop && j.d.short === n) await S.set(jobPath(id), Object.assign(j.d, { stop: false, short: 0, why: '', tries: 0, wait: 0 })); }
/* while the queue works on a book nobody else writes there; n > 0 asks only about that chapter */
export async function notBusy(env, id, n) {
  const M = await db(env).many([CTL, jobPath(id)]), j = M[jobPath(id)] || {}, q = M[CTL] || {}, run = busy(j, Date.now());
  if (n ? run && j.n === n : run || q.on && (q.books || []).includes(id) && !j.stop && !(known(id) && done(id, j))) throw new Fault(409, n ? 'The queue is working on this chapter at this moment. Try again in two minutes.' : 'The queue is writing this book. Pause it first, and wait until its running step is done.');
}
export async function queueTool(env, a) {
  const S = db(env), q = (await S.get(CTL) || { d: { on: false, books: [] } }).d, act = String(a.action || 'read'), ids = (Array.isArray(a.books) ? a.books : []).map(String), bad = ids.find(id => !known(id)); if (bad) throw new Fault(404, `There is no book “${bad}” with events to write from.`);
  if (act === 'start') { const books = ids.length ? [...new Set(ids)] : q.books; if (!books.length) throw new Fault(400, 'Name the books, in the order of writing.'); await S.set(CTL, { on: true, books, why: '', at: Date.now() }); const M = await S.many(books.map(jobPath)); for (const id of books) { const j = M[jobPath(id)]; if (j && j.done) await S.set(jobPath(id), {}); } }
  else if (act === 'pause') await S.set(CTL, Object.assign(q, { on: false, why: 'Paused by hand.', at: Date.now() }));
  else if (act === 'resume_book') { if (!ids.length) throw new Fault(400, 'Name the book.'); for (const id of ids) { const j = await S.get(jobPath(id)); if (j && !busy(j.d, Date.now())) await S.set(jobPath(id), Object.assign(j.d, { stop: false, short: 0, retry: 0, rests: 0, done: 0, tries: 0, wait: 0, why: '', busy: 0 })); } }
  else if (act !== 'read') throw new Fault(400, 'The actions are read, start, pause and resume_book.');
  const c = (await S.get(CTL) || { d: { on: false, books: [] } }).d, M = c.books.length ? await S.many(c.books.map(jobPath)) : {}, now = Date.now();
  const O = await S.many(ORDERS.map(o => o.key)), orders = ORDERS.map(x => [x, O[x.key]]).filter(x => x[1]).map(([x, o]) => ({ books: x.books || 'all', looked_at: o.i, approved: o.opened, waiting_for_teacher: o.later, failed: o.failed, finished: !!o.done }));
  return { on: !!c.on, why: c.why || '', approved_by_order: orders.length ? orders : undefined, books: c.books.map(id => { const j = M[jobPath(id)] || {}; return { book: id, state: done(id, j) ? 'all chapters have a draft' : j.stop ? 'paused itself' : busy(j, now) ? 'working' : c.on ? 'waiting for its turn' : 'waiting', chapter: j.n, step: j.step, failed_tries: j.tries || 0, why: j.why || '', tries_again_at: j.stop && j.retry ? new Date(j.retry).toISOString() : undefined }; }) };
}
/* the same switch through the wish of write_literature_chapter, for a Claude whose tool list is older than literature_queue. It can take back only its own pause:
   every other stop (the teacher's button, the monthly limit, an empty account) writes a new time, and then the mark no longer fits */
export async function queueWish(env, a) {
  const act = (/^\s*queue:\s*(read|pause|go on|resume_book)\s*$/i.exec(String(a.wish || '')) || [])[1]; if (!act) throw new Fault(400, 'After “queue:” comes read, pause, go on or resume_book.');
  const S = db(env), k = act.toLowerCase(), q = await S.get(CTL);
  if (k === 'pause' && q && q.d.on) { const at = Date.now(); if (!await S.swap(CTL, Object.assign(q.d, { on: false, why: 'Claude paused it.', at, by: at }), q.rev)) throw new Fault(409, 'The queue was changed at this moment. Read it and try again.'); }
  if (k === 'go on' && !(q && q.d.on)) { if (!q || !q.d.by || q.d.by !== q.d.at) throw new Fault(409, 'Claude did not pause the queue, so only the teacher starts it again, on the shelf of the Literature page.'); if (!await S.swap(CTL, Object.assign(q.d, { on: true, why: '', at: Date.now(), by: 0 }), q.rev)) throw new Fault(409, 'The queue was changed at this moment. Read it and try again.'); }
  return queueTool(env, k === 'resume_book' ? { action: k, books: [a.book] } : { action: 'read' });
}
