/* Sound: original background music and effects made in the browser, plus voices.
   Voice order: a recording the teacher made, then the device's own voice, then a quiet timed pause so subtitles still work. */
(function (g) {
const BQ = g.BQ = g.BQ || {};
let ac, master, tap, music = null;
const ctx = () => { if (!ac) { const A = g.AudioContext || g.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => 0); return ac; };
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function note(t, n, d, v, type, out) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type || 'triangle'; o.frequency.value = hz(n); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .03); e.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(e).connect(out); o.start(t); o.stop(t + d + .05); }
function noise(t, d, v, f, out) { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ac.createBufferSource(), k = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; e.gain.value = v; s.connect(k).connect(e).connect(out); s.start(t); }
// chord roots, melody steps, tempo: short original loops
const TRACKS = {
  none: ['No music'], theme: ['Opening theme', 138, [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], [12, 12, 16, 19, 24, 19, 21, 23]], calm: ['Calm morning', 84, [[60, 64, 67], [57, 60, 64], [65, 69, 72], [55, 59, 62]], [12, null, 16, null, 19, null, 16, 14]],
  mystery: ['Mystery', 92, [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], [12, null, null, 15, null, 14, null, 11]],
  lively: ['Lively canteen', 126, [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], [12, 16, 19, 16, 21, 19, 16, 14]],
  tense: ['Tense', 100, [[52, 55, 59], [52, 55, 59], [53, 57, 60], [51, 54, 57]], [null, null, 12, null, null, null, 11, null]],
  battle: ['Battle', 152, [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]], [12, 12, 15, 12, 19, 17, 15, 14]],
  warm: ['Warm ending', 76, [[65, 69, 72], [60, 64, 67], [62, 65, 69], [60, 64, 67]], [12, null, 14, 16, null, 19, null, 16]]
};
/* tunes the teacher made with Google: id -> sound file, looped in place of a built-in track */
const tunes = {}, bufs = {}; const tune = c => { for (const k in c || {}) if (/^g_/.test(k) && tunes[k] !== c[k]) { tunes[k] = c[k]; delete bufs[k]; } };
function playTune(id, vol) { const out = ac.createGain(), m = music = { out, id, vol: +vol }; out.gain.value = 0; out.connect(master); if (tap) out.connect(tap); (bufs[id] = bufs[id] || Promise.resolve().then(() => ac.decodeAudioData(Uint8Array.from(atob(tunes[id].split(',')[1]), c => c.charCodeAt(0)).buffer))).then(b => { if (music !== m) return; const s = m.src = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(out); s.start(); out.gain.setTargetAtTime((m.vol || .35) * (cur ? .18 : .5), ac.currentTime, .4); }).catch(() => { delete bufs[id]; if (music === m) play('calm', vol); }); }
function play(id, vol) {
  if (/^g_/.test(id)) { if (!tunes[id] || !ctx()) id = 'calm'; else { stopMusic(); return playTune(id, vol == null ? .35 : vol); } }
  stopMusic(); const T = TRACKS[id]; if (!T || !T[1] || !ctx()) return; const out = ac.createGain(); out.gain.setValueAtTime(0, ac.currentTime); out.gain.linearRampToValueAtTime((vol == null ? .35 : +vol) * .5, ac.currentTime + 1.2); out.connect(master); if (tap) out.connect(tap);
  let step = 0, next = ac.currentTime + .05; const len = 60 / T[1] / 2;
  const tick = () => { while (next < ac.currentTime + .35) { const ch = T[2][Math.floor(step / 8) % 4], k = T[3][step % 8]; if (step % 8 === 0) ch.forEach(n => note(next, n - 12, len * 7.5, .11, 'sine', out)); if (step % 4 === 0) note(next, ch[0] - 24, len * 3, .16, 'triangle', out); if (k != null && (step % 32 < 24 || step % 2)) note(next, ch[0] + k, len * 1.8, .09, 'triangle', out); step++; next += len; } };
  tick(); music = { out, id, t: setInterval(tick, 120), vol: +vol };
}
function stopMusic() { if (!music) return; const m = music; music = null; clearInterval(m.t); try { m.out.gain.cancelScheduledValues(ac.currentTime); m.out.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => { m.src && m.src.stop(); m.out.disconnect(); }, 1200); } catch (e) { } }
/* louder or softer without starting again */
const level = v => { if (music) { const p = music.out.gain; music.vol = v; p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v * .5, ac.currentTime, .3); } };
const duck = on => { if (music) music.out.gain.setTargetAtTime((music.vol || .35) * (on ? .18 : .5), ac.currentTime, .15); };
const SFX = { '': ['None'], bell: ['School bell', (t, o) => [0, .16, .32, .48, .64].forEach(d => { note(t + d, 93, .2, .1, 'square', o); note(t + d + .08, 88, .2, .08, 'square', o); })], church: ['Church bell', (t, o) => [0, 1.1].forEach(d => { note(t + d, 60, 1.8, .22, 'sine', o); note(t + d, 72.3, 1.3, .1, 'sine', o); note(t + d, 79, .9, .06, 'sine', o); })], gasp: ['Surprise', (t, o) => [60, 64, 67, 72].forEach((n, i) => note(t + i * .06, n, .3, .15, 'triangle', o))], rain: ['Rain', (t, o) => noise(t, 2.6, .25, 2600, o)], thunder: ['Thunder', (t, o) => noise(t, 2.2, 1.6, 110, o)], door: ['Door', (t, o) => { noise(t, .12, 1, 240, o); note(t + .05, 40, .2, .3, 'sine', o); }], drop: ['Something drops', (t, o) => { note(t, 96, .25, .14, 'square', o); note(t + .14, 91, .25, .12, 'square', o); note(t + .26, 88, .5, .1, 'triangle', o); }], hit: ['Hit', (t, o) => { noise(t, .22, 2.4, 180, o); note(t, 38, .28, .5, 'square', o); }], power: ['Power up', (t, o) => [48, 55, 60, 64, 67, 72, 76, 79].forEach((n, i) => note(t + i * .07, n, .45, .13, 'sawtooth', o))], cheer: ['Cheer', (t, o) => { noise(t, 1.6, .5, 1300, o); [72, 76, 79, 84].forEach((n, i) => note(t + i * .1, n, .5, .14, 'triangle', o)); }], ding: ['Correct', (t, o) => { note(t, 79, .3, .16, 'triangle', o); note(t + .12, 84, .5, .16, 'triangle', o); }], oops: ['Try again', (t, o) => { note(t, 62, .25, .14, 'triangle', o); note(t + .15, 57, .4, .14, 'triangle', o); }] };
function sfx(id) { const s = SFX[id]; if (!s || !s[1] || !ctx()) return; s[1](ac.currentTime + .02, sfxOut()); }
function sfxOut() { const o = ac.createGain(); o.gain.value = .6; o.connect(master); if (tap) o.connect(tap); return o; }

/* voices */
let voices = []; const load = () => { try { voices = g.speechSynthesis ? g.speechSynthesis.getVoices() : []; } catch (e) { voices = []; } }; load(); if (g.speechSynthesis && g.speechSynthesis.addEventListener) g.speechSynthesis.addEventListener('voiceschanged', load);
const FEM = /female|zira|susan|hazel|samantha|karen|moira|tessa|libby|sonia|aria|jenny|xiaoxiao|xiaoyi|huihui|yaoyao|tingting|ting-ting|meijia|google uk english female|google us/i, MAS = /\bmale|david|mark|george|daniel|james|ryan|guy|thomas|yunyang|yunxi|kangkang|google uk english male/i;
function pickVoice(lang, sex) { if (!voices.length) load(); const zh = lang === 'zh', L = voices.filter(v => zh ? /^(zh|cmn)/i.test(v.lang) : /^en/i.test(v.lang)); if (!L.length) return null;
  const rank = v => (zh ? (/CN|Hans/i.test(v.lang) ? 4 : 0) : /GB|MY|SG/i.test(v.lang) ? 3 : /US/i.test(v.lang) ? 2 : 0) + (sex === 'f' ? (FEM.test(v.name) ? 5 : MAS.test(v.name) ? -5 : 0) : (MAS.test(v.name) ? 5 : FEM.test(v.name) ? -5 : 0)); return L.slice().sort((a, b) => rank(b) - rank(a))[0]; }
let cur = null;
function say(o) { // {text,lang,voice,rate,clip,sec} -> promise(true when finished, false when stopped)
  hush(); return new Promise(res => { let t, over = false; const done = ok => { if (over) return; over = true; clearTimeout(t); duck(false); if (cur === me) cur = null; res(ok); }; const me = cur = { text: String(o.text || ''), t0: performance.now(), sec: (o.sec || 3) / (o.rate || 1), at: 0, stop() { try { me.au && me.au.pause(); g.speechSynthesis && me.u && g.speechSynthesis.cancel(); } catch (e) { } done(false); } };
    const v = o.voice || {}, rate = (o.rate || 1), sec = (o.sec || 3) / rate; duck(true);
    if (o.clip) { const a = me.au = new Audio(o.clip); a.playbackRate = rate; a.onended = () => done(true); a.onerror = () => { t = setTimeout(() => done(true), sec * 1000); }; if (tap && ctx()) try { const n = ac.createMediaElementSource(a); n.connect(tap); n.connect(master); } catch (e) { } a.play().catch(() => a.onerror()); return; }
    const vo = !o.mute && g.speechSynthesis ? pickVoice(o.lang, v.g) : null; if (!vo) { t = setTimeout(() => done(true), sec * 1000); return; }
    const u = me.u = new SpeechSynthesisUtterance(o.text); u.voice = vo; u.lang = vo.lang; u.pitch = v.pitch || 1; u.rate = (v.rate || 1) * rate; me.t0 = 0; u.onstart = () => { me.t0 = performance.now(); }; u.onboundary = e => { if (e.name && e.name !== 'word') return; me.at = e.charIndex; me.t0 = performance.now(); }; u.onend = () => done(true); u.onerror = () => { if (!over) t = setTimeout(() => done(true), sec * 1000); }; t = setTimeout(() => { try { g.speechSynthesis.cancel(); } catch (e) { } done(true); }, sec * 2600 + 6000); g.speechSynthesis.speak(u); }); }
/* which letter is being said right now, so that mouths can follow the words. null: nobody is speaking */
function pos() { const m = cur; if (!m) return null; let i; if (m.au) { if (!m.au.currentTime) return { t: m.text, i: -1 }; const d = m.au.duration; i = m.au.currentTime / (isFinite(d) && d ? d : m.sec) * m.text.length; } else i = m.t0 ? m.at + (performance.now() - m.t0) / 1000 * m.text.length / m.sec : -1; return { t: m.text, i }; }
function hush() { if (cur) cur.stop(); }
BQ.sound = { tune, tunes, TRACKS, SFX, play, level, stopMusic, sfx, say, hush, pos, ctx, voices: () => voices, pickVoice, has: l => !!pickVoice(l), record(on) { if (on) { ctx(); tap = ac.createMediaStreamDestination(); return tap.stream; } tap = null; } , playing: () => music && music.id };
})(typeof globalThis !== 'undefined' ? globalThis : window);
