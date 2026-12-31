'use strict';
/* the way round when two browsers cannot reach each other: public notice boards that anybody may use to pass short messages along.
   One is an MQTT broker (EMQX), the others are Nostr relays on the ordinary web port, which nearly every proxy lets through.
   Every note goes up on all of them at once; whoever reads takes the first copy, puts the notes in order and drops the rest.
   Everybody can read what hangs there, so nothing goes up but the room's letters and what was played. */
(function (root) {
  const E = new TextEncoder(), D = new TextDecoder(), KIND = 21817, RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom'];
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), unhex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16)), rnd = n => crypto.getRandomValues(new Uint8Array(n));

  /* ---------- Nostr wants every note signed (BIP 340, secp256k1). The name is made up afresh each time the page is opened ---------- */
  const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n, G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
  const mod = (a, m) => { const r = a % (m || P); return r < 0n ? r + (m || P) : r; }, inv = a => { let [r, x, s, y] = [mod(a), 1n, P, 0n]; while (s) { const q = r / s; [r, s] = [s, r - q * s]; [x, y] = [y, x - q * y]; } return mod(x); }, big = b => BigInt('0x' + hex(b)), h64 = n => n.toString(16).padStart(64, '0');
  const twice = ([x, y, z]) => { const a = mod(x * x), b = mod(y * y), c = mod(b * b), d = mod(2n * (mod((x + b) * (x + b)) - a - c)), e = 3n * a, f = mod(e * e), X = mod(f - 2n * d); return [X, mod(e * (d - X) - 8n * c), mod(2n * y * z)]; };
  const plus = (A, B) => { if (!A[2]) return B; if (!B[2]) return A; const za = mod(A[2] * A[2]), zb = mod(B[2] * B[2]), u = mod(A[0] * zb), v = mod(B[0] * za), s = mod(A[1] * zb * B[2]), t = mod(B[1] * za * A[2]); if (u === v) return s === t ? twice(A) : [0n, 1n, 0n]; const h = mod(v - u), i = mod(4n * h * h), j = mod(h * i), r = mod(2n * (t - s)), w = mod(u * i), X = mod(r * r - j - 2n * w); return [X, mod(r * (w - X) - 2n * s * j), mod(2n * A[2] * B[2] * h)]; };
  let steps = null; const times = k => { if (!steps) { steps = []; let q = [G[0], G[1], 1n]; for (let i = 0; i < 256; i++) { steps.push(q); q = twice(q); } } let r = [0n, 1n, 0n]; for (let i = 0; k; i++, k >>= 1n) if (k & 1n) r = plus(r, steps[i]); const z = inv(r[2]), z2 = mod(z * z); return [mod(r[0] * z2), mod(r[1] * z2 * z)]; };
  const sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b)), join = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { r.set(x, i); i += x.length; } return r; };
  let me = null; function self() { if (me) return me; let d = mod(big(rnd(32)), N - 1n) + 1n; const q = times(d); if (q[1] & 1n) d = N - d; return me = {d, pub: h64(q[0])}; }
  async function signed(tags, content) {
    const {d, pub} = self(), ev = {pubkey: pub, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags, content}, id = await sha(E.encode(JSON.stringify([0, pub, ev.created_at, KIND, tags, content])));
    let k = mod(big(rnd(32)), N - 1n) + 1n; const r = times(k); if (r[1] & 1n) k = N - k; const t = await sha(E.encode('BIP0340/challenge')), e = mod(big(await sha(join(t, t, unhex(h64(r[0])), unhex(pub), id))), N); ev.id = hex(id); ev.sig = h64(r[0]) + h64(mod(k + e * d, N)); return ev;
  }

  /* ---------- one board ---------- */
  /* keeps trying by itself; what is written before it is up goes up later */
  function wire(url, proto, make) {
    let ws, shut = false, tries = 0, late = [], beat; const w = {ready: false, put(...a) { if (w.ready && ws.readyState === 1) w.post(...a); else if (!shut && late.length < 200) late.push(a); }, raw: x => ws.send(x), up() { w.ready = true; tries = 0; const L = late; late = []; L.forEach(a => w.post(...a)); w.onup(); }, drop: () => ws.close(), close() { shut = true; clearInterval(beat); try { ws.close(); } catch (e) {} }};
    make(w); const open = () => { if (shut) return; try { ws = proto ? new WebSocket(url, proto) : new WebSocket(url); } catch (e) { return; } ws.binaryType = 'arraybuffer'; ws.onopen = () => w.hello(); ws.onmessage = e => w.got(e.data); ws.onclose = () => { w.ready = false; if (!shut && tries++ < 6) setTimeout(open, 1000 * tries); }; };
    open(); if (w.ping) beat = setInterval(() => w.ready && w.ping(), 20000); return w;
  }
  const mqtt = (id, note) => w => {
    const len = n => { const a = []; do { let b = n % 128; n = n >> 7; if (n) b |= 128; a.push(b); } while (n); return a; }, str = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, pkt = (h, b) => w.raw(join(Uint8Array.of(h, ...len(b.length)), b)); let buf = new Uint8Array(0);
    w.hello = () => { buf = new Uint8Array(0); pkt(0x10, Uint8Array.from([...str('MQTT'), 4, 2, 0, 60, ...str('half' + hex(rnd(8)))])); }; w.ping = () => w.raw(Uint8Array.of(0xC0, 0)); w.post = (dst, text) => pkt(0x30, join(Uint8Array.from(str('half-tower/' + dst)), E.encode(text)));
    const got = (h, b) => { const k = h >> 4; if (k === 2) { if (b[1]) w.drop(); else pkt(0x82, Uint8Array.from([0, 1, ...str('half-tower/' + id), 0])); } else if (k === 9) w.up(); else if (k === 3) note(D.decode(b.subarray(2 + (b[0] << 8) + b[1]))); };
    w.got = x => { buf = join(buf, new Uint8Array(x)); for (;;) { let n = 0, m = 1, i = 1, c; do { if (i >= buf.length) return; c = buf[i++]; n += (c & 127) * m; m *= 128; } while (c & 128); if (buf.length < i + n) return; const h = buf[0], b = buf.slice(i, i + n); buf = buf.slice(i + n); got(h, b); } };
  };
  const nostr = (id, note) => w => {
    w.hello = () => w.raw(JSON.stringify(['REQ', 'half', {kinds: [KIND], '#t': ['half-tower-' + id.toLowerCase()]}])); w.post = (dst, text, ev) => w.raw(ev);
    w.got = x => { let m; try { m = JSON.parse(x); } catch (e) { return; } if (m[0] === 'EOSE') { if (!w.ready) w.up(); } else if (m[0] === 'EVENT' && m[2]) note(m[2].content); else if (m[0] === 'CLOSED') w.drop(); };
  };

  /* ---------- all of them together ---------- */
  root.BOARD = function (id, on) {
    const from = new Map(), next = new Map(); let shut = false, chain = Promise.resolve(), told = false;
    /* sender, number, words. Somebody new starts with an empty note; later ones wait for their turn */
    const note = text => { const i = text.indexOf('\n'), j = text.indexOf('\n', i + 1); if (i < 1 || j < 0 || shut) return; const src = text.slice(0, i), n = +text.slice(i + 1, j), r = text.slice(j + 1); let q = from.get(src); if (!q) { if (r !== '') return; from.set(src, q = {n, wait: new Map(), t: 0}); } if (n < q.n || q.wait.has(n)) return; q.wait.set(n, r); run(src, q); };
    const run = (src, q) => { while (q.wait.has(q.n)) { const r = q.wait.get(q.n); q.wait.delete(q.n++); on({type: 'NOTE', src, r}); } clearTimeout(q.t); if (q.wait.size) q.t = setTimeout(() => { q.n = Math.min(...q.wait.keys()); run(src, q); }, 5000); };
    const all = [wire('wss://broker.emqx.io:8084/mqtt', 'mqtt', mqtt(id, note))]; if (crypto.subtle) RELAYS.forEach(u => all.push(wire(u, '', nostr(id, note)))); all.forEach(w => { w.onup = () => { if (!told) { told = true; on({type: 'OPEN'}); } }; if (w.ready) w.onup(); });
    return {
      send(dst, r) { const n = next.get(dst) || 0; next.set(dst, n + 1); const text = id + '\n' + n + '\n' + r; all[0].put(dst, text); if (all.length > 1) chain = chain.then(() => signed([['t', 'half-tower-' + dst.toLowerCase()]], text)).then(ev => { const s = JSON.stringify(['EVENT', ev]); all.slice(1).forEach(w => w.put(dst, text, s)); }).catch(() => {}); },
      close() { shut = true; chain.then(() => setTimeout(() => all.forEach(w => w.close()), 150)); }, get up() { return all.filter(w => w.ready).length; }, get state() { return all.map(w => w.ready ? 1 : 0).join(''); }
    };
  };
})(this);
