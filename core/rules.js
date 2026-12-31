'use strict';
/* Combat rules with no drawing in them. apply() returns a list of events so the screen
   can animate exactly what happened; the balance bot runs the same code. */
(function (root) {
  const C = typeof module !== 'undefined' ? require('./content.js') : root.CONTENT;
  const {LEFT, RIGHT, CARDS, ENEMIES, ITEMS, TUNE} = C;
  const ENERGY = 3, DRAW = 5, HAND_MAX = 10;
  const SMALL = {vuln: 1, weak: 1, weakAll: 1, draw: 1, energy: 1, str: 1, thorns: 1, recall: 1, splice: 1, mDraw: 1, mEnergy: 1};
  /* what goes to everybody else who is still standing; alone it stays with you */
  const MATE = {mBlock: 'block', mHeal: 'heal', mDraw: 'draw', mEnergy: 'energy', mShield: 'shield'};
  const AT_ENEMY = {fadeAll: 1, hit: 1, hitAll: 1, count: 1, drain: 1, vuln: 1, weak: 1, weakAll: 1, fade: 1};
  const NEEDS_TARGET = {hit: 1, count: 1, drain: 1, vuln: 1, weak: 1, strip: 1, graze: 1, fade: 1};
  /* fade: loses that much at the start of its turn, then one less. It adds up, so multipliers count for less. */
  const SOFT = {fade: x => Math.sqrt(x), fadeAll: x => Math.sqrt(x), heal: x => Math.min(1.3, x), mHeal: x => Math.min(1.3, x)};

  function rand(st) {
    st.seed = (st.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(st.seed ^ (st.seed >>> 15), 1 | st.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (st, a) => a[Math.floor(rand(st) * a.length)];
  function shuffle(st, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(st) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- cards: {l, r, lu, ru}; lu/ru = that half has been mended ---------- */
  const make = (id, lu, ru) => ({l: CARDS[id][0], r: CARDS[id][1], lu: !!lu, ru: !!ru});
  const swap = (a, b) => [{l: a.l, r: b.r, lu: a.lu, ru: b.ru}, {l: b.l, r: a.r, lu: b.lu, ru: a.ru}];
  /* a card is printed whole. Torn, it is two halves: {l, r: null} still does its plain deed, {l: null, r} waits to be sewn to something */
  const memo = new Map(), WHOLE = {}; for (const id in CARDS) WHOLE[CARDS[id][0] + '|' + CARDS[id][1]] = id;
  const isHalf = c => !c.l || !c.r, wholeOf = c => WHOLE[c.l + '|' + c.r] || null, isSewn = c => !isHalf(c) && !wholeOf(c), BARE = {op: 'none', v: 0, c: 0}, PLAIN = {};
  /* side effects big enough to grow with a card you sewed yourself */
  const GROWS = {block: 1, graze: 1, grazeAll: 1, charge: 1, shield: 1, thorns: 1, heal: 1, mBlock: 1};
  /* everything a pair of halves does, worked out once */
  function compile(c) {
    const key = c.l + '|' + c.r + (c.lu ? '+' : '-') + (c.ru ? '+' : '-') + (c.g || '');
    if (memo.has(key)) return memo.get(key);
    const L = c.l ? LEFT[c.l] : BARE, R = !c.r ? PLAIN : c.ru ? Object.assign({}, RIGHT[c.r], RIGHT[c.r].up) : RIGHT[c.r];
    const small = !!SMALL[L.op], foe = !!AT_ENEMY[L.op];
    let op = L.op, base = c.lu ? (small ? L.v + 1 : Math.ceil(L.v * 1.35)) : L.v;
    /* the card you sewed is the good one; what is left over from a swap is only a card, and the tailor's work is neat but not yours. What two people sewed, one tearing and the other sewing, holds best (p) */
    const M = c.g === 'r' ? 1 : c.g === 't' ? TUNE.tailor || 1 : c.g === 'p' ? TUNE.both || 1 : TUNE.mine || 1, mine = isSewn(c) && M > 1, sewn = R.sewn && isSewn(c) ? R.sewn : 1, k = (!foe && R.selfK ? R.selfK : (R.k || 1)) * sewn * (mine ? M : 1), soft = SOFT[op];
    const size = (x, kk, ss) => op === 'none' ? 0 : small ? Math.max(1, x + ss + (mine && !R.power && op !== 'energy' && op !== 'draw' && op !== 'splice' && !MATE[op] ? 1 : 0)) : soft ? Math.max(1, Math.round(x * soft(kk))) : Math.max(1, Math.round(x * kk));
    /* "everything" spends whatever is left, so a dear left half may not eat the turn first: it asks for one, and each go is worth its share */
    const all = R.x && !small && !soft && L.c > 1, share = all ? (1 + .3 * (L.c - 1)) / L.c : 1;
    let reps = R.reps || 1, v = size(base * share, k, R.s || 0);
    if (soft && reps > 1) { v = Math.max(v + 1, Math.round(v * 1.3)); reps = 1; }
    if ((op === 'heal' || op === 'mHeal') && R.power) v = 1;
    /* something small that comes every turn stays small, and costs one more to set going */
    if (small && R.power) v = Math.min(v, (op === 'thorns' ? 2 : 1) + (c.ru ? 1 : 0));
    if (small && reps > 1) reps = 1; /* "twice" on a small effect is just one more of it */
    if (R.all) op = {hit: 'hitAll', weak: 'weakAll', vuln: 'vulnAll', count: 'countAll', drain: 'drainAll', fade: 'fadeAll'}[op] || op;
    /* a half that makes the card cheaper makes all of it smaller, and a card that pays for itself comes once */
    /* the left half's mending takes that one off again. Nobody has more than three to spend, so what would ask for more asks for three and comes once */
    const cheap = R.c < 0 && R.k < 1, raw = (all ? 1 : L.c) + (R.c || 0) + (small && R.power ? (c.lu ? 0 : 1) : 0), out = {
      key, op, v, reps, cost: Math.min(3, Math.max(0, raw)), perHand: small || soft || op === 'none' ? 0 : R.perHand || 0, perSplice: small || soft || op === 'none' ? 0 : R.perSplice || 0, perGone: small || soft || op === 'none' ? 0 : R.perGone || 0, ifLow: small || soft ? 0 : R.ifLow || 0, firstPlay: small || soft ? 0 : R.firstPlay || 0,
      pierce: !!(R.pierce && foe && !small), ifVuln: foe && !small ? R.ifVuln || 0 : 0,
      plus: c.l ? (L.plus || []).map(p => cheap && GROWS[p[0]] ? [p[0], Math.max(1, Math.round(p[1] * R.k)), ...p.slice(2)] : p).concat(R.plus || []).map(p => mine && GROWS[p[0]] && p[1] > 1 ? [p[0], Math.round(p[1] * M), ...p.slice(2)] : p) : [], first: !!L.first,
      retain: !!R.retain || isHalf(c), gone: !!(raw > 3 || R.gone || L.gone || R.power || cheap && (L.plus || []).some(p => p[0] === 'draw')), delay: !!R.delay, power: !!R.power, top: !!R.top && !(R.gone || L.gone), x: !!R.x,
      echo: R.echo ? size(v, R.echo, -1) : 0, junk: !!(L.junk && R.junk)
    };
    /* a card that costs nothing in the end and also brings the next card would go round for ever, and so would any two cards of which one gives back more than it asks: such a card comes once a fight */
    { const all = [[op, v * reps], ...out.plus], sum = k => all.reduce((n, p) => n + ((MATE[p[0]] || p[0]) === k ? p[1] : 0), 0); if ((out.cost - sum('energy') <= 0 && sum('draw') > 0) || sum('energy') > out.cost || (out.x && sum('energy') > 0)) { out.gone = true; out.top = false; } }
    /* a mended half always shows: where the bigger multiplier is lost on a small effect, the effect itself goes up by one */
    for (const h of ['lu', 'ru']) if (c[h] && c.l && op !== 'none' && !out.junk) { const was = compile(Object.assign({l: c.l, r: c.r, lu: c.lu, ru: c.ru, g: c.g}, {[h]: false})), same = Object.keys(out).every(q => q === 'key' || JSON.stringify(out[q]) === JSON.stringify(was[q])); if (same) out.v++; else if (was.op === op) out.v = Math.max(out.v, was.v); }
    out.target = !!NEEDS_TARGET[op] || out.plus.some(p => NEEDS_TARGET[p[0]]);
    out.attack = ['hit', 'hitAll', 'count', 'countAll', 'drain', 'drainAll'].includes(op) ;
    memo.set(key, out); return out;
  }

  /* ---------- fight setup ---------- */
  const tune = id => TUNE.layer && TUNE.layer[ENEMIES[id].layer] || TUNE;
  const movesOf = e => { const d = ENEMIES[e.id]; return e.mine ? e.mine[e.turned ? 1 : 0] : e.turned ? d.phase.moves : d.moves; };
  /* the one at the top holds your own cards. A card gives the shape of the move (how many hits, what else it does), the turn gives its weight;
     below half they start changing halves the way you do, so what comes then has never been printed */
  function copycat(st, deck) {
    const seen = new Set(), rank = c => (isSewn(c) ? 5 : 0) + (c.lu ? 1 : 0) + (c.ru ? 1 : 0) + Math.max(0, (CARDS[wholeOf(c)] || [0, 0, 0])[2]);
    const all = shuffle(st, deck.filter(c => c.l && c.r).map(c => ({l: c.l, r: c.r, lu: !!c.lu, ru: !!c.ru}))).filter(c => { const k = c.l + '|' + c.r; if (seen.has(k) || compile(c).junk) return false; seen.add(k); return true; }).sort((a, b) => rank(b) - rank(a));
    const hits = all.filter(c => compile(c).attack), rest = all.filter(c => !compile(c).attack); if (!hits.length) hits.push(make('knock')); if (!rest.length) rest.push(make('hide')); const at = (a, i) => a[i % a.length];
    const does = (j, k) => j.op.startsWith(k) || j.plus.some(p => p[0].startsWith(k));
    const hit = (c, T) => { const j = compile(c), h = Math.min(4, j.reps || 1), m = {card: c}; if (does(j, 'weak')) { m.weak = 1; T *= .85; } else if (does(j, 'vuln')) { m.vuln = 1; T *= .8; } else if (does(j, 'fade')) { m.fade = 3; T *= .8; } else if (does(j, 'drain') || does(j, 'heal')) { m.heal = 9; T *= .85; } else if (does(j, 'block')) { m.b = 8; T *= .9; } m.a = Math.max(2, Math.round(T / h)); if (h > 1) m.h = h; return m; };
    const wait = c => { const j = compile(c), m = {card: c, b: 16}; if (does(j, 'heal')) { m.heal = 12; m.b = 11; } else if (does(j, 'weak')) m.weak = 1; else if (does(j, 'vuln')) m.vuln = 1; else if (does(j, 'fade')) m.fade = 3; else if (!does(j, 'block')) { m.s = 2; m.b = 12; } return m; };
    const [p, q] = swap(at(hits, 0), at(rest, 1)), [x, y] = swap(at(hits, 1), at(hits, 2));
    const any = (c, T) => compile(c).attack ? hit(c, T) : wait(c);
    return [[hit(at(hits, 0), 14), wait(at(rest, 0)), hit(at(hits, 1), 18), hit(at(hits, 2), 23)], [any(p, 17), Object.assign(hit(x, 15), {rip: 1}), any(q, 17), hit(y, 25)]];
  }
  function intent(st, e) {
    const list = movesOf(e);
    if (ENEMIES[e.id].cycle) { e.next = list[e.turn % list.length]; return; }
    const was = JSON.stringify(e.next); let m; do { m = pick(st, list); } while (list.length > 1 && JSON.stringify(m) === was); e.next = m;
  }
  function spawn(st, id, deck) {
    const d = ENEMIES[id], hp = Math.round((d.hp[0] + Math.floor(rand(st) * (d.hp[1] - d.hp[0] + 1))) * tune(id).hp);
    const e = {id, hp, max: hp, block: 0, str: 0, weak: 0, vuln: 0, fade: 0, turn: 0, next: null, turned: false};
    if (d.copy) e.mine = copycat(st, deck); if (!d.cycle) e.turn = 0; intent(st, e); return e;
  }
  function setup({deck, hp, maxHp, seed, group, items, hero, ease, pocket, step, type}, party, who) {
    const st = {hero: hero || '', ease: ease || 1, seed: seed | 0, hp, maxHp, block: 0, energy: ENERGY, turn: 0, hand: [], discard: [], gone: [], draw: [], str: 0, weak: 0, vuln: 0, charge: 0, shield: 0, thorns: 0, fade: 0, ripNext: 0, tieNext: 0, cnt: {},
      splices: 0, played: 0, later: [], engines: [], enemies: [], over: null, items: items || [], stats: {plays: 0, splices: 0}, staleNext: 0, uid: 1, pocket: (pocket || []).slice()};
    const chairs = st.items.reduce((n, id) => n + (ITEMS[id] && ITEMS[id].junk || 0), 0); if (chairs) deck = deck.concat(Array.from({length: chairs}, () => make('chair')));
    st.draw = shuffle(st, deck.map(d => Object.assign({}, d, {id: st.uid++})));
    if (!party) { st.enemies = group.map(id => spawn(st, id, deck)); st.enemies.forEach(e => harder(e, step, type)); } else { st.party = party; st.who = who; }
    return st;
  }
  /* the steps you added yourself: a tenth here, a tenth there */
  function harder(e, step, type) {
    if (step === undefined || step === null) return; const soft = (TUNE.soft || [])[step] || [1, 1], big = type === 'elite' && step >= 3 || type === 'boss' && step >= 4; let h = (1 + (big ? .08 : 0) + (step >= 8 ? .05 : 0)) * soft[0], k = (1 + (type === 'elite' && big ? .08 : type === 'fight' && step >= 2 ? .1 : 0)) * soft[1];
    if (h !== 1) e.hp = e.max = Math.round(e.max * h); if (k !== 1) e.k = (e.k || 1) * k; if (step >= 10 && e.mine) e.mine = [e.mine[1], e.mine[1]], e.turn = 0, e.next = e.mine[0][0];
  }
  function open(st, ev) {
    if (has(st, 'apron')) { st.startBlock = 8; }
    if (has(st, 'whistle')) st.str += 1;
    if (has(st, 'thimble')) st.thorns += 2;
    if (has(st, 'pepper')) st.enemies.forEach(e => e.vuln = 1);
    fire(st, 'fight', ev); startTurn(st, ev);
  }
  function startCombat(o) { const st = setup(o), ev = []; open(st, ev); st.opening = ev; return st; }

  /* ---------- more than one of you: everybody has a hand, energy and needles of their own, the things in front of you are the same ones.
     Cards go down in whatever order you like; what stands over there moves when all of you have ended the turn, and hits all of you ---------- */
  const tag = (ev, p) => ({push: x => { if (x.p === undefined) x.p = p; ev.push(x); }});
  const up = P => P.filter(s => s.over !== 'down');
  function startParty({seed, group, players}) {
    const P = [], N = players.length, K = TUNE.party && TUNE.party[N] || {hp: N, dmg: 1}, foes = [], ev = [];
    players.forEach((o, i) => { const st = setup(o, P, i); st.enemies = foes; P.push(st); });
    /* at the very top there is one waiting for each of you, with your own cards */
    const ids = ENEMIES[group[0]].copy ? players.map(() => group[0]) : group, rs = {seed: seed | 0};
    ids.forEach((id, i) => { const mirror = ENEMIES[id].copy, e = spawn(rs, id, mirror ? players[i].deck : null), k = mirror ? K.hp / N : K.hp; e.hp = e.max = Math.round(e.max * k); e.k = K.dmg; if (mirror) { e.only = i; e.as = players[i].hero; } harder(e, players[0].step, players[0].type); foes.push(e); });
    P.forEach((st, i) => { st.partyK = K; open(st, tag(ev, i)); }); P.opening = ev; return P;
  }
  /* after anything anybody does: is it over for all of you, one way or the other */
  function settleParty(P, ev) {
    if (P.every(s => s.over === 'win') || P.every(s => s.over === 'lose')) return;
    if (!P[0].enemies.some(e => e.hp > 0)) { P.forEach(s => { if (s.over === 'down') s.hp = 1; s.over = 'win'; }); if (!ev.some(x => x.t === 'win')) ev.push({t: 'win'}); return; }
    if (!up(P).length) { P.forEach(s => s.over = 'lose'); ev.push({t: 'lose'}); }
  }
  const has = (st, id) => st.items.includes(id);
  /* things you carry: each has rules {when, do, every, if} and may have standing numbers in stat */
  const FLAT = {hitAll: 'grazeAll', hitOne: 'hitOne'};
  function fire(st, when, ev) {
    if (st.firing > 2) return; st.firing = (st.firing || 0) + 1;
    for (const id of st.items) { const d = ITEMS[id]; if (!d || !d.rules) continue;
      d.rules.forEach((r, i) => {
        if (r.when !== when || st.over) return;
        if (r.if === 'low' && st.hp > st.maxHp / 2 || r.if === 'full' && st.hp < st.maxHp || r.if === 'noblock' && st.block > 0 || r.if === 'empty' && st.hand.length || r.if === 'nosplice' && st.turnSplices) return;
        if (r.every) { const k = id + i; st.cnt[k] = (st.cnt[k] || 0) + 1; if (st.cnt[k] < r.every) return; st.cnt[k] = 0; }
        ev.push({t: 'item', id}); for (const [op, v] of r.do) act(st, FLAT[op] || op, v, null, ev);
      }); }
    st.firing--;
  }
  const standing = (st, key) => st.items.reduce((n, id) => n + (ITEMS[id] && ITEMS[id].stat && ITEMS[id].stat[key] || 0), 0);
  function startTurn(st, ev) {
    st.turn++; st.block = 0; st.energy = ENERGY + standing(st, 'energy'); st.played = 0; st.turnSplices = 0; st.gaveBack = false;
    st.splices = Math.max(0, TUNE.splices + standing(st, 'splices') + (st.turn === 1 && has(st, 'needle') ? 1 : 0) - st.tieNext); st.tieNext = 0;
    ev.push({t: 'turn', turn: st.turn});
    if (st.startBlock) { gainBlock(st, st.startBlock, ev); st.startBlock = 0; }
    if (has(st, 'lantern') && st.turn === 1) st.energy++;
    if (has(st, 'crown')) st.energy++;
    let n = DRAW + standing(st, 'draw'); if (st.turn === 1 && has(st, 'bun')) n += 2; if (st.turn === 1 && has(st, 'shoe')) n -= 2; if (st.turn === 1 && has(st, 'bigcoat')) n -= 1; if (has(st, 'crown')) n -= 1;
    draw(st, n, ev);
    if (st.turn === 1) fire(st, 'turn1', ev); fire(st, 'turn', ev);
    /* something tore your hand before you could */
    for (let k = st.ripNext; k > 0; k--) { const h = shuffle(st, st.hand.map((_, i) => i)).filter(i => !isHalf(st.hand[i])); let done = false; for (const i of h) { const q = h.find(x => x !== i && st.hand[x].r !== st.hand[i].r && st.hand[x].l !== st.hand[i].l); if (q === undefined) continue; const x = st.hand[i], y = st.hand[q], [a, b] = swap(x, y); a.id = x.id; b.id = y.id; st.hand[i] = a; st.hand[q] = b; ev.push({t: 'ripped', from: [x, y], to: [a, b]}); done = true; break; } if (!done) break; }
    st.ripNext = 0;
    const later = st.later; st.later = [];
    for (const j of later) { if (st.over) return; ev.push({t: 'later', card: j.card}); act(st, j.op, j.v, foe(st, null), ev, j); }
    for (const j of st.engines) { if (st.over) return; ev.push({t: 'engine', card: j.card}); act(st, j.op, j.v, foe(st, null), ev, j); }
    st.hand.forEach(c => c.stale = false);
    let k = st.staleNext; st.staleNext = 0;
    for (const c of shuffle(st, st.hand.slice())) { if (!k) break; if (!c.l) continue; c.stale = true; k--; ev.push({t: 'stale', card: c}); }
  }
  function draw(st, n, ev) {
    for (let i = 0; i < n; i++) {
      if (st.hand.length >= HAND_MAX) return;
      if (!st.draw.length) { if (!st.discard.length) return; st.draw = shuffle(st, st.discard); st.discard = []; ev.push({t: 'shuffle'}); }
      const c = st.draw.pop(); st.hand.push(c); ev.push({t: 'draw', card: c});
    }
  }

  /* ---------- damage ---------- */
  const alive = st => st.enemies.filter(e => e.hp > 0);
  const foe = (st, t) => t && t.hp > 0 ? t : alive(st)[0];
  function hurtSelf(st, n, ev, why) { if (n <= 0) return; st.hp -= n; ev.push({t: why || 'selfHurt', amount: n}); if (st.hp > 0) fire(st, 'hurt', ev); if (st.hp <= 0 && !st.over) { st.hp = 0; if (st.party) { st.over = 'down'; st.block = 0; ev.push({t: 'down'}); } else { st.over = 'lose'; ev.push({t: 'lose'}); } } }
  const flat = (st, j) => j ? (j.perHand || 0) * st.hand.length + (j.perSplice || 0) * st.stats.splices + (j.perGone || 0) * st.gone.length : 0;
  const mul = (st, j) => j ? (j.ifLow && st.hp <= st.maxHp / 2 ? j.ifLow : 1) * (j.firstPlay && st.played <= 1 ? j.firstPlay : 1) : 1;
  /* what one hit would do; the screen uses it for the number on the card */
  function preview(st, e, base, j) {
    let n = base * mul(st, j) + st.str + st.charge + flat(st, j);
    if (st.weak) n *= .75;
    if (e && e.vuln) n *= 1.5 * (j && j.ifVuln ? j.ifVuln : 1);
    return Math.max(0, Math.floor(n));
  }
  function strike(st, e, n, ev, pierce, why) {
    if (!e || e.hp <= 0) return 0;
    const soak = pierce ? 0 : Math.min(e.block, n); e.block -= soak; const dealt = Math.min(e.hp, n - soak); e.hp -= n - soak;
    const i = st.enemies.indexOf(e); ev.push({t: why || 'hit', i, amount: n - soak, blocked: soak});
    if (e.hp <= 0) { e.hp = 0; ev.push({t: 'die', i}); if (!alive(st).length && !st.over) { st.over = 'win'; ev.push({t: 'win'}); } else fire(st, 'kill', ev); }
    else { const ph = ENEMIES[e.id].phase; if (ph && !e.turned && e.hp <= e.max * ph.at) { e.turned = true; e.turn = 0; e.block += ph.block; e.str += ph.str; intent(st, e); ev.push({t: 'phase', i}); } }
    return dealt;
  }
  function gainBlock(st, n, ev) { if (n <= 0) return; st.block += n; ev.push({t: 'block', amount: n}); }

  /* one effect; j carries the "how" of the card it came from */
  function act(st, op, v, e, ev, j) {
    if (st.over) return;
    const per = flat(st, j), all = f => alive(st).forEach(f);
    const status = (x, key, n) => { if (!x) return; x[key] += n; ev.push({t: key, i: st.enemies.indexOf(x), amount: n}); };
    if (MATE[op]) { const L = st.party ? st.party.filter(o => o !== st && !o.over) : []; if (!L.length) return act(st, MATE[op], v, e, ev, j); L.forEach(o => act(o, MATE[op], v, null, tag(ev, o.who))); return; }
    switch (op) {
      case 'hit': e = foe(st, e); strike(st, e, preview(st, e, v, j), ev, j && j.pierce); break;
      case 'hitAll': all(x => strike(st, x, preview(st, x, v, j), ev, j && j.pierce)); break;
      case 'graze': strike(st, foe(st, e), v, ev); break; /* flat extra damage: no strength, no charge */
      case 'grazeAll': all(x => strike(st, x, v, ev)); break;
      case 'count': e = foe(st, e); strike(st, e, preview(st, e, v * Math.max(1, st.played), j), ev, j && j.pierce); break;
      case 'countAll': all(x => strike(st, x, preview(st, x, v * Math.max(1, st.played), j), ev, j && j.pierce)); break;
      case 'drain': e = foe(st, e); gainBlock(st, strike(st, e, preview(st, e, v, j), ev, j && j.pierce), ev); break;
      case 'drainAll': { let s = 0; all(x => s += strike(st, x, preview(st, x, v, j), ev, j && j.pierce)); gainBlock(st, s, ev); break; }
      case 'block': gainBlock(st, Math.floor(v * mul(st, j)) + per, ev); break;
      case 'hitOne': strike(st, pick(st, alive(st)), v, ev); break;
      case 'fade': status(foe(st, e), 'fade', v); break;
      case 'fadeAll': all(x => status(x, 'fade', v)); break;
      case 'heal': { const n = Math.min(v, st.maxHp - st.hp); if (n > 0) { st.hp += n; ev.push({t: 'heal', amount: n}); } break; }
      case 'lean': gainBlock(st, v * st.hand.length + per, ev); break;
      case 'charge': st.charge += v + per; ev.push({t: 'charge', amount: v + per}); break;
      case 'vuln': status(foe(st, e), 'vuln', v); break;
      case 'weak': status(foe(st, e), 'weak', v); break;
      case 'vulnAll': all(x => status(x, 'vuln', v)); break;
      case 'weakAll': all(x => status(x, 'weak', v)); break;
      case 'strip': { const x = foe(st, e); if (x && (x.block || x.str > 0)) { x.block = 0; x.str = Math.min(0, x.str); ev.push({t: 'strip', i: st.enemies.indexOf(x)}); } break; }
      case 'draw': draw(st, v, ev); break;
      case 'energy': st.energy += v; ev.push({t: 'energy', amount: v}); break;
      case 'str': st.str += v; ev.push({t: 'str', amount: v}); break;
      case 'thorns': st.thorns += v; ev.push({t: 'thorns', amount: v}); break;
      case 'shield': st.shield += v; ev.push({t: 'shield', amount: v}); break;
      case 'recall': for (let i = 0; i < v && st.discard.length && st.hand.length < HAND_MAX; i++) { const c = st.discard.splice(Math.floor(rand(st) * st.discard.length), 1)[0]; if (j && j.spent) c.free = 1; st.hand.push(c); ev.push({t: 'recall', card: c}); } break;
      case 'lose': hurtSelf(st, v, ev); break;
      case 'vulnMe': st.vuln += v + 1; ev.push({t: 'vulnMe', amount: v}); break;
      case 'cleanse': st.weak = st.vuln = st.fade = 0; ev.push({t: 'cleanse'}); break;
      case 'splice': st.splices += v; ev.push({t: 'moreSplice', amount: v}); break;
    }
  }

  /* ---------- actions ---------- */
  const costOf = (st, c) => Math.max(0, compile(c).cost + (c.stale ? 1 : 0) - (c.free ? TUNE.off || 3 : 0));
  const canPlay = (st, c) => !!c.l && costOf(st, c) <= st.energy;
  const canSplice = (st, i, j) => (st.splices > 0 || (TUNE.swapFree && freeTear(st))) && i !== j && !!st.hand[i] && !!st.hand[j] && !isHalf(st.hand[i]) && !isHalf(st.hand[j]) && st.hand[i].r !== st.hand[j].r && st.hand[i].l !== st.hand[j].l;
  const freeTear = st => st.hero === 'girl' && (st.stats.tears || 0) < (TUNE.gifts || 1);
  const canTear = (st, i) => (st.splices > 0 || freeTear(st)) && !!st.hand[i] && !isHalf(st.hand[i]) && st.hand.length < HAND_MAX;
  /* i has the verb, j is a loose right half. Tearing costs the needle, sewing never does. A full card drops its old right half, and one card is sewn once a turn: no going round in circles */
  const canSew = (st, i, j) => { const a = st.hand[i], b = st.hand[j]; return i !== j && !!a && !!b && !!a.l && !b.l && a.r !== b.r && a.sewn !== st.turn && (!a.r || st.splices > 0 || freeTear(st)); };
  /* tearing is what costs a needle, also when a card has to lose its own half to get another; joining two loose halves is free */
  /* he is good with the heavy ones: the first card of two or more that he sews in a turn */
  const cheaper = (st, p, back) => { if (st.hero === 'boy' && !back && st.cheapTurn !== st.turn && compile(p).cost >= 2) { p.free = 1; st.cheapTurn = st.turn; } };
  const needle = st => { if (!freeTear(st)) st.splices--; st.stats.tears = (st.stats.tears || 0) + 1; };
  function legal(st) {
    const out = []; if (st.over || st.ended) return out;
    const foes = st.enemies.map((e, i) => e.hp > 0 ? i : -1).filter(i => i >= 0);
    st.hand.forEach((c, h) => { if (!canPlay(st, c)) return; if (compile(c).target) foes.forEach(t => out.push({type: 'play', h, target: t})); else out.push({type: 'play', h, target: foes[0]}); });
    if (st.splices > 0 || (TUNE.swapFree && freeTear(st))) for (let i = 0; i < st.hand.length; i++) for (let j = i + 1; j < st.hand.length; j++) if (canSplice(st, i, j)) out.push({type: 'splice', h: i, with: j}, {type: 'splice', h: j, with: i});
    st.hand.forEach((c, h) => { if (canTear(st, h)) out.push({type: 'tear', h}); if (st.party) st.party.forEach((o, to) => { if (canPass(st, h, to)) out.push({type: 'pass', h, to}); }); if (!c.l) st.hand.forEach((_, i) => { if (canSew(st, i, h)) out.push({type: 'sew', h: i, with: h}); }); });
    st.pocket.forEach((id, k) => { if (st.pocket.indexOf(id) !== k) return; if (C.POCKET[id].aim) foes.forEach(target => out.push({type: 'use', k, target})); else out.push({type: 'use', k}); });
    out.push({type: 'end'}); return out;
  }
  /* a loose half goes into somebody else's hand; if they sew it on, it is a card two of you made */
  const canPass = (st, h, to) => { const o = st.party && st.party[to], c = st.hand[h]; return !!o && o !== st && !st.over && !o.over && !st.ended && !o.ended && !!c && isHalf(c) && !!(c.l || c.r) && o.hand.length < HAND_MAX; };
  function apply(st, a) {
    if (!st.party) return one(st, a, []);
    const out = [], P = st.party, ev = tag(out, st.who); if (st.over) return out;
    if (a.type === 'pass') { if (!canPass(st, a.h, a.to)) return out; const o = P[a.to], [c] = st.hand.splice(a.h, 1), g = {l: c.l, r: c.r, lu: c.lu, ru: c.ru, id: o.uid++, got: true}; o.hand.push(g); ev.push({t: 'pass', card: c, to: a.to, as: g}); return out; }
    if (a.type === 'unend') { if (st.ended) { st.ended = false; ev.push({t: 'unend'}); } return out; }
    if (st.ended) return out;
    if (a.type === 'end') { st.ended = true; ev.push({t: 'ended'}); } else one(st, a, ev);
    settleParty(P, out);
    if (!st.over || st.over === 'down') { const U = up(P); if (U.length && U.every(s => s.ended)) round(P, out); }
    return out;
  }
  function round(P, out) {
    const T = P.map((_, i) => tag(out, i)); for (const s of up(P)) closeHand(s, T[s.who]); settleParty(P, out); if (P[0].over === 'win') return;
    foesAct(up(P), out, s => T[s.who], P[0]); for (const s of up(P)) if (!P[0].over || P[0].over === 'down') wane(s, T[s.who]); settleParty(P, out); if (P[0].over === 'win' || P[0].over === 'lose') return;
    P.forEach(s => s.ended = false); for (const s of up(P)) { startTurn(s, T[s.who]); settleParty(P, out); if (s.over === 'win' || s.over === 'lose') return; }
  }
  function one(st, a, ev) {
    if (st.over) return ev;
    if (a.type === 'end') { endTurn(st, ev); return ev; }
    if (a.type === 'use') {
      const id = st.pocket[a.k], d = C.POCKET[id]; if (!d) return ev; const o = a.to !== undefined && st.party && st.party[a.to] && !st.party[a.to].over ? st.party[a.to] : st, E = o === st ? ev : tag({push: x => ev.push(x)}, a.to); st.pocket.splice(a.k, 1); ev.push({t: 'use', id, k: a.k, to: o === st ? undefined : a.to});
      for (const [op, v] of d.do) act(o, op, v, st.enemies[a.target], E); return ev;
    }
    if (a.type === 'splice') {
      if (!canSplice(st, a.h, a.with)) return ev;
      const x = st.hand[a.h], y = st.hand[a.with], [p, q] = swap(x, y);
      p.id = x.id; q.id = y.id; if (TUNE.rest) q.g = 'r'; const back = !!wholeOf(p); cheaper(st, p, back); st.hand[a.h] = p; st.hand[a.with] = q; if (TUNE.swapFree && freeTear(st)) st.stats.tears = (st.stats.tears || 0) + 1; else st.splices--;
      ev.push({t: 'splice', from: [x, y], to: [p, q]}); if (back) return ev; st.stats.splices++; st.turnSplices++;
      if (has(st, 'thread')) gainBlock(st, 3, ev); fire(st, 'splice', ev);
      return ev;
    }
    if (a.type === 'tear') {
      if (!canTear(st, a.h)) return ev; const x = st.hand[a.h], l = {l: x.l, r: null, lu: x.lu, ru: false, id: x.id, from: x.id, gift: freeTear(st)}, r = {l: null, r: x.r, lu: false, ru: x.ru, id: st.uid++, from: x.id}; st.hand.splice(a.h, 1, l, r); needle(st); ev.push({t: 'tear', from: x, to: [l, r]}); return ev;
    }
    if (a.type === 'sew') {
      if (!canSew(st, a.h, a.with)) return ev; const x = st.hand[a.h], y = st.hand[a.with], p = {l: x.l, r: y.r, lu: x.lu, ru: y.ru, id: x.id}, left = x.r ? {l: null, r: x.r, lu: false, ru: x.ru, id: y.id} : null; if (left) needle(st);
      /* the two halves of one card, back together: that is mending a tear, not a new card, so nothing is paid out for it */
      const back = !!wholeOf(p); const both = (x.got || y.got) && !back; if (both) p.g = 'p'; cheaper(st, p, back); p.sewn = st.turn; st.hand[a.h] = p; if (left) st.hand[a.with] = left; else st.hand.splice(a.with, 1); ev.push({t: 'sew', from: [x, y], to: [p, left], both}); if (back) return ev; st.stats.splices++; st.turnSplices++;
      if (has(st, 'thread')) gainBlock(st, 3, ev); fire(st, 'splice', ev); return ev;
    }
    const c = st.hand[a.h]; if (!c || !canPlay(st, c)) return ev;
    const j = compile(c), target = st.enemies[a.target];
    st.energy -= costOf(st, c); st.hand.splice(a.h, 1); st.played++; st.stats.plays++;
    let reps = j.reps; if (j.x) { reps += st.energy; st.energy = 0; }
    ev.push({t: 'play', card: c, target: a.target});
    const how = {perHand: j.perHand, perSplice: j.perSplice, perGone: j.perGone, ifLow: j.ifLow, pierce: j.pierce, ifVuln: j.ifVuln, card: c}, now = Object.assign({firstPlay: j.firstPlay}, how);
    if (j.first) j.plus.forEach(p => { if (p[0] === 'strip') act(st, p[0], p[1], target, ev); });
    if (j.power) { const job = Object.assign({op: j.op, v: j.v}, how); st.engines.push(job); ev.push({t: 'forever', card: c}); act(st, j.op, j.v, target, ev, now); }
    else if (j.delay) for (let i = 0; i < reps; i++) st.later.push(Object.assign({op: j.op, v: j.v}, how));
    else {
      const big = !SMALL[j.op];
      /* it has just spent everything, so what comes back costs one less this turn */
      if (j.x && !big) act(st, j.op, j.v + reps - 1, target, ev, Object.assign({spent: true}, now));
      else for (let i = 0; i < reps; i++) act(st, j.op, j.v, target, ev, now);
      if (j.echo) st.later.push(Object.assign({op: j.op, v: j.echo}, how));
    }
    for (const p of j.plus) if (!(j.first && p[0] === 'strip')) act(st, p[0], p[1], target, ev);
    if (j.attack && !j.delay) st.charge = 0;
    if (has(st, 'music') && st.played % 3 === 0) act(st, 'grazeAll', 4, null, ev);
    c.stale = false; delete c.free;
    /* a bare left half gives the needle back, once a turn; what was torn for nothing gives nothing back */
    if (!c.r && !c.gift && !st.gaveBack && TUNE.back) { st.gaveBack = true; st.splices++; ev.push({t: 'needleBack'}); }
    fire(st, 'play', ev); if (j.attack) fire(st, 'attack', ev);
    if (j.gone) { st.gone.push(c); ev.push({t: 'gone', card: c}); fire(st, 'gone', ev); } else if (j.top) st.draw.push(c); else shelve(st, c);
    return ev;
  }
  /* what an enemy's next attack would do to you right now */
  function blow(st, e, m) { let n = m.a * tune(e.id).dmg * (e.k || 1) * (st.ease || 1) + e.str; if (e.weak) n *= .75; if (st.vuln) n *= 1.5; return Math.max(0, Math.floor(n) - st.shield); }
  /* the ones at the top each have eyes for one of you, as long as that one stands */
  const aims = (st, e) => !st.party || e.only === undefined || e.only === st.who || st.party[e.only].over === 'down';
  const incoming = (st, e) => !e.next || !e.next.a || e.hp <= 0 || !aims(st, e) ? 0 : blow(st, e, e.next) * (e.next.h || 1);
  /* two loose halves that meet in the discard pile close up again: their own other half first, any other if that one is gone */
  function shelve(st, c) {
    delete c.kept; delete c.free;
    if (isHalf(c) && (c.l || c.r)) { const L = st.discard.map((x, i) => i).filter(i => { const x = st.discard[i]; return isHalf(x) && !!x.l === !c.l && !!x.r === !c.r; }), i = L.find(i => st.discard[i].from !== undefined && st.discard[i].from === c.from), k = i === undefined ? L[0] : i;
      if (k !== undefined) { const x = st.discard[k], a = c.l ? c : x, b = c.l ? x : c, n = {l: a.l, r: b.r, lu: a.lu, ru: b.ru, id: a.id}; if (!wholeOf(n)) n.g = 'r'; st.discard[k] = n; return; } }
    st.discard.push(c);
  }
  function closeHand(st, ev) {
    ev.push({t: 'endTurn'}); fire(st, 'end', ev); if (st.over) return;
    /* a loose half waits one turn for you; after that it goes looking for its other half by itself */
    st.hand.forEach(c => { delete c.free; }); const keep = st.hand.filter(c => compile(c).retain && !(TUNE.wait && isHalf(c) && c.kept)); st.hand.filter(c => !keep.includes(c)).forEach(c => shelve(st, c)); st.hand = keep; keep.forEach(c => { if (isHalf(c)) c.kept = true; });
  }
  /* they move, one after the other. L: everybody still standing (one, on your own); to(s): where that one's events go; A: whose dice are thrown for what comes next */
  function foesAct(L, ev, to, A) {
    const gone = () => L.every(s => s.over), won = () => L.some(s => s.over === 'win') || !A.enemies.some(e => e.hp > 0);
    for (const e of A.enemies) {
      if (e.hp <= 0 || gone() || won()) continue; const S = L.find(s => !s.over);
      if (e.fade) { strike(S, e, e.fade, to(S), true, 'fadeHit'); if (e.fade) e.fade--; if (won() || e.hp <= 0) continue; }
      const m = e.next, i = A.enemies.indexOf(e), who = () => L.filter(s => !s.over && aims(s, e)); e.block = 0; ev.push({t: 'act', i, move: m});
      if (m.b) { e.block += m.b; ev.push({t: 'foeBlock', i, amount: m.b}); }
      if (m.a) for (let h = 0; h < (m.h || 1) && e.hp > 0; h++) for (const st of who()) {
        if (e.hp <= 0 || st.over) continue; const n = blow(st, e, m), soak = Math.min(st.block, n), E = to(st); st.block -= soak; E.push({t: 'foeHit', i, amount: n - soak, blocked: soak});
        hurtSelf(st, n - soak, E, 'hurt');
        if (st.thorns && !st.over) strike(st, e, st.thorns, E);
      }
      if (gone() || won() || e.hp <= 0) continue;
      if (m.s) { e.str += m.s; ev.push({t: 'foeStr', i, amount: m.s}); }
      for (const st of who()) { const E = to(st);
        if (m.vuln) { st.vuln += m.vuln + 1; E.push({t: 'vulnMe', amount: m.vuln}); } if (m.weak) { st.weak += m.weak + 1; E.push({t: 'weakMe', amount: m.weak}); }
        if (m.junk) for (let k = 0; k < m.junk; k++) { const c = Object.assign(make('chair'), {id: st.uid++}); st.discard.push(c); E.push({t: 'junk', card: c, i}); }
        if (m.fade) { st.fade += m.fade; E.push({t: 'fadeMe', amount: m.fade}); } }
      if (m.heal) { const n = Math.min(m.heal, e.max - e.hp); e.hp += n; if (n) ev.push({t: 'foeHeal', i, amount: n}); }
      for (const st of who()) { const E = to(st);
        if (m.rip) { st.ripNext += m.rip; E.push({t: 'ripSoon', i, amount: m.rip}); } if (m.tie) { st.tieNext += m.tie; E.push({t: 'tieSoon', i, amount: m.tie}); }
        if (m.stale) { st.staleNext += m.stale; E.push({t: 'staleSoon', i, amount: m.stale}); } }
      if (e.weak) e.weak--; if (e.vuln) e.vuln--;
      if (e.next === m) { e.turn++; intent(A, e); }
    }
  }
  function wane(st, ev) {
    if (st.fade && !st.over) { hurtSelf(st, st.fade, ev, 'fadeHurt'); st.fade--; }
    if (st.weak) st.weak--; if (st.vuln) st.vuln--;
    st.shield = 0;
  }
  function endTurn(st, ev) { closeHand(st, ev); if (st.over) return; foesAct([st], ev, () => ev, st); wane(st, ev); if (!st.over) startTurn(st, ev); }

  /* cheap deep copy for the bot */
  /* a fight as one letter, and back: for somebody whose table no longer looks like everybody else's */
  const pack = P => JSON.stringify({E: P[0].enemies, P: P.map(s => Object.assign({}, s, {party: 0, enemies: 0}))});
  const unpack = (P, m) => { const {E, P: Q} = JSON.parse(m); Q.forEach((q, i) => { for (const k in P[i]) if (!(k in q)) delete P[i][k]; Object.assign(P[i], q, {party: P, enemies: E}); }); return P; };
  /* the order in which things were written down does not matter */
  const tidy = x => Array.isArray(x) ? x.map(tidy) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { o[k] = tidy(x[k]); return o; }, {}) : x;
  const digest = P => { const m = JSON.stringify(tidy(JSON.parse(pack(P)))); let h = 7; for (let i = 0; i < m.length; i++) h = h * 31 + m.charCodeAt(i) | 0; return h; };
  const clone = st => st.party ? cloneParty(st.party)[st.who] : copy(st);
  function copy(st) {
    const cp = a => a.map(c => Object.assign({}, c));
    return Object.assign({}, st, {hand: cp(st.hand), pocket: st.pocket.slice(), discard: st.discard.slice(), gone: st.gone.slice(), draw: st.draw.slice(), later: st.later.slice(), engines: st.engines.slice(), stats: Object.assign({}, st.stats), cnt: Object.assign({}, st.cnt), enemies: st.enemies.map(e => Object.assign({}, e)), opening: null});
  }
  function cloneParty(P) { const Q = P.map(copy), E = Q[0].enemies; Q.forEach(s => { s.enemies = E; s.party = Q; }); return Q; }

  /* three cards after a fight, with a pity counter for rares */
  function reward(st, kind, pity, duo) {
    const odds = kind === 'elite' ? [50, 40, 10] : [60, 37, 3], pool = r => Object.keys(CARDS).filter(id => CARDS[id][2] === r && (duo || !CARDS[id][3])), out = [];
    while (out.length < 3) {
      const rare = Math.max(0, odds[2] - 5 + pity.n), x = rand(st) * 100, r = x < rare ? 3 : x < rare + odds[1] ? 2 : 1;
      const id = pick(st, pool(r)); if (out.includes(id)) continue; out.push(id);
      if (r === 3) pity.n = 0; else if (r === 1) pity.n++;
    }
    return out;
  }

  const RULES = {pack, unpack, digest, startCombat, startParty, cloneParty, canPass, aims, apply, legal, clone, incoming, blow, reward, compile, swap, make, isSewn, isHalf, wholeOf, canTear, canSew, freeTear, preview, costOf, canPlay, canSplice, rand, pick, shuffle, foe, alive, SMALL, ENERGY};
  if (typeof module !== 'undefined') module.exports = RULES; else root.RULES = RULES;
})(this);
