/* Optional Google voices and music, on the teacher's own Gemini key. They share the monthly ringgit maximum with video
   clips. Google's answer goes straight through to the teacher's browser, which shrinks and saves it once. */
import '../js/core.js';
import '../js/ai.js';
import { Fault } from './index.js';
import { google, base, money } from './film.js';
const AI = globalThis.BQ.ai;
async function send(env, project, cost, task, body) {
  const p = await google(env); await money(env, project, cost, task); const back = () => money(env, project, -cost); let r;
  try { r = await fetch(base(env) + '/v1beta/interactions', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': p.key }, body: JSON.stringify(Object.assign({ store: false }, body)), signal: AbortSignal.timeout(180000) }); } catch (e) { throw new Fault(502, 'Google did not answer in time. What is finished is saved. Try again later.', 'provider'); }
  if (!r.ok) { const s = r.status, t = (await r.text()).slice(0, 300).replaceAll(p.key, '[key]'); console.warn(task, s, t); await back(); throw s === 429 ? new Fault(429, 'Google is busy, or your credit is used up. Try again in a few minutes.', 'busy') : new Fault(502, s === 401 || s === 403 ? 'Google refused the key. Check that billing is on in Google AI Studio.' : s === 404 ? 'Google no longer offers this model. The free voices and music still work.' : s < 500 ? 'Google did not accept this text. Its safety rules may have stopped it.' : 'Google is not answering right now. Try again later.', 'provider'); }
  return new Response(r.body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
export async function speech(env, b) { // {project, text, lang, voice, style}
  const text = String(b.text || '').trim(), lang = b.lang === 'zh' ? 'zh' : 'en', style = String(b.style || '').slice(0, 300); if (!text || text.length > 1800 || !Object.hasOwn(AI.VOICES, b.voice)) throw new Fault(400, 'This text or voice cannot be used.');
  return send(env, String(b.project || '').slice(0, 80), AI.speechCost(text, lang), 'voice', { model: AI.SPEECH.model, input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: b.voice }] } });
}
export async function tune(env, b) { // {prompt, price}
  const text = String(b.prompt || '').trim(); if (text.length < 5 || text.length > 900) throw new Fault(400, 'Describe the music in a few words.'); if (+b.price !== AI.MUSIC.price) throw new Fault(409, 'The price has changed. Reload the studio and look again.');
  return send(env, '', AI.MUSIC.price, 'music', { model: AI.MUSIC.model, input: text });
}
