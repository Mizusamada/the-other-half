'use strict';
/* talking, rooms, rewards, shops: everything between fights */
(function (root) {
  const {el, btn, wait, anim, $, OUT, IN, BACK} = UI, t = W.t, C = CONTENT, name = id => t(RUN.ITEMS[id].n);
  const WHO = {baker: ['THE BAKER', '面包师'], girl: ['HIS DAUGHTER', '他女儿'], general: ['THE GENERAL', '老将军'], soldier: ['THE BUGLER', '号手'], kid: ['THE GOOD KID', '乖小孩'], adult: ['A GROWN-UP', '大人'], old: ['YOU, LAST TIME', '上一次的你'], mate: ['HE', '他'], other: ['SOMEONE', '路人']};
  const later = () => { let ok; const p = new Promise(r => ok = r); return [p, ok]; };

  /* ---------- lines: one at a time, click to go on, hold nothing hostage ---------- */
  async function lines(list, o) {
    o = o || {}; const box = el('talk' + (o.over ? ' over' : '')), skip = btn('skip', t('SKIP', '跳过'), () => { stop = true; step(); }); let stop = false, step = () => {}; $('#over').append(box); box.append(skip);
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); step(); } else if (e.key === 'Escape') { stop = true; step(); } }; addEventListener('keydown', onKey); box.addEventListener('pointerdown', e => { if (!e.target.closest('.skip')) step(); });
    SND.ready(list); for (const l of list) { if (stop) break; /* the old line is gone before the next one comes */ await Promise.all([...box.querySelectorAll('.line')].map(x => anim(x, [{opacity: 1}, {transform: 'translateY(-22px)', opacity: 0}], 90, IN).then(() => x.remove()))); if (stop) break;
      const e = el('line ' + (l.who === 'me' ? 'me' : l.who || 'tell'), (WHO[l.who] ? `<em>${l.who === 'mate' && UI.hero === 'boy' ? t('SHE', '她') : t(WHO[l.who])}</em>` : '') + `<p>${t(l.t)}</p>`); box.append(e); anim(e, [{transform: 'translateX(' + (l.who === 'me' ? 60 : -60) + 'px)', opacity: 0}, {transform: 'none', opacity: 1}], 230); SND.play('pick'); SND.say(l.who, l.t); if (/doorbell|门铃/.test(l.t[0] + l.t[1]) && l.who === '') SND.play('bell'); await new Promise(r => step = r); }
    SND.quiet(); removeEventListener('keydown', onKey); await anim(box, [{opacity: 1}, {opacity: 0}], 130, IN); box.remove();
  }
  /* story pages keep the hero in front, looking in */
  function picture(art, cls) { const s = el('scene ' + (cls || ''), `<div class="bg" style="background-image:url(${UI.art(art)})"></div>`); return s; }

  /* a room: picture bleeding off one side, words torn off on the other */
  /* how each room is staged: where the hero stands, what the hand does when you choose, how big the picture is and which part of it shows (wide | square) */
  const SET = {
    bg_tailor: ['fore', null, 1680, '60% 45%', '60% 40%'], ev_lost: ['ledge', null, 1760, '30% 100%', '34% 100%', {pins: [[812, 430, -2.5], [1130, 206, 2.5]], tall: [[330, 452, -2.5], [690, 318, 2.5]]}], ev_queue: ['ledge', null, 1600, '0% 70%', '12% 60%'], ev_bell: ['ledge', 'push', 1600, '0% 35%', '70% 30%', {pins: [[590, 286, -2.5], [1090, 430, 3]], tall: [[330, 300, -2.5], [690, 470, 3]]}],
    ev_rain: ['fore', null, 1600, '0% 25%', '78% 20%'], ev_buns: ['fore', null, 1960, '0% 88%', '18% 90%', {pins: [[600, 318, -3], [1130, 372, 2.5]], tall: [[326, 300, -3], [690, 420, 2.5]]}], ev_scale: ['low', 'hit', 1720, '0% 30%', '22% 40%', {cls: 'cols'}], ev_empty: ['floor', null, 1600, '0% 92%', '46% 100%', {cls: 'slip'}], ev_gamble: ['fore', 'rip', 1700, '10% 25%', '42% 20%'],
    ev_echo: ['ledge', null, 1900, '0% 9%', '66% 50%']
  };
  /* pins: the choices hang on the things they are about (wide window only); cols: side by side on a low strip; slip: no strip, one tall note on the bare wall */
  const BEAT = {push: {girl: 39, boy: 39}, hit: {girl: 67, boy: 57}, rip: {girl: 50, boy: 35}};
  function room(o, still) {
    const set = SET[o.art], foot = set && UI.tall ? [set[5] && set[5].cls === 'slip' ? 'floor' : 'ledge', ...set.slice(1, 5), set[5] && {cls: set[5].cls, pins: set[5].tall}] : set, way = foot && foot[5] || {}, pins = way.pins, slip = way.cls === 'slip';
    const s = picture(o.art, 'room ' + (o.kind || '') + (o.art === 'ev_rain' ? ' rainy' : '') + (foot ? ` foot ${foot[0] === 'fore' ? 'fore' : 'ledge'} ${way.cls || ''}${pins ? 'pinned' : ''}` : '')), rg = UI.rag(8, 0, 10, 100, .9, 22, 7 + o.art.length * 13), rr = UI.rag(99, 0, 98.6, 100, .5, 22, 3 + o.art.length * 7), up = UI.rag(0, 9, 100, 5, 3.2, 46, 11 + o.art.length * 5); s.innerHTML += `<div class="page"><div class="pg" style="clip-path:${UI.poly(slip ? UI.rag(1.5, 1, 98.5, 1.5, .5, 14, 5).concat(UI.rag(98.5, 1.5, 99, 98.5, .8, 22, 9), UI.rag(99, 98.5, 1, 99, .5, 14, 3), UI.rag(1, 99, 1.5, 1, .8, 22, 8)) : foot ? [...up, [100, 100], [0, 100]] : [[rg[0][0], 0], [rr[0][0], 0], ...rr, [rr[22][0], 100], ...rg.slice().reverse()], '%')}"></div><h1>${t(o.n)}</h1><div class="body"></div><div class="acts"></div></div>`;
    const long = [...t(o.n)].length; s.querySelector('h1').style.fontSize = Math.min(W.lang ? 104 : foot ? 76 : 84, Math.floor((W.lang ? 520 : foot ? 800 : 880) / long)) + 'px';
    if (foot) { const b = s.querySelector('.bg'); if (!UI.tall) b.style.backgroundSize = foot[2] + 'px auto'; b.style.backgroundPosition = foot[UI.tall ? 4 : 3]; } else s.querySelector('.bg').style.backgroundPositionX = ({bg_rest2: '100%', bg_tailor: '62%', ev_echo: '72%', ev_lost: '52%', ev_gamble: '50%', ev_bell: '78%', ev_rain: '84%', ev_buns: '55%', ev_scale: '40%', ev_empty: '50%'})[o.art] || '0%';
    let hot = null; if (still) FIG.yarn(null); else { if (o.kind === 'rest') FIG.sit(); else FIG.face(o.pair ? 'pair' : foot ? foot[0] : 'talk'); FIG.yarn(p => { if (FIG.act.name !== 'sew') return null; const list = [...s.querySelectorAll('.act:not(.no)')]; const e = s.grab || (hot && hot.isConnected ? hot : list[0]); if (!e || !s.isConnected) return null; const q = UI.box(e); return [[p.x, p.y], [q.x + 24, q.cy]]; }); } s.addEventListener('pointerover', e => { const a = e.target.closest('.act:not(.no)'); if (a && !s.used) hot = a; });
    let late = 0, late2 = 0; const body = s.querySelector('.body'), acts = s.querySelector('.acts'); s.text = a => { body.innerHTML = a.map(x => `<p>${UI.clauses(typeof x === 'string' ? x : t(x))}</p>`).join(''); [...body.children].forEach((p, i) => anim(p, [{transform: 'translateX(90px)', opacity: 0}, {transform: 'translateX(-5px)', opacity: 1, offset: .6}, {transform: 'none', opacity: 1}], 190, OUT, {delay: (late ? 10 : still ? 470 : 620) + i * 40, fill: 'backwards'})); late = 1; };
    s.acts = list => { acts.innerHTML = ''; s.querySelectorAll('.pin2').forEach(e => { e.style.pointerEvents = 'none'; anim(e, [{transform: 'none'}, {transform: `translateY(${-e.offsetTop - 260}px)`}], 300, IN).then(() => e.remove()); }); let chosen = false; return new Promise(ok => list.forEach((a, i) => { const b = btn('act' + (a.no ? ' no' : ''), `<b>${t(a.n)}</b>${a.d ? `<span>${t(a.d)}</span>` : ''}`, () => { if (a.no) { SND.play('no'); return; } if (s.used || chosen) return; s.used = chosen = true; hot = b; b.classList.add('took'); SND.play('sew'); if (foot) s.querySelectorAll('.act').forEach(o => { if (o !== b) { o.style.pointerEvents = 'none'; anim(o, [{opacity: 1}, {opacity: 0}], 170, IN); } }); (still ? Promise.resolve() : foot && foot[1] && a.act !== GO.act && !a.plain ? FIG.stitch(foot[1], BEAT[foot[1]][UI.hero]) : FIG.stitch()).then(() => { setTimeout(() => s.used = false, 200); ok(a); }); }); const at = pins && list.length === pins.length && !late2 && pins[i]; if (at) { const [x, y, r] = at; b.classList.add('pin2'); b.style.cssText = `left:${x}px;top:${y}px;rotate:${r}deg`; b.prepend(el('hang2')); s.append(b); anim(b, [{transform: `translateY(${-y - 200}px) rotate(${r * 3}deg)`}, {transform: 'translateY(16px) rotate(-2deg)', offset: .62}, {transform: 'translateY(-5px) rotate(1deg)', offset: .82}, {transform: 'none'}], 620, OUT, {delay: (still ? 1080 : 680) + i * 60, fill: 'backwards'}); if (i === list.length - 1) late2 = 1; return; } acts.append(b); anim(b, [{transform: 'translateX(620px) skewX(-18deg)', opacity: 0}, {transform: 'translateX(-12px) skewX(4deg)', opacity: 1, offset: .68}, {transform: 'none', opacity: 1}], 250, OUT, {delay: (late2 ? 50 : still ? 170 : 700) + i * 40, fill: 'backwards'}); if (i === list.length - 1) late2 = 1; })); };
    /* what opens is the picture; the strip with the words comes up over it a moment later */
    if (still) {
    if (foot) anim(s.querySelector('.page'), [{transform: slip ? 'translateX(620px) rotate(5deg)' : 'translateY(420px)'}, {transform: 'none'}], 420, OUT, {delay: 560, fill: 'backwards'});
    if (foot && !slip) anim(s.querySelector('h1'), [{transform: 'translateY(120px) rotate(5deg)', opacity: 0}, {transform: 'translateY(60px) rotate(3deg)', opacity: 1, offset: .3}, {transform: 'none', opacity: 1}], 260, OUT, {delay: 960, fill: 'backwards'});
    }
    if (o.t) s.text(o.t);
    /* a long name is set smaller, so that it always keeps the same margin as the text under it */
    if (!foot) requestAnimationFrame(() => { const h = s.querySelector('h1'), w = body.clientWidth; if (w && h.scrollWidth > w) h.style.setProperty('font-size', Math.floor(parseFloat(getComputedStyle(h).fontSize) * w / h.scrollWidth) + 'px', 'important'); }); return s;
  }
  /* the cup on the ground before anybody sits down to it: where the film has it, and gone the moment the film brings its own */
  const CUP = {girl: [676.7, 668.3, 35], boy: [674.2, 665.8, 46.7]};
  function teacup(s) { if (!ACTOR.has(UI.hero, 'sitdown')) return; const c = CUP[UI.hero], p = FIG.PLACE.sit(), m = Object.assign(new Image(), {src: `img/cup_${UI.hero}.webp`, className: 'teacup'}); m.style.cssText = `position:absolute;z-index:1;left:${p.x + (c[0] - ACTOR.GX) * p.s}px;top:${p.y + (c[1] - ACTOR.GY) * p.s}px;width:${c[2] * p.s}px`; s.append(m); const f = () => { if (!s.isConnected) return; const A = FIG.act; m.style.visibility = A && (A.name === 'sitdown' || A.name === 'sip') ? 'hidden' : ''; requestAnimationFrame(f); }; f(); }
  const GO = {n: ['Go on', '走吧'], act: ['none']};
  /* how this page comes: which colours, which word, and where on the page the word belongs */
  const turn = (kind, n, land) => ({how: 'splice', rect: MAP.rect, kind, icon: kind, word: t(n), land});

  /* ---------- choosing from the deck ---------- */
  function pickCard(run, title, ok, o) {
    o = o || {}; return new Promise(done => {
      const sel = [], close = v => { R.close(); done(v); }, fits = (p, q) => { const a = run.deck[p], z = run.deck[q]; return p !== q && a.l !== z.l && a.r !== z.r; };
      const R = UI.rack(title, run.deck, {ok, stay: o.must, out: () => done(null), pick(i, b) {
        if (!o.two) { SND.play('sew'); close([i]); return; } if (sel.length === 2) return; if (sel.includes(i)) { sel.length = 0; mark(); return; }
        if (sel.length && !fits(sel[0], i)) { SND.play('no'); anim(b, [{translate: '0 0'}, {translate: '-9px 0'}, {translate: '9px 0'}, {translate: '0 0'}], 200); return; }
        sel.push(i); SND.play(sel.length === 2 ? 'tear' : 'pick'); mark(); trial(sel[0], sel[1]); }}), s = R.el, pins = o.two ? [...s.querySelectorAll('.pin')] : []; let box = null, shown = '';
      function mark() { pins.forEach(b => { b.classList.toggle('on', sel.includes(b.i)); b.classList.toggle('no', !!sel.length && !sel.includes(b.i) && !fits(sel[0], b.i)); }); if (!sel.length) trial(); }
      /* what comes out of it lies beside the rack while you are still looking: the two you give on top, the two you get below, with the numbers they will have */
      function trial(p, q, from) {
        const k = p === undefined ? '' : p + ',' + q + ',' + sel.length; if (k === shown) return; shown = k; const old = box; box = null; if (old) old.remove(); if (p === undefined) return;
        box = el('trial' + (UI.tall ? ' low' : '') + (UI.tall && from && UI.box(from).cy > UI.H * .52 ? ' high' : '') + (sel.length === 2 ? ' set' : ''), '<div class="give"></div><div class="get"></div><div class="acts"></div>'); const [give, get, acts] = box.children;
        if (q === undefined) { box.classList.add('one'); give.append(UI.card(run.deck[p])); get.innerHTML = `<p>${t('And the other one?', '跟哪张换？')}</p>`; }
        else { const two = RULES.swap(run.deck[p], run.deck[q]); two.forEach(x => { if (!RULES.wholeOf(x)) x.g = 't'; }); give.append(UI.card(run.deck[p]), UI.card(run.deck[q])); two.forEach(x => { const w = el('new'); w.append(UI.card(x), el('', `<b>${W.name(x)}</b>${W.describe(x)}`, 'p')); get.append(w); });
          if (sel.length === 2) acts.append(btn('act', `<b>${t('Sew', '缝上')}</b>`, () => close(sel.slice())), btn('act', `<b>${t('Another one', '换一张')}</b>`, () => { sel.pop(); mark(); trial(sel[0]); })); }
        s.append(box); if (!UI.REDUCED && q !== undefined) [...get.children].forEach((w, i) => anim(w, [{transform: `translateX(${i ? -70 : 70}px) rotate(${i ? -5 : 5}deg)`}, {transform: 'none'}], 210, BACK));
      }
      pins.forEach(b => { const look = () => { if (sel.length === 1 && b.i !== sel[0] && fits(sel[0], b.i)) trial(sel[0], b.i, b); }; b.addEventListener('pointerenter', look); b.addEventListener('focus', look); });
    });
  }
  /* what the better half changes, in one line: the number before and after */
  const gain = (a, b) => { const p = W.big(a), q = W.big(b); return p && q && p.v !== q.v ? `${q.w} ${p.v} → ${q.v}` : W.name(b); };
  /* mending: choose a card, then which half */
  async function mendOne(run) {
    for (;;) { const r = await pickCard(run, t('Mend which?', '缝补哪一张？'), c => RUN.canMend(c, 'l') || RUN.canMend(c, 'r')); if (!r) return false; const c = run.deck[r[0]];
      const s = el('sheet halves', `<h2>${t('Which half?', '哪一半？')}</h2><div class="pair"></div>`), pr = s.querySelector('.pair'), side = await new Promise(done => { ['l', 'r'].forEach(k => { const up = Object.assign({}, c, {[k + 'u']: true}), b = btn('cell big' + (RUN.canMend(c, k) ? '' : ' no'), '', () => { if (RUN.canMend(c, k)) done(k); else SND.play('no'); }); b.append(UI.card(up), el('cap', gain(c, up))); pr.append(b); }); s.append(btn('back', t('GO BACK', '返回'), () => done(null))); $('#over').append(s); anim(s, [{transform: 'translateY(-1000px)'}, {transform: 'none'}], 240); });
      s.remove(); if (side) { RUN.mend(run, r[0], side); SND.play('sew'); return true; } }
  }

  let hurry, brisk; const calm = () => { hurry = new Promise(r => brisk = r); }; calm();
  /* things you get, dropped in the middle of the screen */
  async function got(html, node) { const e = el('got' + ($('.scene.rainy') ? ' rainy' : '') + ($('.scene.spoils') ? ' up' : $('.scene.rest') ? ' fire' : $('.scene.foot:not(.gone)') ? ' aside' : ''), html); if (node) e.prepend(node); /* in these two rooms it belongs to the page and leaves with it */ ($('.scene.spoils:not(.gone)') || $('.scene.rest:not(.gone)') || $('#over')).append(e); SND.play('gold');
    if (e.classList.contains('up')) { /* thrown up out of the tear with the cards, and then into its place in the row at the top */ const q = UI.box(e), dx = UI.W * .72 - q.cx, dy = UI.H * .76 - q.cy, z = getComputedStyle(e).scale; const c = 1 / (+z || 1), at = (x, y, r, k, o) => ({transform: `translate(-50%,-50%) translate(${x * c}px,${y * c}px) rotate(${r}deg) scale(${k})`, opacity: o}); await anim(e, [at(dx, dy, 40, .2, 0), Object.assign(at(dx * .9, dy * .7, 30, .35, 1), {offset: .12}), Object.assign(at(dx * .25, -90, -12, 1.12, 1), {offset: .62, easing: 'ease-in-out'}), at(0, 0, -2, 1, 1)], 560, OUT); await Promise.race([wait(1150), hurry]); const L = document.querySelectorAll('.items .mini'), to = L.length ? UI.box(L[L.length - 1]) : {cx: 380, cy: 44}, me = UI.box(e); await anim(e, [at(0, 0, -2, 1, 1), at(0, 20, 3, 1.03, 1), at(to.cx - me.cx, to.cy - me.cy, 14, .14, .9)], 330, 'ease-in'); e.remove(); return; }
    anim(e, [{transform: 'translate(-50%,-50%) scale(.3) rotate(-14deg)', opacity: 0}, {transform: 'translate(-50%,-50%) rotate(-2deg)', opacity: 1}], 300, BACK); await wait(e.querySelector('.plus') ? 640 : 900); const off = anim(e, [{transform: 'translate(-50%,-50%) rotate(-2deg)', opacity: 1}, {transform: 'translate(-50%,-160%) rotate(5deg)', opacity: 0}], 190, IN).then(() => e.remove()); if (!$('.scene.foot')) await off; }
  const itemHtml = id => `<div class="it${RUN.ITEMS[id].bad ? ' bad' : ''}"><img src="img/r_${id}.webp" alt=""></div>`;
  async function gainItem(run, id) { if (!id) return; await UI.bring(['r_' + id]); RUN.gain(run, id); GAME.refresh(); await got(`${itemHtml(id)}${UI.fitB(name(id))}<span>${t(RUN.ITEMS[id].d)}</span>`); }
  const smallHtml = id => `<div class="it"><img src="img/r_p_${id}.webp" alt=""></div>`;
  /* something for the pocket. Three fit; with a fourth you say which one stays here */
  async function gainSmall(run, id) {
    await UI.bring([...run.pocket, id].map(k => 'r_p_' + k)); const d = C.POCKET[id]; if (RUN.keepSmall(run, id)) { GAME.refresh(); await got(`${smallHtml(id)}<b>${t(d.n)}</b><span>${t(d.d)}</span>`); return true; }
    const s = el('sheet smalls', `<h2>${t('Your pocket is full. Which one stays here?', '口袋满了，哪样不要？')}</h2><div class="row"></div>`), row = s.querySelector('.row'), all = [...run.pocket, id]; $('#over').append(s);
    const k = await new Promise(ok => all.forEach((x, i) => { const b = btn('thing', `${smallHtml(x)}<b>${t(C.POCKET[x].n)}</b><span>${t(C.POCKET[x].d)}</span>`, () => ok(i)); row.append(b); anim(b, [{transform: 'translateY(-500px)'}, {transform: 'none'}], 320, OUT, {delay: i * 50, fill: 'backwards'}); })); all.splice(k, 1); run.pocket = all; SND.play('sew'); await anim(s, [{opacity: 1}, {opacity: 0}], 140, 'linear'); s.remove(); GAME.refresh(); return k !== all.length;
  }
  /* the pocket is full and you want this one: which of the three goes? null: none */
  async function makeRoom(run, id) {
    const s = el('sheet smalls', `<h2>${t('Your pocket is full. Swap it for which one?', '口袋满了，拿哪样换？')}</h2><div class="row"></div>`), row = s.querySelector('.row'); $('#over').append(s);
    const k = await new Promise(ok => { run.pocket.forEach((x, i) => { const b = btn('thing', `${smallHtml(x)}<b>${t(C.POCKET[x].n)}</b><span>${t(C.POCKET[x].d)}</span>`, () => ok(i)); row.append(b); anim(b, [{transform: 'translateY(-500px)'}, {transform: 'none'}], 320, OUT, {delay: i * 50, fill: 'backwards'}); }); s.append(btn('act calm', `<b>${t('Never mind', '算了')}</b>`, () => ok(null))); });
    SND.play(k === null ? 'tick' : 'sew'); await anim(s, [{opacity: 1}, {opacity: 0}], 140, 'linear'); s.remove(); return k;
  }
  /* a thing of yours, looked at between fights: eat it, throw it away, or put it back */
  async function handle(run, kind, id) {
    if ($('.sheet')) return; const d = kind === 'item' ? RUN.ITEMS[id] : C.POCKET[id], food = kind !== 'item' && d.do.length === 1 && d.do[0][0] === 'heal', s = el('sheet smalls look', `<div class="row"><div class="thing">${kind === 'item' ? itemHtml(id) : smallHtml(id)}<b>${t(d.n)}</b><span>${t(d.d)}</span></div></div><div class="ways"></div>`), w = s.querySelector('.ways'); $('#over').append(s); SND.play('pick');
    const a = await new Promise(ok => { const add = (k, n) => w.append(btn('act', `<b>${n}</b>`, () => ok(k))); if (food && run.hp < run.max) add('eat', t('Eat it', '吃掉')); if (!d.bad) add('drop', t('Throw it away', '扔了')); add('', t('Put it back', '放回去')); s.addEventListener('click', e => { if (e.target === s) ok(''); }); const esc = e => { if (!s.isConnected) removeEventListener('keydown', esc, true); else if (e.key === 'Escape') { e.stopPropagation(); ok(''); } }; addEventListener('keydown', esc, true); });
    if (a === 'eat') { run.pocket.splice(run.pocket.indexOf(id), 1); RUN.heal(run, d.do[0][1]); SND.play('buff'); } else if (a === 'drop') { if (kind === 'item') RUN.lose(run, id); else run.pocket.splice(run.pocket.indexOf(id), 1); SND.play('tear'); anim(s.querySelector('.thing'), [{transform: 'none'}, {transform: 'translate(60px,700px) rotate(38deg)'}], 320, IN); await wait(220); } else SND.play('tick');
    await anim(s, [{opacity: 1}, {opacity: 0}], 130, 'linear'); s.remove(); GAME.refresh(); GAME.save();
  }
  /* you got away with it: there it is */
  async function loot(run, x) { await UI.bring([x.kind === 'card' ? UI.art('card_' + x.id).slice(4, -5) : (x.kind === 'item' ? 'r_' : 'r_p_') + x.id]); const s = el('scene spoils away', `<div class="bg"></div><div class="dim"></div>`); s.querySelector('.bg').style.backgroundImage = BATTLE.place || 'url(img/n_bg_street.webp)'; if (!FIG.has() || !FIG.facing) { FIG.clear(); FIG.adopt(ACTOR.make(UI.hero, ACTOR.TALL), BATTLE.spot()).idle(); } GAME.top(run, s); UI.show(s, {how: 'cut'}); await wait(240); if (x.kind === 'card') await got('', UI.card(RULES.make(x.id))); else await got(x.kind === 'item' ? `${itemHtml(x.id)}${UI.fitB(name(x.id))}<span>${t(RUN.ITEMS[x.id].d)}</span>` : `${smallHtml(x.id)}<b>${t(C.POCKET[x.id].n)}</b><span>${t(C.POCKET[x.id].d)}</span>`); await wait(120); }
  /* the table: yours above, what lies there below. One thing you carry and one out of the pocket can be left here */
  async function swap(run) {
    const T = RUN.table(run), s = el('scene swap ' + UI.hero, `<div class="bg" style="background-image:url(${UI.art('ev_swap')})"></div><h1>${t('LEAVE ONE, TAKE ONE', '放一样，拿一样')}</h1><div class="mine"></div><div class="there"></div>`), M = s.querySelector('.mine'), H = s.querySelector('.there'), used = {}; let sel = null; FIG.stand('wait', 'back'); FIG.yarn(null); GAME.top(run, s); await UI.pics(s); UI.show(s, turn('swap', ['LEAVE ONE, TAKE ONE', '放一样，拿一样'], 'h1'));
    const html = (k, id) => k === 'item' ? itemHtml(id) : smallHtml(id), info = (k, id) => k === 'item' ? RUN.ITEMS[id] : C.POCKET[id];
    await new Promise(done => {
      const draw = first => {
        M.innerHTML = ''; const L = run.items.filter(id => !RUN.ITEMS[id].bad).map(id => ['item', id]).concat(run.pocket.map(id => ['small', id])); M.classList.toggle('many', L.length > 8); if (!L.length) M.innerHTML = `<p>${t('You have nothing to leave.', '你身上没有能放下的东西。')}</p>`;
        L.forEach(([k, id], i) => { const off = used[k] || !(k === 'item' ? T.items : T.smalls).length, b = btn('own k-' + k + (off ? ' no' : '') + (sel && sel[0] === k && sel[1] === id ? ' on' : ''), `${html(k, id)}<b>${t(info(k, id).n)}</b><span>${t(info(k, id).d)}</span>`, () => { if (off) { SND.play('no'); return; } sel = sel && sel[1] === id ? null : [k, id]; SND.play(sel ? 'pick' : 'tick'); draw(); }); M.append(b); if (first && !UI.REDUCED) anim(b, [{transform: 'translateY(-60px)', opacity: 0}, {transform: 'none', opacity: 1}], 240, OUT, {delay: 420 + i * 30, fill: 'backwards'}); });
        const kind = sel ? sel[0] : null, was = H.dataset.k; if (was === String(kind)) return; H.dataset.k = kind; H.innerHTML = ''; if (!kind) { if (L.some(([k]) => !used[k])) H.innerHTML = `<p>${t('What will you leave?', '放下哪一样？')}</p>`; return; }
        (kind === 'item' ? T.items : T.smalls).forEach((id, i) => { const b = btn('thing', `${html(kind, id)}${UI.fitB(t(info(kind, id).n))}<span>${t(info(kind, id).d)}</span>`, async () => { if (s.busy || !sel) return; s.busy = true; const me = M.querySelector('.on'), q = UI.box(me), z = UI.box(b); if (RUN.trade(run, sel[0], sel[1], id)) { used[kind] = 1; SND.play('sew'); if (!UI.REDUCED) await Promise.all([anim(me, [{transform: 'none'}, {transform: `translate(${z.cx - q.cx}px,${z.cy - q.cy}px) scale(1.2)`}], 340, 'cubic-bezier(.4,0,.2,1)'), anim(b, [{transform: 'none'}, {transform: `translate(${q.cx - z.cx}px,${q.cy - z.cy}px) scale(.7)`}], 340, 'cubic-bezier(.4,0,.2,1)')]); SND.play('gold'); GAME.refresh(); GAME.save(); } sel = null; s.busy = false; draw(); }); H.append(b); if (!UI.REDUCED) anim(b, [{transform: 'translateY(300px)'}, {transform: 'none'}], 280, OUT, {delay: i * 45, fill: 'backwards'}); });
      };
      draw(true); s.append(btn('back', t('LEAVE', '走了'), done));
    });
  }
  async function gainCard(run, id) { const c = RULES.make(id); run.deck.push(c); GAME.refresh(); await got('', UI.card(c)); }

  /* ---------- after a fight ---------- */
  /* cards hang from her thread, where the fight was a moment ago */
  /* a card pulled up out of the tear and pegged on the thread */
  function pull(s, b, p, i, late) { b.classList.add('hung'); b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.prepend(Object.assign(el('peg2', '', 'img'), {src: 'img/p_btn_r.webp'})); s.append(b); const dx = (UI.W * (UI.tall ? .55 : .67) - p.x) * .8, dy = UI.H * (UI.tall ? .8 : .76) - p.y; anim(b, [{transform: `translate(${dx}px,${dy}px) rotate(${26 - i * 26}deg) scale(.24)`, opacity: 0}, {transform: `translate(${dx * .92}px,${dy * .8}px) rotate(${22 - i * 22}deg) scale(.4)`, opacity: 1, offset: .12}, {transform: `translate(${dx * .2}px,-46px) rotate(${-9 + i * 5}deg) scale(1.06)`, offset: .62, easing: 'ease-in-out'}, {transform: 'translateY(6px) rotate(3deg)', offset: .84, easing: 'ease-in-out'}, {transform: 'none'}], 640, 'cubic-bezier(.2,.7,.3,1)', {delay: (late || 0) + i * 110, fill: 'backwards'}); }
  function washing(s, n, wide) { const w = UI.W, h = UI.H, x0 = UI.tall ? w * .1 : w * .475, y0 = UI.tall ? h * .16 : h * .215, x1 = w + 30, y1 = y0 - 14, m = (x1 - x0), L = [...Array(n)].map((_, i) => { const f = UI.tall ? (i + .62) / (n + .32) : (i + .58) / (n + .3); return {x: x0 + m * f, y: y0 + (y1 - y0) * f + Math.min(70, m * .13) * 2 * f * (1 - f)}; }); const peg = el('peg', '', 'img'); peg.src = 'img/p_btn_r.webp'; peg.style.left = x0 + 'px'; peg.style.top = y0 + 'px'; s.append(peg); FIG.yarn(p => { if (!s.isConnected) return null; peg.classList.add('on'); /* round the outside of the first card, never across it */ const g = [[p.x, p.y], [x0 - w * .028, UI.tall ? h * .62 : p.y * .76], [x0, y0], [x1, y1]]; g.bow = true; return g; }); return L; }
  function hang(s, b, p, i) { b.classList.add('hung'); b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.prepend(Object.assign(el('peg2', '', 'img'), {src: 'img/p_btn_r.webp'})); s.append(b); anim(b, [{transform: `translateX(${UI.W - p.x + 200}px) rotate(16deg)`}, {transform: 'translateX(-14px) rotate(-7deg)', offset: .62}, {transform: 'rotate(3deg)', offset: .82}, {transform: 'none'}], 620, 'cubic-bezier(.2,.7,.3,1)', {delay: 260 + i * 85, fill: 'backwards'}); }
  /* the cards of a won fight hang on a thread that comes down from above */
  function strung(s, n) {
    const w = UI.W, T = UI.tall, x0 = T ? w * .07 : w * .478, y0 = UI.H * (T ? .63 : .215), x1 = w + 40, y1 = y0 - 12, m = x1 - x0, g = el('strung', `<svg><path class="d" d="M${x0 + (T ? -120 : 26)} -30Q${x0 - 16} ${y0 * .5} ${x0} ${y0}Q${x0 + m * .5} ${y0 + 72} ${x1} ${y1}"/><path d="M${x0 + (T ? -120 : 26)} -30Q${x0 - 16} ${y0 * .5} ${x0} ${y0}Q${x0 + m * .5} ${y0 + 72} ${x1} ${y1}"/></svg><img src="img/p_btn_r.webp" alt="" style="left:${x0}px;top:${y0}px">`); s.append(g);
    g.querySelectorAll('path').forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; anim(p, [{strokeDashoffset: L}, {strokeDashoffset: 0}], 300, OUT); });
    return [...Array(n)].map((_, i) => { const f = T ? (i + .6) / (n + .2) : (i + .58) / (n + .3); return {x: x0 + m * f, y: y0 + (y1 - y0) * f + 144 * f * (1 - f)}; });
  }
  /* she throws one more card: at the spot where the thing fell. Resolves when it sticks in the ground */
  async function toss(x, y) {
    const A = FIG.act, p = FIG.at, c = CLIPS[UI.hero + '_hit']; if (!A || !p || !c || UI.REDUCED) return; const d = c.drop || [70, 890, 320];
    await new Promise(ok => { const at = {}; at[d[0]] = ok; A.play('hit', {fps: 120, rush: 130, again: true, at}).then(e => e && A.play('back', {fps: 60}).then(q => q && A.idle())); setTimeout(ok, 1200); });
    SND.play('throw'); await FX.dart(p.x + (d[1] - ACTOR.GX) * p.s, p.y + (d[2] - ACTOR.GY) * p.s, x, y, .15);
  }
  /* the street gives way from that spot, to both sides and then wide open */
  function gape(e) {
    const N = 16, jag = k => ((k * 7919) % 17) / 17 - .5, ring = f => UI.poly([...[...Array(N + 1)].map((_, i) => f(i / N, -1, jag(i + 3))), ...[...Array(N + 1)].map((_, i) => f(1 - i / N, 1, jag(i + 40)))], '%');
    e.classList.add('raw'); anim(e.firstChild, [{clipPath: ring((u, q) => [50 + (u - .5) * 3, 60 + q * 1.5])}, {clipPath: ring((u, q, j) => [50 + (u - .5) * 92, 60 + q * (2 + 9 * Math.sin(u * 3.14)) + j * 7]), offset: .36, easing: 'cubic-bezier(.3,0,.3,1)'}, {clipPath: ring((u, q, j) => [50 + (u - .5) * 104, 54 + q * (14 + 44 * Math.sin(u * 3.14)) + j * 6]), offset: .78, easing: 'ease-out'}, {clipPath: ring((u, q) => [50 + (u - .5) * 108, 50 + q * 58])}], 560, 'cubic-bezier(.3,.3,.4,1)').then(() => e.classList.remove('raw'));
  }
  /* what it had in its pockets: buttons, one after the other, and the purse counts them as they land */
  function buttons(s, x, y, gold) {
    const n = Math.min(7, Math.max(4, Math.round(gold / 4))), was = run0(gold), purse = () => s.querySelector('.coins'), m = s.querySelector('.money');
    for (let i = 0; i < n; i++) { const b = Object.assign(el('coin', '', 'img'), {src: 'img/p_btn_r.webp', alt: ''}); s.append(b); const q = UI.box(purse()), tx = q.x + 34, ty = q.cy, sx = x + (i - n / 2) * 34, mx = (sx + tx) / 2 + 60, my = Math.min(y, ty) + 60 - i * 14;
      anim(b, [{transform: `translate(${sx}px,${y}px) scale(.5)`, easing: 'cubic-bezier(.2,.7,.5,1)'}, {transform: `translate(${mx}px,${my}px) scale(1.5) rotate(200deg)`, offset: .5, easing: 'cubic-bezier(.5,0,.8,.5)'}, {transform: `translate(${tx}px,${ty}px) scale(.8) rotate(420deg)`}], 520, 'linear', {delay: i * 55, fill: 'both'}).then(() => { b.remove(); const c = purse(); if (!c) return; c.querySelector('b').textContent = was + Math.round(gold * (i + 1) / n); SND.play(i ? 'pick' : 'gold'); anim(c, [{transform: 'scale(1.14) rotate(-2deg)'}, {transform: 'none'}], 130); if (!i) { m.classList.add('on'); anim(m, [{transform: 'translateY(-46px)'}, {transform: 'none'}], 200, OUT); } if (i === n - 1) setTimeout(() => m.isConnected && anim(m, [{transform: 'none'}, {transform: 'translateY(-70px)', opacity: 0}], 200, IN).then(() => m.classList.remove('on')), 900); }); }
  }
  const run0 = g => GAME.run.gold - g;
  /* the hole is drawn ready while the fight is still going, so that nothing waits for it at the last blow */
  let hole = null; const torn = () => { if (!hole) { hole = Object.assign(new Image(), {src: 'img/tear.webp', alt: ''}); } hole.decode().catch(() => {}); return hole; };
  async function spoils(run, sp) {
    await UI.bring([...sp.cards.map(id => UI.art('card_' + id).slice(4, -5)), ...(sp.item ? ['r_' + sp.item] : []), ...(sp.small ? ['r_p_' + sp.small] : []), 'tear']); FIG.yarn(null); const s = el('scene spoils', `<div class="bg"></div><div class="dim"></div><div class="tear"></div><h1>${t('TAKE ONE', '拿一张')}</h1><div class="money">+${sp.gold}</div>`), x = UI.W * (UI.tall ? .55 : .67), y = UI.H * (UI.tall ? .8 : .765); s.querySelector('.bg').style.backgroundImage = BATTLE.place || 'url(img/n_bg_street.webp)';
    GAME.top(run, s); s.querySelector('.coins b').textContent = run0(sp.gold); ['.life', '.coins'].forEach((q, i) => anim(s.querySelector(q), [{transform: 'translateY(-110px)'}, {transform: 'none'}], 260, OUT, {delay: i * 50, fill: 'backwards'}));
    if (!FIG.has() || !FIG.facing) { FIG.clear(); FIG.adopt(ACTOR.make(UI.hero, ACTOR.TALL), BATTLE.spot()).idle(); } FX.carry(s); s.querySelector('.tear').append(torn()); { const w = UI.screen(); if (w && w.matches('.spoils')) s.classList.add('next'); } UI.show(s, {how: 'cut'});
    await toss(x, y); SND.play('tear'); FX.star(x, y, 130, 'i'); FX.shards(x, y, 16, 'cclp', 900, -1.57, y + 90); FX.quake(s.querySelector('.bg'), 9); s.classList.add('open'); anim(s.querySelector('h1'), [{transform: UI.tall ? 'translateX(700px)' : 'translateY(420px)'}, {transform: 'none'}], 380, OUT, {delay: 330, fill: 'backwards'}); gape(s.querySelector('.tear')); await wait(170); buttons(s, x, y, sp.gold);
    const spots = strung(s, sp.cards.length); let out = null; const wantItem = sp.item;
    let thing = null; calm(); const id = await new Promise(done => { sp.cards.forEach((id, i) => { const c = RULES.make(id), b = btn('cell big', '', () => { if (out) return; out = b; done(id); }); b.append(UI.card(c)); pull(s, b, spots[i], i, 90); }); { const b = btn('back', t('LEAVE THEM', '都不要'), () => { if (out) return; out = s; done(null); }); s.append(b); anim(b, [{transform: UI.tall ? 'translateX(500px)' : 'translateY(300px)'}, {transform: 'none'}], 340, OUT, {delay: 380, fill: 'backwards'}); } thing = wait(620).then(async () => { if (wantItem) await gainItem(run, wantItem); if (sp.small) await gainSmall(run, sp.small); }); }); brisk(); await thing;
    /* the one you take goes into your stack; the rest leave with the page when she pulls it away */
    s.querySelectorAll('.cell').forEach((b, i) => { if (b === out) { const q = UI.box(b), k = UI.box(s.querySelector('.chipbtn')); b.style.zIndex = 9; anim(b, [{transform: 'none'}, {transform: 'translateY(26px) rotate(-3deg)', offset: .3, easing: IN}, {transform: `translate(${k.cx - q.cx}px,${k.cy - q.cy}px) scale(.12) rotate(14deg)`}], 430, 'ease-out'); } });
    if (id) { run.deck.push(RULES.make(id)); SND.play('sew'); await wait(400); GAME.refresh(); }
  }

  /* ---------- the rooms ---------- */
  const seenPick = (run, kind) => { const all = Object.keys(STORY.EVENTS).filter(k => STORY.EVENTS[k].kind === kind && (!STORY.EVENTS[k].layer || STORY.EVENTS[k].layer === STORY.at)), left = all.filter(k => !run.seen.includes(k)), id = RULES.pick(run.rs, left.length ? left : all); run.seen.push(id); return id; };
  /* the picture is decoded before the page is torn open: the hole never shows an empty page */
  const OF = n => STORY.at > 1 ? n + STORY.at : n;
  const ART = {rest: 'bg_rest2', shop: 'bg_shop3', tailor: 'bg_tailor', swap: 'ev_swap', get item() { return OF('ev_lost'); }, get memory() { return OF('st_memory'); }, gamble: 'ev_gamble', echo: 'ev_echo'};
  const drawn = art => UI.need(art);
  async function visit(run, type) {
    if (ART[type]) await drawn(ART[type]);
    if (type === 'rest') return rest(run); if (type === 'shop') return shop(run); if (type === 'tailor') return tailor(run); if (type === 'swap') return swap(run); if (type === 'item') return items(run); if (type === 'memory') return memory(run); if (type === 'gamble') return gamble(run); if (type === 'echo') return echo(run);
    const ev = STORY.EVENTS[type === 'lost' ? 'lost' : seenPick(run, type)]; await drawn(ev.art); const s = room(ev); GAME.top(run, s); await UI.pics(s); UI.show(s, turn(type, ev.n, '.page h1')); if (ev.say) { const q = UI.hero === 'boy' && ev.boy || ev.say; SND.ready([{who: 'me', t: q}]); setTimeout(() => { if (s.isConnected) { UI.say(t(q)); SND.say('me', q); } }, 1300); }
    const a = await s.acts(ev.a.map(x => x.act[0] === 'queue' ? Object.assign({}, x, {no: run.hp <= 6}) : x.act[0] === 'pay' ? Object.assign({}, x, {no: run.gold < x.act[1]}) : x.act[0] === 'itemHurt' || x.act[0] === 'hurt' ? Object.assign({}, x, {no: run.hp <= x.act[1]}) : x)); await outcome(run, a.act, s); GAME.refresh();
    if (a.after) { s.text([a.after]); await s.acts([GO]); }
  }
  /* a room for all of them: one choice, and then everybody gets what is coming to them, one after the other */
  async function together(L, id, as) {
    const me = NET.on ? NET.me : 0, ev = DUOROOM[id]; await drawn(ev.art); const s = room(Object.assign({kind: 'event', pair: 1}, ev)); GAME.top(L[me], s);
    /* the others stand there too */
    const crew = L.filter((_, i) => i !== me).map((r, i) => { const f = el('figure crew', '<div class="hold"></div>'), A = ACTOR.make(r.hero, ACTOR.TALL), p = FIG.PLACE.pair(i + 1); f.firstChild.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s})`; f.firstChild.append(A.el); s.querySelector('.page').before(f); A.play('idle', {loop: true, fps: 30, from: 30 + i * 25, cut: true}); return A; }); await UI.pics(s); UI.show(s, turn('event', ev.n, '.page h1')); const list = ev.a(L.map(r => r.hero)).map((a, k) => Object.assign({}, a, {k, no: L.some((r, i) => { const x = a.do(i); return (x[0] === 'hurt' || x[0] === 'itemHurt') && r.hp <= x[1]; })}));
    let a = await s.acts(list); if (NET.on) { const v = +await NET.vote('pick', a.k, GAME.lead.rs); if (v !== a.k) { a = list[v]; UI.say(t('Then it is:', '那就') + t(' ', '') + t(a.n), 1800); } await outcome(L[NET.me], a.do(NET.me), s); GAME.refresh(); } else for (let i = 0; i < L.length; i++) { as(L[i]); await outcome(L[i], a.do(i), s); GAME.refresh(); } if (!NET.on) as(L[0]); s.text([ev.after]); await s.acts([GO]); setTimeout(() => crew.forEach(A => A.stop()), 1600);
  }
  async function outcome(run, act, s) {
    const [k, n] = act;
    if (k === 'heal') { const h = RUN.heal(run, n); SND.play('buff'); await got(`<b class="plus">+${h}</b><span>${t('HP', '血')}</span>`); }
    else if (k === 'gold') { run.gold += n; await got(`<b class="plus">+${n}</b><span>${t('buttons', '颗纽扣')}</span>`); }
    else if (k === 'queue') { run.hp -= 6; SND.play('hurt'); GAME.refresh(); s.text([['You wait. Your feet hurt. At the front there is a needle on a string, and nobody behind you.', '你排着，站得脚疼。排到最前面，只有一根拴着线的针，身后一个人也没有。']]); await mendOne(run); }
    else if (k === 'bell') { SND.play('bell'); await outcome(run, ['heal', n || 14], s); await gainCard(run, 'chair'); }
    else if (k === 'itemHurt') { run.hp -= n; SND.play('hurt'); GAME.refresh(); await gainItem(run, RUN.newItem(run)); }
    else if (k === 'duocard') await gainCard(run, RULES.pick(run.rs, Object.keys(C.CARDS).filter(id => C.CARDS[id][3])));
    else if (k === 'small') { run.max -= 6; run.hp = Math.min(run.hp, run.max); await outcome(run, ['card', 3], s); }
    else if (k === 'copy') { const L = GAME.all(GAME.lead), ti = (L.indexOf(run) + 1) % L.length, to = L[ti], r = await pickCard(run, t('Which one gets copied?', '印哪一张？'), c => !RULES.compile(c).junk, {must: true}); if (r) { const c = run.deck[r[0]]; if (NET.on) NET.gifts.push({to: ti, card: Object.assign({}, c)}); else to.deck.push(Object.assign({}, c)); SND.play('draw'); await got(`<b>${W.name(c)}</b><span>${to.hero === 'boy' ? t('His now, too.', '他也有了') : t('Hers now, too.', '她也有了')}</span>`); } }
    else if (k === 'card') { const pool = Object.keys(C.CARDS).filter(id => C.CARDS[id][2] === n && (run.duo || !C.CARDS[id][3])); await gainCard(run, RULES.pick(run.rs, pool)); }
    else if (k === 'name') { run.max -= 10; run.hp = Math.min(run.hp, run.max); await outcome(run, ['card', 3], s); }
    else if (k === 'remove') { const r = await pickCard(run, t('Which one goes?', '哪一张不要了？'), () => run.deck.length > 5); if (r) { run.deck.splice(r[0], 1); SND.play('tear'); } }
    else if (k === 'curse') await gainItem(run, RUN.newItem(run, 1) || RUN.newItem(run));
    else if (k === 'hurt') { run.hp -= n; SND.play('hurt'); GAME.refresh(); await outcome(run, act[2], s); }
    else if (k === 'pay') { run.gold -= n; SND.play('gold'); GAME.refresh(); await outcome(run, act[2], s); }
    else if (k === 'item') await gainItem(run, RUN.newItem(run));
    else if (k === 'mend') await mendOne(run);
    else if (k === 'mail') { await outcome(run, ['gold', 50], s); await gainCard(run, 'chair'); }
    else if (k === 'max') { run.max += n; run.hp += n; SND.play('buff'); await got(`<b class="plus">+${n}</b><span>${t('max HP', '血上限')}</span>`); }
    else if (k === 'shoe' || k === 'horn' || k === 'crayon') await gainItem(run, k);
  }
  async function rest(run) {
    const h = RUN.restHeal(run), cold = GAME.all(GAME.lead || run).filter(m => m !== run && m.hp < m.max), s = room({n: ['SIT DOWN', '坐一会儿'], art: 'bg_rest2', kind: 'rest', t: [['There is tea. Two cups of it.', '有茶，倒了两杯。']]}); GAME.top(run, s); teacup(s); await UI.pics(s); UI.show(s, turn('rest', ['SIT DOWN', '坐一会儿'], '.page h1')); setTimeout(() => s.isConnected && UI.mutter('rest', .7), 900);
    for (;;) { const a = await s.acts([{n: ['Drink', '喝茶'], d: run.hp >= run.max ? ['You are not hurt.', '身上没伤'] : [`Heal ${Math.min(h, run.max - run.hp)}.`, `回 ${Math.min(h, run.max - run.hp)} 点血`], k: 1, no: run.hp >= run.max}, {n: ['Mend', '缝补'], d: ['Make one half of a card better.', '让一张牌的一半变得更好'], k: 2}, ...cold.map(m => ({n: m.hero === 'boy' ? ['Pour for him', '给他倒茶'] : ['Pour for her', '给她倒茶'], d: [`Heal ${Math.min(RUN.restHeal(m), m.max - m.hp)} for ${m.hero === 'boy' ? 'him' : 'her'}.`, `${m.hero === 'boy' ? '他' : '她'}回 ${Math.min(RUN.restHeal(m), m.max - m.hp)} 点血`], k: 3, m}))]); if (a.k === 3) { const x = NET.on ? Math.min(RUN.restHeal(a.m), a.m.max - a.m.hp) : RUN.heal(a.m, RUN.restHeal(a.m)); if (NET.on) NET.gifts.push({to: GAME.all(GAME.lead).indexOf(a.m), hp: x}); SND.play('buff'); FIG.rise(); await got(`<b class="plus">+${x}</b><span>${a.m.hero === 'boy' ? t('HP for him', '他的血') : t('HP for her', '她的血')}</span>`); break; } if (a.k === 1) { await FIG.drink(); FIG.rise(); await outcome(run, ['heal', h]); break; } if (await mendOne(run)) { FIG.rise(); await wait(700); break; } }
  }
  async function tailor(run) {
    const s = room({n: ['THE TAILOR', '裁缝铺'], art: 'bg_tailor', kind: 'tailor', t: [['Nobody is wearing the coat. It bows anyway.', '那件衣服里没有人，还是朝你鞠了一躬。'], ['It can sew two of your cards the other way round. For good.', '它可以把你两张牌的半边换过来缝死，以后就一直是这样。']]}); GAME.top(run, s); await UI.pics(s); UI.show(s, turn('tailor', ['THE TAILOR', '裁缝铺'], '.page h1'));
    for (;;) { const a = await s.acts([{n: ['Hand over two cards', '拿两张牌给它'], d: ['Swap their halves for the whole climb.', '整局都换过来'], k: 1}, {n: ['Not today', '今天不了'], k: 0}]); if (!a.k) return; const r = await pickCard(run, t('Which two?', '哪两张？'), () => true, {two: true}); if (r && RUN.sew(run, r[0], r[1])) { SND.play('sew'); GAME.refresh(); s.text([['Red thread. Very neat.', '红线，缝得很整齐。']]); await s.acts([GO]); return; } }
  }
  async function items(run) {
    const list = []; while (list.length < 3) { const x = RUN.newItem(run); if (!x) break; if (!list.includes(x)) list.push(x); } await UI.bring(list.map(id => 'r_' + id));
    const s = el('scene things ' + UI.hero, `<div class="bg" style="background-image:url(${UI.art(OF('ev_lost'))})"></div><h1>${t('LEFT BEHIND', '落下的东西')}</h1><div class="row"></div>`); FIG.stand('wait', 'back'); FIG.yarn(null); GAME.top(run, s); await UI.pics(s); UI.show(s, turn('item', ['LEFT BEHIND', '落下的东西'], 'h1'));
    const id = await new Promise(done => list.forEach((id, i) => { const b = btn('thing', `${itemHtml(id)}${UI.fitB(name(id))}<span>${t(RUN.ITEMS[id].d)}</span>`, () => done(id)); s.querySelector('.row').append(b); anim(b, [{transform: 'translateY(-700px) rotate(' + (18 - i * 18) + 'deg)'}, {transform: 'none'}], 460, OUT, {delay: 120 + i * 80}); })); await gainItem(run, id);
  }
  async function memory(run) { const s = picture(OF('st_memory'), 'story flip'); GAME.top(run, s); FIG.face('talk'); FIG.yarn(null); UI.show(s, turn('memory', MAP.TYPE.memory)); await wait(820); await lines(STORY.scene('memory', UI.hero)); }
  /* the child shows a left half; the right answer is the half it was printed with */
  async function gamble(run) {
    const ev = STORY.EVENTS.gamble, s = room(ev); GAME.top(run, s); await UI.pics(s); UI.show(s, turn('gamble', ev.n, '.page h1')); let pot = 0; const bet = Math.min(20, run.gold);
    const a = await s.acts([{n: ['Play', '玩'], d: [`Lose ${bet} buttons if wrong. The prize doubles.`, `猜错输 ${bet} 颗纽扣，每猜对一次奖就翻倍`], k: 1, no: bet < 5}, {n: ['Not today', '今天不了'], k: 0}]); if (!a.k) return;
    const ids = RULES.shuffle(run.rs, Object.keys(C.CARDS).filter(k => C.CARDS[k][2] > 0));
    for (let q = 0; q < 3; q++) {
      const id = ids[q], wrong = RULES.shuffle(run.rs, ids.filter(x => x !== id)).slice(0, 2), opts = RULES.shuffle(run.rs, [id, ...wrong]); s.text([t('Which half was it printed with?', '它的另一半是哪个？'), t(`Wrong costs you ${bet}.`, `猜错赔 ${bet} 颗。`)]); const b = s.querySelector('.body'), show = el('halfq'); show.append(UI.card(RULES.make(id))); b.append(show);
      const r = await s.acts(opts.map(x => ({n: C.RIGHT[C.CARDS[x][1]].n, id: x, plain: 1}))); const full = el('halfa'); full.append(UI.card({l: C.CARDS[id][0], r: C.CARDS[r.id][1]})); show.replaceWith(full);
      if (r.id !== id) { SND.play('tear'); run.gold -= bet; pot = 0; GAME.refresh(); if (bet) { const c = UI.box(s.querySelector('.coins')), m = el('loss', '-' + bet); m.style.left = c.x + c.w + 6 + 'px'; m.style.top = c.y - 6 + 'px'; $('#over').append(m); anim(m, [{transform: 'translateY(-30px) rotate(16deg) scale(.4)', opacity: 0}, {transform: 'rotate(-6deg)', opacity: 1, offset: .2}, {transform: 'rotate(-6deg)', opacity: 1, offset: .85}, {transform: 'translateX(50px) rotate(4deg)', opacity: 0}], 760, 'ease-out').then(() => m.remove()); } await wait(700); s.text([['"No," says one face. The other one laughs.', '一张脸说：“错啦。”另一张在笑。']]); await s.acts([GO]); return; }
      SND.play('sew'); pot = pot ? pot * 2 : 20; await wait(650); if (q === 2) break; s.text([t(`"Right." There are ${pot} buttons in its hand.`, `“对了。”它手里有 ${pot} 颗纽扣。`)]); const g = await s.acts([{n: ['Again', '再来'], d: [`For ${pot * 2}.`, `猜 ${pot * 2} 颗的`], k: 1}, {n: ['Take them', '拿走'], k: 0}]); if (!g.k) break;
    }
    await outcome(run, ['gold', pot]);
  }
  /* somebody with your face sits up on the stairs and flicks you three cards out of the fan in their hand */
  async function echo(run) {
    const ev = STORY.EVENTS.echo, g = run.ghost, src = g && g.deck && g.deck.length ? g.deck : ['throw', 'hold', 'wave', 'cut', 'lean'].map(k => RULES.make(k)), l = RULES.shuffle(run.rs, src.slice()).filter((c, i, a) => a.findIndex(x => x.l === c.l && x.r === c.r) === i).slice(0, 3), say = ev.t.map(x => t(UI.hero === 'girl' ? [x[0], x[1].replace(/他/g, '她')] : x));
    /* you on this side, the one who stopped here on that side, and the cards coming down the stairs between you */
    const s = room({n: ev.n, art: 'ev_echo', kind: 'echo', t: say}); GAME.top(run, s); await UI.pics(s); UI.show(s, turn('echo', ev.n, '.page h1')); let out = false;
    /* once the last card is in the air there is nothing left in that hand */
    { const m = new Image(); m.src = UI.art('ev_echo2'); const w = wait(980 + 150 * (l.length - 1) + 60); Promise.all([m.decode(), w]).then(() => { if (s.isConnected) s.querySelector('.bg').style.backgroundImage = `url(${m.src})`; }).catch(() => {}); }
    const spots = UI.tall ? [[352, 372], [560, 352], [768, 372]] : [[446, 238], [664, 268], [882, 298]], fan = UI.tall ? {x: 520, y: 300} : {x: 905, y: 300};
    const c = await new Promise(done => {
      s.acts([{n: ['Leave them be', '不打扰了'], act: ['none'], plain: 1}]).then(() => { if (!out) { out = true; done(null); } });
      l.forEach((c, i) => { const [x, y] = spots[i], r = [-6, .5, 6][i], b = btn('cell flick', '', () => { if (out) return; out = true; SND.play('sew'); s.grab = b; FIG.stitch(); const q = UI.box(b), z = UI.box(s.querySelector('.chipbtn')); b.style.zIndex = 9; s.querySelectorAll('.flick').forEach(e => { if (e !== b) anim(e, [{transform: e.style.transform, opacity: 1}, {transform: `translateY(60px) ${e.style.transform} scale(.86)`, opacity: 0}], 240, IN); }); anim(b, [{transform: `rotate(${r}deg)`}, {transform: 'translateY(-34px) rotate(0deg) scale(1.08)', offset: .34, easing: IN}, {transform: `translate(${z.cx - q.cx}px,${z.cy - q.cy}px) scale(.12) rotate(14deg)`}], 640, 'ease-out').then(() => done(c)); }); b.append(UI.card(c)); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.transform = `rotate(${r}deg)`; s.append(b);
        const X = fan.x - x, Y = fan.y - y; anim(b, [{transform: `translate(${X}px,${Y}px) rotate(-30deg) scale(.16)`, opacity: 0}, {transform: `translate(${X * .8}px,${Y * .8 - 60}px) rotate(-130deg) scale(.36)`, opacity: 1, offset: .22}, {transform: `translate(0,0) rotate(${r - 366}deg) scale(1.04)`, offset: .86}, {transform: `rotate(${r - 360}deg)`}], 640, 'cubic-bezier(.3,.6,.3,1)', {delay: 980 + i * 150, fill: 'backwards'}); setTimeout(() => SND.play('throw'), 1000 + i * 150); });
    });
    if (c) { run.deck.push({l: c.l, r: c.r, lu: c.lu, ru: c.ru}); GAME.refresh(); await wait(260); }
  }
  /* a stall: a list of what there is down one side, and only the thing you are looking at is held up, large. Her thread runs to it */
  async function shop(run) {
    const sh = RUN.shop(run), s = el('scene shop', `<div class="bg" style="background-image:url(img/bg_shop3.webp)"></div><h1>${t('BUTTONS', '纽扣小贩')}</h1><svg class="seller" viewBox="-60 -24 120 48"><g><path class="e" d="M-46 -2L-30 -11L-8 1L-26 9z"/><path class="e" d="M46 -2L30 -11L8 1L26 9z"/><path class="p" d="M-31 -9L-25 0L-29 8L-34 0z"/><path class="p" d="M25 -9L31 0L27 8L22 0z"/></g></svg><p class="patter"></p><div class="wares"></div><div class="held"></div>`), W0 = s.querySelector('.wares'), H0 = s.querySelector('.held'); GAME.top(run, s); FIG.face('shop');
    /* there is somebody in the coat after all: two eyes that go where you look, and a word now and then */
    const eyes = s.querySelector('.seller g'), patter = s.querySelector('.patter'); let said = ''; const watch = (o, l) => { const q = UI.box(o.b), m = UI.box(s.querySelector('.seller')), a = Math.atan2(q.cy - m.cy, q.cx - m.cx); eyes.style.setProperty('--px', Math.cos(a) * 5 + 'px'); eyes.style.setProperty('--py', Math.max(0, Math.sin(a)) * 3 + 'px'); if (!l) l = o.sold ? null : run.gold < o.price ? ['"Come back richer."', '“钱不够啊。”'] : o.kind === 'bird' ? ['"It eats anything."', '“它什么都吃。”'] : o.kind === 'item' ? ['"Somebody left that here."', '“有人落在这儿的。”'] : ['"Heavy, for half a card."', '“这半张挺沉的。”']; if (!l || l[0] === said) return; said = l[0]; patter.textContent = t(l); anim(patter, [{transform: 'translateX(26px)', opacity: 0}, {transform: 'none', opacity: 1}], 200, OUT); };
    const all = [], prices = () => all.forEach(o => o.b.classList.toggle('poor', run.gold < o.price && !o.sold)); let on = null, open = false;
    const buy = async o => { if (s.busy || o.sold || s.classList.contains('gone')) return; if (run.gold < o.price) { SND.play('no'); FX.quake(o.b, 5); return; } if (o.ask && !await o.ask()) return; s.busy = true; let flown = null; run.gold -= o.price; o.sold = true; o.b.classList.add('sold'); { const g = el('gonetag', t('GONE', '没了')); o.b.append(g); o.b.classList.remove('on'); anim(g, [{transform: 'rotate(-13deg) scale(1.35)', opacity: 0}, {transform: 'rotate(-7deg)', opacity: 1}], 150, IN); } FIG.stitch(); prices(); const e = o.kind === 'bird' ? null : H0.lastElementChild;
      /* what was held up goes where it belongs, and the next thing on the list is held up instead */
      if (e) { e.style.pointerEvents = 'none'; const q = UI.box(e), z = UI.box(s.querySelector('.chipbtn')), into = o.kind === 'card' ? [z.cx, z.cy] : [330, 46]; e.classList.add('fly'); e.querySelector('.hang2').remove(); SND.play('sew'); const dx = into[0] - q.cx, dy = into[1] - q.cy, side = UI.tall ? (o.kind === 'card' ? UI.W - 56 - q.cx : -260) : o.kind === 'card' ? UI.W - 70 - q.cx : -470;
        /* it goes round the cage, not through it, and the next thing is on its way down before this one has landed */
        flown = anim(e, [{transform: 'none'}, {transform: 'translateY(18px) scale(1.04)', offset: .16}, {transform: `translate(${side * .55}px,30px) scale(.6) rotate(6deg)`, offset: .46}, {transform: `translate(${side}px,-40px) scale(.24) rotate(10deg)`, offset: .72}, {transform: `translate(${dx}px,${dy}px) scale(.07) rotate(14deg)`}], 600, 'linear').then(() => { e.remove(); SND.play('gold'); }); await wait(240); }
      o.give(); GAME.refresh(); const next = all.find(x => !x.sold && x.kind !== 'bird'); on = null; o.b.classList.remove('on'); if (next && s.isConnected && !s.classList.contains('gone')) look(next, true); await flown; GAME.refresh(); s.busy = false; };
    /* the old one swings off, the new one comes down on its thread */
    const look = (o, quiet) => { if (on === o || !open) return; const old = H0.querySelector('.show:not(.fly)'); if (on) on.b.classList.remove('on'); on = o; o.b.classList.add('on'); watch(o, quiet && old ? ['"Pleasure."', '“拿好。”'] : null); if (!quiet) SND.play('pick'); if (old) { old.style.pointerEvents = 'none'; anim(old, [{transform: 'none'}, {transform: 'translateX(-150px) skewY(9deg) scaleX(.04)'}], 120, IN).then(() => old.remove()); }
      const e = btn('show ' + o.kind, '', () => buy(o)); e.tabIndex = -1; e.append(el('hang2'), o.big()); H0.append(e); if (old) anim(e, [{transform: 'translateX(150px) skewY(-9deg) scaleX(.05)'}, {transform: 'translateX(-10px) skewY(1.6deg) scaleX(1.03)', offset: .62}, {transform: 'none'}], 230, OUT); else anim(e, [{transform: 'translateY(-240px) rotate(-9deg)', opacity: 0}, {transform: 'translateY(12px) rotate(2.4deg)', opacity: 1, offset: .6}, {transform: 'rotate(-.8deg)', offset: .82}, {transform: 'none'}], 380, OUT); };
    const ware = (kind, pic, n, price, big, give, ask) => { const o = {kind, price, big, give, ask, sold: false}, b = o.b = btn('ware ' + kind, `<i class="th">${pic}</i><b>${n}</b><em class="price">${price}</em>`, () => { if (on !== o) look(o); else buy(o); }); b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') look(o); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) look(o); }); all.push(o); (kind === 'bird' ? s : W0).append(b); return b; };
    sh.cards.forEach(x => ware('card', `<img src="${UI.art('card_' + x.id)}" alt="">`, W.name(RULES.make(x.id)), x.price, () => UI.card(RULES.make(x.id)), () => run.deck.push(RULES.make(x.id))).loot = {kind: 'card', id: x.id});
    const thing = (pic, n, d) => el('bigthing', `${pic}<b>${n}</b><span>${d}</span>`);
    sh.items.forEach(x => ware('item', itemHtml(x.id), name(x.id), x.price, () => thing(itemHtml(x.id), name(x.id), t(RUN.ITEMS[x.id].d)), () => RUN.gain(run, x.id)).loot = {kind: 'item', id: x.id});
    let drop = null; sh.smalls.forEach(x => ware('tiny', smallHtml(x.id), t(C.POCKET[x.id].n), x.price, () => thing(smallHtml(x.id), t(C.POCKET[x.id].n), t(C.POCKET[x.id].d)), () => { if (drop !== null) run.pocket.splice(drop, 1); drop = null; RUN.keepSmall(run, x.id); }, async () => { drop = null; if (run.pocket.length < RUN.SLOTS) return true; drop = await makeRoom(run, x.id); return drop !== null; }).loot = {kind: 'small', id: x.id});
    let gone = null; ware('bird', '<img src="img/r_leave.webp" alt="">', t('LEAVE A CARD', '留下一张牌'), sh.remove, () => thing('<div class="it"><img src="img/r_leave.webp" alt=""></div>', t('LEAVE A CARD', '留下一张牌'), t('The bird will eat it.', '那只鸟会吃掉它。')), () => { run.deck.splice(gone[0], 1); run.removed++; SND.play('tear'); }, async () => gone = await pickCard(run, t('Which one?', '留下哪一张？'), () => run.deck.length > 5));
    prices(); FIG.yarn(p => { if (!on || !open || !s.isConnected) return null; const h = H0.lastElementChild, q = UI.box(FIG.act && FIG.act.name === 'sew' && h && on.kind !== 'bird' ? h.lastElementChild : on.b); return [[p.x, p.y], [q.x + 16, q.cy]]; });
    await UI.pics(s); UI.show(s, turn('shop', ['BUTTONS', '纽扣小贩'], 'h1'));
    all.forEach((o, i) => anim(o.b, o.kind === 'bird' ? [{transform: 'translateY(-420px)'}, {transform: 'translateY(10px)', offset: .7}, {transform: 'none'}] : [{transform: 'translate(-190px,-70px) skewX(-14deg)', opacity: 0}, {opacity: 1, offset: .2}, {transform: 'none'}], 300, OUT, {delay: 400 + i * 28, fill: 'backwards'})); setTimeout(() => { open = true; if (!on) look(all[0], true); }, UI.REDUCED ? 60 : 690);
    /* take it and run. What is in the coat comes after you */
    return new Promise(done => { s.append(btn('back', t('LEAVE', '走了'), () => { FIG.yarn(null); done(); })); if (NET.on) return;
      const g = btn('grab', `<b>${t('GRAB IT', '抢了就跑')}</b><small>${t('It will come after you.', '它会追出来')}</small>`, async () => { if (s.busy || !on || on.sold || !on.b.loot) { SND.play('no'); return; } let k = null; if (on.b.loot.kind === 'small' && run.pocket.length >= RUN.SLOTS) { k = await makeRoom(run, on.b.loot.id); if (k === null) return; } s.busy = true; const o = on, e = H0.lastElementChild; o.sold = true; SND.play('throw'); FIG.yarn(null); eyes.parentElement.classList.add('mad'); patter.textContent = t(['"HEY!"', '“喂！！”']); FX.quake(s.querySelector('.bg'), 16);
        if (e && !UI.REDUCED) anim(e, [{transform: 'none'}, {transform: 'translate(-60px,26px) scale(1.08) rotate(-5deg)', offset: .3}, {transform: `translate(${-UI.W * .7}px,120px) scale(.5) rotate(-24deg)`}], 420, IN, {fill: 'forwards'}); await wait(620); done({kind: o.b.loot.kind, id: o.b.loot.id, drop: k}); }); s.append(g); });
  }

  /* ---------- the end of the layer ---------- */
  async function morning(run) {
    /* that morning opens out of the hound and takes the whole page; nobody stands in front of it */
    await UI.need(OF('st_morning')); FIG.yarn(null); FIG.clear(); let s = picture(OF('st_morning'), 'alone story'); UI.show(s, {how: 'grow', rect: {x: UI.W * .74 - 70, y: UI.H * .42, w: 140, h: 110}}); SND.music('end'); await wait(900); await lines(STORY.scene('morning', UI.hero)); await wait(300);
    let [id, rect] = await table(run); if (NET.on) id = await NET.vote('table', id, run.rs); const T = STORY.TABLE[STORY.at], k = STORY.at > 1 && !T.a.some(a => a[5] && a[0] === id) ? id + STORY.at : id; await UI.need('st_' + k); s = picture('st_' + k, 'alone story'); UI.show(s, {how: 'grow', rect}); await wait(1000); await lines(STORY.scene(id, UI.hero)); await wait(620); await UI.banner(`<small>${t(T.who)}</small>${UI.split(t(STORY.ENDINGS[k].n))}`, id === 'keep' ? 'red low' : 'low', 1500);
    await UI.need('st_top'); s = picture('st_top', 'alone story'); UI.show(s, {how: 'rip', slant: 1}); await wait(500); await lines(STORY.scene('last', UI.hero)); return k;
  }
  /* the room at the tip: they are sitting there already; then they lean over the table and look past you */
  async function summit(run) {
    FIG.yarn(null); FIG.clear(); await UI.need('st_name4'); let s = picture('st_name4', 'alone story'); UI.show(s, {how: 'rip', slant: 1}); SND.music('end'); await wait(900); await lines(STORY.scene(run.mates ? 'enter2' : 'enter', UI.hero)); await wait(200);
    await UI.need('st_look'); s = picture('st_look', 'alone story'); UI.show(s, {how: 'cut'}); await wait(520); await lines(STORY.scene('look', UI.hero)); await wait(200);
  }
  /* it is over; the table again, but this time it is you on it */
  async function last(run) {
    FIG.yarn(null); FIG.clear(); await UI.need('st_look'); let s = picture('st_look', 'alone story'); UI.show(s, {how: 'grow', rect: {x: UI.W * .74 - 70, y: UI.H * .42, w: 140, h: 110}}); SND.music('end'); await wait(900); await lines(STORY.scene('after', UI.hero)); await wait(300);
    let [id, rect] = await table(run); if (NET.on) id = await NET.vote('table', id, run.rs); await UI.need('st_' + id); s = picture('st_' + id, 'alone story'); UI.show(s, {how: 'grow', rect}); await wait(1000); await lines(STORY.scene(id, UI.hero)); await wait(620);
    await UI.banner(`<small>${t('The Other Half', '另一半')}</small>${UI.split(t(STORY.ENDINGS[id].n))}`, id === 'forget' ? 'red low' : id === 'cups' ? 'low base' : 'low', 2100); return id;
  }
  /* what to do with it: his table from straight above, three pictures on it, and your own two hands with the thread between them */
  const HANDS = {girl: {l: [0, 549, 496, 650], r: [768, 544, 1054, 644]}, boy: {l: [0, 510, 501, 602], r: [768, 519, 1065, 613]}};
  async function table(run) {
    const h = HANDS[UI.hero], opts = STORY.TABLE[STORY.at].a.filter(a => !a[5] || (a[5] === 'trio' ? STORY.QUEST.every(q => (run.done || []).includes(q)) : GAME.all(run).some(r => r.items.includes(a[5])))).map(a => [a[0], t(a[1]), t(a[2]), a[3], a[4] && RULES.make(a[4])]);
    const s = el('scene table', `<div class="bg"></div><div class="spread"></div><svg class="cord"><path class="d"/><path/></svg><img class="hl" src="img/hand_${UI.hero}_l.webp" alt=""><img class="hr" src="img/hand_${UI.hero}_r.webp" alt=""><h1>${t(STORY.TABLE[STORY.at].q || ['GIVE IT BACK?', '还给他吗'])}</h1>`), q = c => s.querySelector(c), bg = q('.bg'), sp = q('.spread'), L = q('.hl'), R = q('.hr'), cord = s.querySelectorAll('.cord path');
    const w = innerWidth / UI.scale, H = innerHeight / UI.scale, y0 = -UI.y / UI.scale, k = Math.max(w / 1536, H / 1024), X = (UI.W - 1536 * k) / 2, Y = y0 + H - 1024 * k, at = p => [X + p[2] * k, Y + p[3] * k]; bg.style.cssText = `background-image:url(img/bg_table.webp);left:${X}px;top:${Y}px;width:${1536 * k}px;height:${1024 * k}px`;
    [[L, h.l], [R, h.r]].forEach(([e, p]) => { e.style.left = X + p[0] * k + 'px'; e.style.top = Y + p[1] * k + 'px'; e.style.width = 768 * k + 'px'; });
    await Promise.all([bg, L, R].map((e, i) => { const m = i ? e : Object.assign(new Image(), {src: 'img/bg_table.webp'}); return m.decode().catch(() => {}); }));
    /* the hands come in, breathe, lift the thread towards the picture you look at, and pull it tight when you have chosen */
    const a = at(h.l), b = at(h.r); let t0 = performance.now() + 1e8; let near = 0, mid = 0, tight = 0, hot = null, took = 0, seen = 0; const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    const frame = now => {
      if (!s.isConnected) { if (!seen) requestAnimationFrame(frame); return; } seen = 1; requestAnimationFrame(frame); const e = (now - t0) / 1000, come = [1 - ease(e / .55), 1 - ease((e - .08) / .55)], goal = hot ? 1 : 0; near += (goal - near) * .14; if (hot) mid += (hot - mid) * .16; if (took) tight = Math.min(1, (now - took) / 150); const g = tight * tight, off = took ? ease((now - took - 330) / 420) : 0, br = Math.sin(e * 1.5) * 3;
      const P = [[L, a, -1, come[0]], [R, b, 1, come[1]]].map(([n, p, d, c]) => { const dx = d * (c * 260 + g * 74), dy = c * 620 + off * 560 + br * (d > 0 ? 1 : .8) - near * 8 + 40 + g * 20, r = d * (c * 10 + g * 3.2); n.style.transform = `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) rotate(${r.toFixed(3)}deg)`; const ox = d < 0 ? X : X + 1536 * k, oy = Y + 1024 * k, ra = r * Math.PI / 180, ux = p[0] - ox, uy = p[1] - oy; return [ox + ux * Math.cos(ra) - uy * Math.sin(ra) + dx, oy + ux * Math.sin(ra) + uy * Math.cos(ra) + dy]; });
      const mx = (P[0][0] + P[1][0]) / 2 + near * mid * (1 - g), my = (P[0][1] + P[1][1]) / 2, sag = (150 - near * 96) * (1 - g) + Math.sin(now / 520) * 5 * (1 - g) + (g ? Math.sin(now / 11) * 9 * Math.max(0, 1 - (now - took) / 420) : 0), d = `M${P[0].map(v => v.toFixed(1)).join(' ')}Q${mx.toFixed(1)} ${(my + sag).toFixed(1)} ${P[1].map(v => v.toFixed(1)).join(' ')}`; cord.forEach(c => c.setAttribute('d', d));
    };
    /* the hands are already coming up while the last picture falls away: the table is never empty */
    requestAnimationFrame(frame); UI.show(s, {how: 'drop'}); t0 = performance.now() + 150; await lines(STORY.scene('choose', UI.hero)); s.classList.add('asked'); anim(q('h1'), [{transform: 'translateY(260px)'}, {transform: 'translateY(-10px)', offset: .75}, {transform: 'none'}], 420, OUT); const n = opts.length, gap = UI.tall ? 330 : 390;
    return new Promise(done => opts.forEach(([id, A, B, pic, gift], i) => {
      const off = (i - (n - 1) / 2) * gap, x = UI.W / 2 + off, r = [-3.2, 1.6, 3.6][i] * (n < 3 && i ? 1.6 : 1), p = btn('print ' + id, `<div class="face" style="background-image:url(img/card_${pic}.webp)"></div><b>${A}</b><span>${B}</span>${gift ? `<i class="gift">${W.name(gift)}<em>${W.big(gift).w} ${W.big(gift).v}</em></i>` : ''}`, async () => {
        if (took) return; took = performance.now(); SND.play('sew'); [...sp.children].forEach((e, m) => { if (e !== p) anim(e, [{transform: `rotate(${e.r}deg)`}, {transform: `translate(${(m - i) * 260}px,-760px) rotate(${e.r + (m - i) * 24}deg)`}], 420, IN, {delay: 130}); }); setTimeout(() => FX.quake(p, 7), 130); anim(q('h1'), [{transform: 'none', opacity: 1}, {transform: 'translateY(150px)', opacity: 0}], 240, IN, {delay: 90}); await wait(470); const z = UI.box(p.querySelector('.face')); done([id, {x: z.x, y: z.y, w: z.w, h: z.h}]);
      }); p.r = r; p.style.left = x + 'px'; p.style.top = (UI.tall ? 70 : 18) + (i % 2 ? 10 : 0) + 'px'; p.style.transform = `rotate(${r}deg)`; const on = () => hot = off || .01, no = () => hot = null; p.addEventListener('pointerenter', on); p.addEventListener('focus', on); p.addEventListener('pointerleave', no); p.addEventListener('blur', no); sp.append(p);
      anim(p, [{transform: `translate(${-off * .6}px,-900px) rotate(${r - 26}deg)`}, {transform: `translate(0,0) rotate(${r + 2.4}deg)`, offset: .72}, {transform: `rotate(${r}deg)`}], 520, OUT, {delay: 60 + i * 120, fill: 'backwards'}); setTimeout(() => SND.play('draw'), 330 + i * 120);
    }));
  }
  root.STAGE = {handle, loot, together, torn, table, echo, lines, picture, room, spoils, visit, morning, summit, last, pickCard, itemHtml};
})(this);
