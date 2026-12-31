'use strict';
/* title, the loop of a climb, saving, and the bar that is always on screen */
(function (root) {
  const {el, btn, wait, anim, $, OUT, IN, BACK} = UI, t = W.t; let run = null, token = 0, topbar = null, leader = null;
  const store = {get(k, d) { try { const v = localStorage.getItem('half.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem('half.' + k) : localStorage.setItem('half.' + k, JSON.stringify(v)); } catch (e) {} }};
  const meta = Object.assign({runs: 0, ends: [], ghost: null, kept: 0, cards: []}, store.get('meta', {})); const saveMeta = () => store.set('meta', meta);
  const ITEM_ICON = {
    bun: '<path d="M6 38c0-16 10-26 24-26s24 10 24 26c0 8-4 12-10 12H16C10 50 6 46 6 38z"/><path class="h" d="M20 22l6 10M32 18l4 12M44 26l2 8"/>', apron: '<path d="M18 4h6c0 8 12 8 12 0h6v16l10 8v28H8V28l10-8z"/><path class="h" d="M20 34h20v12H20z"/>', whistle: '<path d="M4 18h34v10a16 16 0 1 1-26-2H4z"/><circle class="h" cx="26" cy="36" r="7"/><path d="M42 8l6-6 4 4-6 6zM46 18l10-2v6z"/>', thimble: '<path d="M16 54L20 14C21 4 39 4 40 14l4 40z"/><path class="h" d="M22 18h4v4h-4zM30 14h4v4h-4zM34 24h4v4h-4zM26 26h4v4h-4zM18 46h24v4H18z"/>',
    pepper: '<path d="M20 14h20l4 40H16z"/><path d="M22 4h16v8H22z"/><path class="h" d="M22 26h16l1 12H21z"/>', needle: '<path d="M6 54L36 22c8-8 2-14 8-20l12 6c-8 2-6 12-14 20L10 58z"/><path class="h" d="M46 8l5 2-4 5z"/>', thread: '<path d="M10 6h40v8H10zM10 46h40v8H10z"/><path class="r" d="M16 16h28v28H16z"/><path class="h" d="M16 22l28-4v4l-28 4zM16 32l28-4v4l-28 4z"/>', lantern: '<path d="M22 2h16v6H22zM18 10h24l8 20-8 20H18l-8-20z"/><path class="h" d="M30 18l8 14-8 10-8-10z"/><path d="M22 52h16v5H22z"/>',
    music: '<path d="M6 26h48v28H6z"/><path d="M6 22L48 4l4 8-30 12z"/><path class="h" d="M28 32v10a5 5 0 1 0 4 5V38l8 2v-6z"/>', jam: '<path d="M14 18h32l4 8v28H10V26z"/><path class="r" d="M14 4h32v10H14z"/><path class="h" d="M18 32h24v14H18z"/>', purse: '<path d="M8 24h44l4 30H4z"/><path d="M18 22C18 4 42 4 42 22h-6c0-10-12-10-12 0z"/><circle class="h" cx="38" cy="42" r="6"/>', crown: '<path d="M4 50L8 16l12 12L30 6l10 22 12-12 4 34z"/><path class="h" d="M12 42h36v5H12z"/>',
    mirror: '<path d="M30 2c14 0 20 10 20 20S44 42 34 43v15h-8V43C16 42 10 32 10 22S16 2 30 2z"/><path class="h" d="M30 8c10 0 14 7 14 14S40 36 30 36 16 29 16 22 20 8 30 8z"/><path d="M24 8l8 12-6 4 10 12-4-14 6-2z"/>', shoe: '<path class="r" d="M4 42c8 0 14-8 18-20l14 12c4 4 20 4 20 14v6H4z"/><path class="h" d="M26 24l12 10-3 4-12-10z"/>'
  };

  /* ---------- the top strip ---------- */
  const mine = () => all(leader)[NET.me];
  function top(r, screen) { run = NET.on && leader ? mine() : r; topbar = el('top'); screen.append(topbar); refresh(); }
  function refresh() {
    if (!topbar || !run) return; const inFight = topbar.parentElement && topbar.parentElement.classList.contains('battle'); topbar.innerHTML = '';
    const duo = run.map && (run.mates || GAME.lead && GAME.lead.mates); if (!inFight && duo) topbar.append(el('whose ' + run.hero, `<i style="background-image:url(img/${run.hero}_bust.webp)"></i>`));
    if (!inFight) topbar.append(el('life', `<svg viewBox="0 0 60 60"><path d="M30 54L6 28C-2 14 18 0 30 16 42 0 62 14 54 28z"/></svg><b>${Math.max(0, run.hp)}</b><small>/${run.max}</small>`));
    if (!inFight) topbar.append(el('coins', `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25"/><path class="h" d="M20 18h7v7h-7zM33 18h7v7h-7zM20 34h7v7h-7zM33 34h7v7h-7z"/></svg><b>${run.gold}</b>`));
    { const pk = el('pocket'); (inFight ? BATTLE.mine.pocket : run.pocket || []).forEach((id, k) => { const d = CONTENT.POCKET[id], b = btn('bit', `<img src="img/r_p_${id}.webp" alt=""><span><b>${t(d.n)}</b>${t(d.d)}</span>`, () => inFight ? BATTLE.use(k) : eat(k)); b.setAttribute('aria-label', t(d.n)); pk.append(b); }); if (pk.children.length) topbar.append(pk); }
    const it = el('items'); run.items.forEach(id => { const d = RUN.ITEMS[id], b = el('mini' + (d.bad ? ' bad' : ''), `<img src="img/r_${id}.webp" alt=""><span><b>${t(d.n)}</b>${t(d.d)}</span>`); b.tabIndex = 0; if (!inFight) { b.classList.add('can'); b.onclick = () => STAGE.handle(run, 'item', id); b.onkeydown = e => { if (e.key === 'Enter') b.onclick(); }; } it.append(b); }); topbar.append(it);
    const right = el('right'); if (NET.on) right.append(LOBBY.mouth()); right.append(btn('chipbtn', `<svg viewBox="0 0 60 60"><path d="M8 14l28-8 12 40-28 8z"/><path class="h" d="M28 8l3-1-6 12 6 6-6 9 5 7-3 10-3 1 3-10-5-7 6-9-6-6z"/></svg><b>${run.deck.length}</b>`, () => deck(run.deck, t('YOUR CARDS', '你的牌'))), btn('chipbtn menu', '<svg viewBox="0 0 60 60"><path d="M8 12h44v8H8zM8 27h30v8H8zM8 42h44v8H8z"/></svg>', menu)); topbar.append(right);
  }
  /* between fights a thing can be eaten or thrown away */
  const eat = k => STAGE.handle(run, 'small', run.pocket[k]);
  function deck(list, title) { if (!$('.sheet')) UI.rack(title, list); }
  /* the page she holds up: what you can do on it, and along the bottom how far the thread has come */
  function wayLine(r) { const N = RUN.ROWS, x = i => 20 + i * 460 / (N - 1), y = i => 40 + (i % 2 ? 9 : -9), p = [...Array(N).keys()]; return `<svg viewBox="0 0 500 80"><path class="t" d="M${p.map(i => x(i) + ' ' + y(i)).join('L')}"/><path class="d" d="M${p.filter(i => i <= Math.max(0, r)).map(i => x(i) + ' ' + y(i)).join('L')}"/>${p.map(i => `<circle class="${i < r ? 'd' : i === r ? 'n' : ''}" cx="${x(i)}" cy="${y(i)}" r="${i === r ? 13 : i === N - 1 ? 10 : 6}"/>`).join('')}</svg>`; }
  function menu() {
    if ($('.sheet')) return; const s = el('sheet pause', `<div class="slipb"><h2>${t('HOLD ON', '等一下')}</h2><div class="list"></div></div>`), box = s.querySelector('.slipb'), l = s.querySelector('.list'), close = () => anim(box, [{transform: 'none'}, {transform: 'translateX(900px)'}], 200, IN).then(() => { removeEventListener('keydown', key); s.remove(); });
    const row = (a, fn) => { const b = btn('mrow', a(), () => { fn(); b.innerHTML = a(); }); b.addEventListener('pointerenter', () => on(b)); b.addEventListener('focus', () => on(b)); l.append(b); return b; }, on = b => l.querySelectorAll('.mrow').forEach(x => x.classList.toggle('on', x === b));
    const first = row(() => t('Keep going', '接着来'), close); row(() => SND.on ? t('Sound on', '声音：开') : t('Sound off', '声音：关'), () => SND.toggle()); row(() => W.LANGS[(W.lang + 1) % 3], () => { W.set((W.lang + 1) % 3); removeEventListener('keydown', key); s.remove(); refresh(); relang(); }); row(() => t('Back to title', '回到标题'), () => { removeEventListener('keydown', key); s.remove(); token++; BATTLE.stop(); title(); }); on(first);
    const key = e => { const L = [...l.children], i = L.findIndex(x => x.classList.contains('on')); if (!s.isConnected) { removeEventListener('keydown', key); return; } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const b = L[(i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length]; on(b); b.focus({preventScroll: true}); } else if (e.key === 'Escape') close(); }; addEventListener('keydown', key);
    if (run) { const r = (run.pos ? run.pos.r : -1) + ($('.map') ? 1 : 0), d = STORY.DAYS[Math.max(0, r)]; box.append(el('way', `<div></div>${wayLine(r)}<p>${t(d.t)}</p>`)); const f = box.querySelector('.way div'); if (d.n) f.innerHTML = `<b class="roll">${t(d.n)}</b>`; else f.innerHTML = W.lang ? `<b>${d.d}</b><span>${W.lang === 2 ? '日目' : '天'}</span>` : `<span>DAY</span><b>${d.d}</b>`; if (W.lang === 1 && !d.n) f.prepend(el('', '第', 'span')); }
    $('#over').append(s); s.addEventListener('click', e => { if (e.target === s) close(); }); anim(box, [{transform: 'translateX(900px)'}, {transform: 'none'}], 280); [...l.children].forEach((b, i) => anim(b, [{transform: 'translateX(260px)', opacity: 0}, {transform: 'none', opacity: 1}], 240, OUT, {delay: 90 + i * 40, fill: 'backwards'}));
  }
  /* text already on screen is rebuilt when the next screen opens; the map can be redrawn at once */
  function relang() { if (!NET.on && UI.screen().classList.contains('map') && run) { token++; loop(token, true); } }

  /* ---------- saving: after every step, on the map ---------- */
  const pack = r => Object.assign({}, r, {mates: (r.mates || []).map(m => Object.assign({}, m, {map: null}))}), save = () => { const run = leader; if (run && NET.on) store.set('net', {code: NET.code, seats: NET.seats, run: pack(run)}); else if (run) store.set('run', run.mates ? Object.assign({}, run, {mates: run.mates.map(m => Object.assign({}, m, {map: null}))}) : run); };
  /* two of them on one climb: the first one carries the map, the other one walks along with a deck, things and money of their own */
  const all = r => [r || run, ...((r || run).mates || [])], link = r => { if (r.mates && r.mates.length) all(r).forEach(m => { m.duo = 1; }); (r.mates || []).forEach(m => { m.map = r.map; m.pos = r.pos; }); return r; };
  /* one after the other: whoever's turn it is stands in the picture, and the strip along the top is theirs */
  /* over the wire everybody only does their own part, and then tells the others how they came out of it */
  async function apart(k, fn) {
    const L = all(leader), me = L[NET.me]; run = me; UI.hero = me.hero; await fn(me, NET.me); if (k !== token) return;
    const a = await NET.gather('room', {run: Object.assign({}, me, {map: null, mates: null}), gifts: NET.gifts.splice(0)}); if (k !== token) return;
    a.forEach((v, i) => { if (v && i !== NET.me) { const o = Object.assign({}, v.run); delete o.map; delete o.mates; delete o.pos; Object.assign(L[i], o); } });
    a.forEach((v, i) => { if (v) v.gifts.forEach(g => { const to = L[g.to]; if (g.hp) { const n = RUN.heal(to, g.hp); if (g.to === NET.me && n) UI.say(t(`${i + 1} poured you a cup. +${n}`, `${i + 1} 号给你倒了杯茶，+${n}`), 2200); } if (g.card) { to.deck.push(g.card); if (g.to === NET.me) UI.say(t(`${i + 1} gave you a copy of`, `${i + 1} 号给你印了一张`) + t(' ', '') + W.name(g.card), 2200); } }); });
    run = leader; refresh();
  }
  async function each(k, fn) { if (NET.on) return apart(k, fn); const lead = leader = run, L = all(); for (let i = 0; i < L.length; i++) { if (k !== token) return; run = L[i]; if (UI.hero !== run.hero) { UI.hero = run.hero; if (i || L.length > 1) FIG.clear(); } await fn(run, i); } if (k !== token) return; run = lead; if (UI.hero !== lead.hero) { UI.hero = lead.hero; FIG.clear(); } }

  /* ---------- title ---------- */
  /* the cover: her picture on two sheets. The name runs across the tear */
  function seamLine(tall) { const w = innerWidth / UI.scale, h = innerHeight / UI.scale, iw = tall ? 1254 : 1536, ih = tall ? 1254 : 1024, k = Math.max(w / iw, h / ih), x0 = (UI.W - iw * k) / 2, y0 = -UI.y / UI.scale + (h - ih * k) * (tall ? .5 : .3), S = tall ? [[0, .448], [.12, .444], [.3, .44], [.5, .47], [1.02, .47]] : [[0, .4518], [.047, .4505], [.094, .4505], [.141, .4479], [.188, .4473], [.234, .4466], [.281, .4408], [.45, .47], [1.02, .455]], out = [];
    for (let q = 0; q <= 44; q++) { const f = q / 44 * 1.02; let a = S[0], b = S[S.length - 1]; for (let i = 1; i < S.length; i++) if (f <= S[i][0]) { a = S[i - 1]; b = S[i]; break; } const m = (f - a[0]) / Math.max(.001, b[0] - a[0]); out.push([Math.round((x0 + (a[1] + (b[1] - a[1]) * m) * iw * k + ((q * 7919) % 13 - 6) * (f > .28 ? 1.6 : .5)) * 10) / 10, Math.round((y0 + f * ih * k) * 10) / 10]); } return out; }
  /* where the open palm is on the page, for the way out of the cover */
  const palmAt = tall => { const w = innerWidth / UI.scale, h = innerHeight / UI.scale, iw = tall ? 1254 : 1536, ih = tall ? 1254 : 1024, k = Math.max(w / iw, h / ih); const X = (UI.W - iw * k) / 2, Y = -UI.y / UI.scale + (h - ih * k) * (tall ? .5 : .3), u = k * (tall ? 428 : 390) / 1254; return {m: tall ? [1.0289 * u, -.0584 * u, -.0012 * u, 1.0417 * u, X + 280.1 * k, Y + 578.08 * k] : [u, 0, 0, u, X + 376 * k, Y + 356 * k]}; };
  let touched = false;
  async function title() {
    const mine0 = ++token; if (NET.on) NET.leave(); run = leader = null; topbar = null; FX.clear(); FIG.clear(); document.querySelectorAll('#over>*').forEach(x => x.remove()); UI.hero = meta.hero || 'girl'; const saved = store.get('run', null), again = meta.runs > 0, tall = UI.tall, line = seamLine(tall), W0 = UI.W, H0 = UI.H;
    const L = UI.poly([[-900, -900], [line[0][0], -900], ...line, [line[44][0], H0 + 900], [-900, H0 + 900]], 'px'), R = UI.poly([[W0 + 900, -900], [line[0][0], -900], ...line, [line[44][0], H0 + 900], [W0 + 900, H0 + 900]], 'px'), at = f => line.reduce((a, q) => Math.abs(q[1] - f * .6) < Math.abs(a[1] - f * .6) ? q : a)[0], /* the tear goes through the last sign; on a narrow page all three get smaller until the first one is on it */ F = tall ? Math.min(190, Math.floor((at(150) - 40) / 2.5)) : 246, sx = at(F), word = W.lang ? `<b style="font-size:${F}px;left:${sx - F * 2.5}px">${W.lang === 2 ? '片割れ' : '另一半'}</b>` : tall ? '<span>THE OTHER</span><span>HALF</span>' : '<span>THE OTHER HALF</span>';
    const s = el('title' + (tall ? ' tall' : '') + (W.lang ? ' zh' : ''), `<div class="bg"></div><div class="logo a" style="clip-path:${L}">${word}</div><div class="logo b" style="clip-path:${R}">${word}</div>${W.lang ? `<em class="sub" style="left:${sx - F * 2.46}px;top:${F * 1.12 + 14}px">THE OTHER HALF</em>` : ''}<nav></nav><div class="langs">${W.LANGS.map((n, i) => `<button class="lang${i === W.lang ? ' on' : ''}" type="button" lang="${['en', 'zh-CN', 'ja'][i]}">${n}</button>`).join('')}</div>`), nav = s.querySelector('nav');
    const add = (a, sub, fn, big) => nav.append(btn('go' + (big ? ' big' : ''), `<span>${a}</span>${sub ? `<small>${sub}</small>` : ''}<svg viewBox="0 0 200 8" preserveAspectRatio="none"><path d="M0 4H200"/></svg>`, fn));
    const leave = () => pickHero(palmAt(tall)); let first = true; if (saved && saved.v === 1) { add(t('GO ON', '接着爬'), saved.pos ? (STORY.at = saved.layer || 1, t(STORY.call(saved.pos.r))) + (saved.mates ? t(' (two of you)', '（两个人）') : '') : '', () => { run = link(saved); UI.hero = run.hero; loop(++token, {how: 'reach', at: palmAt(tall)}); }, true); first = false; }
    add(again ? t('CLIMB AGAIN', '再爬一次') : t('CLIMB', '往上爬'), '', leave, first); add(t('CLIMB TOGETHER', '一起爬'), '', () => LOBBY.open({here: () => { UI.hero = 'girl'; begin(++token, {how: 'reach', at: palmAt(tall)}, 'boy'); }})); add(`<i class="stepn">${stepName()}</i>`, '', e => { const b = e.currentTarget; steps(() => { b.querySelector('.stepn').textContent = stepName(); }); }); add(t('TRY IT OUT', '练一把'), '', practice); add(t('WHAT I KEPT', '留下的东西'), `${meta.ends.length}/${Object.keys(STORY.ENDINGS).length}`, keepsakes); add(SND.on ? t('SOUND ON', '声音开') : t('SOUND OFF', '声音关'), '', e => { SND.toggle(); e.currentTarget.querySelector('span').textContent = SND.on ? t('SOUND ON', '声音开') : t('SOUND OFF', '声音关'); });
    s.querySelectorAll('.lang').forEach((b, i) => b.onclick = () => { if (i !== W.lang) { W.set(i); title(); } }); 
    /* a page may only make a sound once it has been touched: the first touch brings the song and the list in together */
    if (!/[?&]quiet/.test(location.search) && !touched) { s.classList.add('still'); const p = el('tapin', t('Touch to begin', '点一下')); s.append(p); const go = () => { ['pointerdown', 'keydown'].forEach(n => removeEventListener(n, go, true)); if (!s.isConnected) return; touched = true; p.remove(); s.classList.remove('still'); SND.play('draw'); [...nav.children].forEach((b, i) => anim(b, [{transform: 'translateX(-420px)'}, {transform: 'none'}], 340, OUT, {delay: i * 55, fill: 'backwards'})); }; ['pointerdown', 'keydown'].forEach(n => addEventListener(n, go, true)); }
    await UI.hold(Promise.race([Promise.all([UI.have([tall ? 'n_title_tall' : 'n_title'], 30000), UI.type([['900 40px HalfSerif', 'A另片'], ['900 40px HalfSans', 'A中片'], ['40px HalfNum', '0'], ['600 20px HalfText', 'A一片']])]), wait(30000)])); if (token !== mine0) return; UI.opened(); SND.music('town'); { const w = innerWidth / UI.scale, h = innerHeight / UI.scale, iw = tall ? 1254 : 1536, ih = tall ? 1254 : 1024, k = Math.max(w / iw, h / ih); COVERS.hang(s, tall, k, (UI.W - iw * k) / 2, -UI.y / UI.scale + (h - ih * k) * (tall ? .5 : .3), line); }
    await UI.show(s, UI.screen() && UI.screen().classList.contains('title') ? {how: 'cut'} : UI.screen() && UI.screen().classList.contains('alone') ? {how: 'rip', slant: -1, ms: 820} : {how: 'drop'}); UI.have([...UI.PAPER, 'n_bg_paper', 'n_bg_hall', ...UI.SIGNS, 'hand', 'palm', 'girl_bust', 'boy_bust'], 40000).then(() => { UI.go(); return ['idle', 'walk', 'wait'].forEach(n => ['girl', 'boy'].forEach(h => ACTOR.warm(h, [n]))); });
    if (store.get('call', 0) && !store.get('called', 0)) { store.set('called', 1); await wait(1600); if (s.isConnected) { SND.play('bell'); UI.say(t('Wait.', '等一下。')); } }
  }
  /* how hard: eleven rungs, each with one more rule than the one below it. All of them are open */
  const stepName = n => `${t('DIFFICULTY', '难度')} ${(n === undefined ? meta.step : n) || 0}`;
  function steps(then) {
    if ($('.sheet.climbhow')) return; const s = el('sheet climbhow', `<h2>${t('DIFFICULTY', '难度')}</h2><b class="now"></b><div class="rails"></div>`), R = s.querySelector('.rails'), now = s.querySelector('.now'), top = CONTENT.STEPS.length - 1, B = [];
    const paint = () => { const k = meta.step || 0; now.textContent = k; B.forEach((b, i) => { b.classList.toggle('lit', i <= k); b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', i === k); }); };
    for (let i = 0; i <= top; i++) { const b = btn('stave', `<i>${i}</i><span>${i ? t(CONTENT.STEPS[i]) : t('They go easy on you.', '敌人手软，放开打')}</span>`, () => { meta.step = i; saveMeta(); SND.play('pick'); paint(); anim(b, [{transform: 'translateX(16px)'}, {transform: 'none'}], 180, OUT); }); B.push(b); }
    [...B].reverse().forEach(b => R.append(b)); paint(); const shut = () => { removeEventListener('keydown', esc, true); if (!s.isConnected) return; SND.play('tick'); then && then(); anim(s, [{transform: 'none'}, {transform: 'translateY(-1100px)'}], 200, IN).then(() => s.remove()); };
    const esc = e => { if (!s.isConnected) removeEventListener('keydown', esc, true); else if (e.key === 'Escape') { e.stopPropagation(); shut(); } }; addEventListener('keydown', esc, true); s.append(btn('back', t('DONE', '就这样'), shut)); $('#over').append(s); SND.play('draw');
    anim(s, [{transform: 'translateY(-1100px)'}, {transform: 'none'}], 260, OUT); if (!UI.REDUCED) B.forEach((b, i) => anim(b, [{transform: 'translateX(900px)'}, {transform: 'none'}], 300, OUT, {delay: 120 + i * 26, fill: 'backwards'}));
  }
  /* one fight to learn it with, and back to the title. Nothing you have climbed is touched */
  async function practice() { const k = ++token; UI.hero = 'girl'; const r = RUN.start(7, 'girl'); r.flags.lesson = 1; leader = run = r; STORY.at = 1; await BATTLE.start(r, 'fight'); if (k === token) title(); }
  /* three floors and the tip, going up to the right; three things on each */
  function keepsakes() {
    const s = el('scene keeps', `<div class="bg"></div><h1>${t('WHAT I KEPT', '留下的东西')}</h1><div class="floors">${[1, 2, 3, 4].map(n => `<div class="floor"><h2>${t(STORY.TABLE[n].who)}</h2></div>`).join('')}</div>`), F = s.querySelectorAll('.floor');
    Object.keys(STORY.ENDINGS).forEach((k, i) => { const e = STORY.ENDINGS[k], has = meta.ends.includes(k), b = el('end' + (has ? ' has' : ''), `<div class="pic" style="${has ? `background-image:url(${UI.art('st_' + k)})${k.endsWith('3') || i > 8 ? ';background-position-y:6%' : ''}` : ''}">${has ? '' : `<i>?</i><span>${t(e.hint)}</span>`}</div>${has ? `<b>${t(e.n)}</b>` : ''}`), f = i / 3 | 0; F[f].append(b); if (!UI.REDUCED) b.animate([{transform: `translate(${90 - f * 30}px,${520 + (i % 3) * 60}px) rotate(${7 - f * 3}deg)`}, {transform: 'translateY(-12px) rotate(-.6deg)', offset: .7}, {transform: 'none'}], {duration: 460, delay: 150 + f * 90 + (i % 3) * 45, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'backwards'}); });
    s.append(btn('back', t('GO BACK', '返回'), () => title())); UI.show(s);
  }

  /* two halves of one page, somebody standing in each. The half you look at gets wider; the one you do not take slides away */
  function pickHero(at) {
    const w = UI.W, h = UI.H, s = el('heroes', ''), J = UI.rag(0, -20, 0, h + 20, 12, 24, 57), X = {girl: UI.tall ? .27 : .315, boy: UI.tall ? .73 : .655}, S0 = UI.tall ? h * .72 / 640 : 1.24, side = {}; let picked = false, wide = null;
    const cut = (k, f) => { const x = w * f; return UI.poly(k === 'girl' ? [[-900, -900], [x, -900], ...J.map(p => [x + p[0], p[1]]), [x, h + 900], [-900, h + 900]] : [[w + 900, -900], [x + 6, -900], ...J.map(p => [x + p[0] + 6, p[1]]), [x + 6, h + 900], [w + 900, h + 900]], 'px'); };
    ['girl', 'boy'].forEach(k => {
      const H = CONTENT.HEROES[k], b = btn('half ' + k, `<div class="bg"></div><div class="tint"></div><b class="huge">${k === 'girl' ? t('SHE', '她') : t('HE', '他')}</b><div class="fig"></div><div class="info"><div class="hp"><b>${H.hp}</b><span>${t('HP', '血')}</span></div><p>${t(H.perk).split(/，|, /).join('<br>')}</p></div>`, () => take(k)); const a = ACTOR.make(k, ACTOR.TALL * S0), f = b.querySelector('.fig'); f.style.left = w * X[k] + 'px'; f.style.top = h - 4 + 'px'; f.append(a.el); a.play('idle', {loop: true, fps: 30, cut: true}); b.style.clipPath = cut(k, .5); b.addEventListener('pointerenter', () => look(k)); b.addEventListener('focus', () => look(k)); b.setAttribute('aria-label', k); s.append(b); side[k] = {b, a};
    });
    const seam = el('mid', `<svg viewBox="0 0 80 ${h}"><path d="M${J.map(p => (40 + p[0]).toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}"/></svg>`); s.append(seam); const set = f => { ['girl', 'boy'].forEach(k => side[k].b.style.clipPath = cut(k, f)); seam.style.transform = `translateX(${w * f - 40}px)`; }; set(.5);
    function look(k) { if (picked || wide === k) return; wide = k; set(k === 'girl' ? .6 : .4); s.classList.toggle('g', k === 'girl'); s.classList.toggle('b', k === 'boy'); }
    async function take(k) {
      if (picked) return; picked = true; const o = k === 'girl' ? 'boy' : 'girl', a = side[k].a; SND.play('tear'); s.classList.add('taken', k); UI.hero = meta.hero = k; saveMeta(); 
      FIG.adopt(a, {x: w * X[k], y: h - 4, s: S0}); await wait(170); const far = k === 'boy'; setTimeout(() => FIG.go('talk', far ? 600 : 700), far ? 190 : 0); begin(++token, {how: 'part', first: far ? -1 : 1, halves: [side.girl.b, side.boy.b, seam]});
    }
    { const b = btn('howhard', `<span>${stepName()}</span>`, e => { e.stopPropagation(); if (!picked) steps(() => { b.firstChild.textContent = stepName(); }); }); s.append(b); }
    s.leave = () => { ['girl', 'boy'].forEach(k => { if (FIG.act !== side[k].a) side[k].a.stop(); }); }; UI.show(s, at ? {how: 'reach', at} : {});
  }

  /* ---------- a climb ---------- */
  /* the room is full and the one who keeps it says go: the same tower grows on every screen */
  function party(p) {
    const k = ++token; BATTLE.stop(); document.querySelectorAll('#over>*').forEach(x => x.remove()); FX.clear(); FIG.clear();
    if (p.run) { run = leader = p.run; link(run); UI.hero = all(run)[NET.me].hero; save(); return loop(k, {how: 'cut'}); }
    const L = p.who.map((w, i) => { const r = RUN.start(p.seed + i * 7919, w.hero, w.ghost, p.step); ['door', 'names', 'not'].forEach((c, q) => { if (w.kept && w.kept[q]) r.deck.push(RULES.make(c)); }); return r; }); run = leader = L[0]; run.mates = L.slice(1); link(run); UI.hero = L[NET.me].hero; return begin(k, null, true, true);
  }
  async function begin(k, how, mate, ready) {
    if (ready) { STORY.at = 1; meta.runs++; saveMeta(); } else {
    const seed = (Math.random() * 2 ** 31) | 0; run = RUN.start(seed, UI.hero, meta.ghost, meta.step); if (mate) { run.mates = [RUN.start(seed + 7919, mate, meta.ghost, meta.step)]; link(run); } leader = run; STORY.at = 1; all().forEach(r => { if (meta.kept) r.deck.push(RULES.make('door')); if (meta.kept2) r.deck.push(RULES.make('names')); if (meta.kept3) r.deck.push(RULES.make('not')); }); meta.runs++; saveMeta(); }
    let s = STAGE.picture('st_town', 'story town'); if (!FIG.has()) FIG.face('talk'); FIG.yarn(null); UI.show(s, how); if (how && !UI.REDUCED) anim(s.querySelector('.bg'), [{transform: 'none', transformOrigin: '30% 100%'}, {transform: 'scale(1.14)', transformOrigin: '30% 100%'}], 760, 'cubic-bezier(.45,0,.12,1)', {fill: 'both'}); await wait(620); await STAGE.lines(STORY.scene('prologue', UI.hero).concat(mate ? STORY.DUO : [])); if (k !== token) return;
    s = STAGE.picture('st_name', 'story'); FIG.stand('wait', 'back'); UI.show(s, {how: 'pull', ms: 760}); await wait(420); await STAGE.lines(meta.runs > 1 ? STORY.scene('enter', UI.hero).concat({who: 'me', t: meta.knows ? ['There is a second name next to it. It is yours.', '旁边还有一个名字。……是你的。'] : ['There is a second name next to it. I cannot read it.', '旁边还有一个名字。看不清。']}) : STORY.scene('enter', UI.hero)); if (k !== token) return; run = leader; save(); loop(k);
  }
  /* every other room with a question in it is a question for both, as long as there are some they have not seen */
  function duoRoom(n) { if (!leader.mates || !/^(event|choice|empty)$/.test(n.type)) return null; if (n.duo === undefined) { const left = Object.keys(DUOROOM).filter(x => !leader.seen.includes(x)); n.duo = left.length && RULES.rand(leader.rs) < .55 ? RULES.pick(leader.rs, left) : ''; if (n.duo) leader.seen.push(n.duo); } return n.duo; }
  const as = r => { run = r; if (UI.hero !== r.hero) UI.hero = r.hero; refresh(); };
  async function loop(k, how) {
    leader = run;     link(run); STORY.at = run.layer || 1; if (run.layer === 4) return summit(k);
    while (k === token) {
      let n = run.pending ? RUN.at(run.map, run.pos.r, run.pos.c) : null; if (!n) { if (NET.on) NET.back({run: pack(leader)}); { const l = STORY.ALONG[UI.hero][(run.flags.told || 1) - 1]; if ((run.layer || 1) === 1 && run.flags.tell && l) { run.flags.tell = 0; run.flags.told = (run.flags.told || 1) + 1; const at = token; setTimeout(() => { if (at === token && $('.map')) { UI.say(t(l), 4200); SND.say('me', l); } }, 900); } } n = await MAP.open(run, how); how = null; if (k !== token) return; run = leader; run.pending = true; link(run); save(); }
      if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') {
        const st = [].concat(await BATTLE.start(run, n.type, all())); if (k !== token) return; run = leader; if (st[0].over === 'lose') return over(k, st);
        const sp = all().map((r, i) => RUN.spoils(r, st[i], n.type)); if (n.type === 'boss') { if (!RUN.more(run)) return ending(k); await rise(k, sp); if (k !== token) return; continue; } run.pending = false; run.flags.tell = 1; save(); await each(k, (r, i) => STAGE.spoils(r, sp[i]));
      } else if (n.type === 'memory') await STAGE.visit(run, n.type); else if (duoRoom(n)) { if (NET.on) await each(k, () => STAGE.together(all(leader), n.duo, as)); else await STAGE.together(all(), n.duo, as); } else { let loot = null, who = 0; await each(k, async (r, i) => { const x = await STAGE.visit(r, n.type); if (x && x.kind && !loot) { loot = x; who = i || 0; } }); if (k !== token) return; if (loot) { run = leader; all().forEach(r => { r.robbed = 1; }); const st = [].concat(await BATTLE.start(run, 'elite', all())); if (k !== token) return; run = leader; if (st[0].over === 'lose') { all().forEach(r => { r.robbed = null; }); return over(k, st); }
        all().forEach((r, i) => { RUN.away(r, st[i], i === who ? loot : null); if (i === who && loot.kind === 'small') { if (r.pocket.length >= RUN.SLOTS) r.pocket.splice(Math.min(loot.drop || 0, r.pocket.length - 1), 1); RUN.keepSmall(r, loot.id); } }); run.pending = false; save(); await STAGE.loot(all()[who], loot); } }
      if (k !== token) return; run = leader; run.pending = false; save();
    }
  }
  const remember = () => { const run = NET.on ? mine() : leader; meta.ghost = {deck: run.deck.map(c => ({l: c.l, r: c.r, lu: c.lu, ru: c.ru})).filter(c => c.l !== 'empty' && c.r !== 'chair'), row: run.pos.r}; saveMeta(); };
  /* you fall where you stood: the street goes dark, a page comes down beside you */
  /* lost: the day is a leaf of the calendar on the wall, and it gets crossed off with the same red thread */
  async function over(k) {
    remember(); store.set(NET.on ? 'net' : 'run', null); if (NET.on) run = mine(); const d = STORY.DAYS[run.pos.r], L = STORY.scene('dead', UI.hero)[0], num = [[run.fights, 'WON', '场打赢'], [run.deck.length, 'CARDS', '张牌'], [run.gold, 'TO SPEND', '颗纽扣']],
      s = el('scene fall', `<div class="bg"></div><div class="dim"></div><h1>${t('NOT YET', '还没到')}</h1><div class="leafp"><div class="pp"></div><i class="hole a"></i><i class="hole b"></i><div class="stone">${d.n ? `<b class="roll">${t(d.n)}</b>` : `<span>${W.lang === 2 ? '' : t('DAY', '第')}</span><b>${d.d}</b><span>${W.lang === 2 ? '日目' : t('', '天')}</span>`}<svg class="cross" viewBox="0 0 520 220" preserveAspectRatio="none"><path d="M18 176C150 150 330 70 506 26"/><path d="M34 34C180 70 340 150 492 190"/></svg></div>${wayLine(run.pos.r)}<div class="body">${[t(d.t), t(L.t ? [L.t[0], L.t[1]] : [L[1], L[2]])].map(x => `<p>${UI.clauses(x)}</p>`).join('')}</div><div class="tags">${num.map(q => `<span><b>${q[0]}</b><small>${t(q[1], q[2])}</small></span>`).join('')}</div><div class="acts"></div></div>`), leaf = s.querySelector('.leafp'), acts = s.querySelector('.acts');
    s.querySelector('.bg').style.backgroundImage = BATTLE.place; FIG.yarn(null); if (FIG.has()) FIG.go('kneel', 700); FX.clear(); UI.show(s, {how: 'cut'}); SND.music('climb');
    anim(leaf, [{transform: 'translateY(-1100px) rotate(9deg)'}, {transform: 'translateY(16px) rotate(1deg)', offset: .62}, {transform: 'translateY(-5px) rotate(3.4deg)', offset: .82}, {transform: 'rotate(2.4deg)'}], 620, OUT, {delay: 260, fill: 'backwards'}); anim(s.querySelector('h1'), [{transform: 'translateX(-900px)'}, {transform: 'none'}], 420, OUT, {delay: 420, fill: 'backwards'});
    s.querySelectorAll('.cross path').forEach((p, i) => { const n = p.getTotalLength(); p.style.strokeDasharray = n; anim(p, [{strokeDashoffset: n}, {strokeDashoffset: 0}], 200, OUT, {delay: 960 + i * 190, fill: 'backwards'}); setTimeout(() => s.isConnected && SND.play('sew'), 960 + i * 190); });
    s.querySelectorAll('.tags span').forEach((e, i) => anim(e, [{transform: 'translateY(60px) rotate(14deg)', opacity: 0}, {transform: `rotate(${[-3, 2, -1][i]}deg)`, opacity: 1}], 260, OUT, {delay: 1180 + i * 70, fill: 'backwards'}));
    const go = await new Promise(ok => [['again', t('Again', '再来')], ['title', t('Title', '回标题')]].forEach(([id, n], i) => { const b = btn('act' + (i ? '' : ' on'), `<b>${n}</b>`, () => { SND.play('sew'); ok(id); }), on = () => acts.querySelectorAll('.act').forEach(x => x.classList.toggle('on', x === b)); b.addEventListener('pointerenter', on); b.addEventListener('focus', on); acts.append(b); anim(b, [{transform: 'translateX(700px)'}, {transform: 'none'}], 320, OUT, {delay: 1300 + i * 80, fill: 'backwards'}); }));
    if (k !== token) return; if (go === 'again' && !NET.on) { FIG.clear(); pickHero(); } else title(); }
  /* the boss is down and the tower goes on: his story first, then what he left, then the next map */
  async function rise(k, sp) {
    const e = await STAGE.morning(leader); if (k !== token) return; run = leader; if (!meta.ends.includes(e)) meta.ends.push(e); if (/^keep/.test(e)) all().forEach(r => r.deck.push(RULES.make(STORY.KEPT[e]))); (run.done = run.done || []).push(e); saveMeta();
    await each(k, (r, i) => STAGE.spoils(r, sp[i])); if (k !== token) return; all().forEach(r => RUN.rise(r)); link(run); run.told = undefined; run.pending = false; STORY.at = run.layer; save(); refresh && refresh();
    const s = STAGE.picture('st_name' + run.layer, 'story'); FIG.stand('wait', 'back'); UI.show(s, {how: 'pull', ms: 760}); await wait(420); { const f = STORY.FLOOR[UI.hero][run.layer]; await STAGE.lines((f ? [{who: 'me', t: f}] : []).concat(STORY.scene('enter', UI.hero))); }
  }
  async function ending(k) { remember(); const e = await STAGE.morning(leader); if (k !== token) return; run = leader; if (!meta.ends.includes(e)) meta.ends.push(e); if (e === 'keep') meta.kept = 1; if (e === 'give') meta.kept = 0; if (e === 'keep2') meta.kept2 = 1; if (e === 'give2') meta.kept2 = 0; if (e === 'keep3') meta.kept3 = 1; if (e === 'give3') meta.kept3 = 0; if (/^keep/.test(e)) all().forEach(r => r.deck.push(RULES.make(STORY.KEPT[e]))); (run.done = run.done || []).push(e); saveMeta(); all().forEach(r => RUN.summit(r)); link(run); run.told = undefined; STORY.at = 4; save(); refresh && refresh(); return summit(k); }
  /* the tip of the tower: the one who was here before, one fight, and what to do about you */
  async function summit(k) {
    leader = run;     if (!run.sat) { await STAGE.summit(leader); if (k !== token) return; run = leader; run.sat = 1; save(); }
    const st = [].concat(await BATTLE.start(run, 'boss', all())); if (k !== token) return; run = leader; if (st[0].over === 'lose') return over(k, st);
    all().forEach((r, i) => r.hp = Math.max(1, st[i].hp)); const e = await STAGE.last(leader); if (k !== token) return; run = leader; if (!meta.ends.includes(e)) meta.ends.push(e); meta.knows = e === 'forget' ? 0 : 1; saveMeta(); store.set(NET.on ? 'net' : 'run', null); store.set('call', 1); title();
  }

  root.GAME = {steps, stepName, as, pulse(id) { if (!topbar || !run) return; const e = topbar.querySelectorAll('.mini')[run.items.indexOf(id)]; if (e) { e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); } }, top, refresh, deck, save, title, ITEM_ICON, get run() { return run; }, get lead() { return leader; }, get mine() { return NET.on && leader ? mine() : run; }, all, meta, store, party, jump(r) { run = r; UI.hero = r.hero; loop(++token); }};
  /* ?layers=2 opens the second layer before its pictures are finished */
  { const m = /[?&]layers=(\d)/.exec(location.search); if (m) CONTENT.LAYERS = Math.min(+m[1], CONTENT.LAYER.length - 1); }
  addEventListener('DOMContentLoaded', () => { W.set(W.lang); UI.fit(); if (!/[?&]quiet/.test(location.search)) title(); UI.first.then(() => UI.artAll()); });
})(this);
