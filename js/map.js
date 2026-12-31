'use strict';
/* the climb. You stand on a landing with your back to us and look up the well of the tower.
   What you can reach hangs close by; everything after it gets smaller until it is a door. */
(function (root) {
  const {el, btn, wait, anim, $, OUT, IN, BACK} = UI, t = W.t; let run, scene, nodes, done, moving = false, cam = 0, side = 0, raf = 0, hot = null, tearing = false, shift = 0;
  const TYPE = {
    fight: ['Scratching inside', '门后头在挠'], elite: ['Something big', '大家伙'], boss: ['The door', '那扇门'], rest: ['Rest', '歇脚'], shop: ['Button seller', '纽扣小贩'], item: ['Left behind', '落下的东西'],
    memory: ['One year later', '一年后'], tailor: ['The tailor', '裁缝铺'], lost: ['Lost and found', '失物处'], event: ['Someone is there', '有人在那儿'], choice: ['Two ways', '二选一'], gamble: ['A game', '赌一把'], echo: ['An echo', '回声'], swap: ['Leave one, take one', '放一样拿一样'], empty: ['An empty room', '空房间'], hidden: ['Cannot tell', '看不清']
  };
  /* the door gives a little away */
  const CLUE = {crumb: ['Something is chewing', '有东西在啃'], kettle: ['A kettle boiled dry', '水烧干了'], umbrella: ['An umbrella by the door', '门口挂着把伞'], plate: ['Plates rattling', '盘子在响'], letter: ['Unopened letters', '信没人拆'], 'crumb,umbrella': ['Crumbs under an umbrella', '伞底下有渣'], 'crumb,crumb,crumb': ['More than one is chewing', '啃的不止一个'], 'crumb,kettle': ['Crumbs by the kettle', '壶边上有渣'], cake: ['It smells of ten candles', '十根蜡烛的味道'], clock: ['It has not stopped ticking', '一直在滴答'],
    'boots,boots': ['Boots, out of step', '靴子声，对不齐'], medals: ['Something jingles', '叮叮当当的'], 'rollcall,boots': ['A name, then a step', '念一声，走一步'], 'boots,medals': ['Marching and jingling', '走一步响一声'], photo2: ['Half a photo', '半张合影'], 'rollcall,bugle': ['Names over a bugle', '号声里在点名'], wreath: ['Flowers made of tin', '铁皮做的花'], 'bugle,medals': ['A flat note, applause', '吹跑了调，还有掌声'], 'bugle,boots': ['The band is lost', '军乐队走丢了'], statue: ['A very large chin', '好大一个下巴'], warmap: ['Red pins on the floor', '一地红图钉'],
    'nod,nod': ['Two of them, agreeing', '两个都在点头'], copy: ['Pencils, a lot of them', '好多铅笔在写'], bag: ['A bag for four', '背着四个人的包'], star: ['Gold stars, all over', '贴了一墙小红花'], seat: ['Nobody is allowed to move', '谁都不许动'], shirt: ['Collar buttoned to the top', '领口扣得死死的'], 'copy,nod': ['Scribbling and nodding', '一个写，一个点头'], 'bag,nod': ['It carries, he agrees', '一个背，一个说好'], 'nod,nod,nod': ['Yes, yes, yes', '好，好，好'], tempo: ['The same bar, again', '还是那一小节'], lunch: ['Somebody is not hungry', '有人说不饿']};
  const name = n => n.hidden ? TYPE.hidden : (n.type === 'fight' || n.type === 'elite') && n.g ? CLUE[n.g.join()] || CLUE[n.g[0]] : TYPE[n.type];
  const cur = () => run.pos ? run.pos.r : -1, key = n => n.r + ',' + n.c;
  /* k = how many steps ahead (1 = next). It is a real number while you climb, so the papers come towards you */
  const F = {W: 270, H: 158};
  function geo() { const w = UI.W, h = UI.H; return UI.tall ? {cx: w * .55, top: h * .17, y: h * .5, gap: Math.min(300, w * .31), s: .98, q: .74} : {cx: w * .695, top: h * .135, y: h * .715, gap: 292, s: 1.06, q: .725}; }
  function spot(r, c, G) {
    const k = r - cam, f = Math.pow(G.q, Math.max(-1.4, k - 1)), mid = side + (2 - side) * Math.min(1, Math.max(0, (k - 1) / 5)), off = run.map.torn && r > run.map.torn.r ? shift : 0;
    return {x: G.cx + (c + off - mid) * G.gap * Math.pow(G.q, Math.max(-1.4, (k - 1) * .93)) + Math.sin(r * 2.3 + c * 1.9) * 16 * f, y: G.top + (G.y - G.top) * f + Math.sin(r * 5.1 + c * 2.7) * 13 * f, s: G.s * f, k};
  }
  /* columns are centred on where you stand, so the next papers are always in front of you */
  const lean = () => { const o = RUN.options(run); return o.length ? o.reduce((a, n) => a + n.c + (run.map.torn && n.r > run.map.torn.r ? run.map.torn.d : 0), 0) / o.length : 2; };

  function build() {
    scene = el('map', `<div class="bg"></div><svg class="paths" viewBox="0 0 ${UI.W} ${UI.H}"></svg><div class="papers"></div><div class="day"><small></small><b></b></div><p class="said"></p>`); nodes = {}; const box = scene.querySelector('.papers');
    for (const n of Object.values(run.map.nodes)) {
      const T = n.hidden ? 'hidden' : n.type, b = btn('leaf ' + T, `<span class="pp" style="--v:${(n.r * 3 + n.c) % 2}"><img src="img/n_${T}.webp" alt=""><em>${t(name(n))}</em></span><img class="bt" src="img/p_btn_r.webp" alt="">`, () => choose(n));
      b.addEventListener('pointerenter', () => point(n)); b.addEventListener('focus', () => point(n)); b.addEventListener('pointerleave', () => point(null)); b.addEventListener('blur', () => point(null)); box.append(b); nodes[key(n)] = {b, n};
    }
    const u = btn('unroll', `<svg viewBox="0 0 60 60"><path d="M4 10l16-5 20 6 16-5v44l-16 5-20-6-16 5z"/><path class="h" d="M14 40l10-12 11 6 12-17"/></svg><span>${t('THE WHOLE WAY', '看整条路')}</span>`, () => { if (!moving && !tearing) { look(0); GAME.store.set('sheet', 1); CHART.open(run, choose); } }); scene.append(u); scene.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M' || e.key === 'ArrowUp') && !moving && !tearing) { e.preventDefault(); look(0); GAME.store.set('sheet', 1); CHART.open(run, choose); } });
    peeks(scene);
    const c = btn('shears', `<img src="img/p_scissors.webp" alt=""><span>${t('TEAR THE MAP', '撕开地图')}</span>`, () => tearing ? endTear() : startTear()); scene.append(c); scene.addEventListener('keydown', e => { if (e.key === 'Escape') endTear(); }); const page = scene; scene.leave = () => { cancelAnimationFrame(raf); page.querySelectorAll('.day,.said,.shears').forEach(e => anim(e, [{opacity: getComputedStyle(e).opacity}, {opacity: 0}], 200, 'linear')); FIG.yarn(null, thread); };
    marks(); return scene;
  }
  function marks() {
    const o = RUN.options(run); ACTOR.foes(o.flatMap(n => n.type === 'boss' ? CONTENT.LAYER[run.layer || 1].boss[0] : n.g || [])); const war = o.find(n => /fight|elite|boss/.test(n.type)); if (war) UI.have(BATTLE.scenery(run, war.type), 9000); for (const k in nodes) { const {b, n} = nodes[k], can = o.includes(n); b.classList.toggle('can', can); b.classList.toggle('no', !can); b.classList.toggle('done', !!n.done); b.tabIndex = can ? 0 : -1; b.style.zIndex = 40 - n.r; }
    scene.querySelector('.shears').classList.toggle('on', run.pos && RUN.canTear(run, cur()));
  }
  /* everything is placed from cam and side; nothing keeps its own position */
  function place(ghost) {
    const G = geo(), P = {}; for (const k in nodes) { const {b, n} = nodes[k], q = P[k] = spot(n.r, n.c, G); const gone = q.k < .35 || (n.done && q.k < .9), far = q.k > 1.5; if (ghost && n.r > cur()) q.x += ghost * G.gap * Math.pow(G.q, Math.max(0, (q.k - 1) * .93)); b.style.transform = `translate(${(q.x - F.W / 2).toFixed(2)}px,${(q.y - F.H / 2).toFixed(2)}px) scale(${q.s.toFixed(4)})`; b.style.opacity = n.done && q.k < .9 ? 0 : Math.max(0, Math.min(1, (q.k - .3) / .5)).toFixed(3); b.classList.toggle('far', far); b.style.visibility = q.k < -.2 ? 'hidden' : ''; }
    let s = '', red = ''; const L = hot && !moving ? new Set([...CHART.ahead(run, hot)].concat('hot')) : CHART.lit(run), aimed = CHART.lit(run); for (const k in nodes) { nodes[k].b.classList.toggle('way', !!aimed && aimed.has(k)); nodes[k].b.classList.toggle('goal', !!aimed && CHART.aim.k === k); } const at = n => P[key(n)], res = ghost ? RUN.tearResult(run.map, cur(), ghost) : null;
    for (const k in nodes) { const n = nodes[k].n; if (n.r < cur()) continue; for (const c of res && n.r === cur() ? (res[n.c] || []) : n.next) { const m = RUN.at(run.map, n.r + 1, c); if (!m) continue; const a = at(n), b = at(m); if (a.k < .8) continue; const y0 = a.y - F.H * .42 * a.s, y1 = b.y + F.H * .5 * b.s; const lit = L && L.has(key(m)) && (L.has(key(n)) || !L.has('hot') && n.r === cur()); const line = `<path${lit ? ' class="lit"' : ''} style="stroke-width:${(5.5 * b.s + (lit ? 2.6 : .7)).toFixed(2)}" d="M${a.x.toFixed(1)} ${y0.toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${((y0 + y1) / 2 + 10 * a.s).toFixed(1)} ${b.x.toFixed(1)} ${y1.toFixed(1)}"/>`; if (lit) red += line; else s += line; } } s += red;
    scene.querySelector('.paths').innerHTML = s; const bg = scene.querySelector('.bg'); bg.style.transform = `scale(${(1.02 + Math.max(0, cam) * .012).toFixed(4)})`;
  }
  /* the thread: from the needle to the button of the paper you are looking at */
  const thread = p => { if (up > .35) return null; const o = RUN.options(run); let n = hot && (moving === 'go' || o.includes(hot)) ? hot : o[Math.floor((o.length - 1) / 2)]; if (!n || moving === 'up' || tearing) return null; const q = spot(n.r, n.c, geo()); const y = q.y - F.H * .5 * q.s + 4, x0 = Math.min(...[n, ...o].map(m => { const z = spot(m.r, m.c, geo()); return z.x - F.W * .5 * z.s; })) - 20, g = [[p.x, p.y], [x0 - Math.max(0, p.x - x0), y - 130], [q.x, y]]; g.bow = true; return g; };
  function point(n) { if (moving || tearing) return; if (n && !RUN.options(run).includes(n)) { day(n.r); hot = null; place(); return; } if (n && n !== hot) { SND.play('pick'); FIG.twang(9); } hot = n; for (const k in nodes) nodes[k].b.classList.toggle('hot', nodes[k].n === n); day(n ? n.r : Math.max(0, cur() + 1)); place(); }
  let shown = -1; function day(r) { if (r === shown) return; shown = r; const d = STORY.DAYS[r], roll = !!d.n, box = scene.querySelector('.day'), last = !roll && r > 9; box.classList.toggle('roll', roll); box.classList.toggle('last', last); box.querySelector('small').textContent = last ? '' : roll ? d.at ? d.at : (d.age ? t(`AGE ${d.age}`, `${d.age} 岁`) : '') : W.lang === 2 ? '' : t('DAY', '第'); box.querySelector('b').innerHTML = last ? (r === 11 ? t('THAT MORNING', '那天早上') : t('THAT EVENING', '那天晚上')) : roll ? t(d.n) : d.d + (W.lang ? `<i>${W.lang === 2 ? '日目' : '天'}</i>` : ''); const p = scene.querySelector('.said'); p.textContent = t(d.t); anim(box, [{transform: 'translateY(-26px)', opacity: 0}, {transform: 'none', opacity: 1}], 240); anim(p, [{transform: 'translateX(24px)', opacity: 0}, {transform: 'none', opacity: 1}], 260); }
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function glide(c1, s1, ms) { const c0 = cam, s0 = side, h0 = shift, h1 = run.map.torn ? run.map.torn.d : 0, t0 = performance.now(); cancelAnimationFrame(raf); return new Promise(ok => { const f = now => { const k = UI.REDUCED ? 1 : Math.min(1, (now - t0) / ms), e = ease(k); cam = c0 + (c1 - c0) * e; side = s0 + (s1 - s0) * e; shift = h0 + (h1 - h0) * e; place(); if (k < 1) raf = requestAnimationFrame(f); else ok(); }; raf = requestAnimationFrame(f); }); }

  /* wheel or drag: look further up the tower and come back. The papers simply come nearer, the way they do when you climb */
  let up = 0, upTo = 0, gaze = 0; function look(v) { upTo = Math.max(0, Math.min(RUN.ROWS - 2 - cur(), v)); if (gaze || moving || tearing) return; const s = scene, f = () => { gaze = 0; if (scene !== s || !s.isConnected || moving || tearing) { up = 0; return; } const d = upTo - up; up = Math.abs(d) < .004 ? upTo : up + d * .16; cam = cur() + up; place(); s.classList.toggle('peek', up > .35); if (up !== upTo) gaze = requestAnimationFrame(f); }; gaze = requestAnimationFrame(f); }
  function peeks(s) { up = upTo = 0; s.addEventListener('wheel', e => { e.preventDefault(); look(upTo - e.deltaY * (e.deltaMode ? 24 : 1) / 240); }, {passive: false}); let d = null; s.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.shears,.unroll,.top')) return; d = {y: e.clientY, v: upTo, id: e.pointerId, far: false}; }); s.addEventListener('pointermove', e => { if (!d || d.id !== e.pointerId) return; const y = (e.clientY - d.y) / UI.scale; if (!d.far && Math.abs(y) < 14) return; d.far = true; look(d.v + y / 130); }); const end = () => { const far = d && d.far; d = null; if (far) { s.addEventListener('click', stop, true); setTimeout(() => s.removeEventListener('click', stop, true), 60); } }, stop = e => { e.stopPropagation(); e.preventDefault(); }; s.addEventListener('pointerup', end); s.addEventListener('pointercancel', () => { d = null; }); }

  /* everybody puts their face on a paper; the most faces win */
  const face = (i, v) => { if (v === null || !scene) return; const f = el('ballot', `<em>${i + 1}</em>`); f.style.backgroundImage = `url(img/${NET.seats[i].hero}_bust.webp)`; f.style.setProperty('--b', i); const to = nodes[v] ? nodes[v].b : scene.querySelector('.shears'); if (to) { to.append(f); anim(f, [{transform: 'translateY(-60px) scale(.4)', opacity: 0}, {transform: 'none', opacity: 1}], 260, BACK); SND.play('pick'); } };
  async function ballot(v) {
    const s = scene; moving = 'vote'; s.classList.add('voted'); const w = await NET.vote('way', v, GAME.lead.rs, face); if (scene !== s || !s.isConnected) return null; await wait(420); s.classList.remove('voted'); s.querySelectorAll('.ballot').forEach(e => e.remove()); moving = false;
    if (w[0] === '~') { await slide(+w.slice(1)); return null; } return nodes[w].n;
  }
  let early = null; /* a paper clicked while the tower is still coming up counts as soon as it is there */
  async function choose(n) {
    if (moving === 'up' && RUN.options(run).includes(n)) { early = n; return; }
    if (moving || tearing) return; if (!RUN.options(run).includes(n) && CHART.mark(run, n)) { SND.play(CHART.aim ? 'sew' : 'tick'); place(); return; } if (!RUN.options(run).includes(n)) { SND.play('no'); const b = nodes[key(n)].b.firstChild; anim(b, [{transform: 'none'}, {transform: 'translateX(-10px)'}, {transform: 'translateX(9px)'}, {transform: 'none'}], 190, 'linear'); return; }
    if (NET.on) { n = await ballot(key(n)); if (!n) return; }
    choose2(n);
  }
  async function choose2(n) {
    if (up) { up = upTo = 0; cam = cur(); place(); } scene.classList.remove('peek'); moving = 'go'; hot = n; const b = nodes[key(n)].b, was = n.hidden; SND.play('sew'); FIG.twang(22); RUN.enter(run, n); day(n.r);
    if (was) { const f = b.firstChild; await anim(f, [{transform: 'none'}, {transform: 'scaleX(0)'}], 90, 'ease-in'); b.classList.remove('hidden'); b.classList.add(n.type); f.querySelector('img').src = `img/n_${n.type}.webp`; f.querySelector('em').textContent = t(name(n)); await anim(f, [{transform: 'scaleX(0)'}, {transform: 'none'}], 110, 'ease-out'); await wait(160); }
    anim(b.firstChild, [{transform: 'none'}, {transform: 'translateY(-12px)', offset: .5}, {transform: 'none'}], 170); await wait(120); const q = UI.box(b.firstChild); MAP.rect = {x: q.x, y: q.y, w: q.w, h: q.h}; done(n);
  }

  /* tearing: the whole tower above you slides one place over, and other papers are in reach */
  function startTear() {
    if (moving) return; tearing = true; hot = null; scene.classList.add('tearing'); SND.play('pick'); const G = geo(), y = G.y + F.H * .66, g = el('cutline', `<svg viewBox="0 0 ${UI.W} 60" preserveAspectRatio="none"><path d="M${UI.rag(-300, 30, UI.W + 300, 26, 9, 60, 31).map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}"/></svg>`); g.style.top = y - 30 + 'px';
    [[-1, 'M40 6L12 30l28 24V38h14V22H40z', t('LEFT', '往左')], [1, 'M20 6l28 24-28 24V38H6V22h14z', t('RIGHT', '往右')]].forEach(([d, p, w]) => { const b = btn('shove ' + (d < 0 ? 'l' : 'r'), d < 0 ? `<svg viewBox="0 0 60 60"><path d="${p}"/></svg><span>${w}</span>` : `<span>${w}</span><svg viewBox="0 0 60 60"><path d="${p}"/></svg>`, () => doTear(d)); b.addEventListener('pointerenter', () => place(d)); b.addEventListener('focus', () => place(d)); b.addEventListener('pointerleave', () => tearing && place()); b.style.left = G.cx + d * 190 + 'px'; g.append(b); }); scene.append(g); anim(g, [{clipPath: 'inset(-40px 100% -80px 0)'}, {clipPath: 'inset(-40px 0 -80px 0)'}], 260);
    scene.querySelector('.shears span').textContent = t('LEAVE IT', '不撕了'); scene.querySelector('.said').textContent = t('The tower above slides over. Once per climb.', '上面的塔整个挪一格，只能撕一次。');
  }
  function endTear() { if (!tearing) return; tearing = false; scene.classList.remove('tearing'); scene.querySelector('.cutline').remove(); scene.querySelector('.shears span').textContent = t('TEAR THE MAP', '撕开地图'); place(); shown = -1; day(cur() + 1); }
  async function doTear(d) { const r = cur(); if (!RUN.canTear(run, r) || moving) return; endTear(); if (NET.on) { const n = await ballot('~' + d); if (n) choose2(n); return; } slide(d); }
  async function slide(d) { const r = cur(); if (!RUN.canTear(run, r)) return; const G = geo(); if (!RUN.tear(run, r, d)) return; moving = 'tear'; SND.play('tear'); FX.quake(scene.querySelector('.papers'), 10); FIG.twang(30); marks(); await glide(cam, lean(), 560); GAME.save(); UI.mutter('tear'); moving = false; }

  const icon = k => `<img src="img/n_${k}.webp" alt="">`;
  const far = n => UI.art((run.layer || 1) > 1 ? n + run.layer : n).slice(4, -5), NEXT = {rest: () => ['bg_rest2', 'cup_' + UI.hero], shop: () => ['bg_shop2'], tailor: () => ['bg_tailor'], swap: () => ['ev_swap'], fight: () => BATTLE.scenery(run, 'fight'), elite: () => BATTLE.scenery(run, 'elite'), boss: () => BATTLE.scenery(run, 'boss'), item: () => [far('ev_lost')], memory: () => [far('st_memory')], gamble: () => ['ev_gamble'], echo: () => ['ev_echo']};
  root.MAP = {TYPE, CLUE, icon, rect: null, look, again() { if (scene && scene.isConnected && !moving) place(); }, async open(r, first) {
    run = r; tearing = false; early = hot = null; shown = -1; moving = 'up'; shift = r.map.torn ? r.map.torn.d : 0; const c = cur(); cam = c - 1; side = 2; if (run.pos) { const n = RUN.at(run.map, run.pos.r, run.pos.c); side = n.c; } RUN.options(run); const s = build(); GAME.top(run, s); SND.music('climb'); place(); const mine = false; FIG.yarn(null); await UI.hold(Promise.all([UI.have([...UI.PAPER, UI.hero + '_bust'], 6e5), UI.have(UI.SIGNS, 7000)])); day(Math.max(0, c + 1)); const d = STORY.DAYS[Math.max(0, c + 1)]; if (first || !FIG.has() || UI.REDUCED) FIG.stand('wait', 'back'); else FIG.bound(FIG.PLACE.back()); UI.show(s, first || {how: 'splice', kind: 'map', word: d.n ? t(d.n) : W.lang || !d.d ? String(d.d || '') : String(d.d), land: '.day b'}); setTimeout(() => { if (s.isConnected && UI.screen() === s) FIG.yarn(thread); }, first ? 0 : 700);
    const p = new Promise(ok => done = ok); wait(first ? 60 : 200).then(() => glide(c, lean(), 620)).then(() => { moving = false; FIG.twang(10); if (!early && s.isConnected && !NET.on && !/[?&]quiet/.test(location.search) && GAME.store.get('sheet', 1)) CHART.open(run, choose); if (early && s.isConnected) { const n = early; early = null; return choose(n); } if (run.told !== c + 1 && STORY.DAYS[c + 1]) { run.told = c + 1; SND.say('tell', STORY.DAYS[c + 1].t); } UI.warm([...new Set(RUN.options(run).flatMap(n => NEXT[n.type] ? NEXT[n.type]() : []))]); }); s.tabIndex = -1; s.focus({preventScroll: true}); return p;
  }};
})(this);
