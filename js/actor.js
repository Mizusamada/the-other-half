'use strict';
/* the hero as filmed clips. Every frame of a clip is shown, in order; a faster action raises the frame rate, it never skips.
   anim/<hero>_<clip>.bin is an h264 film (art/film.py): colour in the upper half, matte in the lower. It is decoded a dozen frames
   at a time, when they are about to be needed, and let go again. CLIPS says where a frame sits in the picture, LINKS at which frames
   one clip can hand over to another without a visible step. All clips share one 1280x720 picture: ground y=686, hero at x=500, 560 high. */
(function (root) {
  const VW = 1280, VH = 720, PX = 500, PY = 686, PT = 560, AHEAD = 30, bins = {}, bmps = new Map(), G = FILMS.G, POCKET = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 4, ROOM = (POCKET ? (navigator.deviceMemory || 4) < 4 ? 200 : 300 : 340) * 1e6; let stalls = 0, held = 0;
  /* on a phone a film is kept exactly as fine as it is seen: FINE says how many dots of the screen one dot of the shared picture covers (1.2 is all the film has).
     Never finer than lets a whole loop stay in hand: one that does not fit would be decoded again and again for as long as somebody stands there */
  const FULL = 1.2, FINE = {}, bytes = {}, weigh = k => bytes[k] || (bytes[k] = CLIPS[k].f.reduce((s, f) => s + f[4] * f[5] * 4, 0)), grain = k => POCKET ? (FINE[k] || .8) / FULL : 1,
    /* a phone has a set of its own, three quarters of the size (art/film_s.py): fewer than six dots to work out instead of ten. The big one is only fetched for those who come closer than that */
    SET = POCKET && root.FILMS_S && location.protocol !== 'file:' ? FILMS_S : null, S = SET ? SET.S : 1, little = k => !!(SET && SET[k]) && (FINE[k] || .8) <= FULL * S + .06, own = k => little(k) ? k + '~' : k, bare = k => k.replace('~', '');
  /* what goes round is worked out once and may be a little finer than the glass; everybody on the stage shares the room, so that all their loops stay in hand together. A blow is worked out while it flies and stays with the small set */
  const cast = new Set(), need = {}; let room = ROOM; function finer(k, d) {
    if (!CLIPS[k].loop) { FINE[k] = Math.max(FINE[k] || 0, Math.min(d + .3, FULL * S)); return; }
    need[k] = d; const L = new Set([k]); cast.forEach(A => { if (!A.el.isConnected) cast.delete(A); else if (CLIPS[A.hero + '_idle'] && A.name !== 'wait') L.add(A.hero + '_idle'); }); let sum = 0, use = 0; L.forEach(q => sum += weigh(q)); const all = FULL * Math.sqrt((ROOM - 115e6) / sum);
    L.forEach(q => { if (!need[q]) return; const v = Math.max(Math.min(need[q], .84), Math.min(need[q] + .3, FULL, all)), o = FINE[q]; if (o === undefined || v > o + .02 || v < o - .02) FINE[q] = v; use += weigh(q) * v * v / FULL / FULL; }); room = Math.max(ROOM, Math.min(360e6, use + 125e6)); }
  const has = (h, n) => !!CLIPS[h + '_' + n], len = k => CLIPS[k].f.length;
  /* some films had their pauses taken out: src says which frame of the film a stored frame was, idx finds it again */
  const src = (k, i) => CLIPS[k].s ? CLIPS[k].s[i] : i, idx = (k, n) => { const s = CLIPS[k].s; if (!s) return n; const q = s.findIndex(v => v >= n); return q < 0 ? s.length - 1 : q; };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const FILE = location.protocol === 'file:', here = new Set(), url = k => k.endsWith('~') ? `anim/s/${bare(k)}.bin` : `anim/${k}.bin`, bin = (q, r) => reel(own(q), r);
  const reel = (k, r) => { if (bins[k]) { LOAD.hurry(url(k), r === undefined ? 2.1 + rank(bare(k)) / 1000 : r); return bins[k]; } const p = bins[k] = (FILE ? disk(k) : LOAD.get(url(k), r === undefined ? 2.1 + rank(bare(k)) / 1000 : r)).then(b => { if (bins[k] === p) here.add(k); return b; }, async e => { await pause(1500); if (bins[k] === p) delete bins[k]; throw e; }); p.catch(() => {}); return p; };
  const disk = k => new Promise((ok, no) => { const t = document.createElement('script'); t.src = `anim/${k}.js`; t.onload = () => { const b = atob(root.CLIPB[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); delete root.CLIPB[k]; t.remove(); ok(u.buffer); }; t.onerror = no; document.head.append(t); }); root.CLIPB = {};
  /* the lab: decodes a dozen and puts colour and matte together, cut to the part of the picture that has paint in it.
     Several work at once, each in a thread of its own, and on the processor: the graphics card has the stage to draw and must not be asked twice.
     Where a frame cannot be read that way the card does it after all; where there are no threads one lab works here.
     The last few films keep their decoder, setting one up costs more than a dozen frames */
  function lab(emit) {
    let gl = null, sheet = null, uni = null, now = null, fails = 0; const decs = new Map();
    function press() {
      sheet = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(16, 16) : document.createElement('canvas'); const O = {alpha: true, antialias: false, depth: false}; let g = null; try { g = sheet.getContext('webgl', O); } catch (e) {} if (!g && typeof document !== 'undefined') { sheet = document.createElement('canvas'); g = sheet.getContext('webgl', O); } if (!g) throw Error('no webgl');
      const P = g.createProgram(), sh = (t, c) => { const o = g.createShader(t); g.shaderSource(o, c); g.compileShader(o); g.attachShader(P, o); };
      sh(g.VERTEX_SHADER, 'attribute vec2 p;uniform vec4 b;varying vec2 q;void main(){q=b.xy+vec2(p.x,1.-p.y)*b.zw;gl_Position=vec4(p*2.-1.,0.,1.);}');
      sh(g.FRAGMENT_SHADER, 'precision highp float;uniform sampler2D t;varying vec2 q;void main(){float a=clamp((texture2D(t,vec2(q.x,q.y+.5)).g-.035)/.93,0.,1.);gl_FragColor=vec4(texture2D(t,q).rgb*a,a);}');
      g.bindAttribLocation(P, 0, 'p'); g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b); uni = g.getUniformLocation(P, 'b'); gl = g;
    }
    function develop(J, i, v) {
      if (!gl || gl.isContextLost()) press(); const f = J.f[i - J.from], V = J.v, w = f[4], h = f[5]; if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
      gl.viewport(0, 0, w, h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.uniform4f(uni, (f[0] - V[0]) / V[2], (f[1] - V[1]) / V[3] / 2, f[2] / V[2], f[3] / V[3] / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return sheet.transferToImageBitmap ? sheet.transferToImageBitmap() : createImageBitmap(sheet);
    }
    /* the same by hand: planes in, picture out. Chroma sits on every second dot of every second line and is drawn out between them */
    let raw = new Uint8Array(0), U = null, Q = null; async function mix(J, i, v) {
      const N12 = v.format === 'NV12'; if (J.hw || !N12 && v.format !== 'I420') return develop(J, i, v); const n = v.allocationSize(); if (raw.length < n) raw = new Uint8Array(n); const P = raw, L = await v.copyTo(P), f = J.f[i - J.from], V = J.v, x0 = f[0] - V[0], y0 = f[1] - V[1], w = f[2], h = f[3], m = v.colorSpace && /709/.test(v.colorSpace.matrix), kr = m ? 459 : 409, kgu = m ? 55 : 100, kgv = m ? 136 : 208, kb = m ? 541 : 516;
      const o = new ImageData(w, h), D = new Uint32Array(o.data.buffer), sy = L[0].stride, oy = L[0].offset, su = L[1].stride, st = N12 ? 2 : 1, ou = L[1].offset, ov = N12 ? ou + 1 : L[2].offset, sv = N12 ? su : L[2].stride, cw = V[2] >> 1, ch = V[3]; if (!U || U.length < cw + 2) { U = new Int16Array(cw + 2); Q = new Int16Array(cw + 2); }
      for (let y = 0; y < h; y++) {
        const yy = y0 + y, c = yy >> 1, c2 = Math.max(0, Math.min(ch - 1, c + (yy & 1 ? 1 : -1))), a = oy + (yy + V[3]) * sy + x0, b = oy + yy * sy + x0; let have = false, p = y * w;
        for (let x = 0; x < w; x++) { let A = P[a + x] - 24; if (A <= 0) continue; A = A >= 204 ? 255 : A * 5 >> 2; if (!have) { have = true; const i0 = Math.max(0, (x0 >> 1) - 1), i1 = Math.min(cw - 1, (x0 + w >> 1) + 1), u1 = ou + c * su, u2 = ou + c2 * su, v1 = ov + c * sv, v2 = ov + c2 * sv; for (let q = i0; q <= i1; q++) { U[q] = 3 * P[u1 + q * st] + P[u2 + q * st] - 512; Q[q] = 3 * P[v1 + q * st] + P[v2 + q * st] - 512; } U[i1 + 1] = U[i1]; Q[i1 + 1] = Q[i1]; }
          const X = x0 + x, q = X >> 1, odd = X & 1, u = odd ? U[q] + U[q + 1] : U[q] << 1, e = odd ? Q[q] + Q[q + 1] : Q[q] << 1, Y = (P[b + x] - 16) * 298 + 128; let R = Y + (kr * e >> 3) >> 8, G = Y - (kgu * u + kgv * e >> 3) >> 8, B = Y + (kb * u >> 3) >> 8; if (R & -256) R = R < 0 ? 0 : 255; if (G & -256) G = G < 0 ? 0 : 255; if (B & -256) B = B < 0 ? 0 : 255; D[p + x] = A << 24 | B << 16 | G << 8 | R; }
      }
      return createImageBitmap(o, f[4] !== w || f[5] !== h ? {resizeWidth: f[4], resizeHeight: f[5], resizeQuality: 'medium'} : {});
    }
    const shut = k => { const d = decs.get(k); decs.delete(k); if (d && d.state !== 'closed') try { d.close(); } catch (e) {} };
    function reader(J) {
      const k = J.k; let d = decs.get(k); if (d && d.state === 'configured' && d.hw === !!J.hw) { decs.delete(k); decs.set(k, d); return d; } shut(k);
      d = new VideoDecoder({error: () => {}, output: v => { const N = now, i = Math.round(v.timestamp / 1000); if (!N || N.k !== k || !N.want.includes(i)) { v.close(); return; } N.tail = (N.tail || Promise.resolve()).then(() => mix(N, i, v)).then(b => emit({id: N.id, k, i, z: N.g, r: N.r && N.r[i - N.from], pic: b}, [b])).catch(() => { fails++; }).then(() => v.close()); }});
      d.configure({codec: J.c, description: Uint8Array.from(atob(J.d), x => x.charCodeAt(0)), codedWidth: J.v[2], codedHeight: J.v[3] * 2, optimizeForLatency: true, hardwareAcceleration: J.hw ? 'prefer-hardware' : fails % 2 ? 'no-preference' : 'prefer-software'}); d.hw = !!J.hw; decs.set(k, d); if (decs.size > (J.hw ? 2 : 6)) shut(decs.keys().next().value); return d;
    }
    async function dozen(J) {
      now = J; let ok = true; const t0 = performance.now(); try { const dec = reader(J); let at = 0; J.z.forEach((z, j) => { dec.decode(new EncodedVideoChunk({type: j ? 'delta' : 'key', timestamp: (J.from + j) * 1000, data: new Uint8Array(J.buf, at, z)})); at += z; }); await dec.flush(); await J.tail; } catch (x) { shut(J.k); fails++; ok = false; } now = null; emit({id: J.id, done: 1, ok, ms: performance.now() - t0});
    }
    return m => m.shut ? shut(m.shut) : dozen(m);
  }
  /* a phone has a part that does nothing but unpack films, at next to no power. Whether it is any good for a dozen at a time differs from phone to phone, so it is tried: a few dozens each way, and what was quicker stays. One failure and it is never asked again */
  const race = {s: [], h: []}; let hard = POCKET ? null : false; const mid = L => L.slice().sort((a, b) => a - b)[L.length >> 1];
  const by = () => hard === null ? race.s.length < 3 ? false : true : hard, clock = (hw, ok, ms, n) => { if (hard === false) return; if (hw && !ok) { hard = false; return; } if (hard !== null || !ok || n < 12) return; race[hw ? 'h' : 's'].push(ms / n); if (race.h.length === 4) hard = mid(race.h) < mid(race.s) * 1.1; };
  const jobs = [], soon = new Map(), waits = new Map(), LANES = POCKET ? (navigator.hardwareConcurrency || 4) >= 8 ? 3 : 2 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)), hands = []; let fails = 0, serial = 0, dead = false;
  const got = m => { if (m.none) { local(); return; } if (m.done) { const w = waits.get(m.id); waits.delete(m.id); if (w) w(m.ok, m.ms); return; } const e = bmps.get(m.k.replace('~', '') + '/' + m.i); if (!e || e.pic && !e.again || e.dead) { m.pic.close(); return; } if (e.pic) { held -= e.size; e.pic.close(); e.again = null; } e.pic = m.pic; e.z = m.z; e.r = m.r; e.size = m.pic.width * m.pic.height * 4; held += e.size; e.ok(); };
  function local() { if (hands.here) return; hands.here = true; hands.length = 0; if (typeof VideoDecoder === 'undefined') dead = true; else { const f = lab(got); hands.push({busy: false, post: m => f(m)}); } waits.forEach(w => w(false)); waits.clear(); }
  try { const url = URL.createObjectURL(new Blob([`const f=typeof VideoDecoder==='undefined'||typeof OffscreenCanvas==='undefined'?null:(${lab})((m,t)=>postMessage(m,t||[]));if(!f)postMessage({none:1});onmessage=e=>f&&f(e.data)`], {type: 'text/javascript'})); for (let i = 0; i < LANES; i++) { const w = new Worker(url); w.onmessage = e => got(e.data); w.onerror = () => local(); hands.push({busy: false, post: (m, t) => w.postMessage(m, t || [])}); } } catch (e) { local(); }
  const shut = k => hands.forEach(h => h.post({shut: k}));
  /* what is on screen first, what is only kept ready afterwards; one hand is always left free for the stage */
  function work() {
    while (jobs.length && !dead) {
      const idle = hands.filter(h => !h.busy); if (!idle.length) return; let q = 0; for (let j = 1; j < jobs.length; j++) if (jobs[j].rank > jobs[q].rank) q = j; if (!jobs[q].rank && idle.length < 2 && hands.length > 1) return;
      const J = jobs.splice(q, 1)[0], h = idle.find(h => h.k === J.k) || idle[0]; h.busy = true; h.k = J.k; dozen(J, h).then(() => { h.busy = false; work(); });
    }
  }
  async function dozen({k, n}, hand) {
    const s = little(k), F = (s ? SET : FILMS)[k], K = own(k), from = n * G, to = Math.min(F.z.length, from + G);
    try {
      const buf = await reel(K); if (!F.at) { let a = 0; F.at = F.z.map(z => (a += z) - z); } const want = []; let last = from; for (let i = from; i < to; i++) { const e = bmps.get(k + '/' + i); if (e && (!e.pic || e.again)) { want.push(i); last = i; } }
      if (want.length) { const z = F.z.slice(from, last + 1), cut = buf.slice(F.at[from], F.at[last] + F.z[last]), id = ++serial, SMALL = grain(k), C = CLIPS[k].f.slice(from, last + 1);
        /* in the small film a cut lies on whole dots of its own: r says which piece of the big picture that is. What is nearly the right size already is not worked over again */
        let part = null, f; if (s) { const q = SMALL / S, y = q > .9 ? 1 : q; f = C.map(f => { const x0 = Math.floor(f[2] * S), y0 = Math.floor(f[3] * S), w = Math.min(F.v[0] + F.v[2], Math.ceil((f[2] + f[4]) * S)) - x0, h = Math.min(F.v[1] + F.v[3], Math.ceil((f[3] + f[5]) * S)) - y0; return [x0, y0, w, h, Math.max(1, Math.round(w * y)), Math.max(1, Math.round(h * y))]; }); part = f.map(f => [f[0] / S, f[1] / S, f[2] / S, f[3] / S]); }
        else f = C.map(f => [f[2], f[3], f[4], f[5], Math.max(1, Math.round(f[4] * SMALL)), Math.max(1, Math.round(f[5] * SMALL))]);
        const hw = by(), n0 = z.length, ok = await new Promise(r => { waits.set(id, (q, ms) => { clock(hw, q, ms, n0); r(q); }); setTimeout(() => { if (waits.delete(id)) { clock(hw, false); r(false); } }, hw ? 2500 : 9000); hand.post({id, hw, k: K, g: SMALL, r: part, from, want, z, f, v: F.v, c: F.c, d: F.d, buf: cut}, [cut]); }); if (ok) fails = 0; else throw Error('film'); }
    } catch (x) { shut(K); if (bins[K] && ++fails > 6) dead = true; }
    /* anything that did not come out is asked for again the next time somebody needs it */
    for (let i = from; i < Math.min(len(k), from + G); i++) { const e = bmps.get(k + '/' + i); if (e && e.again) e.again = null; if (e && !e.pic && e.job.n === n) { bmps.delete(k + '/' + i); e.ok(); } } tidy();
  }
  function tidy() { if (held > room) for (const [x, v] of bmps) if (!v.pin && v.pic) { v.dead = 1; v.pic.close(); held -= v.size; bmps.delete(x); if (held <= room * .85) break; } }
  /* decoded frames: a small window around what is playing, plus the pinned first frames of whatever may come next */
  function frame(k, i, low) {
    const id = k + '/' + i; let e = bmps.get(id); if (e) { bmps.delete(id); bmps.set(id, e); if (!e.pic && !low && e.job.rank < 1) e.job.rank = 1;
      /* seen closer than it was kept: the picture there is goes on being shown until the finer one is ready */
      const z = grain(k); if (e.pic && !low && !e.again && e.z < z - .01 && e.tried !== z && !dead) { const n = i / G | 0, J = {k, n, rank: 1}; for (let j = n * G; j < Math.min(len(k), n * G + G); j++) { const x = bmps.get(k + '/' + j); if (x && x.pic && x.z < z - .01) { x.again = J; x.tried = z; } } bin(k).then(() => { jobs.push(J); work(); }, () => {}); }
      return e; }
    /* something that is playing takes the whole dozen; something that is only kept ready takes the frames it asked for, no more */
    const n = i / G | 0, same = low && (soon.get(k + n) || jobs.find(j => j.k === k && j.n === n && !j.rank)), J = same || {k, n, rank: low ? 0 : 1}; for (let j = low ? i : n * G; j < (low ? i + 1 : Math.min(len(k), n * G + G)); j++) { const q = k + '/' + j; if (bmps.has(q)) continue; const x = {pic: null, pin: false, job: J}; x.p = new Promise(r => x.ok = r); bmps.set(q, x); }
    e = bmps.get(id); if (dead) { bmps.delete(id); return e; } if (same) return e; if (low) soon.set(k + n, J); bin(k).then(() => { if (soon.get(k + n) === J) soon.delete(k + n); jobs.push(J); work(); }, () => { if (soon.get(k + n) === J) soon.delete(k + n); for (let j = n * G; j < n * G + G; j++) { const x = bmps.get(k + '/' + j); if (x && x.job === J) { bmps.delete(k + '/' + j); x.ok(); } } }); return e;
  }
  /* somebody we will not meet again soon: the film and its frames go */
  const drop = h => { for (const k in bins) if (k.startsWith(h + '_')) { delete bins[k]; if (!here.delete(k)) LOAD.drop(url(k)); shut(k); } for (const [x, v] of bmps) if (x.startsWith(h + '_') && v.pic) { v.dead = 1; v.pic.close(); held -= v.size; bmps.delete(x); } };
  /* one still of everybody: it stands there until the film is in hand */
  const stills = {}, seenBy = {}, still = (h, r) => { const u = CLIPS[h + '_idle'] || h.endsWith('_wait') ? `anim/${h}.webp` : `img/foe_${h}.webp`; if (!stills[h]) { const m = stills[h] = new Image(); seenBy[h] = LOAD.img(u, r === undefined ? 1 : r, m); } else if (r !== undefined) LOAD.hurry(u, r); return stills[h]; }, seen = (h, r) => { still(h, r); return seenBy[h]; };
  const pin = (h, n, to) => { const k = h + '_' + n; if (POCKET) to = /^(hit|guard)$/.test(n) && /^(girl|boy)$/.test(h) ? n === 'hit' ? 36 : 24 : 12; if (CLIPS[k]) for (let i = 0; i < Math.min(len(k), to || 4); i++) frame(k, i, true).pin = true; };
  const unpin = () => bmps.forEach(v => v.pin = false);

  function Actor(hero, tall, o) {
    const {GX, GY, TALL} = Object.assign({GX: PX, GY: PY, TALL: PT}, o);
    const c = document.createElement('canvas'), g = c.getContext('2d'), dpr = Math.min(2, root.devicePixelRatio || 1); c.className = 'actor'; let u = (tall || TALL) / TALL; c.width = POCKET ? 1024 : Math.round(Math.min(1536, VW * u * UI.scale * dpr)); c.height = Math.round(c.width * VH / VW); g.imageSmoothingQuality = 'high'; let Q = c.width / VW, d0 = 0, since = 0, up = 0;
    c.style.cssText = `position:absolute;left:${-GX * u}px;top:${-GY * u}px;width:${VW * u}px;height:${VH * u}px`;
    const css = () => c.style.cssText = `position:absolute;left:${-GX * u}px;top:${-GY * u}px;width:${VW * u}px;height:${VH * u}px`;
    const A = {el: c, hero, u, size(t) { u = A.u = t / TALL; css(); }, k: null, i: 0, name: null, log: null, get src() { return A.k ? src(A.k, A.i) : 0; }}; let raf = 0, plan = null, last = 0, owe = 0;
    const paint = (e, k, i) => { const s = CLIPS[k].k * Q, r = e.r || CLIPS[k].f[i].slice(2); g.drawImage(e.pic, r[0] * s, r[1] * s, r[2] * s, r[3] * s); };
    /* how big it really is on the glass, now and then: the canvas and the films follow in steps of a tenth */
    function fit() { if (!POCKET || !c.isConnected) return; const r = c.getBoundingClientRect(); if (!r.width) return; let d = Math.min(FULL, Math.ceil(r.width / VW * (root.devicePixelRatio || 1) * 10 - .2) / 10); /* the camera leaning in for a moment is nothing to work the films over for */ if (d0 && d > d0) { const t = performance.now(); if (!up) up = t; if (t - up < 900) d = d0; else up = 0; } else up = 0; cast.add(A); for (const r of plan || []) finer(r.k, d); if (A.k && !plan) finer(A.k, d); if (d === d0 || d0 && d < d0 && d > d0 - .15) return;
      const e = A.k && bmps.get(A.k + '/' + A.i); if (A.k && !(e && e.pic)) return; d0 = d; const w = Math.round(VW * d); if (w === c.width) return; c.width = w; c.height = Math.round(w * VH / VW); g.imageSmoothingQuality = 'high'; Q = w / VW; if (e) paint(e, A.k, A.i);  else A.poor = false; }
    /* until the first film is there: a still of the same person from the same side */
    const side = k => /^(girl|boy)_(wait|walk|yank)$/.test(k) ? hero + '_wait' : hero, stand = k => { const v = side(k); if (A.view === v) return; const im = still(v), q = CLIPS[v === hero ? hero + '_idle' : v]; if (!q || !im.complete || !im.naturalWidth) return; const z = q.f[0], y = q.k * Q; g.clearRect(0, 0, c.width, c.height); g.drawImage(im, z[2] * y, z[3] * y, z[4] * y, z[5] * y); A.view = v; A.poor = true; };
    /* the film is not even in the house: time goes on all the same, whatever hangs on it happens, and the picture stays as it was */
    const blind = (R, n) => { const k = R.k; if (here.has(own(k)) && !dead) { if (R.off && !R.loop) return true; if (R.off) { R.off = 0; if (A.poor) R.i = 0; R.fresh = true; } return false; } if (!R.off && !R.loop && !LOAD.slow) { R.miss = R.miss || performance.now(); if (performance.now() - R.miss < 300) return false; } R.off = 1; stand(k); A.k = k; A.i = n; A.name = k.slice(hero.length + 1); return true; };
    const show = (k, i) => { if (POCKET && !(since++ % 12)) fit(); const e = frame(k, i); if (!e.pic) { stand(k); return false; } g.clearRect(0, 0, c.width, c.height); paint(e, k, i); A.view = side(k); A.poor = false; A.k = k; A.i = i; A.name = k.slice(hero.length + 1); c.dataset.f = i + k; if (A.log) A.log.push([Math.round(performance.now() * 10) / 10, A.name, i]); return true; };
    /* a plan is a list of runs {k, i, to, dir, fps, loop, at}. One screen refresh shows at most one new frame. */
    function ahead() { let n = AHEAD; for (const r of plan || []) { let i = r.i; for (; n > 0; n--) { if (i < 0 || i >= len(r.k)) { if (!r.loop) break; i = (i + len(r.k)) % len(r.k); } frame(r.k, i); if (i === r.to && !r.loop) { n--; break; } i += r.dir; } if (n <= 0) break; } }
    function tick(t) {
      raf = requestAnimationFrame(tick); if (!plan || !plan.length) return; const r = plan[0], gap = Math.min(60, t - last); last = t; const hurry = r.quick && r.i >= r.quick[0] && r.i < r.quick[1]; owe += gap * (hurry ? r.quick[2] : r.fps) / 1000; if (owe < .92) return;
      if (r.follow !== undefined && !r.fresh) { if (r.i === r.follow) { owe = 0; return; } r.dir = r.follow > r.i ? 1 : -1; }
      let n = r.fresh ? r.i : r.i + r.dir, R = r; const L = len(r.k);
      if (!r.fresh && r.i === r.to && !r.loop && r.follow === undefined) { if (plan.length < 2) { const d = r.done; plan = null; if (d) d(true); return; } R = plan[1]; n = R.i; }
      /* a quick turn on a slow screen: two drawings of the film to one refresh, never more */
      if (R === r && (r.skip || hurry) && !r.fresh && !r.loop) for (let more = hurry ? 3 : 1; more-- && owe >= 1.75 && n !== r.to && !(r.at && r.at[n]); owe -= 1) n += r.dir;
      if (R.loop) n = (n + L) % L;
      const off = blind(R, n); if (!off && R.loop && R.fresh && R.i !== n) n = R.i; if (!off && !show(R.k, n)) { stalls++; return; }            // not decoded yet: hold this picture a moment longer, never jump past it
      if (R !== r) { plan.shift(); if (r.done) r.done(true); } R.i = n; R.fresh = false; owe = Math.min(owe - 1, .5); ahead(); const f = R.at && R.at[n]; if (f) { delete R.at[n]; f(); }
    }
    const run = (k, o) => Object.assign({k, i: 0, to: len(k) - 1, dir: 1, fps: 60, fresh: true}, o);
    function start(list) { const old = plan; plan = list; owe = 1; last = performance.now(); if (old) old.forEach(r => r.done && r.done(false)); fit(); ahead(); if (!raf) raf = requestAnimationFrame(tick); const end = list[list.length - 1]; return end.loop || end.follow !== undefined ? Promise.resolve(true) : new Promise(ok => end.done = ok); }
    /* the way from the frame on screen to a clip: play on to a frame both clips share, through other clips if it must be.
       Some clips may also run backwards: a guard comes down the way it went up, a wind-up is taken back */
    const COIL = () => ((CLIPS[hero + '_hit'] || {}).drop || [70])[0] - 30;
    const END = {hit: 'back'}, clip = n => CLIPS[hero + '_' + n], canBack = (n, i) => n === 'guard' || n === 'sew' || n === 'idle' || n === 'wait' || (n === 'hit' && clip(n).drop && i < clip(n).drop[0] - 4) || n === 'low' || n === 'push' || n === 'rip' || n === 'sitdown' || n === 'sip' || n === 'seat' || n === 'gust';
    function way(from, i0, to) {
      const open = [{n: from, i: i0, cost: 0, runs: []}], done = {}; let guard = 0;
      while (open.length && guard++ < 60) { open.sort((a, b) => a.cost - b.cost); const s = open.shift(); if (s.n === to && s.runs.length) return s; const key = s.n + s.i; if (done[key]) continue; done[key] = 1; const c = clip(s.n), L = c.f.length, table = (LINKS[hero] || {})[s.n] || {};
        for (const b in table) { if (!clip(b) || (b !== to && (b === 'walk' || b === 'low' || b === 'enter' || b === 'hurt' || b === 'rip' || b === 'sitdown' || b === 'sip' || b === 'seat' || b === 'kick' || b === 'push' || b === 'ram'))) continue; let best = null;
          for (const [i, j] of table[b]) for (const d of [1, -1]) { if (d < 0 && !canBack(s.n, s.i)) continue; let n = (i - s.i) * d; if (c.loop) n = (n + L) % L; if (n < 0) continue; const cost = n * (d < 0 ? 1.15 : 1) + j * (b === 'idle' || b === 'wait' || b === 'seat' || b === 'gust' || (b === 'sitdown' && (s.n === 'seat' || s.n === 'sip' || s.n === 'gust')) ? 0 : b === 'hurt' ? -.9 : .5) + (b === 'hurt' ? 22 : 0); if (!best || cost < best.cost) best = {i, j, d, n, cost}; }
          if (best) { const seg = []; if (c.loop && ((best.d > 0 && best.i < s.i) || (best.d < 0 && best.i > s.i))) seg.push({n: s.n, i: s.i, to: best.d > 0 ? L - 1 : 0, dir: best.d}, {n: s.n, i: best.d > 0 ? 0 : L - 1, to: best.i, dir: best.d}); else seg.push({n: s.n, i: s.i, to: best.i, dir: best.d}); open.push({n: b, i: best.j, cost: s.cost + best.cost + .1, runs: s.runs.concat(seg)}); } }
        const e = END[s.n]; if (e && clip(e)) open.push({n: e, i: 0, cost: s.cost + L - 1 - s.i, runs: s.runs.concat({n: s.n, i: s.i, to: L - 1, dir: 1})}); }
      return null;
    }
    function bridge(name, o) {
      const k = hero + '_' + name, first = run(k, o); if (o.from !== undefined) first.i = o.from; else if (o.dir === -1) first.i = len(k) - 1; if (!A.k || o.cut) return [first];
      if (name === 'hit' && A.k === k && o.again && A.i >= COIL() + 28) { first.i = COIL(); return [run(k, {i: A.i, to: COIL() + 1, dir: -1, fps: o.rush || 100, fresh: false}), first]; }
      if (A.k === k && o.from === undefined && !(o.again && A.i > 8 && name !== 'hit')) { first.i = A.i; first.fresh = false; return [first]; }
      /* throwing again straight after a throw: the arm is drawn back the way it came, not walked round through standing still */
      if (name === 'hit' && A.name === 'back' && A.src < 34 && o.from === undefined) { const e = len(k) - 1; first.i = o.follow !== undefined ? e : COIL(); return [run(A.k, {i: A.i, to: 0, dir: -1, fps: o.rush || 100, fresh: false})].concat(o.follow !== undefined ? [] : [run(k, {i: e, to: COIL() + 1, dir: -1, fps: o.rush || 100})], first); }
      const w = way(A.name, A.i, name); if (!w) return [first]; if (o.from === undefined) first.i = w.i;
      return w.runs.map((r, q) => run(hero + '_' + r.n, {i: r.i, to: r.to, dir: r.dir, fps: o.rush || 60, fresh: q > 0})).concat(first);
    }
    /* o: fps (60), to, from, dir, loop, at {frame: fn}. The promise says whether it got to the end */
    A.play = (name, o) => { if (!has(hero, name)) return Promise.resolve(false); o = Object.assign({}, o); o.at = Object.assign({}, o.at); return start(bridge(name, o)); };
    /* back to breathing, from wherever */
    A.idle = () => { if (A.name === 'idle' && plan && plan[0] && plan[0].loop) return; A.play('idle', {loop: true, fps: 30}); };
    /* wind up with the hand: A.follow('hit', 40) moves towards frame 40 and waits there; call again with another number */
    A.follow = (name, i, fps) => { const e = plan && plan[plan.length - 1]; if (e && e.follow !== undefined && e.k === hero + '_' + name) { e.follow = i; return; } start(bridge(name, {follow: i, fps: fps || 60, rush: 100})); };
    /* the clip that is playing, or about to, at another speed from here on */
    A.pace = (f, skip) => { if (plan) plan.forEach((r, i) => { if (i === plan.length - 1 || skip) { r.fps = f; r.skip = !!skip; } }); };
    A.stop = () => { plan = null; cancelAnimationFrame(raf); raf = 0; };
    /* a point of the shared picture, in the coordinates of the parent of the canvas */
    A.at = (x, y) => [(x - GX) * u, (y - GY) * u];
    return A;
  }
  /* films are fetched two at a time, the ones that are needed soonest first, and never while a picture the next page stands on is still on its way */
  const ORDER = ['wait', 'enter', 'idle', 'foe_idle', 'hit', 'walk', 'back', 'foe_hit', 'yank', 'guard', 'hurt', 'kick', 'ram', 'sew'], rank = k => { const own = /^(girl|boy)_/.test(k), i = ORDER.indexOf((own ? '' : 'foe_') + k.slice(k.lastIndexOf('_') + 1)); return i < 0 ? 99 : i; };
  const line = []; let carts = 0; const haul = () => { while (carts < 2 && line.length) { let q = 0; for (let i = 1; i < line.length; i++) if (rank(line[i]) < rank(line[q])) q = i; const k = line.splice(q, 1)[0]; if (bins[own(k)]) continue; carts++; bin(k).catch(() => {}).then(() => { carts--; haul(); }); } },
    fetchAll = (ks, r) => { ks = ks.filter(k => CLIPS[k]); if (!FILE) { ks.forEach(k => bin(k, r || 3 + rank(k) / 100)); return; } line.push(...ks.filter(k => !bins[own(k)] && !line.includes(k))); haul(); };
  /* the pictures of everybody in a scene are in hand before it is shown, and the films too if the line is quick; on a slow one it opens with the stills and they start to move when they can */
  const ready = (ks, cap) => { const K = ks.filter(k => CLIPS[k]), who = new Set(K.map(k => k.slice(0, k.lastIndexOf('_')))); for (const k of K) bin(k); return Promise.all([Promise.race([Promise.all([...who].map(h => seen(h, 0))), pause(60000)]), dead ? 0 : Promise.race([Promise.all(K.map(k => bin(k).then(() => Promise.all([0, 1, 2, 3, 4, 5].map(i => frame(k, i, true).p))).catch(() => {}))), pause(500).then(() => pause(LOAD.slow ? 100 : (cap || 2500) - 500))])]); };
  let warmed = {}; const early = h => { if (warmed[h]) return; warmed[h] = 1; still(h); still(h + '_wait');  drop(h === 'girl' ? 'boy' : 'girl'); warmed[h === 'girl' ? 'boy' : 'girl'] = 0; fetchAll(['wait', 'yank', 'walk', 'enter', 'idle', 'hit', 'back', 'guard', 'hurt', 'kick', 'ram', 'sew', 'steady', 'rip', 'push', 'low', 'sitdown', 'sip', 'gust', 'seat'].map(n => h + '_' + n)); };
  /* only those who may be standing behind the next door; everybody else is let go */
  const foes = ids => { const keep = new Set(ids); ids.forEach(h => CONTENT.ENEMIES[h] && CONTENT.ENEMIES[h].phase && keep.add(h + '2')); new Set(Object.keys(CLIPS).map(k => k.slice(0, k.lastIndexOf('_')))).forEach(h => { if (h !== 'girl' && h !== 'boy' && !keep.has(h)) { drop(h); for (let i = line.length; i--;) if (line[i].startsWith(h + '_')) line.splice(i, 1); } }); keep.forEach(h => still(h)); fetchAll([...keep].flatMap(h => [h + '_idle', h + '_hit'])); };
  root.ACTOR = {first: L => L.filter(k => CLIPS[k]).forEach((k, i) => bin(k, 2 + i / 1000)), seen: (L, cap) => Promise.race([Promise.all([...new Set(L)].map(h => seen(h, 0))), new Promise(r => setTimeout(r, cap))]), POCKET, race, get hard() { return hard; }, set hard(v) { hard = v; }, ready, early, foes, drop, get held() { return Math.round(held / 1e6); }, FINE, get who() { const o = {}; for (const [x, v] of bmps) { const k = x.split('/')[0], q = o[k] || (o[k] = [0, 0, 0]); q[0]++; if (v.pin) q[1]++; if (v.pic) q[2] += v.size / 1e6; } for (const k in o) o[k][2] = Math.round(o[k][2]); return o; }, get queue() { return jobs.length; }, get dozens() { return serial; }, get films() { return [...here]; }, get dead() { return dead; }, src, idx, make: Actor, pin, unpin, bin, has, VW, VH, GX: PX, GY: PY, TALL: PT, frame, get stalls() { return stalls; }, warm: (h, names, r) => { seen(h); fetchAll(names.map(n => h + '_' + n), r); }};
})(this);
