'use strict';
/* the one figure that never leaves. She stands above every page; pages change behind and around her.
   A fight borrows her canvas and gives it back. The red thread always starts at the point of her needle. */
(function (root) {
  const {el, $} = UI; let box, hold, yarn, A = null, at = null, line = null, sway = 0, tipNow = null, moveEnd = 0;
  /* a place is where the film's ground point (500,686) goes, and how big one film pixel is */
  const PLACE = {
    back: () => UI.tall ? {x: UI.W * .2, y: UI.H + 2 - 34 * .66, s: .66} : {x: 290, y: UI.H + 2 - 34 * .92, s: .92},
    /* close enough to talk to; standing at somebody's table; sitting by the stove */
    talk: () => UI.tall ? {x: UI.W * .27, y: UI.H + 40, s: 1.1} : {x: 372, y: 980, s: 1.58},
    shop: () => UI.tall ? {x: 150, y: UI.H - 26, s: .72} : {x: 270, y: UI.H - 30, s: 1.1},
    /* a room with the words on a torn strip along the bottom: near, in front of the strip; or small, standing on its edge */
    fore: () => UI.tall ? {x: UI.W * .2, y: UI.H + 60, s: 1.02} : {x: 330, y: 1010, s: 1.56},
    ledge: () => UI.tall ? {x: 190, y: UI.H - 306, s: .84} : {x: 214, y: UI.H - 226, s: .97},
    /* the same on a lower strip; and in a room with no strip at all, on its floor */
    low: () => UI.tall ? {x: 190, y: UI.H - 306, s: .84} : {x: 200, y: UI.H - 238, s: .94},
    floor: () => UI.tall ? {x: 190, y: UI.H - 306, s: .84} : {x: 300, y: UI.H - 26, s: 1.2},
    /* side by side, whole, with the one who leads in front; the others come after (k = 1, 2, 3) */
    pair: k => UI.tall ? {x: 372 - 236 * (k || 0) + (k > 1 ? 150 : 0), y: UI.H - 30 - (k > 1 ? 60 : 0), s: .84} : {x: 640 - 340 * (k || 0) + (k > 1 ? 190 : 0), y: UI.H - 30 - (k > 1 ? 70 : 0), s: 1.12},
    sit: () => UI.tall ? {x: UI.W * .3, y: UI.H - 40, s: 1} : {x: 940, y: UI.H - 36, s: 1.3},
    kneel: () => UI.tall ? {x: UI.W * .3, y: UI.H - 40, s: .95} : {x: 400, y: UI.H - 30, s: 1.22}
  };
  const put = p => `translate(${p.x}px,${p.y}px) scale(${p.s})`;
  function mount() { if (box && box.isConnected) return; box = el('figure', '<svg class="yarn"><path class="d"/><path/></svg><div class="hold"></div>'); hold = box.querySelector('.hold'); yarn = box.querySelector('.yarn'); $('#over').before(box); requestAnimationFrame(loop); }
  const tip = () => { if (!A || !at || !A.k) return null; const T = TIPS[A.k], n = A.name; if (!T || (n === 'walk' && A.src < 62) || (n === 'enter' && A.src > 24)) return null; const q = T[Math.min(A.i, T.length - 1)]; if (!q) return null; const m = live(); return {x: m.x + (q[0] - ACTOR.GX) * m.s, y: m.y + (q[1] - ACTOR.GY) * m.s}; };
  /* where the figure really is this instant, moving or not */
  function live() { if (performance.now() > moveEnd) return at; const m = new DOMMatrix(getComputedStyle(hold).transform); return {x: m.e, y: m.f, s: m.a}; }
  let shown = [], goal = null, drawn = '', calm = false;
  function loop(t) {
    if (!box.isConnected) return; requestAnimationFrame(loop); if (ACTOR.POCKET && line && A && calm && shown.length && sway < .3 && t > moveEnd + 60) { /* on a phone the thread is drawn anew with every picture of the film, not twice in between */ const f = A.el.dataset.f; if (f === drawn) return; drawn = f; } const p = line && tip(); yarn.classList.toggle('on', !!p); if (!p) { shown = []; return; }
    goal = line(p); if (!goal) { yarn.classList.remove('on'); return; } const g = goal.flat(); if (shown.length !== g.length) shown = g.slice(); else shown = shown.map((v, i) => v + (g[i] - v) * (i < 2 ? 1 : .24)); calm = shown.every((v, i) => Math.abs(g[i] - v) < .6); sway *= .92;
    const q = shown, w = Math.sin(t / 700) * 5 + Math.sin(t / 26) * sway; let d = `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; if (goal.bow) d += `Q${(q[2] + w).toFixed(1)} ${(q[3] + w).toFixed(1)} ${q[4].toFixed(1)} ${q[5].toFixed(1)}`; for (let i = goal.bow ? 6 : 2; i + 1 < q.length; i += 2) { const x0 = q[i - 2], y0 = q[i - 1], x1 = q[i], y1 = q[i + 1], L = Math.hypot(x1 - x0, y1 - y0), sag = Math.min(70, L * .13) + w; d += `Q${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2 + sag).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; }
    yarn.querySelectorAll('path').forEach(e => e.setAttribute('d', d));
  }
  /* in a turn towards us the film starts at the skirt and only later shows her feet: FEET is when; turned the other way round, CUTOFF is the last frame with feet */
  const FEET = () => UI.hero === 'girl' ? [48, 77] : [30, 57], CUTOFF = () => UI.hero === 'girl' ? 16 : 24,
    /* the first frame of the turn from which her feet stay in the picture to the end */
    FREE = () => { const c = CLIPS[UI.hero + '_enter'], low = i => (c.f[i][3] + c.f[i][5]) * c.k; let i = c.f.length; while (i > 0 && low(i - 1) < ACTOR.VH - 1) i--; return i; }, BACK = {wait: 1, yank: 1, walk: 1};
  /* what she is on her way to do. While a page is covered she can simply be there already */
  let due = null;
  const FIG = {
/* a page changes and she is the one who changes it: she comes close as she turns, and lands where the next page wants her.
       A film that is cut off at the skirt stays on the lower edge of the picture until her feet are in it */
    wait() { if (A && due) A.pace(.01); },
    swoop(ms, away) {
      const d = due; due = null; if (!A || !at || UI.REDUCED) return; const me = A, a = live(), q = d ? d.q : at, t0 = performance.now(), dest = {x: q.x, y: q.y, s: q.s}, more = d ? .34 : .08;
      at = dest; hold.style.transition = 'none'; hold.style.transform = put(a); moveEnd = Infinity; if (away && !BACK[me.name]) (me.play('walk', {fps: 124, rush: 130, skip: true})).then(e => e && A === me && me.play('wait', {loop: true, fps: 30})); else if (me.name === 'enter' || BACK[me.name]) me.pace(124, true);
      const L = CLIPS[UI.hero + '_enter'].f.length, free = FREE(), cutoff = CUTOFF(); let loose = 0; const f = () => {
        if (A !== me || at !== dest) return; /* one movement: towards us and on to her place, never a stop in between */
        const u = Math.min(1, (performance.now() - t0) / ms), e = u * u * u * (u * (6 * u - 15) + 10), near = 16 * u * u * (1 - u) * (1 - u) * more, s = (a.s + (q.s - a.s) * e) * (1 + near), y1 = a.y + (q.y - a.y) * e + near * 420; let k = 0, y = y1;
        /* her feet are in: the edge lets go of her by the clock, however few frames the film has left */ if (loose || (me.name === 'enter' && me.src >= free)) { if (!loose) loose = performance.now(); const g = Math.min(1, (performance.now() - loose) / 240); k = 1 - g * g * (3 - 2 * g); } else if (me.name === 'enter') k = 1; else if (me.name === 'walk') k = Math.max(0, Math.min(1, me.src / cutoff)); else if (BACK[me.name]) k = 1;
        const low = UI.H + 4 - 34 * s; if (low > y) y += (low - y) * k; hold.style.transform = put({x: a.x + (q.x - a.x) * e + near * 120, y, s}); if (u < 1 || (k > 0 && low > q.y && (loose || me.name === 'enter'))) requestAnimationFrame(f); else moveEnd = 0;
      }; f();
    },
    get settled() { return !due && performance.now() > moveEnd; },
    /* the middle of her, on the page */
    heart() { const m = live(); return {x: m.x, y: m.y - 330 * m.s}; },
    /* she is going there; whoever changes the page takes her along */
    bound(q, then) { due = {q, then}; },
    FEET, CUTOFF, FREE, get facing() { return !!A && !BACK[A.name]; },
    /* she turns round and is with us in the picture: talk, shop or sit. then(actor) is what she does once she has turned */
    face(p, then) {
      mount(); ACTOR.early(UI.hero); const q = PLACE[p](), end = () => then ? then(A) : A.idle(); due = BACK[A && A.name] || (A && A.name === 'enter') ? {q, then} : null;
      if (!A || A.hero !== UI.hero) { const a = ACTOR.make(UI.hero, ACTOR.TALL * 1.5); FIG.adopt(a, q); a.play('idle', {loop: true, fps: 30, cut: true}); if (then) then(a); return A; }
      box.classList.remove('off'); if (!BACK[A.name] && A.name !== 'enter') { FIG.go(q, 560); end(); return A; }
      const me = A, low = Math.max(q.y, UI.H + 4 - 34 * q.s), base = {x: q.x, y: low, s: q.s}; me.play('enter', {fps: 112, rush: 120}).then(e => e && A === me && end());
      FIG.go(base, 480).then(() => { if (A !== me || at !== base || low <= q.y) return; at = q; hold.style.transition = 'none'; moveEnd = Infinity; const [a, b] = FEET(), f = () => { if (A !== me || at !== q) return; const x = me.name === 'enter' ? Math.max(0, Math.min(1, (me.src - a) / (b - a))) : BACK[me.name] ? 0 : 1, e = x * x * (3 - 2 * x); hold.style.transform = put({x: q.x, y: low + (q.y - low) * e, s: q.s}); if (e < 1) requestAnimationFrame(f); else moveEnd = 0; }; f(); }); return A;
    },
    /* down on her knees by the fire, and up again */
    sit() { return FIG.face('sit', a => a.play(ACTOR.has(UI.hero, 'sitdown') ? 'sitdown' : 'low', {fps: 70, rush: 110}).then(e => e && A === a && FIG.settle())); },
    /* down there she breathes, her hair moves in the wind */
    async settle() { const me = A; if (!me || UI.REDUCED || !ACTOR.has(UI.hero, 'seat')) return; /* the wind has to lift his cape first */ if (ACTOR.has(UI.hero, 'gust') && !await me.play('gust', {fps: 24, rush: 40})) return; if (A === me) me.play('seat', {loop: true, fps: 24, rush: 40}); },
    /* a mouthful of tea: up and down again, the same frames both ways. rise() is sitting down played backwards */
    async drink() { const me = A; if (!me || UI.REDUCED || !ACTOR.has(UI.hero, 'sip')) return; for (let i = 0; i < 120 && me.name === 'sitdown' && me.i < CLIPS[UI.hero + '_sitdown'].f.length - 1; i++) await UI.wait(16); /* his film puts the cup back by itself; hers is the same way back */ if (await me.play('sip', {fps: 60, rush: 80}) && UI.hero === 'girl') await me.play('sip', {dir: -1, fps: 66, to: 0}); },
    async rise() { const me = A; if (!me) return; if (UI.REDUCED || !ACTOR.has(UI.hero, 'sitdown')) return me.idle(); if (await me.play('sitdown', {dir: -1, fps: 84, rush: 84, to: 0}) && A === me) me.idle(); },
    /* the needle goes out to the thing you chose */
    stitch(clip, n) { const me = A; if (!me || me.name !== 'idle' || UI.REDUCED) return Promise.resolve(); if (clip) return new Promise(ok => { const at = {}; at[n] = ok; me.play(clip, {fps: 84, rush: 110, at}).then(e => { ok(); if (e && A === me) me.idle(); }); setTimeout(ok, 1300); }); SND.play('sew'); return new Promise(ok => { const at = {}; at[ACTOR.idx(UI.hero + '_sew', UI.hero === 'girl' ? 31 : 20)] = ok; me.play('sew', {fps: 100, rush: 110, at}).then(e => { ok(); if (e && A === me) me.idle(); }); setTimeout(ok, 800); }); },
    get act() { return A; }, tip, PLACE, get at() { return at; },
    /* take over a figure that is already standing somewhere on the page: nothing on screen moves */
    adopt(actor, p) { mount(); if (A && A !== actor) { A.stop(); A.el.remove(); } A = actor; A.size(ACTOR.TALL); hold.style.transition = 'none'; at = p; hold.style.transform = put(p); hold.append(A.el); hold.getBoundingClientRect(); box.classList.remove('off'); return A; },
    /* make sure the hero is here in the given clip; used when a climb is picked up again */
    stand(clip, place) { mount(); ACTOR.early(UI.hero); if (!A || A.hero !== UI.hero) { const a = ACTOR.make(UI.hero, ACTOR.TALL * 1.5); FIG.adopt(a, PLACE[place || 'back']()); a.play(clip || 'wait', {loop: true, fps: 30, cut: true}); } else { box.classList.remove('off'); if (!BACK[A.name]) { const me = A, low = at && at.y + 34 * at.s >= UI.H, walk = () => me.play('walk', {fps: 100, rush: 120}).then(e => e && A === me && me.play('wait', {loop: true, fps: 30})); if (low) { walk(); FIG.ride(place || 'back', 'walk', [1, 40], [1, 40]); }
        /* the film loses her feet as she turns: she comes down to the edge of the picture first, without hurry, and turns there */
        else { const m = live(), base = {x: m.x, y: UI.H + 4 - 34 * m.s, s: m.s}, c = CUTOFF(); setTimeout(() => { if (A === me) walk(); }, UI.REDUCED ? 0 : 240); FIG.go(base, 420, 'cubic-bezier(.4,0,.4,1)').then(() => A === me && at === base && FIG.ride(place || 'back', 'walk', [c, c + 40], [c, c + 40])); } } else { if (!at || place) FIG.go(place || 'back', 520); if (A.name === 'wait' || A.name === 'enter') A.play('wait', {loop: true, fps: 30, rush: 100}); } } return A; },
    go(p, ms, ease) { at = typeof p === 'string' ? PLACE[p]() : p; ms = UI.REDUCED ? 1 : ms || 620; hold.style.transition = `transform ${ms}ms ${ease || 'cubic-bezier(.45,0,.12,1)'}`; hold.style.transform = put(at); moveEnd = performance.now() + ms + 40; return new Promise(r => setTimeout(r, ms + 20)); },
    /* move with the film, not with the clock: the height changes between frames ky, the rest between frames kx.
       The camera of a clip cuts her off at the skirt; the page has to hide that edge until her feet are in the picture */
    ride(p, clip, ky, kx) {
      const a = live(), b = typeof p === 'string' ? PLACE[p]() : p, me = A, E = (i, k) => { const x = Math.max(0, Math.min(1, (i - k[0]) / (k[1] - k[0]))); return x * x * (3 - 2 * x); }; at = b; hold.style.transition = 'none'; hold.style.transform = put(a); let seen = false, t0 = performance.now(), cur = a; moveEnd = Infinity;
      return new Promise(ok => { const f = () => { if (A !== me || at !== b) return ok(); const on = me.name === clip; if (on) seen = true; else if (seen || performance.now() - t0 > 2600) { FIG.go(b, 260).then(ok); return; } const y = on ? E(me.src, ky) : 0, x = on ? E(me.src, kx) : 0; cur = {x: a.x + (b.x - a.x) * x, y: a.y + (b.y - a.y) * y, s: a.s + (b.s - a.s) * x}; hold.style.transform = put(cur); if (x >= 1 && y >= 1) { moveEnd = 0; ok(); return; } requestAnimationFrame(f); }; f(); });
    },
    /* she hauls on the thread and whatever hangs on it comes with her: resolves the moment her arm starts back, the caller changes the page then.
       A figure that is doing something else, or has no such film, does not hold the page up */
    yank() {
      const me = A, k = me && me.k ? UI.hero + '_yank' : ''; if (!me || me.name !== 'wait' || !CLIPS[k] || UI.REDUCED) { sway = 22; return Promise.resolve(); } SND.play('sew'); sway = 26;
      return new Promise(ok => { const go = () => { ok(); }; const at = {}; at[ACTOR.idx(k, UI.hero === 'girl' ? 14 : 4)] = () => { sway = 40; go(); }; me.play('yank', {fps: 100, rush: 120, at}).then(e => { go(); if (e && A === me) me.play('wait', {loop: true, fps: 30}); }); setTimeout(go, 900); });
    },
    /* give the canvas away: the caller puts it in its own page at the same spot */
    lend(tall, into) { const a = A; a.size(tall); into.append(a.el); A = null; at = null; line = null; return a; },
    /* she stays behind on the page she is on: whatever opens next opens over her */
    stay() { const a = A, page = UI.screen(); line = null; if (!a || !at || !page) return; const m = live(), b = el('stays'); b.style.transform = put(m); page.append(b); b.append(a.el); A = null; at = null; setTimeout(() => a.stop(), 1600); },
    /* and she comes in with a page that is pulled in from the right */
    arrive(ms) { if (!box || UI.REDUCED) return; const w = innerWidth / UI.scale; UI.anim(box, [{transform: `translateX(${w}px)`}, {transform: 'none'}], ms || 600, 'cubic-bezier(.5,0,.16,1)').then(() => box.getAnimations().forEach(q => q.cancel())); },
    has: () => !!A && A.hero === UI.hero, yarn(f, only) { if (only && line !== only) return; line = f; if (!f) shown = []; }, twang(n) { sway = n || 12; },
    clear() { line = null; if (A) { A.stop(); A.el.remove(); } A = null; at = null; }, fit() { if (A && at && box.isConnected && hold.contains(A.el)) { hold.style.transition = 'none'; at = PLACE.back(); hold.style.transform = put(at); } }
  };
  addEventListener('resize', () => FIG.fit()); root.FIG = FIG;
})(this);
