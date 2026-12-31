'use strict';
/* music, voices and foley are recorded (art/sound.py puts them into snd/, js/snds.js says what there is).
   Until a recording is in hand, or when there is none, the same sound is made on the spot: paper, knocks, a music box */
(function (root) {
  const LOUD = 1.05, LOW = .42; let ac = null, out = null, mus = null, vox = null, on = true, timer = 0, mode = ''; const N = root.SNDS || {m: {}, s: {}, v: {}};
  try { on = localStorage.getItem('half.mute') !== '1'; } catch (e) {}
  function wake() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = on ? .8 : 0; const lid = ac.createDynamicsCompressor(); lid.threshold.value = -5; lid.knee.value = 4; lid.ratio.value = 12; lid.attack.value = .003; lid.release.value = .16; out.connect(lid); lid.connect(ac.destination); mus = ac.createGain(); mus.gain.value = LOUD; mus.connect(out); vox = ac.createGain(); vox.gain.value = 1; vox.connect(out); foley(); if (mode) music(mode, true); } if (ac.state === 'suspended') ac.resume(); }
  function tone(f, t, d, type, g, to, bus) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(bus || out); o.start(t); o.stop(t + d + .02); }
  let buf = null; function noise(t, d, f0, f1, g, q) { if (!buf) { buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = buf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = buf; b.type = 'bandpass'; b.Q.value = q || 1; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * .5, d + .02); }
  /* ---------- recordings ---------- */
  const bufs = {}; root.SNDB = {};
  const disk = n => new Promise((ok, no) => { const t = document.createElement('script'); t.src = `snd/${n}.js`; t.onload = () => { const b = atob(root.SNDB[n]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); delete root.SNDB[n]; t.remove(); ok(u.buffer); }; t.onerror = no; document.head.append(t); });
  const take = (n, r) => bufs[n] && LOAD.hurry(`snd/${n}.mp3`, r === undefined ? 9 : r) || bufs[n] || (bufs[n] = (location.protocol === 'file:' ? disk(n) : LOAD.get(`snd/${n}.mp3`, r === undefined ? n[0] === 'm' ? 3.025 : 3.045 : r)).then(b => new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no))).catch(e => { delete bufs[n]; throw e; }));
  const ripe = {}; function foley() { Object.keys(N.s).reduce((p, k) => p.then(() => take('s_' + k)).then(b => { ripe[k] = b; }).catch(() => {}), Promise.resolve()); }
  /* paper never tears twice the same way */
  function cue(k, o) { o = o || {}; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ripe[k]; s.playbackRate.value = (.95 + Math.random() * .1) * (o.rate || 1); g.gain.value = N.s[k] * (o.v || 1); s.connect(g); g.connect(out); s.start(ac.currentTime + (o.wait || 0) / 1000); }
  /* the sounds of a blow: several takes of one thing never come twice in a row. or: what to play while the recording is not in yet */
  const lastTake = {}; function blow(k, o) { if (!ac || !on || document.hidden) return; const L = Object.keys(N.s).filter(n => (n === 'b_' + k || (n.startsWith('b_' + k + '_') && n.length === k.length + 4)) && ripe[n]), P = L.length > 1 ? L.filter(n => n !== lastTake[k]) : L, n = P[Math.floor(Math.random() * P.length)]; if (n) { lastTake[k] = n; cue(n, o); } else if (o && o.or) root.SND.play(o.or); }
  /* one piece of music at a time; the old one goes as the new one comes */
  let song = null; function stopSong(t) { if (!song) return; const o = song; song = null; o.g.gain.cancelScheduledValues(ac.currentTime); o.g.gain.setTargetAtTime(0, ac.currentTime, t || .35); try { o.s.stop(ac.currentTime + 2.5); } catch (e) {} }
  function record(m) { take('m_' + m).then(b => { if (mode !== m || (song && song.m === m)) return; clearInterval(timer); stopSong(); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = N.m[m][0]; s.loopEnd = N.m[m][1]; g.gain.value = 0; g.gain.setTargetAtTime(N.m[m][2], ac.currentTime, .4); s.connect(g); g.connect(mus); s.start(0, N.m[m][3]); song = {m, s, g}; for (const k in bufs) if (k.startsWith('m_') && k !== 'm_' + m && !/town|climb/.test(k)) delete bufs[k]; }).catch(() => { if (mode === m && !song && ac) { clearInterval(timer); timer = setInterval(sched, 90); } }); }
  /* ---------- voices: the music steps back while somebody speaks ---------- */
  const tag = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const part = (who, t) => { const k = {me: root.UI && UI.hero === 'boy' ? 'him' : 'her', old: root.UI && UI.hero === 'boy' ? 'her' : 'him', mate: root.UI && UI.hero === 'boy' ? 'her' : 'him', baker: 'baker', girl: 'dau', other: 'man', general: 'gen', soldier: 'sol', kid: 'kid', adult: 'man', tell: 'tell', '': 'tell'}[who] + '_' + tag(t[0]); return N.v[k] ? `v_${k}_${['en', 'zh', 'ja'][W.lang]}` : null; };
  let mouth = null; function hush(t) { if (!mouth) return; const o = mouth; mouth = null; o.g.gain.setTargetAtTime(0, ac.currentTime, t || .03); try { o.s.stop(ac.currentTime + .3); } catch (e) {} mus.gain.setTargetAtTime(LOUD, ac.currentTime, .5); }
  /* resolves with the length of the line in ms, 0 when nobody says it */
  let turn = 0; function say(who, t) { const n = part(who, t), my = ++turn; if (!ac) return Promise.resolve(0); hush(); if (!n || !on || document.hidden) return Promise.resolve(0); const asked = performance.now(); return take(n, 1).then(b => { if (my !== turn || !on || performance.now() - asked > 1500) return 0; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(vox); s.start(); mouth = {s, g}; const me = mouth; mus.gain.setTargetAtTime(LOW, ac.currentTime, .12); s.onended = () => { delete bufs[n]; if (mouth === me) { mouth = null; mus.gain.setTargetAtTime(LOUD, ac.currentTime, .6); } }; return b.duration * 1000; }).catch(() => 0); }
  const S = {
    tick: t => tone(1500, t, .03, 'triangle', .03), pick: t => { noise(t, .06, 2400, 3600, .12); }, draw: t => noise(t, .09, 1700, 4200, .1), no: t => tone(170, t, .12, 'square', .05, 120),
    throw: t => { noise(t, .12, 900, 4600, .2, 1.4); },
    /* many tiny rips close together read as paper */
    tear: t => { for (let i = 0; i < 15; i++) noise(t + i * .017 + Math.random() * .008, .03, 2200 + i * 170, 4200 + i * 150, .16 + i * .006, .8); },
    sew: t => { for (let i = 0; i < 5; i++) { noise(t + i * .045, .03, 5200, 2600, .14); tone(620 + i * 90, t + i * .045, .05, 'triangle', .06); } tone(1318, t + .25, .5, 'sine', .1); tone(1975, t + .3, .5, 'sine', .07); },
    hit: t => { tone(190, t, .16, 'triangle', .5, 55); noise(t, .09, 1500, 420, .4); }, big: t => { tone(130, t, .42, 'triangle', .75, 32); noise(t, .24, 2100, 220, .55); noise(t + .05, .3, 5000, 900, .14); },
    block: t => { noise(t, .1, 820, 380, .34); tone(330, t, .12, 'triangle', .16, 220); }, hurt: t => { tone(230, t, .22, 'sawtooth', .16, 70); noise(t, .14, 900, 200, .4); }, buff: t => [523, 659, 784].forEach((f, i) => tone(f, t + i * .055, .24, 'triangle', .1)),
    bad: t => [392, 370, 311].forEach((f, i) => tone(f, t + i * .06, .22, 'triangle', .1)), gold: t => [1568, 2093, 1760].forEach((f, i) => tone(f, t + i * .05, .16, 'triangle', .07)), bell: t => { [1244, 987].forEach((f, i) => { tone(f, t + i * .34, 1.3, 'sine', .22); tone(f * 2.76, t + i * .34, .5, 'sine', .05); }); },
    door: t => { tone(74, t, .6, 'triangle', .8, 40); noise(t, .22, 500, 110, .7); }, win: t => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * .085, .55, 'triangle', .12)), howl: t => { tone(210, t, 1.5, 'sawtooth', .13, 330); tone(316, t + .12, 1.4, 'triangle', .16, 494); tone(158, t + .22, 1.3, 'triangle', .2, 247); }
  };
  /* ---------- music box: waltz time, a few chords, a melody that never quite lands ---------- */
  const SONG = {
    town:  {bpm: 132, bass: [48, 45, 41, 43], ch: [[60, 64, 67], [57, 60, 64], [57, 60, 65], [59, 62, 67]], mel: [76, -1, 79, 76, 74, 72, 69, -1, 72, 74, -1, 71, 72, -1, 76, 81, 79, 76, 77, 76, 72, 74, -1, -1], g: .1},
    climb: {bpm: 104, bass: [45, 41, 38, 40], ch: [[57, 60, 64], [57, 60, 65], [57, 62, 65], [56, 59, 64]], mel: [76, -1, -1, 72, -1, 69, 77, -1, 76, 74, -1, -1, 72, -1, 71, 68, -1, -1, 69, -1, 71, 72, -1, -1], g: .085},
    fight: {bpm: 168, bass: [45, 45, 41, 40], ch: [[57, 60, 64], [57, 60, 66], [57, 60, 65], [56, 59, 62]], mel: [69, 72, 76, 75, 76, 72, 69, 71, 72, 74, 72, 71, 69, 72, 77, 76, 74, 72, 71, 68, 71, 74, 72, 71], g: .085},
    boss:  {bpm: 184, bass: [38, 38, 37, 33], ch: [[62, 65, 69], [62, 65, 68], [61, 64, 69], [61, 64, 67]], mel: [74, 74, 77, 76, 73, 74, 81, 80, 77, 74, 73, 74, 76, 73, 69, 70, 69, 65, 64, 67, 73, 76, 73, 69], g: .095}
  };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12); let step = 0, next = 0;
  function sched() {
    if (!ac || !SONG[mode]) return; const s = SONG[mode], beat = 60 / s.bpm;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .35) {
      const bar = Math.floor(step / 3) % 4, b = step % 3; if (b === 0) { tone(hz(s.bass[bar]), next, beat * 2.4, 'triangle', s.g * 1.7, 0, mus); if (mode === 'boss' || mode === 'fight') tone(hz(s.bass[bar] - 12), next, beat, 'triangle', s.g * 1.6, 0, mus); }
      else s.ch[bar].forEach(n => tone(hz(n), next, beat * .8, 'triangle', s.g * .36, 0, mus));
      const m = s.mel[step % s.mel.length]; if (m > 0 && !(Math.floor(step / 24) % 4 === 3 && step % 2)) { tone(hz(m), next, beat * 2.1, 'sine', s.g, 0, mus); tone(hz(m) * 3.01, next, beat * .5, 'sine', s.g * .2, 0, mus); }
      step++; next += beat;
    }
  }
  function music(m, force) { if (m === mode && !force) return; mode = m; step = 0; next = 0; clearInterval(timer); if (!ac) return; if (m && N.m[m]) { if (song && song.m === m) return; record(m); } else { stopSong(); if (m) timer = setInterval(sched, 90); } }
  root.SND = {blow, play: n => { if (!ac || !on || document.hidden) return; if (ripe[n]) cue(n); else if (S[n]) S[n](ac.currentTime); }, say, quiet: () => { turn++; if (ac) hush(); }, ready: L => { if (ac && on) L.forEach(l => { const n = part(l.who, l.t); if (n) take(n, 2.5).catch(() => {}); }); }, get now() { return {mode, song: song && song.m, ripe: Object.keys(ripe).length, mouth: !!mouth, state: ac && ac.state}; }, wake, music, get on() { return on; }, toggle() { on = !on; if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .03); try { localStorage.setItem('half.mute', on ? '0' : '1'); } catch (e) {} return on; }};
  document.addEventListener('visibilitychange', () => { if (!ac) return; clearInterval(timer); if (document.hidden) ac.suspend(); else { ac.resume(); if (mode && !song) timer = setInterval(sched, 90); } });
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, wake, true)); if (document.readyState === 'complete') wake(); else addEventListener('load', wake);
})(this);
