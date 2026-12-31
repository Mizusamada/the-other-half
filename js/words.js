'use strict';
/* language, and turning a card into words */
(function (root) {
  let lang = 0;
  try { const s = localStorage.getItem('half.lang'); lang = s !== null ? +s : /^zh/i.test(navigator.language) ? 1 : /^ja/i.test(navigator.language) ? 2 : 0; } catch (e) {}
  /* the third language is a list beside the other two: numbers are taken out of the English, the line is found, and they go back in */
  const ja = s => { if (!s || s === ' ') return ''; if (s === ', ') return '、'; const D = root.JA || {}, put = (l, n) => l.replace(/\{(\d)\}/g, (_, i) => n[i]); let n = s.match(/\d+/g) || [], l = D[s.replace(/\d+/g, '#')]; if (l !== undefined) return put(l, n);
    /* 5×2 is one number to the reader */
    n = s.match(/\d+(?:×\d+)?/g) || []; l = D[s.replace(/\d+(?:×\d+)?/g, '#')]; if (l !== undefined) return put(l, n); if (s.startsWith('Next turn: ')) return D['Next turn: '] + s.slice(11); W.miss.add(s); return s; };
  const W = {
    get lang() { return lang; },
    set(n) { lang = n; try { localStorage.setItem('half.lang', n); } catch (e) {} document.documentElement.lang = ['en', 'zh-CN', 'ja'][n]; },
    LANGS: ['English', '中文', '日本語'], get cjk() { return lang > 0; }, miss: new Set(),
    /* t(['en','zh']) or t('en','zh') */
    t: (a, b) => { if (Array.isArray(a)) [a, b] = a; return lang === 2 ? (root.JA && root.JA[a + '|' + b]) || ja(a) : lang ? b : a; }
  };
  const t = W.t;
  /* what each right half does, in plain words */
  const HOW = {
    hard: ['Hits harder', '更用力'], awhile: ['+2 Block', '多挡 2'], twice: ['Twice, a bit weaker', '来两次，每次轻一点'], around: ['Draw 1, a bit weaker', '抽 1 张，轻一点'],
    away: ['Much stronger, once per fight', '强很多，一场只能用一次'], back: ['+3 Block', '多挡 3'], down: ['Vulnerable 1', '易伤 1'], off: ['Weak 1', '虚弱 1'], through: ['Ignores Block', '无视格挡'],
    tight: ['Stays in hand', '不打就留在手里'], quietly: ['Costs 1 less, weaker', '少花 1 点，轻一些'], allnight: ['Again next turn, weaker', '下回合再来一次，轻一些'], outloud: ['To all enemies', '对所有敌人'],
    slowly: ['Next turn, much stronger', '下回合才来，强很多'], everywhere: ['To all enemies, +3 to all', '对所有敌人，再各打 3'], along: ['Next hit +3', '下一击 +3'], again: ['Back on top of the draw pile', '回到牌堆顶'],
    bright: ['Costs 1 more, nearly double', '多花 1 点，几乎翻倍'], shut: ['+4 Block', '多挡 4'], inside: ['+2 Thorns', '尖刺 +2'], on: ['Gain 1 Energy, weaker', '得 1 点能量，轻一些'], deep: ['Extra on Vulnerable', '对易伤的更狠'],
    together: ['+1 per card in hand', '每有一张手牌 +1'], badly: ['Nearly double, you get Vulnerable', '几乎翻倍，自己易伤'], onme: ['Next hits on you −2', '这回合挨的每一下少 2'], goodbye: ['Draw 2, once per fight', '抽 2 张，一场只能用一次'],
    home: ['+3 Block, cleanse', '多挡 3，清掉坏状态'], forever: ['Every turn, once played', '打出后每回合都来'], everything: ['Uses all Energy, once each', '用光能量，每点多来一次'], me: ['Nearly double, lose 3 HP', '几乎翻倍，掉 3 点血'],
    places: ['One more needle', '这回合多一根针'], chair: ['Half as good, once per fight', '只剩一半，一场只能用一次'], door: ['Stays in hand, stronger', '一直留在手里，更强'], names: ['Stronger, draw 1', '更狠，再抽 1 张'], now: ['Stronger, 1 Energy back', '更狠，还 1 点能量'],
    pale: ['Fade 3', '褪色 3'], out: ['Strips Block and Strength', '去掉格挡和力量'], better: ['Heal 3, once per fight', '回 3 点血，一场一次'], older: ['+1 Strength, once per fight', '力量 +1，一场一次'], thread: ['+1 per card sewn this fight', '这场每缝过一次 +1'],
    first: ['Much better as your first card', '第一张出时强很多'], crooked: ['Better on a card you sewed', '缝出来的牌更强'], life: ['Much better below half HP', '血不到一半时强很多'], dust: ['+1 per card used up', '每有一张牌用掉 +1'],
    you: ['4 Block for the other one', '队友挡 4'], share: ['1 Energy for the other one, weaker', '队友多 1 点能量，轻一些'], upp: ['The other one draws 1', '队友抽 1 张'], toback: ['Hits on the other one −2', '队友挨的每一下少 2']
  };
  const MERGE = ['block', 'draw', 'energy', 'charge', 'thorns', 'weak', 'vuln', 'fade', 'fadeAll', 'heal', 'str', 'splice', 'mBlock', 'mHeal', 'mDraw', 'mEnergy'];
  const TIMES = (v, r) => r > 1 ? v + '×' + r : '' + v;
  const OP = {
    hit: (v, r) => t(`Deal ${TIMES(v, r)}.`, `打 ${TIMES(v, r)}。`), hitAll: (v, r) => t(`Deal ${TIMES(v, r)} to all.`, `每个敌人打 ${TIMES(v, r)}。`),
    count: (v, r) => t(`Deal ${TIMES(v, r)} per card played this turn.`, `这回合每出一张牌，打 ${TIMES(v, r)}。`), countAll: (v, r) => t(`Deal ${TIMES(v, r)} to all per card played this turn.`, `这回合每出一张牌，每个敌人打 ${TIMES(v, r)}。`),
    drain: (v, r) => t(`Deal ${TIMES(v, r)}. Block as much.`, `打 ${TIMES(v, r)}，打掉多少挡多少。`), drainAll: (v, r) => t(`Deal ${TIMES(v, r)} to all. Block as much.`, `每个敌人打 ${TIMES(v, r)}，打掉多少挡多少。`),
    block: (v, r) => t(`Block ${TIMES(v, r)}.`, `挡 ${TIMES(v, r)}。`), lean: (v, r) => t(`Block ${TIMES(v, r)} per card in hand.`, `每张手牌挡 ${TIMES(v, r)}。`), charge: (v, r) => t(`Next hit +${v * r}.`, `下一击 +${v * r}。`),
    vuln: v => t(`Vulnerable ${v}.`, `易伤 ${v}。`), vulnAll: v => t(`Vulnerable ${v} to all.`, `每个敌人易伤 ${v}。`), weak: v => t(`Weak ${v}.`, `虚弱 ${v}。`), weakAll: v => t(`Weak ${v} to all.`, `每个敌人虚弱 ${v}。`),
    fade: v => t(`Fade ${v}.`, `褪色 ${v}。`), fadeAll: v => t(`Fade ${v} to all.`, `每个敌人褪色 ${v}。`), heal: v => t(`Heal ${v}.`, `回 ${v} 点血。`), weakMe: v => t(`You get Weak ${v}.`, `自己虚弱 ${v}。`),
    draw: v => t(`Draw ${v}.`, `抽 ${v} 张。`), energy: v => t(`Gain ${v} Energy.`, `得 ${v} 点能量。`), str: v => t(`+${v} Strength.`, `力量 +${v}。`), thorns: v => t(`+${v} Thorns.`, `尖刺 +${v}。`),
    recall: v => t(`Take ${v} back from the discard.`, `从弃牌堆拿回 ${v} 张。`), graze: v => t(`Deal ${v}.`, `打 ${v}。`), grazeAll: v => t(`Deal ${v} to all.`, `每个敌人打 ${v}。`), lose: v => t(`Lose ${v} HP.`, `掉 ${v} 点血。`),
    vulnMe: v => t(`You get Vulnerable ${v}.`, `自己易伤 ${v}。`), cleanse: () => t('Cleanse.', '清掉坏状态。'), shield: v => t(`Hits on you −${v}.`, `挨的每一下少 ${v}。`), splice: v => t(`+${v} needle.`, `多 ${v} 根针。`), strip: () => t('Strip its Block and Strength.', '去掉它的格挡和力量。'),
    mBlock: v => t(`The other one blocks ${v}.`, `队友挡 ${v}。`), mHeal: v => t(`The other one heals ${v}.`, `队友回 ${v} 点血。`), mDraw: v => t(`The other one draws ${v}.`, `队友抽 ${v} 张。`), mEnergy: v => t(`The other one gains ${v} Energy.`, `队友得 ${v} 点能量。`), mShield: v => t(`Hits on the other one −${v}.`, `队友挨的每一下少 ${v}。`), none: () => ''
  };
  /* card text; with a fight going on the numbers are the real ones */
  W.describe = function (c, st, foe, rest) {
    if (!c.l) return `<span>${W.how(c.r)}</span> <span>${t('Sew it to a card. Waits one turn.', '缝到别的牌上用，只等你一回合。')}</span>`;
    const j = RULES.compile(c), a = [], hits = ['hit', 'hitAll', 'drain', 'drainAll'].includes(j.op);
    let v = j.v; if (st && hits) v = RULES.preview(st, foe || null, j.v, {perHand: 0, ifVuln: j.ifVuln});
    if (j.first) a.push(OP.strip());
    /* the same small effect from both halves reads as one number */
    const plain = j.reps === 1 && !j.delay && !j.power && !j.perHand && !j.echo && !j.x, plus = j.plus.reduce((m, p) => { const same = m.find(x => x[0] === p[0]); if (same) same[1] += p[1]; else m.push(p.slice()); return m; }, []).filter(p => { if (plain && p[0] === j.op && MERGE.includes(j.op)) { v += p[1]; return false; } return true; });
    const main = OP[j.op](v, j.reps);
    if (j.op !== 'none' && !rest) a.push(j.delay ? t('Next turn: ', '下回合：') + main : j.power ? t('Every turn: ', '每回合：') + main : main);
    if (j.perHand) a.push(t(`+${j.perHand} per card in hand.`, `每张手牌 +${j.perHand}。`)); if (j.perSplice) a.push(t(`+${j.perSplice} per card sewn this fight.`, `这场每缝过一次 +${j.perSplice}。`)); if (j.perGone) a.push(t(`+${j.perGone} per card used up.`, `每有一张牌用掉 +${j.perGone}。`)); if (j.ifLow) a.push(t('Much more below half HP.', '血不到一半时更狠。')); if (j.firstPlay) a.push(t('More as your first card.', '第一张出时更狠。'));
    if (j.pierce) a.push(t('Ignores Block.', '无视格挡。')); if (j.ifVuln) a.push(t('More on Vulnerable.', '对易伤的更狠。'));
    if (j.x) a.push(j.op === 'recall' ? t('One more per Energy left. They cost 1 less this turn.', '剩几点能量就多拿几张，这回合各少花 1 点。') : t('Repeat per Energy left.', '剩几点能量就多来几次。')); if (j.echo) a.push(t(`Next turn: ${OP[j.op](j.echo, 1)}`, `下回合再来：${OP[j.op](j.echo, 1)}`));
    for (const p of plus) if (!(j.first && p[0] === 'strip')) a.push(OP[p[0]](p[1], 1));
    if (j.retain) a.push(c.r ? t('Stays in hand.', '留在手里。') : t('Waits one turn.', '只等你一回合。')); if (j.top) a.push(t('Goes on top of the draw pile.', '回到牌堆顶。')); if (j.gone && !j.power) a.push(t('Once per fight.', '一场一次。'));
    if (j.junk) a.push(t('Sew it into something.', '缝掉它。'));
    return a.filter(Boolean).map(x => `<span>${x}</span>`).join(t(' ', ''));
  };
  /* the left half of a card face: one short word and one big number */
  const BIG = {mBlock: ['THEY BLOCK', '队友挡'], mHeal: ['THEY HEAL', '队友回血'], mDraw: ['THEY DRAW', '队友抽'], mEnergy: ['THEIR ENERGY', '队友能量'], hit: ['HIT', '打'], hitAll: ['HIT ALL', '打全体'], count: ['PER CARD', '每出一张打'], countAll: ['ALL, PER CARD', '每出一张全打'], drain: ['HIT + BLOCK', '打多少挡多少'], drainAll: ['ALL + BLOCK', '全打，照数挡'], block: ['BLOCK', '挡'], lean: ['BLOCK PER CARD', '每张手牌挡'], charge: ['NEXT HIT', '下一击'], vuln: ['VULNERABLE', '易伤'], vulnAll: ['ALL VULNERABLE', '全体易伤'], weak: ['WEAK', '虚弱'], weakAll: ['ALL WEAK', '全体虚弱'], fade: ['FADE', '褪色'], fadeAll: ['ALL FADE', '全体褪色'], heal: ['HEAL', '回血'], draw: ['DRAW', '抽'], energy: ['ENERGY', '能量'], str: ['STRENGTH', '力量'], thorns: ['THORNS', '尖刺'], recall: ['TAKE BACK', '拿回'], graze: ['HIT', '打'], shield: ['SOFTER HITS', '每下少挨'], splice: ['NEEDLES', '多针']};
  W.big = function (c, st, foe) {
    const j = RULES.compile(c), hits = ['hit', 'hitAll', 'count', 'countAll', 'drain', 'drainAll'].includes(j.op); if (j.op === 'none' || !BIG[j.op]) return null; let v = j.v; if (st && hits) v = RULES.preview(st, foe || null, j.v, {perHand: 0, ifVuln: j.ifVuln});
    if (j.reps === 1 && !j.delay && !j.power && !j.perHand && !j.echo && !j.x && MERGE.includes(j.op)) for (const q of j.plus) if (q[0] === j.op) v += q[1];
    return {w: (j.delay ? t('LATER: ', '下回合') : j.power ? t('EACH TURN: ', '每回合') : '') + t(BIG[j.op]), v: (['charge', 'str', 'thorns', 'energy', 'splice'].includes(j.op) ? '+' : '') + v, r: j.x ? 'X' : j.reps > 1 ? j.reps : 0, up: st && hits ? Math.sign(v - j.v) : 0};
  };
  /* rights that came later describe themselves */
  /* what the verb brings along besides its number, and whether the card is good for one use only: a few words under the number of a sewn card */
  W.side = function (c) {
    const j = RULES.compile(c), n = (CONTENT.LEFT[c.l].plus || []).length, S = {draw: v => t(`Draw ${v}`, `抽 ${v} 张`), block: v => t(`Block ${v}`, `挡 ${v}`), graze: v => t(`Deal ${v}`, `再打 ${v}`), lose: v => t(`Lose ${v} HP`, `掉 ${v} 点血`), strip: () => t('Strip Block', '去掉格挡'), shield: v => t(`Hits −${v}`, `每下少 ${v}`), charge: v => t(`Next hit +${v}`, `下一击 +${v}`), mBlock: v => t(`They block ${v}`, `队友挡 ${v}`)}, R = CONTENT.RIGHT[c.r];
    const a = j.plus.slice(0, n).map(p => S[p[0]] ? S[p[0]](p[1]) : '').filter(Boolean); if (j.gone && !R.gone && !R.power) a.push(t('One use', '一场一次')); return a.slice(0, 2);
  };
  W.how = function (id) {
    if (HOW[id]) return t(HOW[id]); const r = CONTENT.RIGHT[id], a = [], P = {block: ['Block', '挡'], draw: ['Draw', '抽'], fade: ['Fade', '褪色'], fadeAll: ['Fade to all', '全体褪色'], weak: ['Weak', '虚弱'], vuln: ['Vulnerable', '易伤'], thorns: ['Thorns', '尖刺'], energy: ['Energy', '能量'], charge: ['Next hit', '下一击'], graze: ['Damage', '再打'], grazeAll: ['Damage to all', '再打全体'], str: ['Strength', '力量'], heal: ['HP', '回血'], splice: ['Needle', '针'], recall: ['From discard', '拿回'], shield: ['Softer hits', '每下少挨']};
    if (r.k >= 1.6) a.push(t('Nearly double', '几乎翻倍')); else if (r.k >= 1.15) a.push(t('Stronger', '更强')); else if (r.k < .95) a.push(t('Weaker', '轻一些'));
    if (r.c) a.push(r.c > 0 ? t(`Costs ${r.c} more`, `多花 ${r.c} 点`) : t(`Costs ${-r.c} less`, `少花 ${-r.c} 点`)); if (r.reps > 1) a.push(t(`${r.reps} times`, `来 ${r.reps} 次`)); if (r.all) a.push(t('Every enemy', '每个敌人')); if (r.sewn) a.push(t('Better on a sewn card', '缝出来的牌更强')); if (r.perSplice) a.push(t(`+${r.perSplice} per card sewn this fight`, `这场每缝过一次 +${r.perSplice}`)); if (r.perGone) a.push(t(`+${r.perGone} per card used up`, `每有一张牌用掉 +${r.perGone}`)); if (r.ifLow) a.push(t('Better below half HP', '血不到一半时更强')); if (r.firstPlay) a.push(t('Better as your first card', '第一张出时更强')); if (r.perHand) a.push(t(`+${r.perHand} per card in hand`, `每张手牌 +${r.perHand}`)); if (r.pierce) a.push(t('Ignores Block', '无视格挡')); if (r.ifVuln) a.push(t('Better on Vulnerable', '对易伤的更强'));
    for (const [k, v] of r.plus || []) { if (P[k]) a.push(t(P[k][0] + ' +' + v, P[k][1] + ' ' + v)); else if (k === 'lose') a.push(t(`Lose ${v} HP`, `掉 ${v} 点血`)); else if (k === 'cleanse') a.push(t('Cleanse', '清掉坏状态')); else if (k === 'vulnMe') a.push(t('You get Vulnerable', '自己易伤')); }
    if (r.delay) a.push(t('Next turn', '下回合才来')); if (r.echo) a.push(t('Again next turn', '下回合再来一点')); if (r.retain) a.push(t('Stays in hand', '留在手里')); if (r.top) a.push(t('Back on top of the pile', '回到牌堆顶')); if (r.power) a.push(t('Every turn', '每回合都来')); if (r.gone) a.push(t('Once per fight', '一场一次'));
    return a.join(t(', ', '，'));
  };
  W.HOW = HOW; W.left = c => t(CONTENT.LEFT[c.l].n); W.right = c => t(CONTENT.RIGHT[c.r].n); /* a card as printed has a name of its own; only what you sewed yourself is called by its two halves */
  const NAMES = {knock: ['KNOCK HARD', '敲门'], hide: ['HIDE A WHILE', '躲一会儿'], point: ['THAT ONE', '就是它'], look: ['LOOK AROUND', '多看一眼'], throw: ['THROW IT AWAY', '扔出去'], bite: ['BITE BACK', '咬回去'], kick: ['KICK IT DOWN', '踹一脚'], cut: ['CUT IT OFF', '一刀两断'], push: ['PUSH THROUGH', '推一把'], hold: ['HOLD TIGHT', '抱紧'], close: ['CLOSE IT QUIETLY', '轻轻关门'], wait: ['WAIT ALL NIGHT', '等了一宿'], laugh: ['LAUGH OUT LOUD', '笑出声'], breathe: ['BREATHE SLOWLY', '缓口气'], scatter: ['SCATTER', '撒一地'], hum: ['HUM ALONG', '哼着歌'], count: ['COUNT AGAIN', '再数一遍'], burn: ['BURN BRIGHT', '烧得正旺'], slam: ['SMASH A PLATE', '摔盘子'], lock: ['LOCK IT IN', '反锁'], dream: ['DREAM ON', '还没醒'], prick: ['PRICK DEEP', '扎手'], knead: ['KNEAD TOGETHER', '揉面'], lie: ['LIE BADLY', '编个谎'], lean: ['LEAN ON ME', '靠着我'], wave: ['WAVE GOODBYE', '挥手告别'], run: ['RUN HOME', '跑回家'], scream: ['SCREAM', '喊破嗓子'], remember: ['REMEMBER IT ALL', '全想起来'], forget: ['FORGET ME', '把我忘了'], trade: ['TRADE PLACES', '换一换'], door: ['LEFT AT THE DOOR', '门口那双鞋'], not: ['NOT NOW', '不起来'], names: ['CALL EVERY NAME', '一个个点名'], chair: ['EMPTY CHAIR', '空椅子'], wash: ['WASH OUT', '洗掉色'], claw: ['HANG ON', '死抓着不放'], jump: ['JUMP FIRST', '先跳再说'], fold: ['FOLD BADLY', '叠歪了'], blow: ['BLOW OUT', '吹灭'], kiss: ['KISS BETTER', '亲一下就好'], stitch: ['STITCHING', '缝一整天'], grind: ['TO DUST', '碾成灰'], grow: ['GROW UP', '长大了'], cover: ['COVER YOU', '给你撑伞'], pull: ['PULL UP', '拉你一把'], back: ['BACK TO BACK', '背靠背'], feed: ['HALF A BUN', '面包分你一半']};
  W.name = c => { const id = RULES.wholeOf(c); return id ? t(NAMES[id]) : !c.l ? W.right(c) : !c.r ? W.left(c) : W.left(c) + t(' ', '') + W.right(c); };
  W.extra = (c, st) => W.describe(c, st, null, true);
  root.W = W;
})(this);
