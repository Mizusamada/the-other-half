'use strict';
/* playing together over the wire. One of you keeps the room: whatever anybody does goes there, gets a number, and comes back to everybody in that order.
   The rules are the same machine everywhere, so the same moves in the same order give the same fight; nothing else has to be sent.
   Outside a fight everybody walks at their own pace and the others wait at the next door (gather). A choice for all is a vote. */
(function (root) {
  const RTC = root.RTCPeerConnection, ICE = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478', 'stun:stun.miwifi.com:3478']}], KEY = 'half-tower-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ', LOCAL = /[?&]wire=tab/.test(location.search), BYPOST = /[?&]wire=post/.test(location.search);
  const word = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % ABC.length]).join('');
  /* a paper name for this browser, so that the room knows you again when you come back. It says nothing about you */
  const pid = (() => { try { let p = (LOCAL ? sessionStorage : localStorage).getItem('half.pid'); if (!p) (LOCAL ? sessionStorage : localStorage).setItem('half.pid', p = word(10)); return p; } catch (e) { return word(10); } })();

  /* ---------- the wire ---------- */
  /* the post office only carries the first two letters between you (public, run by PeerJS); after that the two browsers talk to each other */
  /* always the same word for the same browser, so that a room can be opened again right after it was shut */
  const own = (() => { try { let p = localStorage.getItem('half.own'); if (!p) localStorage.setItem('half.own', p = word(12)); return p; } catch (e) { return word(12); } })();
  function post(id, on) {
    if (LOCAL) { const c = new BroadcastChannel('half.wire'); c.onmessage = e => e.data.dst === id && on(e.data); setTimeout(() => on({type: 'OPEN'}), 20); return {send: (dst, type, payload) => c.postMessage({src: id, dst, type, payload}), close: () => c.close()}; }
    let ws, beat, shut = false, tries = 0; const token = own, open = () => { ws = new WebSocket(`wss://0.peerjs.com/peerjs?key=peerjs&id=${id}&token=${token}&version=1.5.4`); ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === 'OPEN') tries = 0; on(m); }; ws.onclose = () => { clearInterval(beat); if (!shut) { if (tries++ < 6) setTimeout(open, 1500); else on({type: 'ERROR'}); } }; beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); };
    open(); return {send: (dst, type, payload) => ws.readyState === 1 && ws.send(JSON.stringify({type, payload, dst})), close() { shut = true; clearInterval(beat); try { ws.close(); } catch (e) {} }};
  }
  /* where a proxy or an office wall keeps the two browsers apart, the moves go over public notice boards instead: js/board.js */
  const board = (id, on) => root.BOARD(id, on);
  const BYE = '\u0004', carried = (b, to) => { const o = {slow: 1, born: Date.now(), send: r => b.send(to, r), close: () => b.send(to, BYE), got(r) { if (r === BYE) o.onclose && o.onclose(); else o.onmessage && o.onmessage({data: r}); }}; return o; };
  /* long letters go in pieces */
  function link(ch, onmsg, onclose) {
    let last = Date.now(), dead = false, parts = [], beat; const raw = s => { try { ch.send(s); } catch (e) {} };
    const L = {send(m) { const s = JSON.stringify(m); if (s.length < 14000) return raw('.' + s); const n = Math.ceil(s.length / 14000); for (let i = 0; i < n; i++) raw((i === n - 1 ? '!' : '+') + s.slice(i * 14000, (i + 1) * 14000)); }, close(quiet) { if (dead) return; dead = true; clearInterval(beat); try { ch.close(); } catch (e) {} if (!quiet) onclose(L); }};
    ch.onmessage = e => { last = Date.now(); const s = e.data, k = s[0]; if (!s || k === 'p') return; if (k === '+') { parts.push(s.slice(1)); return; } let b = s.slice(1); if (k === '!') { b = parts.join('') + b; parts = []; } if (/[<>]|\\["u]/.test(b)) return; let m; try { m = JSON.parse(b); } catch (x) { return; } onmsg(m, L); };
    ch.onclose = () => L.close(); beat = setInterval(() => { raw('p'); if (Date.now() - last > (ch.slow ? 32000 : 20000)) L.close(); }, ch.slow ? 8000 : 3000); return L;
  }
  const whole = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const f = () => pc.iceGatheringState === 'complete' && ok(); pc.addEventListener('icegatheringstatechange', f); setTimeout(ok, 2500); });
  /* tabs of one browser, for trying things out */
  function tab(room, me, to) { const c = new BroadcastChannel('half.' + room), o = {send: s => c.postMessage([me, to, s]), close: () => { c.postMessage([me, to, null]); setTimeout(() => c.close(), 50); }}; c.onmessage = e => { const [a, b, s] = e.data; if (a !== to || b !== me) return; if (s === null) { o.onclose && o.onclose(); return; } o.onmessage && o.onmessage({data: s}); }; return o; }

  /* ---------- the room ---------- */
  let box = null, wall = null, host = false, links = new Map(), up = null, seq = 0, cnt = {}, vals = new Map(), waits = new Map(), away = new Set(), late = new Set(), retry = 0, on = {};
  const say = (k, ...a) => on[k] && on[k](...a);
  const NET = {
    on: false, me: 0, code: '', seats: [], pid, gifts: [], fight: 0, step: 0, get host() { return host; }, get alone() { return !NET.on; }, get can() { return !!(RTC && root.WebSocket) || LOCAL; },
    /* the lobby and the game listen here */
    hear(o) { on = Object.assign(on, o); }, absent: () => [...away], here: i => !away.has(i),
    /* ---- keeping a room ---- */
    async open(seat, saved) {
      NET.leave(true); host = true; NET.me = 0; NET.code = saved && saved.code || word(5); NET.saved = saved || null; NET.step = seat.step || 0;
      NET.seats = saved ? saved.seats.map((s, i) => Object.assign({}, s, {here: i === 0})) : [Object.assign({pid, here: true, ready: true}, seat)]; if (saved) { const i = saved.seats.findIndex(s => s.pid === pid); NET.me = Math.max(0, i); NET.seats.forEach((s, k) => s.here = k === NET.me); }
      const code = NET.code, notes = new Map(); let up2 = false; if (!LOCAL) { const w = wall = board(KEY + code, m => { if (m.type === 'OPEN') { up2 = true; return; } if (m.type !== 'NOTE') return; let c = notes.get(m.src); if (m.r === '') { if (!c || Date.now() - c.born > 60000) { notes.set(m.src, c = carried(w, m.src)); arrive(c); } c.send(''); } else if (c) { c.got(m.r); if (m.r === BYE) notes.delete(m.src); } }); }
      return new Promise((ok, no) => { let first = true; box = post(KEY + NET.code, async m => {
        if (m.type === 'OPEN') { if (first) { first = false; ok(NET.code); room(); } return; } if (m.type === 'ID-TAKEN' || m.type === 'ERROR') { if (first) { first = false; if (m.type === 'ID-TAKEN') { try { ok(await NET.open(seat, saved && Object.assign({}, saved, {code: word(5)}))); } catch (e) { no(e); } } else if (up2) { ok(code); room(); } else { box.close(); no(Error(m.type)); } } return; }
        if (m.type !== 'OFFER') return; if (LOCAL) { const c = tab(NET.code, 'host', m.src); arrive(c); box.send(m.src, 'ANSWER', {}); return; }
        const pc = new RTC({iceServers: ICE}); pc.ondatachannel = e => { const c = e.channel; if (c.readyState === 'open') arrive(c, pc); else c.onopen = () => arrive(c, pc); }; try { await pc.setRemoteDescription(m.payload.sdp); await pc.setLocalDescription(await pc.createAnswer()); await whole(pc); box.send(m.src, 'ANSWER', {sdp: pc.localDescription, type: 'data', connectionId: m.payload.connectionId, browser: 'chrome'}); } catch (e) { pc.close(); }
      }); setTimeout(() => { if (first) { first = false; if (up2) { ok(code); room(); } else no(Error('slow')); } }, 12000); });
    },
    /* ---- coming in ---- */
    join(code, seat) {
      if (!retry) NET.leave(true); host = false; code = code.toUpperCase().replace(/[^A-Z]/g, ''); NET.code = code; const id = KEY + code + '-' + word(6);
      return new Promise((ok, no) => { let fin = false, pc = null, w = null, c2 = null, soon = 0, ring = 0; const end = (f, v) => { if (fin) return; fin = true; clearTimeout(clock); clearTimeout(soon); clearInterval(ring); if (w && !(c2 && c2.used)) w.close(); f(v); }, clock = setTimeout(() => { if (pc) pc.close(); b.close(); end(no, Error('slow')); }, 30000);
        const ask = quick => { if (fin || w) { if (quick) setTimeout(() => end(no, Error('none')), 7000); return; } let n = 0; w = board(id, m => { if (m.type === 'OPEN') { if (c2) return; c2 = carried(w, KEY + code); c2.send(''); ring = setInterval(() => ++n < 6 && c2.send(''), 1500); if (quick) setTimeout(() => { b.close(); end(no, Error('none')); }, 5000); } else if (m.type === 'NOTE' && c2 && m.src === KEY + code) { if (m.r === '') { if (!fin) { c2.used = 1; const x = c2, bye = x.close, ww = w; x.close = () => { bye(); setTimeout(() => ww.close(), 250); }; if (pc) pc.close(); go(x, b); } } else c2.got(m.r); } else if (m.type === 'ERROR' && c2) c2.got(BYE); }); };
        const go = (c, b) => { if (fin) return; up = link(c, m => take(m, 0), () => lost(seat)); setTimeout(() => b.close(), 1500); up.send(Object.assign({t: 'hi', pid, ver: ver()}, seat)); end(ok, code); };
        const b = post(id, async m => {
          if (m.type === 'OPEN') { if (pc || w) return; if (LOCAL) { b.send(KEY + code, 'OFFER', {}); return; } if (BYPOST) { ask(); return; } soon = setTimeout(ask, 6000); pc = new RTC({iceServers: ICE}); const c = pc.createDataChannel('half', {ordered: true}); c.onopen = () => go(c, b); await pc.setLocalDescription(await pc.createOffer()); await whole(pc); b.send(KEY + code, 'OFFER', {sdp: pc.localDescription, type: 'data', connectionId: 'dc_' + word(10).toLowerCase(), label: 'half', reliable: true, serialization: 'json', browser: 'chrome'}); }
          else if (m.type === 'ANSWER') { if (LOCAL) go(tab(code, id, 'host'), b); else pc.setRemoteDescription(m.payload.sdp).catch(() => {}); }
          else if (m.type === 'EXPIRE' || m.type === 'ERROR') { if (fin) return; if (LOCAL) { b.close(); end(no, Error('none')); } else ask(1); }
        });
      });
    },
    leave(quiet) { const L = [...links.keys()]; links.clear(); L.forEach(l => { l.send({t: 'bye'}); setTimeout(() => l.close(true), 60); }); if (up) { const u = up; up = null; u.send({t: 'bye'}); setTimeout(() => u.close(true), 60); } if (box) box.close(); box = null; if (wall) { const w = wall; wall = null; setTimeout(() => w.close(), 300); } NET.on = false; host = false; seq = 0; cnt = {}; vals.clear(); waits.clear(); away.clear(); late.clear(); NET.gifts = []; NET.fight = 0; retry = 0; NET.saved = null; strip(null); if (!quiet) say('left'); },
    /* sitting down: which of the two, and ready or not */
    sit(o) { const s = NET.seats[NET.me]; if (!s) return; Object.assign(s, o); if (host) room(); else up && up.send(Object.assign({t: 'sit'}, o)); },
    start(pack) { if (!host) return; const m = {t: 'go', seats: NET.seats, pack}; for (const [l, i] of links) l.send(Object.assign({me: i}, m)); begin(m, NET.me); },
    /* ---- during a climb ---- */
    /* everybody brings something to the same door; nobody goes on before all of it is there */
    gather(tag, v, seen) {
      const key = tag + '#' + (cnt[tag] = (cnt[tag] || 0) + 1); put(key, NET.me, v === undefined ? 0 : v); tell({t: 'g', key, v: v === undefined ? 0 : v}); if (host) away.forEach(i => fill(key, i));
      return new Promise(ok => { waits.set(key, {ok, seen}); const a = vals.get(key); if (seen && a) a.forEach((x, i) => x !== undefined && seen(i, x)); check(key); setTimeout(() => waits.has(key) && strip(key), 700); });
    },
    /* the most hands win; when it is even, the climb's own dice decide, and they fall the same way for everybody */
    async vote(tag, v, st, seen) { const a = await NET.gather(tag, v, seen), n = {}; a.forEach(x => { if (x !== null && x !== undefined) n[x] = (n[x] || 0) + 1; }); const top = Math.max(...Object.values(n)), best = Object.keys(n).filter(k => n[k] === top).sort(); return best.length > 1 ? RULES.pick(st, best) : best[0]; },
    fresh() { NET.fight++; sums = {}; early = {}; }, act(a) { const m = {t: 'act', f: NET.fight, a}; if (host) order(NET.me, m); else up && up.send(m); }, actFor(i, a) { if (host) order(i, {f: NET.fight, a}); },
    talk(k) { say('say', NET.me, k); tell({t: 'say', k}); }, point(e) { say('point', NET.me, e); tell({t: 'point', e}); },
    sum(turn, h) { if (host) { sums[turn] = h; (early[turn] || []).forEach(([l, x]) => x !== h && say('sick', l)); early = {}; } else up && up.send({t: 'sum', f: NET.fight, turn, h}); }, heal(l, m) { l.send(Object.assign({t: 'fix', f: NET.fight}, m)); },
    /* somebody who fell out comes back in at the next door on the map: they get the climb as it stands */
    back(pack) { if (!host || !late.size) return; for (const [l, i] of links) if (late.has(i)) { late.delete(i); away.delete(i); l.send({t: 'go', me: i, seats: NET.seats, pack, cnt, vals: [...vals].slice(-12), seq, fight: NET.fight, again: 1}); } tell({t: 'here', seats: NET.seats}); say('room'); }
  };
  let sums = {}, early = {};
  const ver = () => { let h = 7; const s = JSON.stringify([CONTENT.CARDS, CONTENT.TUNE, CONTENT.ITEMS, CONTENT.ENEMIES, CONTENT.HEROES]); for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h; };
  const tell = (m, not) => { if (host) for (const [l, i] of links) { if (i !== not && !late.has(i)) l.send(Object.assign({i: NET.me}, m)); } else if (up) up.send(m); };
  const put = (key, i, v) => { let a = vals.get(key); if (!a) { vals.set(key, a = []); if (vals.size > 40) vals.delete(vals.keys().next().value); } if (a[i] !== undefined) return; a[i] = v; const w = waits.get(key); if (w && w.seen) w.seen(i, v); check(key); };
  const check = key => { const w = waits.get(key), a = vals.get(key); if (!w) return; const n = NET.seats.length; for (let i = 0; i < n; i++) if (!a || a[i] === undefined) { strip(key, true); return; } waits.delete(key); strip(null); w.ok(a.slice()); };
  const fill = (key, i) => { const a = vals.get(key); if (a && a[i] !== undefined) return; put(key, i, null); tell({t: 'g', key, v: null, i}); };
  const order = (who, m) => { const x = {t: 'do', n: ++seq, f: m.f, who, a: m.a}; tell(x); say('do', x); };
  function room() { const m = {t: 'room', seats: NET.seats, step: NET.step, old: !!NET.saved}; for (const [l, i] of links) l.send(Object.assign({me: i}, m)); say('room'); }
  function begin(m, me) { NET.on = true; NET.me = me; NET.seats = m.seats; cnt = Object.assign({}, m.cnt); vals = new Map(m.vals || []); waits.clear(); seq = m.seq || 0; NET.fight = m.fight || 0; NET.gifts = []; sums = {}; early = {}; if (host) { away.clear(); late.clear(); NET.seats.forEach((s, i) => { if (!s.here) away.add(i); }); } strip(null); say('go', m.pack, m.again); }

  /* the one who keeps the room: somebody knocks */
  function arrive(ch, pc) {
    const l = link(ch, (m, l) => {
      if (m.t === 'hi') {
        if (m.ver !== ver()) { l.send({t: 'no', why: 'ver'}); return; } let i = NET.seats.findIndex((s, k) => s.pid === m.pid && k !== NET.me); const known = i >= 0;
        if (i < 0 && (NET.on || NET.saved)) i = NET.seats.findIndex((s, k) => !s.here && k !== NET.me && m.hero === s.hero); if (i < 0 && (NET.on || NET.saved)) i = NET.seats.findIndex((s, k) => !s.here && k !== NET.me);
        if (i < 0) { if (NET.on || NET.saved || NET.seats.length > 3) { l.send({t: 'no', why: 'full'}); return; } i = NET.seats.push({}) - 1; }
        for (const [o, k] of links) if (k === i && o !== l) { links.delete(o); o.close(true); }
        const s = NET.seats[i]; Object.assign(s, {pid: m.pid, here: true, ready: false}, !known && !NET.on && !NET.saved || !s.hero ? {hero: m.hero, steps: m.steps, kept: m.kept, ghost: m.ghost} : {}); links.set(l, i);
        if (NET.on) { away.add(i); late.add(i); for (const key of vals.keys()) fill(key, i); say('back', i); l.send({t: 'soon', me: i, seats: NET.seats}); say('room'); } else room(); return;
      }
      const i = links.get(l); if (i !== undefined) take(m, i, l);
    }, l => { const i = links.get(l); links.delete(l); if (pc) pc.close(); if (i !== undefined) gone(i); });
  }
  function gone(i) {
    const s = NET.seats[i]; if (!s) return; s.here = false; late.delete(i); if (!NET.on) { if (!NET.saved) { NET.seats.splice(i, 1); for (const [l, k] of links) if (k > i) links.set(l, k - 1); } room(); return; }
    away.add(i); for (const key of vals.keys()) fill(key, i); tell({t: 'here', seats: NET.seats}); say('room'); say('gone', i);
  }
  /* a letter arrives; i is who wrote it */
  function take(m, i, l) {
    if (host) {
      if (m.t === 'sit') { const s = NET.seats[i]; if (m.hero && !NET.saved) s.hero = m.hero; if (m.ready !== undefined) s.ready = m.ready; room(); }
      else if (m.t === 'g') { if (late.has(i)) return; tell({t: 'g', key: m.key, v: m.v, i}, i); put(m.key, i, m.v); }
      else if (m.t === 'act') { if (!late.has(i)) order(i, m); }
      else if (m.t === 'say') { tell({t: 'say', k: m.k, i}, i); say('say', i, m.k); } else if (m.t === 'point') { tell({t: 'point', e: m.e, i}, i); say('point', i, m.e); }
      else if (m.t === 'sum') { if (m.f !== NET.fight) return; if (sums[m.turn] === undefined) (early[m.turn] = early[m.turn] || []).push([l, m.h]); else if (sums[m.turn] !== m.h) say('sick', l); }
      else if (m.t === 'bye') { links.delete(l); l.close(true); gone(i); } return;
    }
    if (m.t === 'room') { NET.seats = m.seats; NET.me = m.me; NET.step = m.step; NET.old = m.old; say('room'); } else if (m.t === 'go') { retry = 0; begin(m, m.me); }
    else if (m.t === 'g') put(m.key, m.i, m.v); else if (m.t === 'do') say('do', m); else if (m.t === 'say') say('say', m.i, m.k); else if (m.t === 'point') say('point', m.i, m.e);
    else if (m.t === 'here') { NET.seats = m.seats; say('room'); } else if (m.t === 'soon') { NET.seats = m.seats; NET.me = m.me; say('soon'); } else if (m.t === 'fix') say('fix', m); else if (m.t === 'no') { const u = up; up = null; u.close(true); say('no', m.why); } else if (m.t === 'bye') { const u = up; up = null; u && u.close(true); say('shut'); }
  }
  /* the line to the room broke: knock again for a while before giving up */
  function lost(seat) { up = null; if (!NET.on) { say('shut'); return; } say('lost'); const me = NET.me, code = NET.code; retry = 1; const go = () => { if (!retry || !NET.on) return; NET.join(code, seat).catch(() => { if (retry++ < 12) setTimeout(go, 3000); else { retry = 0; say('shut'); } }); NET.me = me; }; setTimeout(go, 800); }

  /* who everybody is waiting for: their faces at the edge of the page, lit as they arrive */
  let bar = null; function strip(key, only) {
    if (!key) { if (bar) { const b = bar; bar = null; b.animate([{transform: 'translate(-50%,0)'}, {transform: 'translate(-50%,130px)'}], {duration: 180, easing: 'ease-in', fill: 'forwards'}).onfinish = () => b.remove(); } return; }
    if (!bar) { if (only) return; bar = UI.el('waiting'); bar.key = key; UI.$('#stage').append(bar); bar.animate([{transform: 'translate(-50%,130px)'}, {transform: 'translate(-50%,0)'}], {duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)'}); } if (bar.key !== key) return;
    const a = vals.get(key) || []; bar.innerHTML = `<b>${W.t('Waiting', '等人')}</b>` + NET.seats.map((s, i) => `<i class="${a[i] !== undefined ? 'in' : ''}${s.here ? '' : ' away'}" style="background-image:url(img/${s.hero}_bust.webp)"><em>${i + 1}</em></i>`).join('');
  }
  root.NET = NET;
})(this);
