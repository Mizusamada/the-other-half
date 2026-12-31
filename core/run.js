'use strict';
/* One climb: the hanging map, tearing it, items, money and rewards. No drawing. */
(function (root) {
  const node = typeof module !== 'undefined', C = node ? require('./content.js') : root.CONTENT, R = node ? require('./rules.js') : root.RULES;
  const ROWS = 12, COLS = 5;
  /* the five steps that are always the same */
  const FIXED = {0: 'fight', 3: 'item', 6: 'memory', 10: 'rest', 11: 'boss'};
  const ITEMS = C.ITEMS;

  /* ---------- the map: node = {r, c, type, hidden, next: [cols]} keyed "r,c" ---------- */
  const at = (map, r, c) => map.nodes[r + ',' + c];
  const row = (map, r) => Object.values(map.nodes).filter(n => n.r === r).sort((a, b) => a.c - b.c);
  function makeMap(rs, step) {
    const map = {nodes: {}, shift: {}, torn: null}, rnd = () => R.rand(rs);
    const put = (r, c) => map.nodes[r + ',' + c] || (map.nodes[r + ',' + c] = {r, c, type: null, hidden: false, next: [], done: false});
    /* it hangs by its root: the bottom tip is narrow, higher rows are wider */
    const lo = r => r === 0 ? 1 : 0, hi = r => r === 0 ? 3 : 4;
    const starts = R.shuffle(rs, [1, 2, 3, 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 3)]);
    for (const s of starts) {
      let c = s; put(0, c);
      for (let r = 0; r < ROWS - 2; r++) {
        let opts = [c - 1, c, c + 1].filter(x => x >= lo(r + 1) && x <= hi(r + 1));
        /* two strings never cross */
        opts = opts.filter(x => { const o = at(map, r, x); return x === c || !o || !o.next.includes(c); });
        const x = R.pick(rs, opts), n = put(r, c); if (!n.next.includes(x)) n.next.push(x); put(r + 1, x); c = x;
      }
      const last = put(ROWS - 2, c); if (!last.next.includes(2)) last.next.push(2);
    }
    /* no long corridors: whoever has one string gets a second one to a neighbour, and where nothing hangs there yet something is hung there.
       Two strings still never cross */
    const free = (r, c, x) => row(map, r).every(m => m.c === c || !m.next.length || (m.c < c ? Math.max(...m.next) <= x : Math.min(...m.next) >= x));
    for (let r = 0; r < ROWS - 2; r++) for (const n of R.shuffle(rs, row(map, r))) {
      if (n.next.length > 1) continue; const led = row(map, r - 1).filter(p => p.next.includes(n.c)), must = r === 0 || led.some(p => p.next.length < 2);
      if (!must && rnd() < .1) continue;
      const can = R.shuffle(rs, [n.c - 1, n.c, n.c + 1].filter(x => !n.next.includes(x) && x >= lo(r + 1) && x <= hi(r + 1) && free(r, n.c, x))), have = can.filter(x => at(map, r + 1, x)); let x = have[0];
      if (x === undefined) for (const y of can) { if (r + 1 === ROWS - 2) { put(r + 1, y).next.push(2); x = y; break; } const on = [y, y - 1, y + 1].filter(z => at(map, r + 2, z) && free(r + 1, y, z)); if (on.length) { put(r + 1, y).next.push(on[0]); x = y; break; } }
      if (x !== undefined) n.next.push(x);
    }
    put(ROWS - 1, 2);
    const list = Object.values(map.nodes); list.forEach(n => n.next.sort());
    for (const n of list) if (FIXED[n.r]) n.type = FIXED[n.r];
    /* one lost-and-found and one tailor always exist, and are always named on the map */
    const claim = (type, rows) => { const free = list.filter(n => !n.type && rows.includes(n.r)); const n = R.pick(rs, free); n.type = type; n.sure = true; };
    claim('lost', [7, 8]); claim('tailor', [4, 5]); claim('shop', [8, 9]); claim('elite', [5, 7, 8, 9]); claim('swap', [4, 5, 7, 8]);
    const bag = {fight: 38, event: 17, choice: 9, elite: step >= 1 ? 16 : 9, shop: 6, rest: 6, item: 3, gamble: 6, echo: 4, empty: 5, tailor: 3, swap: 4};
    for (const n of list.sort((a, b) => a.r - b.r)) {
      if (n.type) continue;
      const from = list.filter(p => p.r === n.r - 1 && p.next.includes(n.c)).map(p => p.type), sib = list.filter(p => p !== n && p.r === n.r && p.type && from.length && list.some(q => q.r === n.r - 1 && q.next.includes(p.c) && q.next.includes(n.c))).map(p => p.type);
      const ok = Object.keys(bag).filter(t => {
        if (t === 'elite' && n.r < 4) return false; if (t === 'rest' && (n.r < 4 || n.r === 9)) return false; if (t === 'echo' && n.r < 5 || t === 'swap' && n.r < 4) return false;
        if (t !== 'fight' && t !== 'event' && (from.includes(t) || sib.includes(t))) return false; return true;
      });
      /* two doors side by side with the same thing behind them are no choice */ const w = t => sib.includes(t) ? bag[t] * .3 : bag[t]; let x = rnd() * ok.reduce((s, t) => s + w(t), 0); n.type = ok.find(t => (x -= w(t)) < 0) || 'fight';
      if (['event', 'choice', 'gamble', 'empty', 'echo'].includes(n.type) && rnd() < .55) n.hidden = true;
    }
    return map;
  }
  /* tear the map above row r and slide the upper part by d columns: the strings between
     the two halves now end at whatever hangs there. Nothing is ever left without a way up. */
  function tearResult(map, r, d) {
    const up = row(map, r + 1), out = {};
    for (const n of row(map, r)) {
      const hit = new Set(); for (const c of n.next) { const t = up.find(u => u.c + d === c); if (t) hit.add(t.c); }
      if (!hit.size) { const want = n.next[0] - d; hit.add(up.slice().sort((a, b) => Math.abs(a.c - want) - Math.abs(b.c - want))[0].c); }
      out[n.c] = [...hit].sort();
    }
    return out;
  }
  const canTear = (run, r) => !run.map.torn && r >= Math.max(0, run.pos ? run.pos.r : 0) && r <= ROWS - 4;
  function tear(run, r, d) {
    if (!canTear(run, r) || (d !== 1 && d !== -1)) return false;
    const res = tearResult(run.map, r, d); for (const n of row(run.map, r)) n.next = res[n.c];
    run.map.torn = {r, d}; return true;
  }
  /* what waits next door is settled when you stand in front of it, so the door can give it away */
  function peek(run, list) {
    for (const n of list) if (n.type === 'elite' && !n.g) n.g = elite(run);
    const id = g => g.join(), taken = run.lastGroup ? [id(run.lastGroup)] : []; for (const n of list) if (n.type === 'fight' && !n.g) { const pool = early(run) ? who(run).easy : who(run).hard, free = pool.filter(g => !taken.includes(id(g))); n.g = R.pick(run.rs, free.length ? free : pool); taken.push(id(n.g)); } else if (n.g) taken.push(id(n.g));
    return list;
  }
  const options = run => peek(run, run.pos ? at(run.map, run.pos.r, run.pos.c).next.map(c => at(run.map, run.pos.r + 1, c)).filter(Boolean) : row(run.map, 0));

  /* ---------- a run ---------- */
  function start(seed, hero, ghost, step) {
    const run = {v: 1, seed: seed | 0, rs: {seed: seed | 0}, hero: hero || 'girl', hp: C.HEROES[hero || 'girl'].hp, max: C.HEROES[hero || 'girl'].hp, gold: 40, deck: C.HEROES[hero || 'girl'].deck.map(x => R.make(x)), items: [], pocket: [], luck: 40, step: step || 0, pos: null, pity: {n: 0}, fights: 0, seen: [], log: [], flags: {}, ghost: ghost || null, removed: 0};
    if (run.step >= 6) run.deck.push(R.make('chair')); run.map = makeMap(run.rs, run.step); return run;
  }
  function enter(run, n) { run.pos = {r: n.r, c: n.c}; n.hidden = false; n.done = true; run.log.push(n.type); return n; }
  const who = run => C.LAYER[run.layer || 1], early = run => run.fights - (run.base || 0) < 2;
  const elite = run => { const e = run.flags.elite; return e !== undefined ? who(run).elite[1 - e] : R.pick(run.rs, who(run).elite); };
  /* the boss is down and there is another layer above: a new map hangs there, some of the strength comes back, the deck and what you carry stay */
  const more = run => (run.layer || 1) < C.LAYERS;
  function rise(run) { run.layer = (run.layer || 1) + 1; run.base = run.fights; run.pos = null; run.lastGroup = null; delete run.flags.elite; run.map = makeMap(run.rs, run.step); return heal(run, Math.ceil((run.max - run.hp) * (run.step >= 5 ? .5 : .7))); }
  /* above the last floor there is only the room at the tip. The tea is hot: most of what you lost comes back */
  function summit(run) { run.layer = 4; run.base = run.fights; run.pos = {r: 11, c: 0}; run.pending = false; run.lastGroup = null; return heal(run, Math.ceil((run.max - run.hp) * .8)); }
  function group(run, type) {
    if (run.robbed) return [['seller', 'sellerb', 'sellerc'][(run.layer || 1) - 1]];
    if (type === 'boss') return R.pick(run.rs, who(run).boss);
    if (type === 'elite') { const h = run.pos && at(run.map, run.pos.r, run.pos.c), g = h && h.g || elite(run); run.flags.elite = who(run).elite.findIndex(x => x.join() === g.join()); return g; }
    const here = run.pos && at(run.map, run.pos.r, run.pos.c); if (here && here.g) return run.lastGroup = here.g;
    const pool = early(run) ? who(run).easy : who(run).hard; let g; do g = R.pick(run.rs, pool); while (g === run.lastGroup && pool.length > 1); run.lastGroup = g; return g;
  }
  const combat = (run, type) => ({deck: run.deck, hp: run.hp, maxHp: run.max, seed: Math.floor(R.rand(run.rs) * 1e9), group: group(run, type), items: run.items, pocket: run.pocket, step: run.step, type, hero: run.hero, ease: type === 'fight' ? [.84, .88, .93][run.fights] || 1 : 1});
  /* call after a won fight; returns what there is to pick up */
  function spoils(run, st, type) {
    run.hp = Math.max(1, st.hp); run.fights++; run.pocket = (st.pocket || []).slice(); if (run.items.includes('jam')) heal(run, 6);
    const gold0 = {fight: 18, elite: 30, boss: 60}[type] + Math.floor(R.rand(run.rs) * 7) + (run.items.includes('purse') ? 8 : 0), gold = Math.round(gold0 * (run.step >= 7 ? .75 : 1)); run.gold += gold;
    const cards = R.reward(run.rs, type, run.pity, run.duo); if (run.items.includes('mirror')) { const more = R.reward(run.rs, type, run.pity, run.duo).find(x => !cards.includes(x)); if (more) cards.push(more); }
    return {gold, cards, item: type === 'elite' || (type === 'boss' && more(run)) ? newItem(run) : null, small: findSmall(run)};
  }
  /* something small for the pocket: four times in ten, and the longer nothing turns up the likelier it gets */
  const SLOTS = 3, small = (run, n) => { const x = R.rand(run.rs), all = Object.keys(C.POCKET), r = x < .72 ? 1 : 2; return R.pick(run.rs, all.filter(k => C.POCKET[k].r === r)); };
  function findSmall(run) { if (R.rand(run.rs) * 100 < (run.luck === undefined ? 40 : run.luck)) { run.luck = Math.max(10, (run.luck || 40) - 10); return small(run); } run.luck = (run.luck || 40) + 10; return null; }
  const keepSmall = (run, id) => { run.pocket = run.pocket || []; if (run.pocket.length >= SLOTS) return false; run.pocket.push(id); return true; };
  const heal = (run, n) => { const was = run.hp; run.hp = Math.min(run.max, run.hp + n); return run.hp - was; };
  function newItem(run, bad) { const free = Object.keys(ITEMS).filter(k => !run.items.includes(k) && (ITEMS[k].bad || 0) === (bad || 0) && (run.duo || !ITEMS[k].duo)); return free.length ? R.pick(run.rs, free) : null; }
  function gain(run, id) { if (!id || run.items.includes(id)) return; run.items.push(id); if (id === 'mirror') { run.max -= 12; run.hp = Math.min(run.hp, run.max); } if (id === 'bigcoat') { run.max += 25; run.hp += 25; } if (id === 'acorn') { run.max += 10; run.hp += 10; } if (id === 'jar') run.gold += 80; }
  /* what a thing did to you when you got it goes with it */
  function lose(run, id) { const i = run.items.indexOf(id); if (i < 0 || ITEMS[id].bad) return false; run.items.splice(i, 1); const d = {mirror: 12, bigcoat: -25, acorn: -10}[id] || 0; if (d) { run.max += d; run.hp = Math.max(1, Math.min(run.hp, run.max)); } return true; }
  /* the table where you leave one thing and take another: three of each kind lie there */
  function table(run) { const items = [], smalls = []; for (let i = 0; i < 40 && items.length < 3; i++) { const x = newItem(run); if (!x) break; if (!items.includes(x)) items.push(x); } for (let i = 0; i < 40 && smalls.length < 3; i++) { const x = small(run); if (!smalls.includes(x) && !(run.pocket || []).includes(x)) smalls.push(x); } return {items, smalls}; }
  function trade(run, kind, give, get) { if (kind === 'item') { if (!lose(run, give)) return false; gain(run, get); return true; } const i = run.pocket.indexOf(give); if (i < 0) return false; run.pocket.splice(i, 1, get); return true; }
  /* you took it and ran, and you got away with it. The others hear of it and ask for more from now on */
  function away(run, st, loot) { run.robbed = null; run.hp = Math.max(1, st.hp); run.fights++; run.pocket = (st.pocket || []).slice(); run.heat = 1; if (run.items.includes('jam')) heal(run, 6); if (!loot) return; if (loot.kind === 'card') run.deck.push(R.make(loot.id)); else if (loot.kind === 'item') gain(run, loot.id); }
  const restHeal = run => Math.floor(run.max * .3 * (run.step >= 9 ? .67 : 1)) + (run.items.includes('cup') ? 10 : 0);
  /* mending improves one half of one card for good */
  const canMend = (c, side) => !R.compile(c).junk && (side === 'l' ? !c.lu : !c.ru);
  const mend = (run, i, side) => { const c = run.deck[i]; if (!c || !canMend(c, side)) return false; c[side + 'u'] = true; return true; };
  /* the tailor sews a splice into the deck for the rest of the climb */
  const sew = (run, i, j) => { const a = run.deck[i], b = run.deck[j]; if (!a || !b || i === j || (a.l === b.l) || (a.r === b.r)) return false; const [p, q] = R.swap(a, b); for (const x of [p, q]) if (!R.wholeOf(x)) x.g = 't'; run.deck[i] = p; run.deck[j] = q; return true; };
  const PRICE = {1: 45, 2: 70, 3: 130};
  function shop(run) {
    const cards = []; while (cards.length < 5) { const x = R.reward(run.rs, cards.length > 3 ? 'elite' : 'fight', run.pity, run.duo)[0]; if (!cards.some(c => c.id === x)) cards.push({id: x, price: PRICE[C.CARDS[x][2]] + Math.floor(R.rand(run.rs) * 11) - 5}); }
    const items = []; for (let k = 0; k < 2; k++) { const free = Object.keys(ITEMS).filter(i => !ITEMS[i].bad && !run.items.includes(i) && !items.some(x => x.id === i)); if (free.length) items.push({id: R.pick(run.rs, free), price: 110 + Math.floor(R.rand(run.rs) * 31)}); }
    const smalls = []; while (smalls.length < 2) { const id = small(run); if (!smalls.some(x => x.id === id)) smalls.push({id, price: C.POCKET[id].r === 1 ? 32 + Math.floor(R.rand(run.rs) * 7) : 48 + Math.floor(R.rand(run.rs) * 9)}); }
    const out = {cards, items, smalls, remove: 60 + run.removed * 25}; if (run.items.includes('piggy')) { [...cards, ...items, ...smalls].forEach(x => x.price = Math.round(x.price * .8)); out.remove = Math.round(out.remove * .8); } if (run.heat) { [...cards, ...items, ...smalls].forEach(x => x.price = Math.round(x.price * 1.3)); out.remove = Math.round(out.remove * 1.3); } return out;
  }
  const RUN = {ROWS, COLS, FIXED, ITEMS, makeMap, at, row, tearResult, canTear, tear, options, start, enter, more, rise, summit, combat, spoils, heal, newItem, gain, restHeal, canMend, mend, sew, shop, SLOTS, keepSmall, lose, table, trade, away};
  if (node) module.exports = RUN; else root.RUN = RUN;
})(this);
