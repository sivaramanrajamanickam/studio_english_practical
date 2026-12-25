/* The teacher's Google script as a web app, in a thread of its own: while it waits for the studio, the studio can still ask the other stand-ins. */
import http from 'node:http'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { google } from './fake-google.mjs';
export async function script(port, id) {
  const w = new Worker(new URL(import.meta.url), { workerData: { port, id } }); let n = 0; const wait = {}; await new Promise((y, no) => { w.once('message', y); w.once('error', no); }); w.on('message', m => { wait[m.k](m); delete wait[m.k]; });
  const ask = (a, v) => new Promise(y => { wait[++n] = m => y(m.r); w.postMessage({ k: n, a, v }); }); return { use: url => ask('use', url), post: b => ask('post', b), files: async () => Object.fromEntries(Object.entries(await ask('files')).map(([k, v]) => [k, Buffer.from(v)])), close: () => w.terminate() };
}
if (!isMainThread && workerData && workerData.port) {
  let G, n = 0; const last = {}; const { port, id } = workerData; parentPort.on('message', async m => parentPort.postMessage({ k: m.k, r: m.a === 'use' ? (G = google(m.v, true), 1) : m.a === 'post' ? G.post(m.v) : G.files() }));
  /* like Google, the answer comes by way of a redirect */
  http.createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => { if (last[q.url]) return r.end(last[q.url]); if (q.url !== `/macros/s/${id}/exec`) { r.statusCode = 404; return r.end('<html>'); } const u = '/echo' + ++n; last[u] = G.post(b); r.statusCode = 302; r.setHeader('location', u); r.end(); }); }).listen(port, () => parentPort.postMessage('ready'));
}
