'use strict';
/* building blocks: elements, the stage, split lettering, cards, the tear between screens */
(function (root) {
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (cls, html, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const btn = (cls, html, fn) => { const b = el(cls, html, 'button'); b.type = 'button'; b.onclick = e => { e.stopPropagation(); fn(e); }; b.onpointerenter = () => SND.play('tick'); return b; };
  const wait = ms => new Promise(r => setTimeout(r, REDUCED ? ms * .4 : ms));
  const $ = s => document.querySelector(s);
  /* starts fast but never so fast that a thing is half way there after two frames */
  const OUT = 'cubic-bezier(.26,.56,.3,1)', IN = 'cubic-bezier(.5,0,.9,.4)', BACK = 'cubic-bezier(.2,1.6,.4,1)';
  const anim = (e, frames, ms, ease, opt) => { const a = e.animate(frames, Object.assign({duration: REDUCED ? 1 : ms, easing: ease || OUT, fill: 'both'}, opt)); return a.finished.catch(() => {}); };

  /* ---------- stage: 1600x900 on a wide window; on a squarer one the page itself gets narrower and taller, so nothing shrinks to a strip ---------- */
  const UI = {scale: 1, x: 0, y: 0, W: 1600, H: 900};
  function fit() {
    const a = innerWidth / innerHeight, sq = Math.min(1, Math.max(0, (1.6 - a) / .6)); let W = 1600, H = 900; if (a < 1.6) { H = Math.round(900 + sq * 270); W = Math.round(H * a); if (W < 1000) { W = 1000; H = Math.round(W / a); } } UI.W = W; UI.H = H; UI.tall = a < 1.35;
    const s = Math.min(innerWidth / W, innerHeight / H); UI.scale = s; UI.x = (innerWidth - W * s) / 2; UI.y = (innerHeight - H * s) / 2;
    const g = $('#stage'); g.style.setProperty('--w', W + 'px'); g.style.setProperty('--h', H + 'px'); g.classList.toggle('tall', UI.tall); g.classList.toggle('slim', UI.tall && W < 1100); g.style.transform = `translate(${UI.x}px,${UI.y}px) scale(${s})`;
    g.classList.toggle('small', s < .62); g.style.setProperty('--ox', -UI.x / s + 'px'); g.style.setProperty('--oy', -UI.y / s + 'px'); g.style.setProperty('--fw', innerWidth / s + 'px'); g.style.setProperty('--fh', innerHeight / s + 'px');
  }
  UI.point = e => ({x: (e.clientX - UI.x) / UI.scale, y: (e.clientY - UI.y) / UI.scale});
  UI.box = e => { const r = e.getBoundingClientRect(); return {x: (r.left - UI.x) / UI.scale, y: (r.top - UI.y) / UI.scale, w: r.width / UI.scale, h: r.height / UI.scale, cx: (r.left + r.width / 2 - UI.x) / UI.scale, cy: (r.top + r.height / 2 - UI.y) / UI.scale}; };

  /* ---------- lettering: the left half of a word in serif, the right half in black sans ---------- */
  function split(word, cls) {
    const at = Math.ceil(word.length / 2); let a = word.slice(0, at), b = word.slice(at);
    if (/\s/.test(word.trim()) && word.length > 6) { const w = word.split(' '), k = Math.ceil(w.length / 2); a = w.slice(0, k).join(' '); b = w.slice(k).join(' '); return `<span class="split wide ${cls || ''}"><i>${a}</i> <b>${b}</b></span>`; }
    return `<span class="split ${cls || ''}"><i>${a}</i><b>${b}</b></span>`;
  }

  /* ---------- torn edges ---------- */
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  /* points of a ragged line from (x0,y0) to (x1,y1); amp and step in the same unit */
  function rag(x0, y0, x1, y1, amp, n, seed) { if (seed) sd = seed; const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, out = []; for (let i = 0; i <= n; i++) { const k = i / n, o = i === 0 || i === n ? 0 : (rnd() - .5) * 2 * amp * (rnd() < .2 ? 1.7 : 1); out.push([x0 + (x1 - x0) * k + nx * o, y0 + (y1 - y0) * k + ny * o]); } return out; }
  const poly = (pts, u) => 'polygon(' + pts.map(p => p[0].toFixed(1) + u + ' ' + p[1].toFixed(1) + u).join(',') + ')';
  UI.rag = rag; UI.poly = poly;

  /* ---------- cards ---------- */
  const CW = 220, CH = 304, seams = {};
  /* five ways for the middle to run; the two halves share the line, so they always fit */
  function seam(k) { if (!seams[k]) { const n = 14, a = rag(CW / 2, 0, CW / 2, CH, 3.2, n, 91 + k * 37); a[0][0] = a[n][0] = CW / 2; const l = a.map(q => [q[0] + .4, q[1]]), d = 'M' + a.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'); let st = '', st2 = ''; for (let y = 20; y < CH - 10; y += 21) { const x = CW / 2, w = 11 + (y * k % 3), s = `M${x - w} ${y}L${x + w} ${y + 9}`; st += s; st2 += s; } seams[k] = {l: poly([[-30, -30], [CW / 2, -30], ...l, [CW / 2, CH + 30], [-30, CH + 30]], 'px'), r: poly([[CW + 30, -30], [CW / 2, -30], ...a, [CW / 2, CH + 30], [CW + 30, CH + 30]], 'px'), d, st}; } return seams[k]; }
  const whole = Object.fromEntries(Object.values(CONTENT.CARDS).map(c => [c[0] + '|' + c[1], 1]));
  const artL = {}, artR = {}; for (const id in CONTENT.CARDS) { const c = CONTENT.CARDS[id]; if (!artL[c[0]] || id === c[0]) artL[c[0]] = id; artR[c[1]] = id; }
  /* pictures with the hero in them exist once for each hero */
  const HIS = new Set('card_jump card_hide card_point card_knead card_scatter card_kick card_lie card_look card_remember card_run card_forget card_lean ev_echo ev_echo2 bg_tailor st_top st_name4 st_look st_remember st_forget'.split(' '));
  UI.art = n => `img/${UI.hero === 'boy' && HIS.has(n) ? 'boy_' : ''}${n}.webp`;
  const url = id => `url(${UI.art('card_' + id)})`;
  const LOOK = {run: '50% 0%', lean: '50% 0%', lie: '50% 14%', burn: '50% 26%', hum: '50% 12%', trade: '50% 10%', dream: '50% 18%', kick: '50% 78%', door: '50% 66%', photo: '50% 52%', forget: '50% 24%', wait: '50% 100%'}, pic = id => `background-image:${url(id)}${LOOK[id] ? ';background-position:' + LOOK[id] : ''}`;
  const fitWord = (s, max, l) => Math.min(max, Math.max(14, Math.floor((/[\u3040-\u9fff]/.test(s) ? 86 : l ? 98 : 120) / s.length)));
  /* the pinwheel in the hero's hand is its own piece of paper: it turns, nothing else in the picture changes */
  UI.spinner = hero => el('twin ' + hero, `<i style="background-image:url(img/${hero}_wheel.webp)"></i>`);
  UI.isSewn = RULES.isSewn;
  const hash = q => { let h = 7; for (const x of q) h = (h * 31 + x.charCodeAt(0)) % 997; return h; }, tone = id => hash(id) % 3;
  const EDGE = `<svg class="edge" viewBox="0 0 ${CW} ${CH}"><rect x="6" y="6" width="${CW - 12}" height="${CH - 12}"/></svg>`;
  /* one uncut sheet, one picture, one name */
  function sheet(c, o, id) {
    const j = RULES.compile(c), e = el('card whole' + (j.junk ? ' junk' : '')), nm = W.name(c), big = W.big(c, o.st, o.foe), cost = o.st ? RULES.costOf(o.st, c) : j.cost, more = big ? W.extra(c, o.st) : W.describe(c, o.st), n = more.replace(/<[^>]*>/g, '').length, zh = /[\u3040-\u9fff]/.test(nm);
    e.innerHTML = `<div class="under"></div><div class="half t${tone(id)}"></div>${EDGE}<div class="pic" style="${pic(id)}"></div><div class="nm w${c.lu || c.ru ? ' up' : ''}${nm.split(' ').length > 2 ? ' w3' : ''}" style="font-size:${Math.min(zh ? 37 : 27, Math.floor((zh ? 160 : 236) / nm.length))}px">${nm}</div><div class="ru w${more ? '' : ' alone'}">${big ? `<div class="line"><span class="op${[...big.w].length > (W.lang ? 7 : 12) ? ' w s' : [...big.w].length > (W.lang ? 4 : 8) ? ' w' : ''}">${big.w}</span><span class="v${big.up > 0 ? ' more' : big.up < 0 ? ' less' : ''}">${big.v}${big.r ? `<small>×${big.r}</small>` : ''}</span></div>` : ''}${more ? `<p class="${n > (W.lang ? 24 : 48) ? 'xs' : n > (W.lang ? 13 : 26) ? 's' : ''}">${more}</p>` : ''}</div>${coin(j, cost)}`;
    e.data = c; return e;
  }
  const coin = (j, cost) => `<div class="cost${cost < j.cost ? ' less' : cost > j.cost ? ' more' : ''}">${j.x ? cost + '<sup>+</sup>' : cost}</div>`;
  /* one torn half: the other side of the card simply is not there */
  function scrap(c, o) {
    const j = RULES.compile(c), k = c.l ? 'l' : 'r', id = c.l ? artL[c.l] : artR[c.r], s = seam((c.id || 1) % 5), e = el('card scrap ' + k), nm = W.name(c), big = c.l && W.big(c, o.st, o.foe), how = c.l ? '' : W.how(c.r), n = [...how].length, lim = W.lang ? [9, 21] : [26, 44], word = big ? [...big.w].length : 0;
    e.innerHTML = `<div class="under" style="clip-path:${s[k]}"></div><div class="half ${k} t${tone(id)}" style="clip-path:${s[k]}"></div><div class="in ${k}" style="clip-path:${s[k]}">${EDGE}<div class="pic" style="${pic(id)}"></div><div class="nm ${k}${c.lu || c.ru ? ' up' : ''}" style="font-size:${fitWord(nm, W.lang ? (c.l ? 38 : 34) : c.l ? 34 : 29, !!c.l)}px">${nm}</div><div class="ru ${k}${n > lim[1] ? ' xs' : n > lim[0] ? ' s' : ''}">${c.l ? (big ? `<span class="op${word > (W.lang ? 5 : 12) ? ' w s' : word > (W.lang ? 3 : 8) ? ' w' : ''}">${big.w}</span><span class="v">${big.v}</span>` : '') : `<p>${how}</p>`}</div></div>${c.l && o.st && !o.st.gaveBack && CONTENT.TUNE.back ? `<div class="nback"><img src="img/p_needle.webp" alt="">+1</div>` : ''}<svg class="seam" viewBox="0 0 ${CW} ${CH}"><path class="fibre" d="${s.d}"/></svg>${c.l ? coin(j, o.st ? RULES.costOf(o.st, c) : j.cost) : ''}`;
    e.data = c; return e;
  }
  UI.stitch = c => seam((c.id || 1) % 5).st;
  /* every card picture is in memory before a hand is dealt, so none of them pops in late */
  /* pictures the next room will need, unpacked while you are still choosing the door */
  /* pictures that have to be there before the page is: resolves when they are, or when waiting longer would be worse */
  const got = {}, bring = (n, r) => { const u = `img/${n}.webp`; if (got[n]) { LOAD.hurry(u, r); return got[n]; } return got[n] = LOAD.img(u, r).then(m => { if (!m) delete got[n]; else /* the page was shown without it: now it goes in */ document.querySelectorAll(`[style*="${u}"]`).forEach(e => { e.style.backgroundImage = e.style.backgroundImage.replace(u, u + '?in'); }); return m; }); };
  UI.have = (L, cap, r) => Promise.race([Promise.all(L.map(n => bring(n, r || 0))), new Promise(ok => setTimeout(ok, cap || 3000))]);
  /* a page is not turned before its picture is there */
  UI.need = (...L) => UI.hold(UI.have(L.map(n => n === 'bg_shop3' ? n : UI.art(n).slice(4, -5)), 6e5));
  /* the line is slow: a button turns on its thread until the page is ready */
  UI.hold = p => { let e = null; const t = setTimeout(() => { e = el('holdon', '<i></i>'); $('#over').append(e); }, 450); return p.then(v => { clearTimeout(t); if (e) e.remove(); return v; }); };
  /* what the first page is made of comes down the line alone; everything else sets off once it is up */
  UI.first = new Promise(ok => UI.go = ok); UI.opened = () => document.querySelectorAll('.boot').forEach(e => e.remove()); if (/[?&]quiet/.test(location.search)) addEventListener('DOMContentLoaded', () => { UI.opened(); UI.go(); });
  UI.type = L => Promise.all(L.map(f => location.protocol === 'file:' ? document.fonts.load(f[0], f[1]).catch(() => {}) : LOAD.face(f[2], f[0].split(' ').pop(), parseInt(f[0]) > 100 ? parseInt(f[0]) : 400, 0)));
  /* the letters the rest of the game is written in */
  UI.letters = r => W.lang && location.protocol !== 'file:' ? Promise.all([['serif', 'HalfSerif', 900], ['sans', 'HalfSans', 900], ['text', 'HalfText', 600]].flatMap(f => W.lang === 2 ? [f, [f[0] + '_ja', f[1], f[2]]] : [f]).map(f => LOAD.face(f[0], f[1], f[2], r))) : Promise.resolve();
  UI.SIGNS = ['fight', 'elite', 'boss', 'event', 'choice', 'echo', 'empty', 'gamble', 'hidden', 'item', 'lost', 'memory', 'rest', 'shop', 'swap', 'tailor'].map(k => 'n_' + k);
  UI.PAPER = ['bg_climb', 'p_wide', 'p_wide2', 'p_wide_d', 'p_wide2_d', 'p_strip', 'p_label', 'p_btn_r', 'p_btn_v'];
  /* small pictures: waited for, but not for ever. pics: all that are on a page that is about to open */
  UI.bring = L => UI.hold(UI.have(L, 15000)); UI.pics = s => UI.bring([...new Set([...s.innerHTML.matchAll(/img\/([\w]+)\.webp/g)].map(m => m[1]))]);
  /* a long word gets smaller, it does not hang over the edge of its paper */
  UI.fitB = n => { const m = W.lang ? 0 : Math.max(...n.split(' ').map(w => w.length)); return `<b${m > 8 ? ` style="zoom:${(8.4 / m).toFixed(2)}"` : ''}>${n}</b>`; };
  /* the pictures of the cards everybody starts with */
  UI.opening = () => [...new Set(Object.values(CONTENT.START).flat())].filter(k => CONTENT.CARDS[k]).map(k => 'card_' + k);
  let near = []; UI.warm = L => { near = L.map(n => bring(n, 1)); };
  const kept = {}; UI.art1 = id => { const u = UI.art('card_' + id); return kept[u] || (kept[u] = (() => { return LOAD.img(u, 4); })()); };
  /* card pictures come in two at a time, the ones you start with first: people and places go before them */
  UI.artAll = () => { const L = [...new Set([...Object.values(CONTENT.START).flat(), ...Object.keys(CONTENT.CARDS)])].filter(k => CONTENT.CARDS[k] && (k !== 'names' || CONTENT.LAYERS > 1) && (k !== 'not' || CONTENT.LAYERS > 2)), next = () => L.length ? UI.art1(L.shift()).then(next) : 0; return Promise.all([next(), next()]); };
  /* a card is two sheets of paper that meet in the middle. A card as printed has one colour and a row of holes; a spliced one keeps the colour of each parent and is held by red thread */
  UI.card = function (c, o) {
    o = o || {}; const id = RULES.wholeOf(c); if (id) return sheet(c, o, id); if (RULES.isHalf(c)) return scrap(c, o); const j = RULES.compile(c), sewn = UI.isSewn(c), e = el('card' + (j.junk ? ' junk' : '') + (sewn ? ' sewn' : '')), s = seam((c.id || c.l.length + c.r.length * 3) % 5), a = W.left(c), b = W.right(c), A = artL[c.l], B = artR[c.r];
    const ta = tone(A), tb = tone(B), cost = o.st ? RULES.costOf(o.st, c) : j.cost, big = W.big(c, o.st, o.foe), how = j.junk ? t2('Sew it away', '缝掉它') : W.how(c.r), n = [...how].length, lim = W.lang ? [9, 21] : [26, 44], word = big ? [...big.w].length : 0;
    e.innerHTML = `<div class="under"></div><div class="half l t${ta}" style="clip-path:${s.l}"></div><div class="half r t${tb}" style="clip-path:${s.r}"></div>${EDGE}` +
      `<div class="in l" style="clip-path:${s.l}"><div class="pic" style="${pic(A)}"></div><div class="nm l${c.lu ? ' up' : ''}" style="font-size:${fitWord(a, W.lang ? 38 : 34, 1)}px">${a}</div><div class="ru l">${big ? `<span class="op${word > (W.lang ? 5 : 12) ? ' w s' : word > (W.lang ? 3 : 8) ? ' w' : ''}">${big.w}</span><span class="v${big.up > 0 ? ' more' : big.up < 0 ? ' less' : ''}">${big.v}${big.r ? `<small>×${big.r}</small>` : ''}</span>` : ''}${j.junk ? '' : W.side(c).map(x => `<em>${x}</em>`).join('')}</div></div>` +
      `<div class="in r" style="clip-path:${s.r}"><div class="pic" style="${pic(B)}"></div><div class="nm r${c.ru ? ' up' : ''}" style="font-size:${fitWord(b, W.lang ? 34 : 29)}px">${b}</div><div class="ru r${n > lim[1] ? ' xs' : n > lim[0] ? ' s' : ''}"><p>${how}</p></div></div>` +
      `<svg class="seam" viewBox="0 0 ${CW} ${CH}">${sewn ? `<path class="st2" d="${s.st}"/><path class="st" d="${s.st}"/>` : `<path class="perf" d="${s.d}"/>`}</svg><div class="cost${cost < j.cost ? ' less' : cost > j.cost ? ' more' : ''}">${j.x ? cost + '<sup>+</sup>' : cost}</div>`;
    e.data = c; return e;
  };
  const t2 = (a, b) => W.t(a, b);

  /* ---------- how one page becomes the next. The hero stands in front of all of them and does not blink.
     drop: the old backdrop is let go and falls, the next one was hanging behind it
     grow: the paper you touched opens until it is the whole page
     pull: she hauls on the thread, the old page goes past her and the next one is sewn to its edge
     reach: the hand on the cover comes at you until there is nothing but palm, and the palm tears open down the middle
     tear: the page comes apart along a line    cut: same backdrop, only the things on it change ---------- */
  let now = null, busy = null;
  UI.screen = () => now;
  UI.show = function (screen, o) {
    /* what was said on the old page stays there */
    document.querySelectorAll('.mutter').forEach(m => { anim(m, [{opacity: 1}, {opacity: 0}], 130, 'linear').then(() => m.remove()); });
    o = o || {}; const g = $('#screens'), old = now, how = !old || REDUCED ? 'cut' : o.how === 'splice' && !UI.sheet() ? (o.kind === 'map' ? 'pull' : 'grow') : o.how || 'drop'; now = screen; screen.classList.add('screen');
    if (busy) { busy(); busy = null; } if (old && old.leave) old.leave(); $('#stage').dataset.page = screen.className.split(' ').find(x => !['scene', 'screen', 'gone'].includes(x)) || '';
    if (how === 'cut') { g.append(screen); if (old) old.remove(); return Promise.resolve(); }
    old.classList.add('gone'); const x0 = parseFloat($('#stage').style.getPropertyValue('--ox')), y0 = parseFloat($('#stage').style.getPropertyValue('--oy')), w = innerWidth / UI.scale, h = innerHeight / UI.scale;
    let run; const extra = [], end = () => { old.remove(); extra.forEach(e => e.remove()); if (V.finish) V.finish(); screen.style.clipPath = ''; screen.style.zIndex = ''; if (busy === end) busy = null; }, V = {x0, y0, w, h, extra, live: () => busy === end}; busy = end;
    if (how === 'splice') { g.prepend(screen); old.style.zIndex = 5; run = UI.splice(old, screen, o, V); } else
    if (how === 'grow') {
      g.append(screen); const r = o.rect || {x: UI.W / 2 - 60, y: UI.H / 2 - 40, w: 120, h: 80}, back = el('grown'); screen.before(back); extra.push(back); SND.play('door');
      /* the same ragged outline from first to last, so the paper only gets bigger */
      const N = 9, jag = [...Array(N * 4)].map(() => rnd() - .5), ring = (a, k, pad) => { const L = [], x1 = a.x - pad, y1 = a.y - pad, x2 = a.x + a.w + pad, y2 = a.y + a.h + pad; for (let q = 0; q < N * 4; q++) { const side = q / N | 0, f = (q % N) / N, n = jag[q] * k; L.push(side === 0 ? [x1 + (x2 - x1) * f, y1 + n] : side === 1 ? [x2 + n, y1 + (y2 - y1) * f] : side === 2 ? [x2 - (x2 - x1) * f, y2 + n] : [x1 + n, y2 - (y2 - y1) * f]); } return L; };
      const full = {x: x0 - 60, y: y0 - 60, w: w + 120, h: h + 120}, mix = f => ({x: r.x + (full.x - r.x) * f, y: r.y + (full.y - r.y) * f, w: r.w + (full.w - r.w) * f, h: r.h + (full.h - r.h) * f}), E = 'cubic-bezier(.55,0,.2,1)';
      const fr = pad => [{clipPath: poly(ring(mix(0), 5, pad), 'px')}, {clipPath: poly(ring(mix(1), 60, pad), 'px')}]; anim(back, fr(16), 440, E); run = anim(screen, fr(0), 440, E);
      /* through the opening you see the whole place, small and far off, and it comes nearer as the paper opens: never just a patch of wall */
      const bg = screen.querySelector('.bg'); if (bg) {
        const cs = getComputedStyle(bg), own = cs.transform === 'none' ? '' : ' ' + cs.transform, O = cs.transformOrigin.split(' ').map(parseFloat), B = UI.box(bg), k = B.w / bg.offsetWidth, V = [x0, y0, x0 + w, y0 + h], n = 18, hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        /* it always covers the part of the opening that is on the screen, edge to edge, on every frame */
        anim(bg, [...Array(n + 1)].map((_, i) => { const f = i / n; if (i === n) return {transform: own.trim() || 'none'}; const m = mix(f), e = 4 + 28 * f, a = Math.max(V[0], m.x - e), b = Math.max(V[1], m.y - e), c = Math.min(V[2], m.x + m.w + e), d = Math.min(V[3], m.y + m.h + e), q0 = Math.max((r.w + 8) / B.w, (r.h + 8) / B.h), q = Math.max((c - a) / B.w, (d - b) / B.h, q0 + (1 - q0) * f), X = hold(r.x + r.w / 2 - B.w * q0 / 2 + (B.x - r.x - r.w / 2 + B.w * q0 / 2) * f, c - B.w * q, a), Y = hold(r.y + r.h / 2 - B.h * q0 / 2 + (B.y - r.y - r.h / 2 + B.h * q0 / 2) * f, d - B.h * q, b);
          return {transform: `translate(${((X - B.x) / k + O[0] * (q - 1)).toFixed(2)}px,${((Y - B.y) / k + O[1] * (q - 1)).toFixed(2)}px) scale(${q.toFixed(5)})${own}`}; }), 440, E, {fill: 'backwards'}); }
    } else if (how === 'pull') {
      g.append(screen); const E = 'cubic-bezier(.5,0,.16,1)', ms = o.ms || 600, N = 26, a = [...Array(N + 1)].map((_, i) => [rnd() * 15, h * i / N]), b = [...Array(N + 1)].map((_, i) => [92 - rnd() * 15, h * i / N]), hem = el('hem', `<svg viewBox="0 0 92 ${Math.round(h)}"><path class="p" d="M${a.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}L${b.reverse().map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z"/><path class="s" d="M${[...Array(Math.ceil(h / 44))].map((_, i) => `30 ${i * 44 + 8}L62 ${i * 44 + 26}`).join('M')}"/></svg>`);
      hem.style.cssText = `left:${x0 - 46}px;top:${y0}px;height:${h}px`; screen.after(hem); extra.push(hem); SND.play('tear'); const go = (n, f, t) => anim(n, [{transform: `translateX(${f}px)`}, {transform: `translateX(${t}px)`}], ms, E); go(old, 0, -w); go(hem, w, -60); run = go(screen, w, 0);
    } else if (how === 'reach') {
      /* the hand on the cover, drawn again fine enough to go into: hand.webp lies exactly over the one in the picture, palm.webp over the middle of it */
      const p = o.at, m = p.m, palm = el('palm', `<div class="hz"><img src="img/hand.webp" alt=""><img class="pf" src="img/palm.webp" alt=""></div>`), hz = palm.firstChild; g.append(palm); extra.push(palm); SND.play('door');
      const cx = 618, cy = 565, c = [m[0] * cx + m[2] * cy + m[4], m[1] * cx + m[3] * cy + m[5]], C = [x0 + w / 2, y0 + h / 2], F = Math.max(w / (262 * m[0]), h / (188 * m[3])), Z = t => { const s = Math.pow(F, t), q = (s - 1) / (F - 1); return [s, c[0] + (C[0] - c[0]) * q - s * c[0], c[1] + (C[1] - c[1]) * q - s * c[1]]; };
      const fr = f => [...Array(41)].map((_, i) => { const [s, x, y] = Z(Math.pow(i / 40, 1.45)); return {transform: f(s, x, y), transformOrigin: '0 0'}; }), T = [m[0], m[1], m[2], m[3]];
      const onHand = (s, x, y) => `matrix(${T.map(v => (v * s).toFixed(5)).join()},${(s * m[4] + x).toFixed(2)},${(s * m[5] + y).toFixed(2)})`; hz.style.transform = onHand(1, 0, 0);
      const dive = () => Promise.all([anim(old, fr((s, x, y) => `matrix(${s.toFixed(5)},0,0,${s.toFixed(5)},${x.toFixed(2)},${y.toFixed(2)})`), 640, 'linear'), anim(hz, fr(onHand), 640, 'linear')]);
      run = Promise.race([Promise.all([...hz.children].map(q => q.decode().catch(() => {}))), new Promise(r => setTimeout(r, 400))]).then(dive).then(() => {
        if (busy !== end) return; const z = Z(1); hz.getAnimations().forEach(q => q.cancel()); hz.style.transform = onHand(...z); old.remove(); g.prepend(screen); const mid = UI.W / 2, line = UI.rag(mid, -80, mid, UI.H + 80, 12, 24, 57), twin = palm.cloneNode(true); palm.after(twin); extra.push(twin); SND.play('tear');
        const lip = (n, s) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'lip'); e.setAttribute('viewBox', `0 0 ${UI.W} ${UI.H}`); const pts = line.map((q, i) => [q[0] + s * (5 + (i * 7919 % 11)), q[1]]); e.innerHTML = `<path d="M${line.map(q => q.join(' ')).join('L')}L${pts.reverse().map(q => q.join(' ')).join('L')}Z"/>`; n.append(e); }; lip(palm, -1); lip(twin, 1);
        palm.style.clipPath = poly([[-900, -400], ...line, [-900, UI.H + 400]], 'px'); twin.style.clipPath = poly([[UI.W + 900, -400], ...line, [UI.W + 900, UI.H + 400]], 'px'); const go = (n, s) => anim(n, [{transform: 'none', transformOrigin: '50% 100%'}, {transform: `translateX(${s * 14}px)`, transformOrigin: '50% 100%', offset: .2, easing: IN}, {transform: `translateX(${s * w * .7}px) rotate(${s * 4}deg)`, transformOrigin: '50% 100%'}], 430, 'linear'); return Promise.all([go(palm, -1), go(twin, 1)]);
      });
    } else if (how === 'part') {
      /* a page that already is two halves: they are pulled off to both sides, and whoever was picked stays standing in front of what was behind */
      g.prepend(screen); old.style.zIndex = 5; SND.play('tear'); const [a, b, m] = o.halves, m2 = m.cloneNode(true); m.after(m2); const E = 'linear', /* the half nobody picked is out of the way before the other one walks across its place */ go = (n, s) => { const z = getComputedStyle(n).transform, base = z === 'none' ? '' : z + ' '; return anim(n, [{transform: base || 'none', transformOrigin: '50% 100%'}, {transform: `translateX(${s * 18}px) ${base}`, transformOrigin: '50% 100%', offset: .2, easing: 'cubic-bezier(.5,0,.75,.6)'}, {transform: `translateX(${s * w * .8}px) ${base}`, transformOrigin: '50% 100%'}], o.first === s ? 430 : 680, E); };
      run = Promise.all([go(a, -1), go(m, -1), go(b, 1), go(m2, 1)]);
    } else if (how === 'rip') {
      /* a page that was opened by growing still holds its last outline; it has to let go of it before it can be cut in two */
      old.getAnimations().forEach(q => q.cancel());
      /* the page is torn across: the tear runs from one side to the other first, then the two strips leave, one up and one down */
      g.prepend(screen); old.style.zIndex = 5; const d = o.slant || 1, m = y0 + h * (o.at || .52), N = 30, line = [...Array(N + 1)].map((_, i) => { const f = i / N; return [x0 - 60 + (w + 120) * f, m + (f - .5) * -h * .26 * d + (i % 2 ? 1 : -1) * (7 + (i * 37) % 17)]; }), twin = old.cloneNode(true); g.append(twin); extra.push(twin); twin.style.zIndex = 5;
      old.style.clipPath = poly([[x0 - 200, y0 - 300], ...line, [x0 + w + 200, y0 - 300]], 'px'); twin.style.clipPath = poly([[x0 - 200, y0 + h + 300], ...line, [x0 + w + 200, y0 + h + 300]], 'px'); SND.play('tear');
      const edge = (n, s) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'lip'); e.setAttribute('viewBox', `0 0 ${UI.W} ${UI.H}`); const low = line.map((q, i) => [q[0], q[1] + s * (6 + (i * 7919 % 13))]).reverse(); e.innerHTML = `<path d="M${line.map(q => q.join(' ')).join('L')}L${low.map(q => q.join(' ')).join('L')}Z"/>`; n.append(e); return e; };
      const lips = [edge(old, -1), edge(twin, 1)], from = d > 0 ? 'inset(-50px 100% -50px -200px)' : 'inset(-50px -200px -50px 100%)', T = o.ms || 760; lips.forEach(e => anim(e, [{clipPath: from}, {clipPath: 'inset(-50px -200px -50px -200px)'}], 210, 'linear'));
      const go = (n, s) => anim(n, [{transform: 'none'}, {transform: 'none', offset: .24, easing: 'cubic-bezier(.45,0,.7,.5)'}, {transform: `translateY(${s * h * .3}px) rotate(${s * d * -1.6}deg)`, offset: .62, easing: 'linear'}, {transform: `translateY(${s * h * .86}px) rotate(${s * d * -3}deg)`}], T, 'linear'); run = Promise.all([go(old, -1), go(twin, 1)]);
    } else if (how === 'tear') {
      old.getAnimations().forEach(q => q.cancel());
      g.prepend(screen); old.style.zIndex = 5; const line = o.line, twin = old.cloneNode(true); g.append(twin); extra.push(twin); twin.style.zIndex = 5; const L = [[-400, -200], ...line.map(q => [q[0], q[1]]), [-400, UI.H + 300]], R = [[UI.W + 400, -200], ...line, [UI.W + 400, UI.H + 300]]; old.style.clipPath = poly(L, 'px'); twin.style.clipPath = poly(R, 'px');
      /* the white of the torn edge */
      const lip = (n, s) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'lip'); e.setAttribute('viewBox', `0 0 ${UI.W} ${UI.H}`); const pts = line.map((q, i) => [q[0] + s * (3 + (i * 7919 % 9)), q[1]]); e.innerHTML = `<path d="M${line.map(q => q.join(' ')).join('L')}L${pts.reverse().map(q => q.join(' ')).join('L')}Z"/>`; n.append(e); }; lip(old, -1); lip(twin, 1); SND.play('tear');
      const go = (n, s) => anim(n, [{transform: 'none', transformOrigin: '50% 100%'}, {transform: `translateX(${s * 16}px) rotate(${s * .5}deg)`, transformOrigin: '50% 100%', offset: .24, easing: IN}, {transform: `translateX(${s * w * .78}px) rotate(${s * 7}deg)`, transformOrigin: '50% 100%'}], o.ms || 620, 'linear'); run = Promise.all([go(old, -1), go(twin, 1)]);
    } else { g.prepend(screen); old.style.zIndex = 5; old.style.clipPath = poly([[x0, y0 - 30], [x0 + w, y0 - 30], [x0 + w, y0 + h + 30], [x0, y0 + h + 30]], 'px'); SND.play('door'); run = anim(old, [{transform: 'none'}, {transform: 'translateY(-16px)', offset: .16, easing: 'cubic-bezier(.6,0,.9,.5)'}, {transform: `translateY(${h + 120}px) rotate(1.2deg)`}], 480, 'ease-out'); }
    return run.then(() => { if (busy === end || old.isConnected) end(); });
  };

  /* the whole deck: dark cloth hauled in from the right on her thread, tailor's chalk on it, the cards buttoned to red lines. Equal cards hang as one pile.
     o.ok(c, i): may be chosen, o.pick(i, node): was chosen, o.stay: no way out without choosing */
  UI.rack = function (title, list, o) {
    o = o || {}; const W0 = innerWidth / UI.scale, H0 = innerHeight / UI.scale, L = UI.tall ? 0 : Math.round(UI.W * .35) - parseFloat($('#stage').style.getPropertyValue('--ox')), wide = W0 - L, per = Math.max(3, Math.floor((wide - 90) / 186)), piles = [], by = {};
    list.forEach((c, i) => { const k = [c.l, c.r, !!c.lu, !!c.ru].join(); if (by[k]) by[k].n.push(i); else piles.push(by[k] = {c, n: [i]}); });
    const cols = piles.length > per && piles.length <= per * 2 ? Math.ceil(piles.length / 2) : Math.max(1, Math.min(per, piles.length)), rows = Math.max(1, Math.ceil(piles.length / cols)), room = H0 - 150, Z = Math.max(.76, Math.min(1.3, (wide - 100) / Math.max(3, cols) / (UI.CW + 38), (room / Math.min(rows, 3) - 64) / UI.CH)), RH = Math.round(UI.CH * Z + 62), step = Math.min((wide - 100) / cols, UI.CW * Z + 80), top = Math.max(0, (room - rows * RH) * .4), s = el('sheet rack' + (o.pick ? ' pick' : ''), `<div class="cloth" style="left:${L}px;width:${wide}px"></div>`), k = s.firstChild, inner = Math.max(H0, 200 + rows * RH);
    const chalk = `<svg class="chalk" viewBox="0 0 ${wide} ${H0}"><path d="M${wide * .1} ${H0 + 20}C${wide * .16} ${H0 * .62} ${wide * .3} ${H0 * .56} ${wide * .32} ${H0 * .3}S${wide * .52} ${H0 * .06} ${wide * .66} -20"/><path class="d" d="M${wide * .06} ${H0 + 20}C${wide * .12} ${H0 * .6} ${wide * .26} ${H0 * .52} ${wide * .28} ${H0 * .28}S${wide * .48} ${H0 * .02} ${wide * .6} -20M${wide * .62} ${H0 + 20}L${wide * .97} ${H0 * .34}M${wide * .97} ${H0 * .34}l-34 6m34 -6l-14 32"/>${[...Array(Math.ceil(H0 / 26))].map((_, i) => `<path d="M${wide} ${i * 26}h${i % 5 ? -14 : -34}"/>`).join('')}</svg>`;
    k.innerHTML = `${chalk}<svg class="hemv" viewBox="0 0 60 ${Math.round(H0)}" style="height:${H0}px"><path class="p" d="M${[...Array(27)].map((_, i) => `${(i * 7919 % 17)} ${(H0 * i / 26).toFixed(1)}`).join('L')}L52 ${H0}L52 0Z"/><path class="s" d="M${[...Array(Math.ceil(H0 / 44))].map((_, i) => `16 ${i * 44 + 8}l24 16`).join('M')}"/></svg><h2>${title}</h2><b class="sum">${list.length}</b><div class="lines"><div class="in" style="height:${inner - 150}px"></div></div>`;
    const box = k.querySelector('.in'); if (!list.length) box.innerHTML = `<p class="none">${W.t(['Nothing here.', '空的。'])}</p>`;
    for (let r = 0; r * cols < piles.length; r++) {
      const L2 = piles.slice(r * cols, r * cols + cols), y0 = 34 + top + r * RH, x0 = 62 + (wide - 100 - step * cols) / 2 + (r % 2 && L2.length < cols ? step * .5 : 0), sag = x => { const f = x / wide; return y0 + 74 * f * (1 - f) * (r % 2 ? .8 : 1); };
      box.append(el('ln', `<svg viewBox="0 0 ${wide} 60" style="width:${wide}px;top:${y0 - 6}px"><path class="d" d="M-10 3Q${wide / 2} ${74 / 2 * (r % 2 ? .8 : 1) + 3} ${wide + 10} 3"/><path d="M-10 0Q${wide / 2} ${74 / 2 * (r % 2 ? .8 : 1)} ${wide + 10} 0"/></svg>`));
      L2.forEach((p, i) => {
        const free = !o.ok || o.ok(p.c, p.n[0]), x = x0 + step * (i + .5), q = o.pick ? btn('pin' + (free ? '' : ' no'), '', () => { if (!free) { SND.play('no'); return; } o.pick(p.n[0], q); }) : el('pin'); q.i = p.n[0]; q.style.cssText = `left:${x}px;top:${sag(x) - 4}px;--z:${Z};--r:${((i * 5 + r * 3) % 4 - 1.5) * .9}deg`;
        for (let m = Math.min(3, p.n.length) - 1; m > 0; m--) { const u = el('ply'); u.style.transform = `translate(${m * -8}px,${m * 7}px) rotate(${m * 1.6}deg)`; q.append(u); } q.append(UI.card(p.c), Object.assign(new Image(), {src: 'img/p_btn_r.webp', className: 'bt'})); if (p.n.length > 1) q.append(el('many', '×' + p.n.length)); box.append(q);
        if (!REDUCED) anim(q, [{rotate: `${9 - i}deg`}, {rotate: '-3deg', offset: .45}, {rotate: '1.2deg', offset: .75}, {rotate: '0deg'}], 620, 'ease-in-out', {delay: 120 + i * 24 + r * 40});
      });
    }
    let gone = false; const close = () => { if (gone) return; gone = true; removeEventListener('keydown', esc); anim(k, [{transform: 'none'}, {transform: `translateX(${wide + 80}px)`}], 300, 'cubic-bezier(.5,0,.8,.6)').then(() => s.remove()); s.classList.add('off'); anim(s, [{backgroundColor: '#1b103352'}, {backgroundColor: '#1b103300'}], 280, 'linear'); }, esc = e => { if (e.key === 'Escape' && !o.stay) { close(); if (o.out) o.out(); } };
    addEventListener('keydown', esc); if (!o.stay) { k.append(btn('back', W.t(['GO BACK', '返回']), () => { close(); if (o.out) o.out(); })); s.addEventListener('click', e => { if (e.target === s) { close(); if (o.out) o.out(); } }); } $('#over').append(s); if (window.FIG) FIG.yank(); SND.play('door'); anim(k, [{transform: `translateX(${wide + 80}px)`}, {transform: 'translateX(-10px)', offset: .82}, {transform: 'none'}], 480, 'cubic-bezier(.35,.1,.3,1)'); anim(s, [{backgroundColor: '#1b103300'}, {backgroundColor: '#1b103352'}], 320, 'linear'); return {el: s, close};
  };

  /* a long strip of paper pulled across the page on the thread */
  /* Chinese has no spaces to break at: a line may end after a clause, not inside a word */
  UI.clauses = s => W.lang && !/</.test(s) ? s.replace(/[^，。！？、…：]+[，。！？、…：”」]*/g, m => `<span class="cl">${m}</span>`) : s;
  UI.banner = async function (html, cls, hold) { const b = el('banner ' + (cls || ''), `<svg viewBox="0 0 100 4" preserveAspectRatio="none"><path d="M0 2H100"/></svg><div class="txt">${html}</div>`), w = innerWidth / UI.scale; $('#over').append(b); SND.play('door'); await anim(b, [{transform: `translateX(${w}px)`}, {transform: 'translateX(-14px)', offset: .8}, {transform: 'none'}], 440, 'cubic-bezier(.3,.5,.25,1)'); await wait(hold || 480); await anim(b, [{transform: 'none'}, {transform: 'translateX(20px)', offset: .3}, {transform: `translateX(${-w - 60}px)`}], 270, IN); b.remove(); };
  /* her thread crosses the picture from the needle's point, the picture gives way along it, and there it is, close enough to smell */
  UI.closeup = async function (art, html, from, hold, covered) {
    const page = now; if (page) page.classList.add('hush');
    const pic = new Image(); await UI.hold(Promise.race([LOAD.img(`img/cu_${art}.webp`, 0, pic), UI.wait(15000)]));
    const w = innerWidth / UI.scale, h = innerHeight / UI.scale, s = el('closeup', `<div class="tornlip"></div><div class="tornin"></div><svg><path/></svg><div class="txt" style="visibility:hidden">${html}</div>`), [lip, inn, svg, txt] = s.children, P = 26, mid = x => h * .5 + (x / w - .5) * -h * .2;
    const J = [0, 1].map(k => [...Array(P + 1)].map((_, i) => (i % 2 ? 1 : -1) * (6 + (i * 37 + k * 53) % 17))), shape = (o, g) => { const top = [], low = []; for (let i = 0; i <= P; i++) { const x = -30 + (w + 60) * i / P, y = mid(x), q = Math.min(1, o * 4); top.push([x, y - h * .47 * o - g * q + J[0][i] * q]); low.push([x, y + h * .47 * o + g * q + J[1][i] * q]); } return UI.poly([...top, ...low.reverse()], 'px'); };
    const o = $('#over').getBoundingClientRect(), dx = -o.left / UI.scale, dy = -o.top / UI.scale; s.style.cssText = `left:${dx}px;top:${dy}px;width:${w}px;height:${h}px`; $('#over').append(s); { const n = txt.querySelector('.split'), f = w * .84 / txt.offsetWidth; if (n && f < 1) n.style.fontSize = Math.floor(parseFloat(getComputedStyle(n).fontSize) * (f - .03)) + 'px'; } inn.append(pic);
    { const k = Math.max((w + 160) / 1500, h * .98 / 1000); pic.style.width = 1500 * k + 'px'; pic.style.left = (w - 1500 * k) / 2 + 'px'; pic.style.top = (h - 1000 * k) * (art === 'shoes' ? .08 : .5) + 'px'; } lip.style.clipPath = inn.style.clipPath = shape(0, 0);
    /* the paper gives from both edges at once, the two tears meet in the middle, then it opens */
    const slit = f => { const top = [], low = []; for (let i = 0; i <= P; i++) { const x = -30 + (w + 60) * i / P, d = Math.min(i, P - i) / (P / 2), g = Math.max(0, Math.min(1, (f * 1.35 - d) * 3)) * 9, y = mid(x); top.push([x, y - g + J[0][i] * (g / 14)]); low.push([x, y + g + J[0][i] * (g / 14)]); } return UI.poly([...top, ...low.reverse()], 'px'); };
    svg.remove(); SND.play('tear'); await anim(lip, [{clipPath: slit(0)}, {clipPath: slit(.33)}, {clipPath: slit(.66)}, {clipPath: slit(1)}], 170, 'linear'); lip.style.clipPath = slit(1); const T = 380, E = 'cubic-bezier(.4,.1,.2,1)'; txt.style.visibility = ''; anim(lip, [{clipPath: slit(1)}, {clipPath: shape(1, 16)}], T, E).then(() => lip.style.clipPath = shape(0, 0)); anim(pic, [{transform: 'translateX(90px) scale(1)'}, {transform: 'translateX(10px) scale(1.015)', offset: .24, easing: 'linear'}, {transform: 'translateX(-40px) scale(1.06)'}], T + (hold || 760) + 260, 'cubic-bezier(.1,.7,.4,1)'); anim(txt, [{transform: `translateX(${w * .7}px) rotate(-6deg)`}, {transform: 'translateX(-16px) rotate(-6deg)', offset: .8}, {transform: 'rotate(-6deg)'}], 420, 'cubic-bezier(.25,.5,.25,1)', {delay: 170, fill: 'both'});
    await anim(inn, [{clipPath: shape(0, 0)}, {clipPath: shape(1, 0)}], T, E); if (covered) covered(); await wait(hold || 760); SND.play('draw'); anim(txt, [{transform: 'rotate(-6deg)'}, {transform: `translateX(${w * .8}px) rotate(-6deg)`}], 260, IN); anim(lip, [{clipPath: shape(1, 16)}, {clipPath: shape(0, 0)}], 300, 'cubic-bezier(.5,0,.7,.7)'); await anim(inn, [{clipPath: shape(1, 0)}, {clipPath: shape(0, 0)}], 300, 'cubic-bezier(.5,0,.7,.7)'); s.remove(); if (page) page.classList.remove('hush');
  };
  /* the hero muttering in a corner */
  let mt = 0; UI.mutter = function (key, chance) { const l = STORY.mutter(key, UI.hero); if (!l || Math.random() > (chance === undefined ? 1 : chance)) return; const q = l[Math.floor(Math.random() * l.length)]; UI.say(W.t(q)); SND.say('me', q); };
UI.say = function (text, ms) { document.querySelectorAll('.mutter').forEach(x => x.remove()); const m = el('mutter', UI.clauses(text)); $('#over').append(m); anim(m, [{transform: 'translateY(16px)', opacity: 0}, {transform: 'none', opacity: 1}], 200); clearTimeout(mt); mt = setTimeout(() => anim(m, [{opacity: 1}, {transform: 'translateY(-10px)', opacity: 0}], 200).then(() => m.remove()), ms || 2100); };

  addEventListener('resize', fit);
  Object.assign(UI, {rag, poly, el, btn, wait, $, anim, split, fit, OUT, IN, BACK, REDUCED, CW, CH, artL, artR});
  root.UI = UI;
})(this);
