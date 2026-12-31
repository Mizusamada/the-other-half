'use strict';
/* A card is two halves. LEFT is a verb: what happens. RIGHT is how it happens.
   Splicing two cards swaps their right halves, so any left must work with any right.
   Names are [English, Chinese]. Baseline: 1 energy = 6 damage or 5 block. */
(function (root) {
  /* op, v = amount, c = energy. "small" ops count in ones, so rights add s instead of scaling by k */
  const LEFT = {
    call:    {n: ['CALL', '点'],      op: 'hitAll', v: 6, c: 1},
    knock:   {n: ['KNOCK', '敲'],     op: 'hit', v: 5, c: 1},
    hide:    {n: ['HIDE', '躲'],      op: 'block', v: 4, c: 1},
    point:   {n: ['POINT', '指'],     op: 'vuln', v: 1, c: 1, plus: [['graze', 4]]},
    look:    {n: ['LOOK', '看'],      op: 'draw', v: 2, c: 1},
    throw:   {n: ['THROW', '扔'],     op: 'hit', v: 8, c: 1},
    bite:    {n: ['BITE', '咬'],      op: 'hit', v: 4, c: 0},
    kick:    {n: ['KICK', '踢'],      op: 'hit', v: 14, c: 2},
    cut:     {n: ['CUT', '剪'],       op: 'hit', v: 7, c: 1},
    push:    {n: ['PUSH', '推'],      op: 'hit', v: 8, c: 1},
    hold:    {n: ['HOLD', '抱'],      op: 'block', v: 7, c: 1},
    close:   {n: ['CLOSE', '关'],     op: 'block', v: 4, c: 0},
    wait:    {n: ['WAIT', '等'],      op: 'block', v: 13, c: 2},
    laugh:   {n: ['LAUGH', '笑'],     op: 'weak', v: 2, c: 1, plus: [['block', 3]]},
    breathe: {n: ['BREATHE', '喘'],   op: 'energy', v: 2, c: 1},
    scatter: {n: ['SCATTER', '撒'],   op: 'hitAll', v: 6, c: 1},
    hum:     {n: ['HUM', '哼'],       op: 'charge', v: 4, c: 0},
    count:   {n: ['COUNT', '数'],     op: 'count', v: 3, c: 1},
    burn:    {n: ['BURN', '烧'],      op: 'hit', v: 12, c: 1, plus: [['lose', 2]]},
    slam:    {n: ['SLAM', '摔'],      op: 'hit', v: 18, c: 2},
    lock:    {n: ['LOCK', '锁'],      op: 'block', v: 17, c: 2},
    dream:   {n: ['DREAM', '梦'],     op: 'draw', v: 3, c: 1},
    prick:   {n: ['PRICK', '扎'],     op: 'thorns', v: 4, c: 1},
    knead:   {n: ['KNEAD', '揉'],     op: 'str', v: 2, c: 1, gone: true},
    lie:     {n: ['LIE', '骗'],       op: 'weakAll', v: 2, c: 1, plus: [['draw', 1]]},
    lean:    {n: ['LEAN', '靠'],      op: 'lean', v: 3, c: 1},
    wave:    {n: ['WAVE', '挥'],      op: 'hit', v: 7, c: 1, plus: [['draw', 1]]},
    run:     {n: ['RUN', '跑'],       op: 'block', v: 6, c: 1, plus: [['draw', 1]]},
    scream:  {n: ['SCREAM', '吼'],    op: 'hit', v: 25, c: 3},
    remember:{n: ['REMEMBER', '想'],  op: 'recall', v: 3, c: 0, gone: true},
    forget:  {n: ['FORGET', '忘'],    op: 'hit', v: 8, c: 1, plus: [['strip', 1]], first: true},
    trade:   {n: ['TRADE', '换'],     op: 'drain', v: 9, c: 2},
    not:     {n: ['NOT', '不'],         op: 'block', v: 9, c: 1, plus: [['weakAll', 1]]},
    wash:    {n: ['WASH', '洗'],      op: 'fade', v: 6, c: 1},
    blow:    {n: ['BLOW', '吹'],      op: 'fadeAll', v: 4, c: 1},
    kiss:    {n: ['KISS', '亲'],      op: 'heal', v: 5, c: 1, gone: true},
    grow:    {n: ['GROW', '长'],      op: 'str', v: 1, c: 1},
    stitch:  {n: ['STITCH', '缝'],    op: 'splice', v: 1, c: 0, plus: [['draw', 1]], gone: true},
    jump:    {n: ['JUMP', '跳'],      op: 'hit', v: 7, c: 1, plus: [['shield', 1]]},
    fold:    {n: ['FOLD', '叠'],      op: 'block', v: 6, c: 1, plus: [['charge', 2]]},
    claw:    {n: ['CLAW', '抓'],      op: 'hit', v: 8, c: 1},
    grind:   {n: ['GRIND', '碾'],     op: 'hit', v: 7, c: 1},
    /* halves that think of the other one. When nobody else is standing they work on you */
    cover:   {n: ['COVER', '护'],     op: 'mBlock', v: 8, c: 1, plus: [['block', 3]]},
    feed:    {n: ['FEED', '喂'],      op: 'mHeal', v: 5, c: 1, gone: true},
    pull:    {n: ['PULL', '拉'],      op: 'mDraw', v: 2, c: 1},
    lend:    {n: ['BACK', '背'],      op: 'block', v: 6, c: 1, plus: [['mBlock', 3]]},
    /* junk */
    empty:   {n: ['EMPTY', '空'],     op: 'none', v: 0, c: 0, junk: true}
  };
  /* k scales big numbers, s adds to small ones, c changes the cost, all = every enemy,
     selfK = used instead of k when the verb is about you, plus = extra effects,
     up = what changes when this half is mended */
  const RIGHT = {
    hard:    {n: ['HARD', '狠了'],          k: 1.4, s: 0, up: {k: 1.7, s: 1}},
    awhile:  {n: ['A WHILE', '一会儿'],     plus: [['block', 2]], up: {plus: [['block', 4]]}},
    twice:   {n: ['TWICE', '两下'],         reps: 2, k: .65, s: 1, up: {k: .8}},
    around:  {n: ['AROUND', '一圈'],        k: .8, plus: [['draw', 1]], up: {k: 1}},
    away:    {n: ['AWAY', '出去'],          k: 1.7, s: 1, gone: true, up: {k: 2.1, s: 2}},
    back:    {n: ['BACK', '回去'],          plus: [['block', 3]], up: {plus: [['block', 5]]}},
    down:    {n: ['DOWN', '到底'],          plus: [['vuln', 1]], k: .9, up: {k: 1.15}},
    off:     {n: ['OFF', '断了'],             plus: [['weak', 1]], k: .9, up: {k: 1.15}},
    through: {n: ['THROUGH', '穿了'],         pierce: true, k: 1.2, s: 0, selfK: 1.3, up: {k: 1.45, selfK: 1.55, s: 1}},
    tight:   {n: ['TIGHT', '紧了'],       k: 1.2, retain: true, up: {k: 1.5}},
    quietly: {n: ['QUIETLY', '没声了'],     c: -1, k: .65, s: -1, up: {k: .85}},
    allnight:{n: ['ALL NIGHT', '一整晚'],   k: .8, echo: .6, up: {k: 1, echo: .8}},
    outloud: {n: ['OUT LOUD', '出声'],      all: true, k: .8, selfK: 1.3, up: {k: 1, selfK: 1.5, s: 1}},
    slowly:  {n: ['SLOWLY', '慢点'],      delay: true, k: 1.7, s: 1, up: {k: 2.1, s: 2}},
    everywhere:{n: ['EVERYWHERE', '一地'],  all: true, k: .75, selfK: 1.2, plus: [['grazeAll', 3]], up: {k: 1, selfK: 1.4}},
    along:   {n: ['ALONG', '下去'],         plus: [['charge', 3]], up: {plus: [['charge', 6]]}},
    again:   {n: ['AGAIN', '上瘾'],       top: true, k: .95, up: {k: 1.25}},
    bright:  {n: ['BRIGHT', '得发亮'],      c: 1, k: 2.15, s: 2, up: {k: 2.5, s: 3}},
    shut:    {n: ['SHUT', '上了'],            plus: [['block', 4]], up: {plus: [['block', 7]]}},
    inside:  {n: ['INSIDE', '在里面'],      plus: [['thorns', 2]], up: {plus: [['thorns', 3]]}},
    on:      {n: ['ON', '不停'],            k: .65, s: -1, plus: [['energy', 1]], up: {k: .9}},
    deep:    {n: ['DEEP', '得很深'],          ifVuln: 1.6, selfK: 1.35, k: 1.1, up: {k: 1.35, selfK: 1.6, s: 1}},
    together:{n: ['TOGETHER', '在一起'],    k: 1.15, perHand: 1, s: 1, up: {perHand: 2, s: 2}},
    badly:   {n: ['BADLY', '得很烂'],       k: 1.65, s: 2, plus: [['vulnMe', 1]], up: {k: 1.95, s: 3}},
    onme:    {n: ['ON ME', '在我身上'],     plus: [['shield', 2]], up: {plus: [['shield', 4]]}},
    goodbye: {n: ['GOODBYE', '完再见'],     gone: true, k: 1.2, plus: [['draw', 2]], up: {k: 1.6}},
    home:    {n: ['HOME', '回家'],          plus: [['cleanse', 1], ['block', 3]], up: {plus: [['cleanse', 1], ['block', 6]]}},
    forever: {n: ['FOREVER', '一辈子'],     c: 0, power: true, k: .4, s: -1, up: {k: .6}},
    everything:{n: ['EVERYTHING', '光了'],  x: true, k: .8, s: 0, up: {k: 1}},
    me:      {n: ['ME', '我'],              k: 1.65, s: 2, plus: [['lose', 3]], up: {k: 1.95, s: 3}},
    places:  {n: ['PLACES', '错地方'],        plus: [['splice', 1]], k: 1.1, up: {k: 1.4}},
    door:    {n: ['AT THE DOOR', '在门口'],  k: 1.4, s: 1, retain: true, keep: true, up: {k: 1.7, s: 2}},
    now:     {n: ['NOW', '起来'],           k: 1.25, s: 1, keep: true, plus: [['energy', 1]], up: {k: 1.5, s: 1}},
    names:   {n: ['EVERY NAME', '名字'], k: 1.3, plus: [['draw', 1]], keep: true, up: {k: 1.6}},
    pale:    {n: ['PALE', '掉色'],          plus: [['fade', 3]], k: .9, up: {k: 1.1, plus: [['fade', 4]]}},
    out:     {n: ['OUT', '灭了'],           plus: [['strip', 1]], k: 1.1, s: 0, up: {k: 1.4, s: 1}},
    better:  {n: ['BETTER', '好了'],        plus: [['heal', 3]], gone: true, k: 1.2, up: {k: 1.4, plus: [['heal', 5]]}},
    older:   {n: ['OLDER', '大了'],         plus: [['str', 1]], gone: true, k: 1.2, up: {k: 1.6}},
    thread:  {n: ['ALL DAY', '一整天'],     perSplice: 1, k: 1.05, s: 0, up: {perSplice: 2, s: 1}},
    first:   {n: ['FIRST', '在前头'],       firstPlay: 1.7, k: 1, s: 1, up: {firstPlay: 2.1, s: 2}},
    crooked: {n: ['CROOKED', '歪了'],       sewn: 1.45, k: 1, s: 1, up: {sewn: 1.7, s: 2}},
    life:    {n: ['FOR DEAR LIFE', '着不放'], ifLow: 1.7, k: 1.1, s: 1, up: {k: 1.35, s: 2}},
    dust:    {n: ['TO DUST', '成灰'],       perGone: 1, k: 1.1, s: 0, up: {perGone: 2, s: 1}},
    you:     {n: ['YOU', '住你'],           plus: [['mBlock', 4]], up: {plus: [['mBlock', 7]]}},
    share:   {n: ['HALF OF IT', '一半'],    plus: [['mEnergy', 1]], k: .8, s: -1, gone: true, up: {k: 1.1}},
    upp:     {n: ['UP', '一把'],            plus: [['mDraw', 1]], up: {plus: [['mDraw', 2]]}},
    toback:  {n: ['TO BACK', '靠背'],       plus: [['mShield', 2]], up: {plus: [['mShield', 3]]}},
    chair:   {n: ['CHAIR', '椅子'],         k: .5, s: -1, gone: true, junk: true}
  };
  /* the 31 whole cards you can own, as left+right+rarity */
  const CARDS = {
    knock: ['knock', 'hard', 0], hide: ['hide', 'awhile', 0], point: ['point', 'twice', 0], look: ['look', 'around', 0],
    throw: ['throw', 'away', 1], bite: ['bite', 'back', 1], kick: ['kick', 'down', 1], cut: ['cut', 'off', 1], push: ['push', 'through', 1],
    hold: ['hold', 'tight', 1], close: ['close', 'quietly', 1], wait: ['wait', 'allnight', 1], laugh: ['laugh', 'outloud', 1],
    breathe: ['breathe', 'slowly', 1], scatter: ['scatter', 'everywhere', 1], hum: ['hum', 'along', 1], count: ['count', 'again', 1],
    burn: ['burn', 'bright', 2], slam: ['slam', 'shut', 2], lock: ['lock', 'inside', 2], dream: ['dream', 'on', 2], prick: ['prick', 'deep', 2],
    knead: ['knead', 'together', 2], lie: ['lie', 'badly', 2], lean: ['lean', 'onme', 2], wave: ['wave', 'goodbye', 2], run: ['run', 'home', 2],
    scream: ['scream', 'forever', 3], remember: ['remember', 'everything', 3], forget: ['forget', 'me', 3], trade: ['trade', 'places', 3],
    wash: ['wash', 'pale', 1], claw: ['claw', 'life', 1], jump: ['jump', 'first', 1], fold: ['fold', 'crooked', 1], blow: ['blow', 'out', 2],
    kiss: ['kiss', 'better', 2], stitch: ['stitch', 'thread', 2], grind: ['grind', 'dust', 2], grow: ['grow', 'older', 3],
    /* only when there is somebody to do them with */
    cover: ['cover', 'you', 1, 1], pull: ['pull', 'upp', 1, 1], back: ['lend', 'toback', 2, 1], feed: ['feed', 'share', 2, 1],
    door: ['wait', 'door', -2], /* kept from the baker, never found in shops */
    names: ['call', 'names', -2], /* kept from the general */
    not: ['not', 'now', -2], /* kept from the good kid */
    chair: ['empty', 'chair', -1]
  };
  const START = ['knock', 'knock', 'knock', 'knock', 'hide', 'hide', 'hide', 'hide', 'point', 'look'];

  /* the two who climb. perk: girl's first two tears or swaps of a fight cost no needle; the first card of two or more he sews in a turn costs him one less */
  const HEROES = {girl: {hp: 84, deck: START, perk: ['Your first two tears or swaps each fight are free.', '每场前两次撕牌或换半边，不花针']}, boy: {hp: 70, deck: ['knock', 'knock', 'knock', 'knock', 'kick', 'hide', 'hide', 'hide', 'bite', 'point'], perk: ['First 2+ card you sew each turn, costs 1 less.', '每回合缝的第一张 2 点以上的牌，少花 1 点能量']}};

  /* moves: a = damage, h = hits, b = block, s = strength, weak/vuln on you,
     junk = empty chairs shuffled in, stale = cards that cost 1 more next turn until spliced */
  const ENEMIES = {
    crumb:   {n: ['CRUMB', '面包屑'],              hp: [13, 17], moves: [{a: 5}, {a: 3, stale: 1}, {a: 6}]},
    kettle:  {n: ['BOILED-DRY KETTLE', '烧干的水壶'], hp: [40, 44], moves: [{b: 6, s: 2}, {a: 7}, {a: 13}], cycle: true},
    umbrella:{n: ['THE UMBRELLA SHE LEFT', '她没带走的伞'], hp: [36, 40], moves: [{b: 9, a: 4}, {a: 9}, {a: 5, weak: 1}]},
    plate:   {n: ['PLATE FOR TWO', '多摆的一副碗筷'], hp: [44, 50], moves: [{a: 6, junk: 1}, {a: 11}, {b: 8, a: 5}], cycle: true},
    letter:  {n: ['UNSENT LETTER', '没寄出的信'],   hp: [48, 54], moves: [{a: 3, h: 3}, {stale: 2, b: 8}, {a: 13}], cycle: true},
    cake:    {n: ['TEN BIRTHDAY CAKES', '十年的生日蛋糕'], hp: [86, 90], moves: [{a: 9, junk: 1}, {a: 4, h: 3}, {b: 12, s: 2}, {a: 16}], cycle: true},
    clock:   {n: ['THE CLOCK THAT SAYS SOON', '总说快了的钟'], hp: [80, 84], moves: [{a: 8, stale: 2}, {b: 10, s: 1}, {a: 17}, {a: 6, vuln: 1}], cycle: true},
    hound:   {n: ['THE WAITING HOUND', '等门的狗'], hp: [150, 150], boss: true, cycle: true,
      moves: [{a: 11, stale: 1}, {a: 4, h: 3}, {b: 12, junk: 1}, {a: 17}],
      phase: {at: .5, block: 14, str: 1, moves: [{a: 5, h: 3}, {a: 9, stale: 2}, {b: 10, s: 2}, {a: 18}]}},
    /* the second layer: the general's */
    boots:   {layer: 2, n: ['BOOTS NOBODY RETURNED', '没还回去的靴子'], hp: [34, 40], moves: [{a: 5, h: 2}, {a: 8, fade: 2}, {b: 9, s: 2}], cycle: true},
    medals:  {layer: 2, n: ['A CHESTFUL OF TIN', '叮当一胸口'], hp: [54, 62], moves: [{b: 14, junk: 1}, {a: 11, b: 7}, {a: 16}, {b: 12, s: 2}], cycle: true},
    rollcall:{layer: 2, n: ['THE ROLL CALL', '点名册'], hp: [44, 50], moves: [{a: 9, stale: 1}, {weak: 2, stale: 2}, {a: 14}], cycle: true},
    bugle:   {layer: 2, n: ['CRACKED BUGLE', '吹歪的军号'], hp: [38, 44], moves: [{a: 8, rip: 1}, {s: 3, b: 6}, {a: 6, h: 2}], cycle: true},
    photo2:  {layer: 2, n: ['THE CROPPED PHOTO', '裁掉一半的合影'], hp: [58, 66], moves: [{a: 11, rip: 1}, {a: 13, tie: 1}, {weak: 2, b: 11}, {a: 7, h: 3}], cycle: true},
    wreath:  {layer: 2, n: ['TIN WREATH', '铁皮花圈'], hp: [70, 78], moves: [{a: 12, fade: 3}, {b: 15, vuln: 1}, {a: 24}, {a: 10, h: 2}], cycle: true},
    /* the button seller, robbed. The same coat on every floor, only angrier; the pictures are the first one's */
    seller:  {n: ['THE BUTTON SELLER', '追出来的小贩'], hp: [92, 96], moves: [{a: 5, h: 3}, {a: 13, weak: 1}, {b: 12, s: 2}, {a: 19}], cycle: true},
    sellerb: {layer: 2, as: 'seller', n: ['THE BUTTON SELLER', '追出来的小贩'], hp: [132, 138], moves: [{a: 5, h: 4}, {a: 16, weak: 1}, {b: 16, s: 2}, {a: 24}], cycle: true},
    sellerc: {layer: 3, as: 'seller', n: ['THE BUTTON SELLER', '追出来的小贩'], hp: [146, 152], moves: [{a: 6, h: 4}, {a: 18, weak: 1}, {b: 18, s: 3}, {a: 27}], cycle: true},
    statue:  {layer: 2, n: ['HIS OWN STATUE', '广场铜像'], hp: [122, 130], moves: [{b: 18, junk: 2}, {a: 14, b: 10}, {a: 24}, {s: 3, b: 12}], cycle: true},
    warmap:  {layer: 2, n: ['THE MAP WITH RED PINS', '插满红钉的地图'], hp: [116, 124], moves: [{a: 12, rip: 2}, {a: 5, h: 4}, {stale: 2, vuln: 1, b: 14}, {a: 20, rip: 1}], cycle: true},
    coat:    {layer: 2, n: ['THE COAT WITH NOBODY IN IT', '没人穿的大衣'], hp: [195, 195], boss: true, cycle: true,
      moves: [{b: 16, junk: 1}, {a: 14, b: 8}, {a: 8, h: 2, weak: 2}, {a: 21}],
      phase: {at: .5, block: 20, str: 1, moves: [{a: 5, h: 3, rip: 1}, {a: 11, fade: 3, stale: 1}, {b: 18, s: 2}, {a: 11, h: 2}]}}
  };
  /* the third layer: one day of being good */
  Object.assign(ENEMIES, {
    nod:     {layer: 3, n: ['THE YES-HEADS', '一直点头的'], hp: [46, 52], moves: [{b: 10, s: 2}, {a: 6, h: 2}, {a: 11, weak: 1}], cycle: true},
    bag:     {layer: 3, n: ["SOMEBODY ELSE'S BAG", '别人的书包'], hp: [66, 74], moves: [{a: 12, junk: 1}, {a: 14, stale: 2}, {b: 16, s: 2}, {a: 20}], cycle: true},
    copy:    {layer: 3, n: ['TEN TIMES EACH', '抄十遍的作业本'], hp: [60, 68], moves: [{a: 5, h: 3}, {a: 11, rip: 1}, {b: 14, weak: 1}, {a: 5, h: 4}], cycle: true},
    seat:    {layer: 3, n: ['THE SIT-STILL CHAIR', '乖乖椅'], hp: [80, 88], moves: [{a: 13, tie: 1}, {b: 16, weak: 1}, {a: 23}, {a: 9, h: 2, tie: 1}], cycle: true},
    star:    {layer: 3, n: ['THE WALL OF GOLD STARS', '满墙奖状'], hp: [74, 82], moves: [{a: 13, fade: 3}, {b: 12, heal: 10}, {a: 19, b: 8}, {a: 7, h: 3}], cycle: true},
    shirt:   {layer: 3, n: ['ONE SIZE TOO SMALL', '小一号的校服'], hp: [90, 100], moves: [{a: 14, stale: 2}, {a: 16, fade: 3}, {b: 18, s: 2}, {a: 27}], cycle: true},
    tempo:   {layer: 3, n: ['ONCE MORE FROM THE TOP', '从头再来的节拍器'], hp: [130, 138], moves: [{a: 7, h: 3}, {a: 15, tie: 1}, {b: 16, s: 2}, {a: 7, h: 4}], cycle: true},
    lunch:   {layer: 3, n: ['THE LUNCH HE GAVE AWAY', '分出去的饭盒'], hp: [138, 146], moves: [{a: 13, junk: 1, stale: 1}, {b: 14, heal: 12}, {a: 16, fade: 3}, {a: 25}], cycle: true},
    smile:   {layer: 3, n: ['EVERY SMILE SO FAR', '攒了一摞的笑脸'], hp: [222, 222], boss: true, cycle: true,
      moves: [{b: 16, weak: 1}, {a: 14, stale: 2}, {a: 6, h: 3}, {a: 23}],
      phase: {at: .5, block: 20, str: 1, moves: [{a: 5, h: 4}, {a: 14, rip: 1, junk: 1}, {b: 16, s: 2}, {a: 25}]}},
    /* the top: whoever climbed before you. The moves are written from the deck you bring (rules.js, copycat) */
    self:    {layer: 4, n: ['YOU, LAST TIME', '上一次的你'], hp: [230, 230], boss: true, cycle: true, copy: true, moves: [{a: 14}], phase: {at: .5, block: 18, str: 1, moves: [{a: 14}]}}
  });
  const ENCOUNTERS = {
    easy:  [['crumb', 'crumb'], ['kettle'], ['umbrella']],
    hard:  [['plate'], ['letter'], ['crumb', 'umbrella'], ['crumb', 'crumb', 'crumb'], ['crumb', 'kettle']],
    elite: [['cake'], ['clock']],
    boss:  [['hound']]
  };
  /* one set for every layer. LAYERS: how many of them can be climbed (a layer opens when its pictures are in) */
  const LAYER = [null, ENCOUNTERS, {
    easy:  [['boots', 'boots'], ['medals'], ['rollcall', 'boots']],
    hard:  [['boots', 'medals'], ['photo2'], ['rollcall', 'bugle'], ['wreath'], ['bugle', 'medals'], ['bugle', 'boots']],
    elite: [['statue'], ['warmap']],
    boss:  [['coat']]
  }, {
    easy:  [['nod', 'nod'], ['copy'], ['bag']],
    hard:  [['star'], ['seat'], ['shirt'], ['copy', 'nod'], ['bag', 'nod'], ['nod', 'nod', 'nod']],
    elite: [['tempo'], ['lunch']],
    boss:  [['smile']]
  }, {boss: [['self']]}], LAYERS = 3;
  /* bad: 1 = has a price, 2 = nothing but a price (needed for an ending) */
  const ITEMS = {
    bun:    {n: ['WARM BUN', '热面包'],        d: ['Draw 2 more on the first turn.', '第一回合多抽 2 张']},
    apron:  {n: ['CLEAN APRON', '干净围裙'],   d: ['Start each fight with 8 Block.', '开战时有 8 点格挡']},
    whistle:{n: ['TIN WHISTLE', '铁皮哨子'],   d: ['Start each fight with 1 Strength.', '开战时有 1 点力量']},
    thimble:{n: ['THIMBLE', '顶针'],           d: ['Start each fight with 2 Thorns.', '开战时有 2 点尖刺']},
    pepper: {n: ['PEPPER POT', '胡椒瓶'],      d: ['Enemies start each fight Vulnerable 1.', '开战时敌人都有 1 层易伤']},
    needle: {n: ['BENT NEEDLE', '弯了的针'],   d: ['One more needle on the first turn.', '第一回合多一根针']},
    thread: {n: ['RED THREAD', '红线'],        d: ['Sewing gives 3 Block.', '每缝一次挡 3 点']},
    lantern:{n: ['PAPER LANTERN', '纸灯笼'],   d: ['1 more Energy on the first turn.', '第一回合多 1 点能量']},
    music:  {n: ['MUSIC BOX', '八音盒'],       d: ['Every third card each turn deals 4 to everyone.', '每回合第三张牌再打所有敌人 4 点']},
    jam:    {n: ['PLUM JAM', '李子酱'],        d: ['Heal 6 after each fight.', '每场打完回 6 点血']},
    purse:  {n: ['HOLED PURSE', '破钱包'],     d: ['Find 8 more buttons after each fight.', '每场多捡 8 颗纽扣']},
    crown:  {n: ['DOUGH CROWN', '面团王冠'],   d: ['1 more Energy every turn. Draw 1 fewer.', '每回合多 1 点能量，少抽 1 张'], bad: 1},
    mirror: {n: ['CRACKED MIRROR', '裂开的镜子'], d: ['Card rewards show a fourth card. Lose 12 max HP.', '选牌时多一张可选，血上限少 12'], bad: 1},
    shoe:   {n: ['ONE RED SHOE', '一只小红鞋'], d: ['Draw 2 fewer on the first turn. Someone is looking for it.', '第一回合少抽 2 张。有人在找它'], bad: 2},
    horn:   {n: ['BUGLE MOUTHPIECE', '号嘴'], d: ['1 less Energy on the first turn. It belongs to somebody.', '第一回合少 1 点能量。这是别人的东西'], bad: 2, rules: [{when: 'turn1', do: [['energy', -1]]}]},
    crayon: {n: ['RED CRAYON', '红蜡笔'], d: ['Start each fight Vulnerable 1. He was saving it for later.', '每场开战时你有 1 层易伤。他一直舍不得用'], bad: 2, rules: [{when: 'turn1', do: [['vulnMe', 1]]}]}
  };

  Object.assign(ITEMS, {
    candle: {n: ['CANDLE STUB', '蜡烛头'], d: ['Under half your HP: 5 Block every turn.', '血不到一半时，每回合挡 5 点'], rules: [{when: 'turn', if: 'low', do: [['block', 5]]}]},
    button: {n: ['SPARE BUTTON', '多出来的纽扣'], d: ['Every tenth card gives 1 Energy.', '每打出十张牌，多 1 点能量'], rules: [{when: 'play', every: 10, do: [['energy', 1]]}]},
    ribbon: {n: ['HAIR RIBBON', '发带'], d: ['Every third time you sew, draw 1.', '每缝三次，抽 1 张'], rules: [{when: 'splice', every: 3, do: [['draw', 1]]}]},
    sock:   {n: ['ONE SOCK', '一只袜子'], d: ['End a turn with no Block: gain 6.', '回合结束时没有格挡，就挡 6 点'], rules: [{when: 'end', if: 'noblock', do: [['block', 6]]}]},
    tip:    {n: ['UMBRELLA TIP', '伞尖'], d: ['Every fourth attack also deals 8 to somebody.', '每第四张攻击牌，再打随便谁 8 点'], rules: [{when: 'attack', every: 4, do: [['hitOne', 8]]}]},
    match:  {n: ['MATCHBOX', '火柴盒'], d: ['When an enemy falls: 1 Energy, draw 1.', '打倒一个敌人，多 1 点能量，抽 1 张'], rules: [{when: 'kill', do: [['energy', 1], ['draw', 1]]}]},
    spoon:  {n: ['TEASPOON', '茶匙'], d: ['When you lose HP, 3 Block.', '每次掉血，挡 3 点'], rules: [{when: 'hurt', do: [['block', 3]]}]},
    ticket: {n: ['TRAIN TICKET', '车票'], d: ['The first attack of each fight deals 9 more.', '每场第一次攻击多打 9 点'], rules: [{when: 'fight', do: [['charge', 9]]}]},
    moth:   {n: ['MOTH', '飞蛾'], d: ['A card used up for the fight deals 6 to everyone.', '每用掉一张“一场一次”的牌，打所有敌人 6 点'], rules: [{when: 'gone', do: [['hitAll', 6]]}]},
    scarf:  {n: ['LONG SCARF', '长围巾'], d: ['Every third turn, 12 Block.', '每三个回合，挡 12 点'], rules: [{when: 'turn', every: 3, do: [['block', 12]]}]},
    doorbell: {n: ['DOORBELL', '小门铃'], d: ['Every third turn, 1 more Energy.', '每三个回合，多 1 点能量'], rules: [{when: 'turn', every: 3, do: [['energy', 1]]}]},
    marble: {n: ['GLASS MARBLE', '玻璃珠'], d: ['Every fifth time you sew in a fight, 1 Strength.', '一场里每缝五次，力量加 1'], rules: [{when: 'splice', every: 5, do: [['str', 1]]}]},
    pie:    {n: ['LAST SLICE', '最后一块馅饼'], d: ['Start a fight at full HP: 2 Strength.', '满血开战时，力量加 2'], rules: [{when: 'turn1', if: 'full', do: [['str', 2]]}]},
    glove:  {n: ['ONE GLOVE', '一只手套'], d: ['A turn without sewing ends with 6 Block.', '这回合没缝过，回合结束挡 6 点'], rules: [{when: 'end', if: 'nosplice', do: [['block', 6]]}]},
    comb:   {n: ['WOODEN COMB', '木梳'], d: ['On the first turn every hit on you is 3 smaller.', '第一回合，挨的每一下都少 3 点'], rules: [{when: 'turn1', do: [['shield', 3]]}]},
    hook:   {n: ['FISH HOOK', '鱼钩'], d: ['Enemies start each fight Weak 1.', '开战时敌人都有 1 层虚弱'], rules: [{when: 'fight', do: [['weakAll', 1]]}]},
    ink:    {n: ['INK BOTTLE', '墨水瓶'], d: ['Enemies start each fight with Fade 5.', '开战时敌人都有 5 层褪色'], rules: [{when: 'fight', do: [['fadeAll', 5]]}]},
    tooth:  {n: ['MILK TOOTH', '乳牙'], d: ['Every third attack, 5 Block.', '每第三张攻击牌，挡 5 点'], rules: [{when: 'attack', every: 3, do: [['block', 5]]}]},
    globe:  {n: ['SNOW GLOBE', '雪花球'], d: ['Every third time you lose HP, 10 to everyone.', '每掉三次血，打所有敌人 10 点'], rules: [{when: 'hurt', every: 3, do: [['hitAll', 10]]}]},
    cup:    {n: ['CHIPPED CUP', '缺口的杯子'], d: ['Tea heals 10 more.', '喝茶多回 10 点血']},
    piggy:  {n: ['PIGGY BANK', '存钱罐'], d: ['The button seller asks a fifth less.', '纽扣小贩那儿便宜两成']},
    scissors: {n: ['BIG SCISSORS', '大剪刀'], d: ['One more needle every turn. Draw 1 fewer.', '每回合多一根针，少抽 1 张'], bad: 1, stat: {splices: 1, draw: -1}},
    bottle: {n: ['EMPTY BOTTLE', '空瓶子'], d: ['1 more Energy every turn. Three Empty Chairs join every fight.', '每回合多 1 点能量，每场牌堆里多三张空椅子'], bad: 1, stat: {energy: 1}, junk: 3},
    bigcoat: {n: ["A GROWN-UP'S COAT", '大人的外套'], d: ['25 more max HP. Draw 1 fewer on the first turn.', '血上限加 25，第一回合少抽 1 张'], bad: 1}
  });
  Object.assign(ITEMS, {
    kite:   {n: ['TORN KITE', '破风筝'], d: ['Every second card used up for the fight: draw 1.', '每用掉两张“一场一次”的牌，抽 1 张'], rules: [{when: 'gone', every: 2, do: [['draw', 1]]}]},
    drum:   {n: ['TIN DRUM', '铁皮鼓'], d: ['Every fifth attack: everyone over there gets Vulnerable 1.', '每第五张攻击牌，敌人都加 1 层易伤'], rules: [{when: 'attack', every: 5, do: [['vulnAll', 1]]}]},
    lens:   {n: ['MAGNIFYING GLASS', '放大镜'], d: ['Every third turn, draw 1 more.', '每三个回合，多抽 1 张'], rules: [{when: 'turn', every: 3, do: [['draw', 1]]}]},
    yarn:   {n: ['BALL OF YARN', '毛线团'], d: ['Sewing deals 3 to somebody.', '每缝一次，打随便谁 3 点'], rules: [{when: 'splice', do: [['hitOne', 3]]}]},
    patch:  {n: ['PATCH', '补丁'], d: ['Every sixth time you sew, heal 4.', '每缝六次，回 4 点血'], rules: [{when: 'splice', every: 6, do: [['heal', 4]]}]},
    bell:   {n: ['HAND BELL', '摇铃'], d: ['When an enemy falls, heal 3.', '打倒一个敌人，回 3 点血'], rules: [{when: 'kill', do: [['heal', 3]]}]},
    domino: {n: ['DOMINOES', '骨牌'], d: ['Every sixth card deals 5 to everyone.', '每打出六张牌，打所有敌人 5 点'], rules: [{when: 'play', every: 6, do: [['hitAll', 5]]}]},
    mitten: {n: ['MITTENS ON A STRING', '连着线的手套'], d: ['Every third turn, one more needle.', '每三个回合，多一根针'], rules: [{when: 'turn', every: 3, do: [['splice', 1]]}]},
    salt:   {n: ['SPILLED SALT', '撒掉的盐'], d: ['Every fourth attack: Fade 2 to everyone.', '每第四张攻击牌，敌人都褪色 2'], rules: [{when: 'attack', every: 4, do: [['fadeAll', 2]]}]},
    crow:   {n: ['CROW QUILL', '乌鸦毛笔'], d: ['Under half your HP: draw 1 more every turn.', '血不到一半时，每回合多抽 1 张'], rules: [{when: 'turn', if: 'low', do: [['draw', 1]]}]},
    boat:   {n: ['PAPER BOAT', '纸船'], d: ['Every second time you lose HP, draw 1.', '每掉两次血，抽 1 张'], rules: [{when: 'hurt', every: 2, do: [['draw', 1]]}]},
    padlock: {n: ['OPEN PADLOCK', '开着的锁'], d: ['Every second turn ends with 6 Block.', '每两个回合，回合结束挡 6 点'], rules: [{when: 'end', every: 2, do: [['block', 6]]}]},
    jar:    {n: ['BUTTON JAR', '纽扣罐'], d: ['80 buttons, right away.', '马上得 80 颗纽扣']},
    acorn:  {n: ['ACORN', '橡子'], d: ['10 more max HP.', '血上限加 10']},
    whisk:  {n: ['WHISK', '打蛋器'], d: ['Every twelfth card, 1 Strength.', '每打出十二张牌，力量加 1'], rules: [{when: 'play', every: 12, do: [['str', 1]]}]},
    stool:  {n: ['LITTLE STOOL', '小板凳'], d: ['Every fourth turn, 14 Block.', '每四个回合，挡 14 点'], rules: [{when: 'turn', every: 4, do: [['block', 14]]}]},
    /* for two */
    splitpin: {n: ['HALF A BADGE', '半块徽章'], d: ['Every fourth time you sew, everyone else gets 1 Energy.', '每缝四次，队友多 1 点能量'], duo: 1, rules: [{when: 'splice', every: 4, do: [['mEnergy', 1]]}]},
    twocups: {n: ['TWO TIED CUPS', '拴在一起的杯子'], d: ['Every second turn, everyone else gets 6 Block.', '每两个回合，队友挡 6 点'], duo: 1, rules: [{when: 'turn', every: 2, do: [['mBlock', 6]]}]},
    tincan: {n: ['TIN CAN TELEPHONE', '罐头电话'], d: ['On the first turn everyone else draws 2 more.', '第一回合，队友多抽 2 张'], duo: 1, rules: [{when: 'turn1', do: [['mDraw', 2]]}]},
    bigspoon: {n: ['TWO-ENDED SPOON', '两头的勺子'], d: ['When you lose HP, everyone else gets 4 Block.', '你掉血的时候，队友挡 4 点'], duo: 1, rules: [{when: 'hurt', do: [['mBlock', 4]]}]}
  });
  /* small things for the pocket: each works once, on your turn, for nothing */
  const POCKET = {
    candy:   {n: ['BOILED SWEET', '水果糖'], d: ['Heal 14.', '回 14 点血'], do: [['heal', 14]], r: 1},
    cocoa:   {n: ['HOT COCOA', '热可可'], d: ['16 Block.', '挡 16 点'], do: [['block', 16]], r: 1},
    pop:     {n: ['SODA POP', '汽水'], d: ['2 Energy.', '多 2 点能量'], do: [['energy', 2]], r: 2},
    pins:    {n: ['THUMBTACKS', '一把图钉'], d: ['12 to everyone.', '打所有敌人 12 点'], do: [['grazeAll', 12]], r: 1},
    rock:    {n: ['A GOOD STONE', '趁手的石头'], d: ['Deal 20.', '打一个敌人 20 点'], do: [['graze', 20]], aim: 1, r: 1},
    chalk:   {n: ['CHALK', '粉笔头'], d: ['Everyone over there is Vulnerable 2.', '敌人都有 2 层易伤'], do: [['vulnAll', 2]], r: 1},
    feather: {n: ['FEATHER', '羽毛'], d: ['Draw 3.', '抽 3 张'], do: [['draw', 3]], r: 1},
    glue:    {n: ['GLUE', '胶水'], d: ['2 more needles this turn.', '这回合多两根针'], do: [['splice', 2]], r: 1},
    chili:   {n: ['CHILI', '小辣椒'], d: ['2 Strength for the fight.', '这一场力量加 2'], do: [['str', 2]], r: 2},
    cracker: {n: ['BANGERS', '鞭炮'], d: ['7 to everyone, and Weak 2.', '打所有敌人 7 点，加 2 层虚弱'], do: [['grazeAll', 7], ['weakAll', 2]], r: 2},
    plaster: {n: ['PLASTER', '创可贴'], d: ['Off with everything bad. 9 Block.', '身上的坏东西全没了，挡 9 点'], do: [['cleanse', 1], ['block', 9]], r: 1},
    stamp:   {n: ['STAMP', '邮票'], d: ['2 cards come back from the discard pile.', '从弃牌堆拿回 2 张'], do: [['recall', 2]], r: 2}
  };
  /* once you have been to the top it can be made harder, one rule at a time, and every step keeps the ones below it */
  const STEPS = [null,
    ['Enemies toughen up a little. More of the big ones on the way.', '敌人硬一点，路上的大家伙更多'],
    ['A little tougher again. Ordinary ones hit harder still.', '敌人再硬一点，小怪打得更疼'],
    ['A little tougher again, the big ones most of all.', '敌人再硬一点，大家伙最明显'],
    ['A little tougher again, and so is whoever is behind the door.', '敌人再硬一点，门后那位更耐打'],
    ['Enemies go all out. Between floors you only get half your lost HP back.', '敌人使全力，上一层楼只回一半的血'],
    ['An Empty Chair is in your cards from the start.', '开局牌里就有一张空椅子'],
    ['A quarter fewer buttons.', '纽扣少捡四分之一'],
    ['Everyone else is tougher, too.', '所有敌人都更耐打'],
    ['Tea is lukewarm: it heals a third less.', '茶是温的，少回三分之一'],
    ['At the top, they can sew from the start.', '塔顶那位一上来就会缝']];

  /* knobs for the balance bot */
  /* soft: what the enemies' health and blows are multiplied by on the first rungs. The first ones are there to have fun on */
  const TUNE = {soft: [[.72, .62], [.8, .72], [.86, .8], [.9, .86], [.95, .93]], splices: 1, back: 1, mine: 1.3, both: 1.5, party: {2: {hp: 2.18, dmg: 1}, 3: {hp: 3.7, dmg: 1}, 4: {hp: 5.3, dmg: 1}}, tailor: 1.15, gifts: 2, rest: 1, wait: 1, off: 1, swapFree: 1, hp: 1.38, dmg: 1.52, layer: {2: {hp: 1.2, dmg: 1.19}, 3: {hp: 1.36, dmg: 1.34}, 4: {hp: 1.42, dmg: 1.5}}};
  const CONTENT = {LEFT, RIGHT, CARDS, START, HEROES, ENEMIES, ENCOUNTERS, LAYER, LAYERS, ITEMS, POCKET, STEPS, TUNE};
  if (typeof module !== 'undefined') module.exports = CONTENT; else root.CONTENT = CONTENT;
})(this);

;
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

;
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

;
'use strict';
/* Layer one: the baker. Told from the end backwards: every row up the tower is an earlier day.
   Text is [English, Chinese]. who: me = the hero, baker, girl (his daughter), other = whoever is there. */
(function (root) {
  const L = (who, en, zh) => ({who, t: [en, zh]});
  /* the date on every row of the map */
  const DAYS = [
    {d: 3652, t: ['He left his daughter in the tower. The bread is very sweet today.', '他把女儿忘在了塔里。今天的面包特别甜。']},
    {d: 3651, t: ['He sits by the door until morning.', '他在门口坐到天亮。']},
    {d: 3285, t: ['The ninth cake. Nobody blows out the candles.', '第九个蛋糕。没有人吹蜡烛。']},
    {d: 2190, t: ['Someone saw her at the harbour. It was not her.', '有人说在港口见过她。他去了，不是。']},
    {d: 1460, t: ['He writes a letter. He has nowhere to send it.', '他写好一封信，不知道寄到哪儿。']},
    {d: 1095, t: ['Her umbrella is still behind the door. When it rains he gets wet.', '她的伞还挂在门后。下雨天，他淋着出去。']},
    {d: 365,  t: ['He still bakes for two.', '他还是烤两个人的份。']},
    {d: 30,   t: ['He fixes the doorbell. In case she rang and it was broken.', '他修好了门铃。万一她按过，没响呢。']},
    {d: 7,    t: ['"Just a little trip," he tells the customers.', '客人问起来，他说，出去玩几天。']},
    {d: 1,    t: ['He leaves the door unlocked.', '他没有锁门。']},
    {d: 0,    t: ['The soup has been warmed three times.', '汤热了三遍。']},
    {d: 0,    t: ['That morning.', '那天早上。']}
  ];

  const SCENES = {
    prologue: [
      L('baker', 'Morning! Try this one. It came out sweet today.', '早啊！尝尝这个，今天的特别甜。'),
      L('me', 'Two plates. Is your daughter back?', '两副碗筷。你女儿回来了？'),
      L('baker', 'Daughter? What daughter?', '女儿？我哪来的女儿。'),
      L('me', 'You waited ten years for her. You told me so yesterday.', '你等了她十年。昨天还跟我说呢。'),
      L('baker', 'Ha! Wrong man. I live alone.', '哈哈，认错人了吧，我一个人住。'),
      L('me', 'So he went into the tower last night. Everybody who does forgets somebody.', '他昨晚进塔了。进去过的人，都会忘掉一个人。'),
      L('other', 'You two are early today.', '你们俩今天来得真早。'),
      L('me', '...Two?', '……俩？'),
      L('me', 'Then I forgot somebody, too.', '那我也忘了一个。'),
      L('me', 'I am going up. I want them back. His, and mine.', '我上去要回来。他的，还有我的。')
    ],
    enter: [
      L('me', 'Day 3652. That is today.', '第 3652 天，就是今天。'),
      L('me', 'One floor up it says 3651. The higher, the longer ago.', '上一层写着 3651。越往上，越是从前。'),
      L('me', 'So at the top she has not left yet.', '那爬到头，她就还没走。'),
      L('me', 'There is a name scratched into the first step. Mine.', '台阶上刻着一个名字，是我的。')
    ],
    memory: [
      L('baker', 'Two eggs. Two cups. Two chairs.', '两个蛋，两只杯子，两把椅子。'),
      L('baker', 'If I only make one, she will think I was not expecting her.', '只做一份的话，她回来会以为我没在等。'),
      L('me', 'He knew, back then.', '那时候他还知道自己在等谁。')
    ],
    bossIn: [
      L('me', 'You are not guarding the door.', '你不是在守门。'),
      L('me', 'You are making sure nobody leaves again.', '你是不想再有人出去。')
    ],
    bossTurn: [
      L('me', 'Those shoes...', '那双鞋……')
    ],
    morning: [
      L('girl', 'Dad, I am off.', '爸，我走啦。'),
      L('baker', 'Mm.', '嗯。'),
      L('girl', 'I will be back for dinner.', '晚上回来吃饭。'),
      L('baker', 'Shut the door behind you. The dough will catch cold.', '把门带上，面团怕凉。'),
      L('', 'He did not turn around.', '他没有回头。')
    ],
    choose: [L('me', 'This is his. All ten years of it.', '这是他的。整整十年。')],
    give: [
      L('', 'The bakery is closed the next day.', '第二天，面包店没有开门。'),
      L('', 'The day after, the door is open. It stays open all night.', '第三天门开着，开了一整夜。'),
      L('baker', 'It is a bit salty today. Sorry.', '今天的有点咸，对不住。'),
      L('baker', 'She likes the heel of the loaf. Did I ever tell you that?', '她最爱吃面包头。我跟你说过没有？'),
      L('me', 'No. Tell me.', '没有。你说。')
    ],
    keep: [
      L('baker', 'Morning! It came out sweet today.', '早啊！今天的特别甜。'),
      L('', 'He picks up the second plate and turns it over.', '他拿起第二个盘子，翻过来看了看。'),
      L('baker', 'Strange. One too many.', '怪了，怎么多一个。'),
      L('', 'He puts it away.', '他把它收了起来。'),
      L('me', 'It is heavy in my pocket.', '它在我口袋里，沉甸甸的。')
    ],
    shoes: [
      L('me', 'I put the red shoe down by the door. Next to the other one.', '我把小红鞋放在门口，挨着另一只。'),
      L('', 'The hound lies down.', '狗趴了下来。'),
      L('', 'The doorbell rings.', '门铃响了。'),
      L('baker', 'Coming!', '来了！'),
      L('me', 'I did not stay to see who it was.', '我没留下来看是谁。')
    ],
    last: [
      L('me', 'There is another floor.', '上面还有一层。'),
      L('me', 'You are coming too, right?', '你也来的吧？'),
      L('me', '...Who am I talking to.', '……我在跟谁说话。')
    ],
    dead: [L('me', 'I think I have been here before.', '我好像来过这里。')]
  };

  /* what she says to herself, now and then */
  const MUTTER = {
    fight: [['Hm. It looks hungry.', '嗯……它看着挺饿的。'], ['Do not look at me like that.', '别这么看我。'], ['Somebody threw this away.', '这也是谁不要了的。'], ['You have been waiting too?', '你也在等人吗？'], ['Let me through? Please?', '让我过一下，行吗？']],
    splice: [['These two get along.', '这两张还挺合得来。'], ['Wrong half. Better, though.', '接错了。不过更好。'], ['Good idea. ...Whose idea was that?', '好主意。……谁的主意？'], ['Do not come undone, all right?', '可别散了啊。'], ['Tiny stitches. So it will not notice.', '针脚小一点，它就不知道了。']],
    hurt: [['Ow.', '有点疼。'], ['I am fine. I am fine.', '没事，没事。'], ['Mind the skirt!', '别扯我裙子！'], ['That was my good sleeve.', '袖子又破了……'], ['I can sew that. I can sew that.', '能缝好的，能缝好的。']],
    win: [['Sorry.', '对不起啊。'], ['It got quiet.', '安静了。'], ['You can rest now.', '好了，不用再等了。'], ['I will remember you. Promise.', '我记住你了，真的。'], ['Did it hurt?', '刚才疼不疼呀？']],
    tear: [['The tower does not mind. I think.', '塔应该不介意……吧。'], ['There. That way is closer.', '好了，这样近一点。'], ['It was going to come loose anyway.', '反正它本来也快掉了。'], ['Somebody drew this map by hand.', '这地图是谁一笔一笔画的呀。'], ['Sorry, map.', '地图，对不起。']],
    rest: [['Two cups. I only took one.', '两只杯子。我只拿了一只。'], ['Still hot.', '还是热的。'], ['My feet hurt.', '脚好酸。'], ['Just until it goes cold.', '就坐到茶凉。'], ['It smells like somebody I know.', '有股熟人的味道。']]
  };

  /* he says it his own way: shorter, in a hurry, used to standing in front of somebody */
  const BOY = {
    prologue: [
      L('baker', 'Morning! Try this one. It came out sweet today.', '早啊！尝尝这个，今天的特别甜。'),
      L('me', 'Two plates? So your girl is back?', '两副碗筷？你闺女回来了？'),
      L('baker', 'Daughter? What daughter?', '女儿？我哪来的女儿。'),
      L('me', 'You talked my ear off about her. Yesterday.', '你昨天拉着我讲了她一晚上。'),
      L('baker', 'Ha! Wrong man. I live alone.', '哈哈，认错人了吧，我一个人住。'),
      L('me', 'The tower again. You go in, and you come out one person short.', '又是那座塔。进去一趟，出来就忘掉一个人。'),
      L('other', 'You two are early today.', '你们俩今天来得真早。'),
      L('me', 'Two? Who else?', '俩？还有谁？'),
      L('me', '...Great. It got me, too.', '……行，我也丢了一个。'),
      L('me', 'I am going up to get them back. Both of them.', '我上去要回来。他那个也一起。')
    ],
    enter: [
      L('me', 'Not even locked.', '门都没锁。'),
      L('me', 'Day 3652 down here, 3651 up there. It runs backwards.', '这层是第 3652 天，上头是 3651。倒着走的。'),
      L('me', 'Fine. All the way up, then. To the day before she left.', '行，那就爬到头，爬到她还没走那天。'),
      L('me', 'A name on the first step. Mine. I never carved that.', '台阶上有个名字，是我的。我没刻过。')
    ],
    memory: [
      L('baker', 'Two eggs. Two cups. Two chairs.', '两个蛋，两只杯子，两把椅子。'),
      L('baker', 'If I only make one, she will think I was not expecting her.', '只做一份的话，她回来会以为我没在等。'),
      L('me', 'Then keep waiting. Who told you to stop?', '那就接着等啊。谁让你不等的。')
    ],
    bossIn: [
      L('me', 'Move.', '让开。'),
      L('me', '...You are scared somebody will leave. I am only passing through.', '……你是怕再有人走。我就过去一下。')
    ],
    choose: [L('me', 'His. Ten years, not a day missing.', '他的。十年，一天没少。')],
    give: [
      L('', 'The bakery is closed the next day.', '第二天，面包店没有开门。'),
      L('', 'The day after, the door is open. It stays open all night.', '第三天门开着，开了一整夜。'),
      L('baker', 'It is a bit salty today. Sorry.', '今天的有点咸，对不住。'),
      L('baker', 'She likes the heel of the loaf. Did I ever tell you that?', '她最爱吃面包头。我跟你说过没有？'),
      L('me', 'Never. Go on, I have time.', '没说过。你说，我不急。')
    ],
    keep: [
      L('baker', 'Morning! It came out sweet today.', '早啊！今天的特别甜。'),
      L('', 'He picks up the second plate and turns it over.', '他拿起第二个盘子，翻过来看了看。'),
      L('baker', 'Strange. One too many.', '怪了，怎么多一个。'),
      L('', 'He puts it away.', '他把它收了起来。'),
      L('me', 'I will hold on to it for him. For now.', '我替他拿着。……先拿着。')
    ],
    shoes: [
      L('me', 'I put the red shoe by the door and lined it up with the other one.', '我把小红鞋放在门口，跟另一只摆齐了。'),
      L('', 'The hound lies down.', '狗趴了下来。'),
      L('', 'The doorbell rings.', '门铃响了。'),
      L('baker', 'Coming!', '来了！'),
      L('me', 'I left before the door opened. Walked a bit fast.', '门还没开我就走了，走得有点快。')
    ],
    last: [
      L('me', 'It keeps going.', '上面还有。'),
      L('me', 'Stay behind me.', '你走我后面。'),
      L('me', '...Who was that for.', '……跟谁说呢。')
    ],
    dead: [L('me', 'Here again.', '又是这儿。')],
    MUTTER: {
      fight: [['Stay there. I mean it.', '别过来啊，我说真的。'], ['Hungry, are you?', '饿了吧你。'], ['Who leaves a thing like this lying around.', '谁把这个扔这儿的。'], ['Fine. Come on, then.', '行，来吧。'], ['Somebody is waiting for me at home. I think.', '我家里还有人等着呢。……好像是。']],
      splice: [['It holds.', '凑合，能用。'], ['See? Fine.', '这不挺好。'], ['I do not sew like that. ...Who taught me?', '这不是我的针法。……谁教我的来着？'], ['Crooked. It will do.', '歪了。歪就歪吧。'], ['Ow. Finger.', '扎手了。']],
      hurt: [['Tch.', '啧。'], ['Just a scratch.', '没事，皮外伤。'], ['Hit me, then. That is fine.', '打我就行。'], ['Again? Really?', '还来？'], ['Behind me. ...Right, nobody is.', '躲我后头。……哦，没人。']],
      win: [['Go to sleep.', '行了，睡吧。'], ['Next.', '下一个。'], ['Not bad, you.', '你还挺能打。'], ['Sorry about that.', '对不住了。'], ['You held on a long time.', '你撑得够久了。']],
      tear: [['Pulled a bit hard.', '手劲大了点。'], ['Shortcut.', '抄个近路。'], ['Nobody saw that.', '没人看见。'], ['If it will not come to me, I will pull it.', '它不过来，我就把它拽过来。'], ['I will put it back. Later.', '回头给你粘上。']],
      rest: [['Two cups. Who is the other one for?', '两只杯子。还有一只给谁留的？'], ['One minute.', '就一分钟。'], ['Too sweet. ...Who takes it this sweet?', '太甜了。……谁爱喝这么甜的？'], ['I poured the other one too. Habit.', '顺手把那杯也倒了。'], ['Five more minutes and I go.', '再坐五分钟就走。']]
    }
  };

  /* rooms with a decision. act is read by the game: see the switch in game.js */
  const EVENTS = {
    queue: {kind: 'event', n: ['THE QUEUE', '排队'], art: 'ev_queue', t: [['Everyone here is in line. Everyone is smiling. Nobody knows what it is for.', '所有人都在排队，都在笑。没有人知道在排什么。']],
      a: [{n: ['Line up', '也排一个'], d: ['Lose 6 HP. Mend one half of a card.', '掉 6 点血，缝补半张牌'], act: ['queue']}, {n: ['Ask what it is for', '问问在排什么'], d: ['Gain 35 buttons.', '得 35 颗纽扣'], act: ['gold', 35], after: ['They all stop smiling at once. Someone presses their place money into your hand.', '他们一下子都不笑了。有人把占位子的钱塞给了你。']}]},
    bell: {layer: 1, kind: 'event', n: ['THE PAINTED DOOR', '画上去的门'], art: 'ev_bell', t: [['The bell is ringing. The door is only painted on.', '门铃在响。门是画在墙上的。']],
      a: [{n: ['Answer it', '去开门'], d: ['Heal 14. Take an Empty Chair.', '回 14 点血，拿一张空椅子'], act: ['bell'], after: ['Nobody. It is warm on the other side, though.', '没有人。不过那一面是暖的。']}, {n: ['Let it ring', '让它响'], d: ['Take a random item. Lose 9 HP.', '随机得一件东西，掉 9 点血'], act: ['itemHurt', 9], after: ['It rings until your ears hurt. Then something drops off the wall.', '一直响到耳朵疼，墙上掉下来一样东西。']}]},
    rain: {layer: 1, kind: 'event', n: ['RAIN, UPWARD', '倒着下的雨'], art: 'ev_rain', t: [['It is raining from the floor. A man holds out his umbrella.', '雨从地上往天上下。有个人把伞递过来。'], ['"There is room for all three of us," he says.', '他说：“够咱们仨撑的。”']],
      a: [{n: ['Get under', '一起撑'], d: ['Heal 16.', '回 16 点血'], act: ['heal', 16]}, {n: ['Take the umbrella', '把伞拿走'], d: ['Gain an uncommon card.', '得一张少见的牌'], act: ['card', 2], after: ['He keeps smiling, dripping wet.', '他湿淋淋的，还在笑。']}]},
    buns: {layer: 1, kind: 'choice', n: ['TWO BUNS', '两个面包'], art: 'ev_buns', t: [['One is still warm. The other has your name on it in icing.', '一个还热着。另一个用糖霜写着你的名字。']],
      a: [{n: ['The warm one', '热的那个'], d: ['Heal 20.', '回 20 点血'], act: ['heal', 20]}, {n: ['The one with your name', '写着名字的那个'], d: ['Lose 10 max HP. Gain a rare card.', '血上限少 10，得一张稀有牌'], act: ['name'], after: ['It tastes like the last time.', '跟上次一个味道。']}]},
    scale: {kind: 'choice', n: ['THE SCALE', '一杆秤'], art: 'ev_scale', t: [['It wants something from you. It is not picky.', '它想要你一样东西。它不挑。']],
      a: [{n: ['Put a card on it', '放一张牌上去'], d: ['Remove a card.', '丢掉一张牌'], act: ['remove']}, {n: ['Put your hand on it', '把手放上去'], d: ['Take something strong that has a price.', '拿一件很强、但有代价的东西'], act: ['curse']}, {n: ['Walk on', '走吧'], d: ['Nothing.', '什么都没有'], act: ['none']}]},
    empty1: {kind: 'empty', n: ['A ROOM', '一个房间'], art: 'ev_empty', t: [['A chair, facing the wall.', '一把椅子，对着墙。'], ['No. Facing you.', '不对。对着你。']], say: ['Feels like someone is watching. I do not mind it.', '总觉得有人在看我。倒也不讨厌。'], boy: ['Somebody sat here. The seat is still warm.', '刚有人坐过，还热着呢。'], a: [{n: ['Go on', '走吧'], act: ['none']}]},
    empty2: {kind: 'empty', n: ['A ROOM', '一个房间'], art: 'ev_empty', t: [['There are two sets of footprints in the dust.', '灰上有两排脚印。'], ['One of them is yours.', '有一排是你的。']], say: ['Did I leave that mark last time?', '这是我上次留下的吗？'], boy: ['Small feet. Walking right next to mine.', '小脚印，挨着我走的。'], a: [{n: ['Go on', '走吧'], act: ['none']}]},
    echo: {kind: 'echo', n: ['ECHO', '回声'], art: 'ev_echo', t: [['Someone who looks like you is sitting on the stairs. They did not get further than this.', '楼梯上坐着一个和你一样的人。他就走到这儿。'], ['They hold out what they have left.', '他把剩下的东西递给你。']], a: []},
    gamble: {kind: 'gamble', n: ['THE OTHER HALF', '猜另一半'], art: 'ev_gamble', t: [['A child with two faces holds up half a card.', '一个长着两张脸的小孩举起半张牌。'], ['"Which half does it belong to?"', '“它的另一半是哪个？”']], a: []},
    lost: {kind: 'lost', n: ['LOST AND FOUND', '失物处'], art: 'ev_lost', t: [['One red shoe, child size. The tag says: TEN YEARS. NOT COLLECTED.', '一只小红鞋，小孩的尺码。标签上写着：十年，无人认领。']],
      a: [{n: ['Take it', '拿走'], d: ['Draw 2 fewer cards on the first turn of each fight.', '每场第一回合少抽 2 张牌'], act: ['shoe'], after: ['It weighs more than it should.', '比看上去沉得多。']}, {n: ['Leave it', '放回去'], d: ['Gain 20 buttons.', '得 20 颗纽扣'], act: ['gold', 20]}]}
  };
  /* endings of this layer and the hint shown for each one in the collection */
  const ENDINGS = {
    give:  {n: ['SALT', '咸面包'], hint: ['Give it back to him.', '把它还给他。']},
    keep:  {n: ['ONE TOO MANY', '多一个盘子'], hint: ['Keep it for yourself.', '自己留着。']},
    shoes: {n: ['COMING!', '来了！'], hint: ['The lost and found has the other shoe. Carry it to the door.', '失物处有另一只鞋。把它带到门口。']}
  };
  /* the two of them set off together */
  const DUO = [{who: 'me', t: ['Why are you following me?', '你跟着我干嘛？']}, {who: 'mate', t: ['There is only one staircase.', '楼梯就这一条。']}, {who: 'me', t: ['...Then hold this end of the thread.', '……那你拿着线的这一头。']}];
  /* what you are after, said again when it is about to get lost: after each of the first three fights, and at the foot of the next floors */
  const ALONG = {girl: [['He kept all of this. He could not throw it out.', '这些都是他舍不得扔的东西。'], ['He did not stop wanting her back. He got tired of waiting.', '他不是不想她了，是等累了。'], ['Mine must be up there, too. Waiting.', '我忘掉的那个，也在上面等着吧。']],
    boy: [['His old things. No wonder they bite.', '全是他舍不得扔的旧东西，难怪咬人。'], ['Ten years at that door. I would be tired, too.', '在门口等十年，换我我也累。'], ['Mine is up there somewhere. Hold on.', '我丢的那个也在上头。等着啊。']]},
    FLOOR = {girl: {2: ['Not the top yet. The one I forgot is still up there.', '还没到顶。我忘掉的那个，还在上面。'], 3: ['One more floor.', '就剩这一层了。']}, boy: {2: ['Another floor. Fine. They are up there.', '还有一层？行，人肯定在上头。'], 3: ['Last one. Almost there.', '最后一层，快到了。']}};
  const STORY = {ALONG, FLOOR, DUO, DAYS, SCENES, MUTTER, BOY, EVENTS, ENDINGS, scene: (k, who) => (who === 'boy' && BOY[k]) || SCENES[k], mutter: (k, who) => (who === 'boy' && BOY.MUTTER[k]) || MUTTER[k]};
  if (typeof module !== 'undefined') module.exports = STORY; else root.STORY = STORY;
})(this);

;
'use strict';
/* Layer two: the old general. Every row up the tower is a line of his roll: the rank falls, so does the age.
   Loaded after story.js; STORY.at says which layer is being climbed. Text is [English, Chinese]. */
(function (root) {
  const node = typeof module !== 'undefined', S = node ? require('./story.js') : root.STORY, L = (who, en, zh) => ({who, t: [en, zh]}), one = {days: S.DAYS, scene: S.scene, lost: S.EVENTS.lost, ends: Object.keys(S.ENDINGS)};
  const ROLL = [
    {n: ['CAPTAIN MOSS', '莫上尉'], age: 44, t: ['He owed the whole company money. Everyone remembers how much.', '他欠全连的钱。欠多少，每个人都记得。']},
    {n: ['LIEUTENANT BRANDT', '布中尉'], age: 36, t: ['He always said the soup was fine. It was never fine.', '他总说汤还行。那汤从来没行过。']},
    {n: ['SERGEANT PIKE', '派克中士'], age: 33, t: ['Shaved every morning. Even when there was no water.', '天天刮脸，没水也刮。']},
    {n: ['OLLIE THE COOK', '老奥，做饭的'], age: 31, t: ['He kept a hen. Nobody was allowed to look at it hungrily.', '他养了只母鸡，谁多看一眼他都不高兴。']},
    {n: ['CORPORAL HALE', '黑尔下士'], age: 27, t: ['He snored. They drew lots for the bed next to his.', '打呼噜。谁睡他旁边，得抽签。']},
    {n: ['TAM THE DRIVER', '开车的小谭'], age: 25, t: ['Heard a song once and could whistle it back.', '一首歌听一遍，他就能吹出来。']},
    {n: ['ROSA THE MEDIC', '卫生员罗莎'], age: 24, t: ['She cut everyone’s hair. It was all the same haircut.', '全连的头发都是她剪的，剪得一模一样。']},
    {n: ['PRIVATE FINN', '列兵芬恩'], age: 22, t: ['Bet his boots at cards. Won three left ones.', '拿靴子当赌注打牌，赢回来三只左脚的。']},
    {n: ['THE TWINS', '双胞胎'], age: 21, t: ['They answered for each other. The general never noticed.', '点名时互相替着答应。将军一直没发现。']},
    {n: ['PRIVATE WICK', '列兵小威'], age: 19, t: ['Wrote home on Sundays. Never learned to spell “safely”.', '礼拜天给家里写信，“平安”两个字老写错。']},
    {n: ['PIP THE BUGLER', '号手小皮'], age: 17, t: ['He said he was nineteen. The general wrote down nineteen.', '他说自己十九，将军就写了十九。']},
    {n: ['THE LAST LINE', '最后一行'], age: 0, t: ['It is the general’s own name. In his own hand.', '是将军自己的名字，他自己写上去的。']}
  ];
  const SCENES = {
    enter: [L('general', 'Good to see young people climbing! I climbed too, you know. I got a medal for it.', '年轻人爬爬好！我当年也爬过，还给了我一块勋章。'), L('me', 'What for?', '为什么给的？'), L('general', 'Ha! No idea. There are so many.', '哈！不记得了。太多了。'), L('me', 'There is a list on the wall. It starts at the bottom.', '墙上有张名单，从最底下开始念。')],
    memory: [L('soldier', 'Sir, the bridge is out.', '将军，桥断了。'), L('general', 'Then they cannot come back that way.', '那他们就回不来了。'), L('soldier', 'No, sir. ...Do I still blow the call?', '回不来了。……那号还吹吗？'), L('general', 'Blow it. So they know somebody is up here.', '吹。让他们知道上头有人。')],
    bossIn: [L('me', 'There is nobody in the coat.', '大衣里没有人。'), L('me', 'It is still standing at attention.', '它还站得笔直。')],
    bossTurn: [L('me', 'Those are not medals. They are name tags.', '那不是勋章，是名牌。')],
    morning: [L('general', 'Moss.', '莫上尉。'), L('', 'Nobody answers.', '没有人答应。'), L('general', 'Brandt. Pike. Hale.', '布中尉。派克。黑尔。'), L('general', 'Pip.', '小皮。'), L('', 'He waits longer after that one.', '念完这个，他等得最久。'), L('general', 'All present. Close the book.', '都到齐了。把本子合上吧。')],
    choose: [L('me', 'His. Forty-one names, and one of them is his.', '他的。四十一个名字，有一个是他自己。')],
    give: [L('', 'There is a parade the next day. The general does not come.', '第二天有游行，将军没来。'), L('', 'He is on a bus with a paper bag. The medals are in the bag.', '他在一辆长途车上，抱着个纸袋，勋章都在里面。'), L('general', 'Does the Wick family live here?', '请问，小威家是住这儿吗？'), L('general', 'I am late. I am very late. I know.', '我来晚了。晚了很多年，我知道。'), L('', 'Thirty-nine more doors after this one.', '后面还有三十九家。')],
    keep: [L('general', 'Another one! Look at that. It is getting hard to stand up.', '又给一块！你看看，我都快站不起来了。'), L('', 'Everybody claps. He claps too.', '大家鼓掌，他也跟着鼓掌。'), L('general', 'Funny. I woke up saying a name this morning.', '怪了，我今早是喊着一个名字醒的。'), L('me', 'Which one?', '哪个？'), L('general', 'Gone. Never mind. Have a biscuit.', '忘了。没事，吃块饼干。')],
    horn: [L('me', 'I put the mouthpiece on the last page of the book.', '我把号嘴放在本子最后一页上。'), L('general', 'Pip.', '小皮。'), L('', 'Somewhere below, a bugle plays the call. One note is wrong.', '楼下有人吹起了号，错了一个音。'), L('general', 'Always that note.', '老是错这个音。'), L('', 'He laughs until he has to sit down.', '他笑得坐到了地上。')],
    last: [L('me', 'One more floor. It is very quiet up there.', '还有一层，上面特别安静。'), L('me', 'You would tell me if you wanted to stop, right?', '你要是不想走了，会跟我说的吧？')],
    dead: [L('me', 'Somebody read my name out. I almost answered.', '有人念到我的名字，我差点就答应了。')]
  };
  const BOY = {
    enter: [SCENES.enter[0], L('me', 'For climbing?', '爬个塔还给勋章？'), SCENES.enter[2], L('me', 'There is a list here. Somebody pressed hard with the pen.', '这儿有张名单，写的人下笔挺重。')],
    bossIn: [L('me', 'Empty.', '空的。'), L('me', 'Who are you saluting?', '你跟谁敬礼呢？')],
    bossTurn: [L('me', 'Tags. All of them are tags.', '名牌。这一身全是名牌。')],
    choose: [L('me', 'Forty-one. I counted twice.', '四十一个。我数了两遍。')],
    horn: [L('me', 'I put the mouthpiece down on the last page. Wiped it first.', '我把号嘴擦了擦，放在最后一页上。'), ...SCENES.horn.slice(1)],
    last: [L('me', 'One more. Too quiet.', '还有一层。太静了。'), L('me', 'Say something if you get tired.', '你累了就吭一声。')],
    dead: [L('me', 'Not on that list. Not yet.', '那名单上没我，还没到我。')]
  };
  const LOST = {kind: 'lost', n: ['LOST AND FOUND', '失物处'], art: 'ev_lost2', t: [['A bugle mouthpiece. The tag says: PIP, 19. The 19 is crossed out.', '一个号嘴。标签上写着：小皮，十九岁。“十九”被划掉了。']],
    a: [{n: ['Take it', '拿走'], d: ['1 less Energy on the first turn of each fight.', '每场第一回合少 1 点能量'], act: ['horn'], after: ['It is still warm, like somebody just stopped playing.', '还是热的，像刚有人吹过。']}, {n: ['Leave it', '放回去'], d: ['Gain 20 buttons.', '得 20 颗纽扣'], act: ['gold', 20]}]};
  Object.assign(S.ENDINGS, {
    give2: {n: ['FORTY DOORS', '四十扇门'], hint: ['Give the general his book back.', '把名册还给将军。']},
    keep2: {n: ['ONE MORE MEDAL', '再来一块'], hint: ['Keep the book for yourself.', '把名册留在自己手里。']},
    horn: {n: ['PRESENT', '到'], hint: ['The bugler lost something on the second floor.', '号手在第二层丢了样东西。']}
  });
  /* rooms only this layer has */
  Object.assign(S.EVENTS, {
    clap: {layer: 2, kind: 'event', n: ['APPLAUSE', '鼓掌'], art: 'ev_clap', t: [['A full theatre, clapping. The stage is empty.', '一屋子人在鼓掌，台上什么都没有。'], ['Nobody wants to be the first one to stop.', '谁也不想第一个停下来。']],
      a: [{n: ['Clap along', '跟着鼓'], d: ['Lose 7 HP. Gain 45 buttons.', '掉 7 点血，得 45 颗纽扣'], act: ['hurt', 7, ['gold', 45]], after: ['Your hands sting. People throw buttons at you for it.', '手都拍麻了。他们朝你扔纽扣。']}, {n: ['Stop first', '第一个停'], d: ['Heal 12.', '回 12 点血'], act: ['heal', 12], after: ['One by one the others put their hands down. Somebody says thank you.', '旁边的人一个个把手放下了。有人小声说了句谢谢。']}]},
    lamp: {layer: 2, kind: 'event', n: ['NIGHT WATCH', '站岗'], art: 'ev_lamp', t: [['A lantern on a post, still burning. Beside it a note: BACK IN FIVE MINUTES.', '柱子上的灯还亮着，旁边压着张字条：五分钟就回来。'], ['The paper is very yellow.', '纸已经黄透了。']],
      a: [{n: ['Take the watch', '替他站一会儿'], d: ['Lose 8 HP. Mend one half of a card.', '掉 8 点血，缝补半张牌'], act: ['hurt', 8, ['mend']], after: ['Nobody comes to relieve you. You fill the lamp before you go.', '没人来换岗。你走之前给灯添了油。']}, {n: ['Take the lamp', '把灯拿走'], d: ['Gain an uncommon card.', '得一张少见的牌'], act: ['card', 2], after: ['It is darker behind you now.', '身后黑下来一块。']}]},
    mail: {layer: 2, kind: 'event', n: ['FIELD POST', '军邮'], art: 'ev_mail', t: [['A sack of letters from home. All of them opened, none of them delivered.', '一麻袋家信，都拆过，一封也没送到。']],
      a: [{n: ['Read one', '看一封'], d: ['Heal 18.', '回 18 点血'], act: ['heal', 18], after: ['“The dog has learned to open the door. Come and see.”', '“狗学会开门了，你快回来看。”']}, {n: ['Look for money', '翻翻有没有钱'], d: ['Gain 50 buttons. Take an Empty Chair.', '得 50 颗纽扣，拿一张空椅子'], act: ['mail'], after: ['It was for a new pair of shoes. The letter said so.', '那是给他买新鞋的钱，信上写着呢。']}]},
    cards2: {layer: 2, kind: 'event', n: ['THREE LEFT BOOTS', '三只左脚靴'], art: 'ev_finn', t: [['A card table, four hands dealt. Three of the players are only hands.', '一张牌桌，四家的牌都发好了。有三家只看得见手，看不见人。'], ['"Sit down, sit down. I have boots to bet."', '“坐坐坐，我拿靴子当本钱。”']],
      a: [{n: ['Play a round', '打一把'], d: ['Pay 25 buttons. Take a random item.', '付 25 颗纽扣，随机得一件东西'], act: ['pay', 25, ['item']], after: ['He lets you win. He is bad at hiding it.', '他故意输给你的，装得一点都不像。']}, {n: ['Let him win', '让他赢'], d: ['Remove a card.', '丢掉一张牌'], act: ['remove'], after: ['He is so happy that he forgets to take the boots.', '他高兴得连靴子都忘了拿。']}]},
    medal: {layer: 2, kind: 'choice', n: ['A SPARE MEDAL', '多出来的勋章'], art: 'ev_medal', t: [['A man at a desk pins medals on whoever walks past.', '桌子后面有个人，谁路过就给谁别一块勋章。'], ['"What did you do?" "Does not matter. Stand still."', '“我干什么了？”“不重要，站好。”']],
      a: [{n: ['Stand still', '站好'], d: ['Lose 5 HP. Take something strong that has a price.', '掉 5 点血，拿一件很强、但有代价的东西'], act: ['hurt', 5, ['curse']], after: ['It is heavier than it looks. The pin went through the shirt.', '看着小，戴上挺沉。针扎到肉了。']}, {n: ['Give it back', '还给他'], d: ['Gain 6 max HP.', '血上限加 6'], act: ['max', 6], after: ['"Nobody has ever given one back," he says, and does not know where to put it.', '“从来没人还过。”他拿着那块勋章，不知道往哪儿放。']}]},
    bridge: {layer: 2, kind: 'choice', n: ['THE BROKEN BRIDGE', '断桥'], art: 'ev_bridge', t: [['A bridge that stops in the middle. On the far side somebody is waving.', '一座桥，修到一半就没了。对岸有人在招手。']],
      a: [{n: ['Wave back', '也招招手'], d: ['Heal 22.', '回 22 点血'], act: ['heal', 22], after: ['They wave harder. Then they go home.', '那边招得更起劲了。招完，他们就回家了。']}, {n: ['Jump', '跳过去'], d: ['Lose 14 HP. Gain a rare card.', '掉 14 点血，得一张稀有牌'], act: ['hurt', 14, ['card', 3]], after: ['There is nobody on this side either. Only a glove on a stick.', '这边也没有人，只有根棍子上套着只手套。']}]},
    empty3: {layer: 2, kind: 'empty', n: ['A MADE BED', '铺好的床'], art: 'ev_bed', t: [['Forty beds. Thirty-nine are made.', '四十张床，三十九张叠得整整齐齐。'], ['The last one is still warm.', '最后那张还是热的。']], say: ['I hope whoever it was slept well.', '但愿那个人睡了个好觉。'], boy: ['He overslept. Good for him.', '睡过头了吧。挺好。'], a: [{n: ['Go on', '走吧'], act: ['none']}]}
  });
  const two = () => S.at === 2;
  S.at = 1; S.ROLL = ROLL;
  Object.defineProperty(S, 'DAYS', {get: () => two() ? ROLL : one.days, configurable: true});
  Object.defineProperty(S.EVENTS, 'lost', {get: () => two() ? LOST : one.lost, set: v => { one.lost = v; }, enumerable: true, configurable: true});
  S.scene = (k, who) => two() && ((who === 'boy' && BOY[k]) || SCENES[k]) || one.scene(k, who);
  /* how a row is called in a line of text, and in big type on the map */
  S.call = r => { const d = S.DAYS[r]; return two() ? d.n : [`Day ${d.d}`, `第 ${d.d} 天`]; };
  if (node) module.exports = S;
})(this);

;
'use strict';
/* Layer three: the good kid. One day of his, every row is something a grown-up asked him for. Loaded after story2.js. */
(function (root) {
  const node = typeof module !== 'undefined', S = node ? require('./story2.js') : root.STORY, L = (who, en, zh) => ({who, t: [en, zh]});
  const below = {scene: S.scene, call: S.call, days: Object.getOwnPropertyDescriptor(S, 'DAYS'), lost: Object.getOwnPropertyDescriptor(S.EVENTS, 'lost')}, three = () => S.at === 3;
  const ASKED = [
    {at: '6:40', n: ['YOU FIRST', '你先起'], t: ['"You are the big one, you get up first." He said yes.', '“你是大的，你先起。”他说，好。']},
    {at: '7:15', n: ['THE LAST EGG', '鸡蛋给弟弟'], t: ['"There is only one egg. Your brother can have it, can’t he?" He said yes.', '“就剩一个蛋了，给弟弟吧。”他说，好。']},
    {at: '7:50', n: ['HOLD MY BAG', '帮我拿书包'], t: ['"Hold this for a second." Four people said it. He held four.', '“帮我拿一下。”四个人都这么说，他拿了四个。']},
    {at: '8:30', n: ['SWAP SEATS', '跟他换个座'], t: ['His new seat is next to the bin. He said yes.', '新座位挨着垃圾桶。他说，好。']},
    {at: '10:05', n: ['WIPE THE BOARD', '替他擦黑板'], t: ['It was not his turn. The chalk came down on his hair.', '今天不是他值日。粉笔灰落了一头。']},
    {at: '12:00', n: ['NOT HUNGRY?', '你不饿吧'], t: ['"You are not hungry, are you?" He put his chopsticks down.', '“你不饿吧？”他把筷子放下了，说，不饿。']},
    {at: '14:20', n: ['TO THE SIDE', '往边上站站'], t: ['"A bit more. A bit more." In the photo there is half of his shoulder.', '“再边上点，再边上点。”照片洗出来，只有他半个肩膀。']},
    {at: '15:40', n: ['YOUR UMBRELLA', '伞借我'], t: ['"You run fast, lend me yours." He does not run fast.', '“你跑得快，伞借我。”他其实跑得不快。']},
    {at: '17:30', n: ['ONCE MORE', '再弹一遍'], t: ['The fortieth time. Nobody is listening, and he does not stop.', '第四十遍了。没人在听，他也没停。']},
    {at: '19:00', n: ['GIVE US A SMILE', '笑一个'], t: ['He smiled for the guests. Nobody told him when to stop.', '他给客人笑了一个。没人告诉他什么时候能不笑。']},
    {at: '21:10', n: ['NO TROUBLE', '最让人省心'], t: ['The light is off. Outside the door they say he is the easy one.', '灯关了。门外头有人说，就数他最省心。']},
    {at: '21:40', n: ['AND YOU?', '你自己呢'], t: ['"What do you want?" He thought about it for a very long time.', '“你想要什么？”他想了很久很久。']}
  ];
  const SCENES = {
    enter: [L('kid', 'Come in, come in! I opened all the doors for you.', '请进请进！门都给你们开好了。'), L('me', 'All of them? By yourself?', '全是你一个人开的？'), L('kid', 'Mm. I am not tired.', '嗯。我不累。'), L('me', 'I did not ask if you were tired.', '我还没问你累不累呢。'), L('kid', 'You two go first. I will go last.', '你们俩先走，我最后。'), L('me', '...Two?', '……俩？')],
    memory: [L('adult', 'The last piece. Your brother can have it, can’t he?', '最后一块了，给弟弟好不好？'), L('kid', 'Yes.', '好。'), L('adult', 'See how sensible he is.', '你看他多懂事。'), L('kid', 'I looked at it the whole way here.', '我看了它一路了。'), L('me', 'He did not say that last bit out loud.', '最后这句，他没说出声。')],
    bossIn: [L('me', 'It is holding the door for us.', '它在给我们扶着门。'), L('me', 'Its face has gone stiff. It is still smiling.', '脸都笑僵了，还在笑。')],
    bossTurn: [L('me', 'It said no. Did you hear that? It said no!', '它说“不”了。你听见没有，它说“不”了！')],
    morning: [L('adult', 'Make a wish! Nice and loud.', '许个愿吧！大点声。'), L('kid', 'I wish everybody good health.', '祝大家身体健康。'), L('', 'Everybody claps.', '大家都鼓掌。'), L('adult', 'What a good boy. ...And you? What do you want?', '真乖。……那你自己呢？想要什么？'), L('', 'He opens his mouth.', '他张了张嘴。'), L('', 'The candle goes out first.', '蜡烛先灭了。')],
    choose: [L('me', 'It is one word. "No." He saved it for years and never used it.', '就一个字，“不”。他攒了好多年，一次也没用过。')],
    give: [L('adult', 'Give your brother the egg.', '鸡蛋给弟弟吧。'), L('kid', 'No.', '不要。'), L('', 'The spoon stops in the air.', '勺子停在半空。'), L('kid', '...Thank you.', '……谢谢。'), L('', 'He eats the whole egg. It takes him a long time.', '他把鸡蛋吃了，吃得很慢。'), L('me', 'Was it good?', '好吃吗？'), L('kid', 'A bit cold. It was good.', '有点凉了。好吃。')],
    keep: [L('', 'Twenty years later he is still holding that door.', '二十年后，他还扶着那扇门。'), L('other', 'Cheers.', '谢了啊。'), L('', 'There is somebody behind. There is always somebody behind.', '后面还有人，后面一直有人。'), L('me', 'Where are your shoes?', '你鞋呢？'), L('', 'He says he lent them to somebody. He says he is not cold.', '他说借人了。他说不冷。')],
    crayon: [L('kid', 'Am I allowed?', '能画吗？'), L('me', 'You tell me.', '你说呢？'), L('', 'From the door to the curtain, round the corner, and all the way back.', '从门边画到窗帘，拐个弯，又画了回来。'), L('adult', 'Who did this?', '谁画的！'), L('kid', 'Me!', '我！'), L('', 'He had never been so quick to answer.', '他从来没答得这么快过。')],
    last: [L('me', 'The top is right above us.', '上面就是塔顶了。'), L('me', 'He said "you two". You heard it as well.', '他刚才说“你们俩”。你也听见了吧。')],
    dead: [L('me', 'I said I was fine. I was not, really.', '我说没事没事，其实有事。')]
  };
  const BOY = {
    enter: [SCENES.enter[0], L('me', 'You did all of these?', '全是你开的？'), SCENES.enter[2], L('me', 'Nobody asked. ...Your lace is undone. Come here.', '谁问你了。……鞋带开了，过来。'), SCENES.enter[4], L('me', 'Two? There is just me.', '俩？就我一个。')],
    memory: [...SCENES.memory.slice(0, 4), L('me', 'Then say so. Louder.', '那你倒是说啊，大声点。')],
    bossIn: [L('me', 'You can stop smiling.', '别笑了。'), L('me', 'I mean it. You can stop.', '说真的，不用笑了。')],
    bossTurn: [L('me', 'There it is. Say it again.', '这就对了。再说一遍。')],
    choose: [L('me', 'One "no". Never been used.', '一个“不”字，全新的，没用过。')],
    keep: [...SCENES.keep.slice(0, 3), L('me', 'Shoes. Where are they?', '你鞋呢？'), SCENES.keep[4]],
    crayon: [L('kid', 'Am I allowed?', '能画吗？'), L('me', 'Why are you looking at me? Draw.', '看我干吗，画啊。'), ...SCENES.crayon.slice(2)],
    last: [L('me', 'That is the top, up there.', '再上去就到顶了。'), L('me', '"You two," he said. I looked round. Nobody.', '那小孩说“你们俩”。我回头看了，没人。')],
    dead: [L('me', 'Should have said no back there.', '刚才那会儿就该说不。')]
  };
  const LOST = {kind: 'lost', n: ['LOST AND FOUND', '失物处'], art: 'ev_lost3', t: [['A red crayon, never used. The tag says: TOO NICE. SAVE IT FOR LATER.', '一支红蜡笔，一次没用过。标签上写着：太好看了，以后再用。']],
    a: [{n: ['Take it', '拿走'], d: ['Start each fight Vulnerable 1.', '每场开战时你有 1 层易伤'], act: ['crayon'], after: ['The point is still sharp.', '笔尖还是尖的。']}, {n: ['Leave it', '放回去'], d: ['Gain 20 buttons.', '得 20 颗纽扣'], act: ['gold', 20]}]};
  Object.assign(S.ENDINGS, {
    give3: {n: ['NO, THANK YOU', '不要，谢谢'], hint: ['Give the kid his "no" back.', '把“不”字还给那个小孩。']},
    keep3: {n: ['NO TROUBLE AT ALL', '真省心'], hint: ['Keep his "no" for yourself.', '把“不”字留在自己手里。']},
    crayon: {n: ['THE LINE ON THE WALL', '墙上那道'], hint: ['He was saving something nice for later.', '第三层有样他一直舍不得用的东西。']}
  });
  Object.assign(S.EVENTS, {
    yes: {layer: 3, kind: 'event', n: ['WHATEVER YOU LIKE', '都行都行'], art: 'ev_yes', t: [['A long counter of clerks, all nodding at you, each holding something out.', '一长溜办事员冲你点头，一人手里举着一样东西。'], ['"Of course." "Certainly." "Take mine."', '“可以可以。”“没问题。”“拿我的吧。”']],
      a: [{n: ['Take one', '拿一个'], d: ['Lose 9 HP. Take a random item.', '掉 9 点血，随机得一件东西'], act: ['hurt', 9, ['item']], after: ['The clerk rubs his arm. He had been holding it up all day.', '那人揉了揉胳膊，他都举一天了。']}, {n: ['Ask what they want', '问他们想要什么'], d: ['Remove a card.', '丢掉一张牌'], act: ['remove'], after: ['The nodding stops. Nobody has an answer ready.', '头不点了。谁也没想过这个。']}]},
    coats: {layer: 3, kind: 'event', n: ['HOLD THIS A SECOND', '帮我拿一下'], art: 'ev_coats', t: [['A pile of coats at the bottom of the stairs. There is a kid inside it.', '楼梯底下有一大堆大衣，里头有个小孩。'], ['"They said they would be right back."', '“他们说马上回来。”']],
      a: [{n: ['Take half', '替他拿一半'], d: ['Lose 8 HP. Mend one half of a card.', '掉 8 点血，缝补半张牌'], act: ['hurt', 8, ['mend']], after: ['With his hand free, the first thing he does is scratch his nose.', '他腾出一只手，先挠了挠鼻子。']}, {n: ['Drop the lot', '全扔地上'], d: ['Gain 45 buttons.', '得 45 颗纽扣'], act: ['gold', 45], after: ['Buttons everywhere. He looks terrified, and then he laughs.', '扣子滚了一地。他吓坏了，然后笑出了声。']}]},
    photo: {layer: 3, kind: 'event', n: ['A BIT TO THE SIDE', '再边上点'], art: 'ev_photo', t: [['"You there, a bit more to the side." More to the side is a hedge.', '“那个小孩，再边上点。”再边上，就是篱笆了。']],
      a: [{n: ['Pull him back in', '把他拉回来'], d: ['Heal 16.', '回 16 点血'], act: ['heal', 16], after: ['In the photo everybody is squashed, and he is right in the middle.', '照片上大家都挤歪了，他在正中间。']}, {n: ['Stand next to him', '站到他旁边'], d: ['Gain an uncommon card.', '得一张少见的牌'], act: ['card', 2], after: ['In the photo there are two halves of two people, side by side.', '照片上有两个半截的人，挨在一块儿。']}]},
    slide: {layer: 3, kind: 'choice', n: ['AFTER YOU', '你先玩'], art: 'ev_slide', t: [['A slide so tall you cannot see the top. The whole queue steps aside.', '滑梯高得看不见顶。排队的全让开了。'], ['"You go first. I am in no hurry."', '“你先玩，我不急。”']],
      a: [{n: ['Go first', '那我先'], d: ['Lose 14 HP. Gain a rare card.', '掉 14 点血，得一张稀有牌'], act: ['hurt', 14, ['card', 3]], after: ['Very high, very fast, and nobody waiting at the bottom.', '特别高，特别快，底下一个人也没有。']}, {n: ['All together', '一块儿滑'], d: ['Heal 22.', '回 22 点血'], act: ['heal', 22], after: ['Everybody comes down in one long squashed line. One shoe is lost.', '挤成一长串下来的，挤掉了一只鞋。']}]},
    wrap: {layer: 3, kind: 'choice', n: ['A PRESENT', '包起来送人'], art: 'ev_wrap', t: [['He is wrapping up his own bear.', '他在包自己的熊。'], ['"My brother likes it." "And you?" "I am big now."', '“弟弟说喜欢。”“那你呢？”“我大了。”']],
      a: [{n: ['Help him wrap', '帮他包'], d: ['Lose 5 HP. Take something strong that has a price.', '掉 5 点血，拿一件很强、但有代价的东西'], act: ['hurt', 5, ['curse']], after: ['One paw keeps sticking out. It will not go in.', '有只熊爪一直露在外面，怎么也塞不进去。']}, {n: ['Unwrap it', '拆开'], d: ['Gain 7 max HP.', '血上限加 7'], act: ['max', 7], after: ['He holds the bear for a while. He folds the paper up, too.', '他抱着熊坐了一会儿，把纸也叠好了。']}]},
    meeting: {layer: 3, kind: 'choice', n: ['PARENTS’ EVENING', '家长会'], art: 'ev_meeting', t: [['Two little chairs are free in the front row.', '最前排空着两把小椅子。'], ['"Such a good boy," says the teacher. "He never says a word."', '“这孩子特别听话。”老师说，“一句话都不说。”']],
      a: [{n: ['Sit down', '坐下听'], d: ['Lose 10 HP. Gain 9 max HP.', '掉 10 点血，血上限加 9'], act: ['hurt', 10, ['max', 9]], after: ['Your knees are up to your chin. The other chair stays empty.', '膝盖都顶到下巴了。旁边那把一直空着。']}, {n: ['Ask where he is', '问他在哪儿'], d: ['Heal 20.', '回 20 点血'], act: ['heal', 20], after: ['The teacher points at the door. He is holding it open.', '老师指指门口。他在那儿给大家扶着门。']}]},
    empty4: {layer: 3, kind: 'empty', n: ['A TIDY ROOM', '收拾好的房间'], art: 'ev_night', t: [['The slippers are perfectly straight.', '两只拖鞋摆得整整齐齐。'], ['One patch of the wall is paler than the rest.', '墙上有一块比别处白。']], say: ['Something used to hang here. I would like to see it.', '这儿以前挂着画吧。我想看看。'], boy: ['Who took it down? Put it back.', '谁给摘的？挂回去。'], a: [{n: ['Go on', '走吧'], act: ['none']}]}
  });
  S.ASKED = ASKED;
  Object.defineProperty(S, 'DAYS', {get: () => three() ? ASKED : below.days.get(), configurable: true});
  Object.defineProperty(S.EVENTS, 'lost', {get: () => three() ? LOST : below.lost.get(), enumerable: true, configurable: true});
  S.scene = (k, who) => three() && ((who === 'boy' && BOY[k]) || SCENES[k]) || below.scene(k, who);
  S.call = r => three() ? ASKED[r].n : below.call(r);
  /* what lies on the table when a layer is done: the id of the ending, what it says, its picture and the card that comes with it */
  S.TABLE = {
    1: {who: ['THE BAKER', '面包师'], a: [['give', ['GIVE IT BACK', '还给他'], ['He will remember her.', '他会想起她。'], 'photo'], ['keep', ['KEEP IT', '自己留着'], ['He stays happy. The card is yours.', '他继续开心。牌归你。'], 'door', 'door'], ['shoes', ['THE RED SHOE', '那只小红鞋'], ['Put it by the door.', '放在门口。'], 'shoes', null, 'shoe']]},
    2: {who: ['THE GENERAL', '老将军'], a: [['give', ['GIVE IT BACK', '还给他'], ['He will know every name.', '每个名字他都会想起来。'], 'roll'], ['keep', ['KEEP IT', '自己留着'], ['He goes on being a hero. The card is yours.', '他接着当英雄。牌归你。'], 'names', 'names'], ['horn', ['THE MOUTHPIECE', '那个号嘴'], ['Put it on the last page.', '放在最后一页上。'], 'horn', null, 'horn']]},
    3: {who: ['THE GOOD KID', '乖小孩'], a: [['give', ['GIVE IT BACK', '还给他'], ['He will need it at breakfast.', '明天早饭他就用得上。'], 'word'], ['keep', ['KEEP IT', '自己留着'], ['He stays good. The card is yours.', '他接着乖。牌归你。'], 'not', 'not'], ['crayon', ['THE RED CRAYON', '那支红蜡笔'], ['Put it in his hand.', '塞到他手里。'], 'crayon', null, 'crayon']]}
  };
  S.KEPT = {keep: 'door', keep2: 'names', keep3: 'not'};
  if (node) module.exports = S;
})(this);

;
'use strict';
/* The very top. Whoever climbed last time is sitting there: the other one of the two, because it was always the same person and you only picked a look.
   They fight you with your own deck, and then there is one thing left to choose. Loaded after story3.js. */
(function (root) {
  const node = typeof module !== 'undefined', S = node ? require('./story3.js') : root.STORY, L = (who, en, zh) => ({who, t: [en, zh]});
  const below = {scene: S.scene, call: S.call, days: Object.getOwnPropertyDescriptor(S, 'DAYS')}, top = () => S.at === 4;
  const HERE = {at: '', n: ['THE VERY TOP', '塔顶'], t: ['Two cups on the table. One of them is still full.', '桌上两只杯子，有一只还满着。']};
  const back = L('old', 'You finish, and then you go. I was the only one who remembered, and it was horrible.', '你打完就走了。光我一个人记着，太难受了。');
  /* she climbs: he is the one in the chair */
  const GIRL = {
    enter: [L('me', 'Two cups. Again.', '两只杯子，又是两只。'), L('old', 'Sit down. It is still hot.', '坐吧，还热着呢。'), L('me', 'Who are you?', '你是谁？'), L('old', 'You. The one from last time.', '你啊。上一次的你。'), L('me', 'We do not look alike.', '长得也不像啊。'), L('old', 'Last time I was the one who got picked.', '上次选的是我嘛。'), L('me', 'Picked? By who?', '选？谁选的？')],
    enter2: [L('me', 'Two cups. Again.', '两只杯子，又是两只。'), L('mate', '...The one sitting there is me.', '……坐着那个是我。'), L('old', 'It was the two of you last time, too.', '上一次来的也是你们俩。'), L('me', 'And then?', '后来呢？'), L('old', 'We went home. For breakfast.', '后来我们就回家吃早饭了。')],
    look: [L('me', '...He is not looking at me.', '……他没在看我。'), L('', 'He is looking at you.', '他在看你。'), L('old', 'Hello. You came back.', '嗨，你又来啦。'), L('old', 'All this way she has been talking to you. She thinks she talks to herself.', '她一路上都在跟你说话，还以为是自言自语。'), L('old', 'Every time we get this far, we hand you over to the tower. Then we go home and have a lovely breakfast.', '每回走到这儿，我们就把你交给塔，再高高兴兴回家吃早饭。'), L('me', 'I would never.', '我才不会。'), L('old', 'That is what I said.', '我当时也这么说。')],
    bossIn: [L('old', 'I sewed myself a deck while I waited. It is yours, card for card.', '等你的时候我缝了一副牌，跟你的一张不差。'), L('me', 'Then I know every one of them.', '那我可都认得。')],
    bossTurn: [L('old', 'You taught me this one. Remember?', '这招还是你教我的，记得不？')],
    after: [L('old', 'All right, all right. Enough.', '行了行了，不打了。'), back, L('me', 'So you forgot.', '所以你就忘了。'), L('old', 'So we forgot. Every single time.', '是咱俩都忘了。每次都忘。'), L('me', 'So it was you. All the way up, it was you.', '原来是你啊。一路上都是你。')],
    choose: [L('me', 'Lend me your hand. You pick this time.', '手借我一下。这次你来选。')],
    remember: [L('baker', 'Morning! Just the one today?', '早啊！今天一位？'), L('me', 'Two.', '两位。'), L('baker', 'And where is the other one?', '那位呢？'), L('me', 'They will come. Or they will not. I am pouring it anyway.', '会来的。不来也行，我先倒上。'), L('me', 'Careful, it is hot.', '小心烫啊。')],
    forget: [L('baker', 'Morning! Try this one. It came out sweet today.', '早啊！尝尝这个，今天的特别甜。'), L('me', 'Mm! So sweet!', '嗯！真甜！'), L('other', 'Where is the one who came with you?', '跟你一起来的那位呢？'), L('me', 'Who?', '你说谁？'), L('', 'The tea on the wall goes cold by itself.', '墙头那杯茶，自己凉了。')],
    cups: [L('old', 'I always put out three. I never knew why.', '我每次都摆三只，也不知道为什么。'), L('me', 'One for you. One for me.', '你一只，我一只。'), L('me', 'And this one is yours.', '这只是你的。'), L('', 'Nobody is in a hurry to go down.', '谁也不急着下去。'), L('old', 'Your turn. Tell us something.', '该你了，你也说点什么吧。')],
    dead: [L('me', 'So close.', '就差一点。')]
  };
  /* he climbs: she is the one in the chair */
  const BOY = {
    enter: [L('me', 'Two cups again. Can nobody here count?', '又两只杯子，这儿的人不识数啊？'), GIRL.enter[1], L('me', 'And you are?', '你哪位？'), GIRL.enter[3], L('me', 'You look nothing like me.', '你跟我哪儿像了。'), GIRL.enter[5], L('me', 'Picked? Who does the picking?', '还能选？谁选的？')],
    look: [L('me', '...She is not looking at me.', '……她没在看我。'), L('', 'She is looking at you.', '她在看你。'), GIRL.look[2], L('old', 'All this way he has been talking to you. He thinks he talks to himself.', '他一路上都在跟你说话，还以为是自言自语。'), GIRL.look[4], L('me', 'Not me.', '我可不会。'), GIRL.look[6]],
    bossIn: [GIRL.bossIn[0], L('me', 'Good. Saves me explaining.', '行，省得我给你讲。')],
    after: [GIRL.after[0], back, GIRL.after[2], GIRL.after[3], L('me', 'So that was you, behind me the whole time.', '闹了半天，跟在我后头的是你。')],
    choose: [L('me', 'Give me your hand. You pick, I am no good at this.', '手给我。你来选，这个我不会选。')],
    remember: [GIRL.remember[0], GIRL.remember[1], GIRL.remember[2], L('me', 'On the way. Always late.', '路上呢，老迟到。'), L('me', 'Hot. Do not gulp it.', '烫，别急着喝。')],
    forget: [GIRL.forget[0], L('me', 'Not bad. Sweet.', '还行，挺甜。'), GIRL.forget[2], GIRL.forget[3], GIRL.forget[4]],
    cups: [GIRL.cups[0], L('me', 'Yours. Mine.', '你的，我的。'), L('me', 'And that one was yours all along.', '那只一直是你的。'), GIRL.cups[3], GIRL.cups[4]],
    dead: [L('me', 'Again. I was this close.', '再来。就差这么点。')]
  };
  Object.assign(S.ENDINGS, {
    remember: {n: ['TABLE FOR TWO', '两位'], hint: ['Climb all three floors, and stay.', '爬到塔顶，留下来。']},
    forget: {n: ['SWEET TODAY', '今天的特别甜'], hint: ['Climb all three floors, and go home.', '爬到塔顶，然后回家。']},
    cups: {n: ['THE THIRD CUP', '第三只杯子'], hint: ['Three lost things, all put back in one climb.', '一趟里，把三样失物都还回去。']}
  });
  S.TABLE[4] = {who: ['YOU', '你'], q: ['REMEMBER?', '还记得吗'], a: [['remember', ['REMEMBER YOU', '记得你'], ['It will hurt. Let it.', '会难受。难受就难受吧。'], 'stay'], ['forget', ['FORGET YOU', '忘了你'], ['Home by breakfast.', '还赶得上回家吃早饭。'], 'go'], ['cups', ['THE THIRD CUP', '第三只杯子'], ['Pull up a chair.', '再搬把椅子来。'], 'cups', null, 'trio']]};
  S.QUEST = ['shoes', 'horn', 'crayon'];
  const DAYS = Array.from({length: 12}, () => HERE);
  Object.defineProperty(S, 'DAYS', {get: () => top() ? DAYS : below.days.get(), configurable: true});
  S.scene = (k, who) => top() && ((who === 'boy' && BOY[k]) || GIRL[k]) || below.scene(k, who);
  S.call = r => top() ? HERE.n : below.call(r);
  if (node) module.exports = S;
})(this);

;
'use strict';
/* rooms that only open when there are two of them (or more). Everybody is in the room at once and the choice counts for all.
   a(L) gives the choices for the people who are there; do(r, i, k) says what happens to person i when choice k was taken (acts as in stage.js) */
(function (root) {
  const she = h => h === 'boy' ? ['He', '他'] : ['She', '她'], her = h => h === 'boy' ? ['him', '他'] : ['her', '她'];
  /* one choice for each of them, named after who it is */
  const each = (L, f) => L.map((h, i) => f(she(h), her(h), i));
  const DUO = {
    seesaw: {n: ['THE SEESAW', '跷跷板'], art: 'ev_seesaw', t: [['One of you is up in the air. Whoever gets off first drops the other.', '一个在天上，一个在地上。谁先下来，另一个就得摔。'], ['Nobody has said anything for a while.', '两个人半天没说话。']],
      a: L => [...each(L, ([S, Z], _, i) => ({n: [`${S} takes the fall`, `${Z}来摔`], d: ['Loses 9 HP. Everyone else heals 20.', '掉 9 点血，其他人回 20 点'], do: j => j === i ? ['hurt', 9, ['none']] : ['heal', 20]})), {n: ['On three, together', '数三下一起下'], d: ['Everyone heals 7.', '每人回 7 点血'], do: () => ['heal', 7]}],
      after: ['You were both holding your breath.', '原来两个人都憋着气呢。']},
    blanket: {n: ['ONE BLANKET', '一条被子'], art: 'ev_blanket', t: [['Two beds, one blanket. It is not a big one.', '两张床，一条被子，还不大。']],
      a: L => [{n: ['Push the beds together', '把床并起来'], d: ['Everyone heals 13.', '每人回 13 点血'], do: () => ['heal', 13]}, ...each(L, ([S, Z], [O], i) => ({n: [`Give it to ${O}`, `给${Z}盖`], d: [`${S} gets 9 more max HP. Everyone else loses 4 HP.`, `${Z}血上限加 9，其他人掉 4 点血`], do: j => j === i ? ['max', 9] : ['hurt', 4, ['none']]}))],
      after: ['In the morning it is on the floor and nobody will admit to anything.', '早上被子在地上，谁都不承认是自己踢的。']},
    legs: {n: ['THREE LEGS', '两人三脚'], art: 'ev_legs', t: [['A ribbon around two ankles. Somebody fires a paper gun.', '一根带子绑住两只脚。有人放了一枪纸花。']],
      a: () => [{n: ['Run', '跑'], d: ['Everyone loses 8 HP and takes a random item.', '每人掉 8 点血，随机得一件东西'], do: () => ['itemHurt', 8]}, {n: ['Walk, and wave', '慢慢走，边走边挥手'], d: ['Everyone gains 40 buttons.', '每人得 40 颗纽扣'], do: () => ['gold', 40]}],
      after: ['You come in last. They have kept the ribbon up for you.', '你们是最后一名。终点的带子一直给你们留着。']},
    saw: {n: ['A SAW WITH TWO HANDLES', '两头的锯子'], art: 'ev_saw', t: [['A log across the corridor. The saw is no good for one person.', '一根大木头横在路上。这锯子一个人使不了。']],
      a: () => [{n: ['Take a handle each', '一人一头'], d: ['Everyone removes a card.', '每人丢掉一张牌'], do: () => ['remove']}, {n: ['Boost each other over', '你托我，我拉你'], d: ['Everyone mends half a card and loses 5 HP.', '每人缝补半张牌，掉 5 点血'], do: () => ['hurt', 5, ['mend']]}],
      after: ['Halfway through you find the right speed for both of you.', '锯到一半，两个人总算使上一样的劲了。']},
    booth: {n: ['PHOTO BOOTH', '照相亭'], art: 'ev_booth', t: [['The bench is made for one and a half.', '里头的凳子只够坐一个半人。'], ['Four flashes. In the third one you are both looking the wrong way.', '闪了四下。第三张里，两个人都没看镜头。']],
      a: () => [{n: ['Give a copy away', '印一张送人'], d: ['Pick one of your cards. The next one gets a copy.', '挑自己的一张牌，给旁边的人印一张'], do: () => ['copy']}, {n: ['Keep the strip', '把照片留着'], d: ['Everyone gets a card that needs two.', '每人得一张两个人用的牌'], do: () => ['duocard']}],
      after: ['It smells of vinegar in there. You go in again.', '里面一股醋味。你们又进去拍了一回。']},
    doors2: {n: ['BIG DOOR, SMALL DOOR', '大门和小门'], art: 'ev_doors2', t: [['One key for two doors.', '两扇门，一把钥匙。']],
      a: () => [{n: ['The small one', '小门'], d: ['Everyone loses 6 max HP and gains a rare card.', '每人血上限少 6，得一张稀有牌'], do: () => ['small']}, {n: ['The big one', '大门'], d: ['Everyone heals 22 and takes an Empty Chair.', '每人回 22 点血，拿一张空椅子'], do: () => ['bell', 22]}],
      after: ['You hold it open for each other so long that neither goes first.', '两个人都扶着门让对方先走，让了半天。']}
  };
  if (typeof module !== 'undefined') module.exports = DUO; else root.DUOROOM = DUO;
})(this);

;
window.LETTERS = {"en": {"w": 1487.0, "h": 176.3, "d": "M71.0 88.0L37.3 88.3L36.7 89.0L37.0 161.3L35.7 165.7L34.3 167.7L31.0 170.0L28.0 170.7L27.3 171.3L27.7 172.3L28.7 172.7L29.0 172.3L30.7 172.3L31.0 172.7L38.3 172.7L38.7 172.3L79.7 172.7L80.7 172.0L80.3 170.7L79.3 170.7L76.0 169.3L73.7 167.0L71.7 162.0L71.7 88.7ZM119.3 87.3L118.7 88.3L119.0 89.0L119.0 97.0L118.7 97.3L118.7 106.3L119.0 106.7L119.0 161.3L118.0 165.7L116.7 168.0L114.7 169.7L111.3 170.7L110.7 171.7L111.0 172.3L112.0 172.7L112.3 172.3L114.0 172.7L116.7 172.7L117.0 172.3L128.3 172.3L128.7 172.7L156.7 172.3L158.3 172.7L159.7 172.3L161.0 172.7L162.0 172.0L162.0 171.0L158.3 169.7L156.0 167.7L154.7 165.3L154.0 162.3L154.0 88.3L153.7 87.7L143.0 87.7L142.7 87.3ZM1300.0 88.0L1299.7 88.7L1299.7 90.3L1300.0 90.7L1300.0 140.3L1299.7 140.7L1300.0 161.3L1298.0 167.3L1295.7 169.7L1293.3 170.7L1292.3 170.7L1292.0 171.0L1292.3 172.3L1295.3 172.3L1295.7 172.7L1296.7 172.3L1299.3 172.3L1299.7 172.7L1301.3 172.3L1304.3 172.3L1304.7 172.7L1318.3 172.7L1318.7 172.3L1335.0 172.3L1335.3 172.7L1338.0 172.7L1338.3 172.3L1354.3 172.3L1354.7 172.7L1385.7 172.3L1387.0 172.7L1388.0 172.3L1388.3 171.7L1388.3 157.7L1388.7 157.3L1388.7 121.3L1388.3 121.0L1387.3 121.0L1386.7 122.0L1382.0 134.7L1375.7 148.0L1372.0 153.7L1365.3 161.3L1362.0 163.7L1358.0 165.7L1357.0 165.7L1355.0 166.7L1353.3 166.7L1352.3 167.3L1350.7 167.7L1336.0 167.7L1335.0 167.0L1334.7 165.3L1334.7 91.0L1335.0 90.7L1335.0 87.7L1334.3 86.7L1321.3 86.7L1321.0 87.0L1314.3 87.0L1314.0 87.3L1303.3 87.3ZM220.0 86.7L209.0 87.3L207.0 88.3L191.3 88.0L188.3 88.7L188.3 162.3L187.7 164.0L187.7 165.3L186.3 167.7L184.3 169.7L181.3 170.7L180.7 171.7L181.0 172.3L186.7 172.3L187.0 172.7L189.3 172.7L189.7 172.3L203.0 172.3L203.3 172.7L207.7 172.7L208.0 172.3L227.0 172.3L227.3 172.0L227.0 170.7L224.3 169.7L222.0 167.0L221.3 165.7L220.3 161.0L220.3 157.0L220.7 156.7L220.7 143.3L220.3 143.0L220.7 87.3ZM1403.3 86.7L1402.7 87.3L1402.7 162.3L1401.7 165.7L1400.7 167.3L1398.7 169.3L1396.7 170.3L1394.3 170.7L1394.0 172.0L1394.3 172.3L1401.3 172.3L1401.7 172.7L1411.7 172.7L1412.0 172.3L1433.0 172.3L1433.3 172.7L1444.3 172.3L1445.3 172.7L1446.3 172.0L1446.3 171.0L1444.7 170.7L1442.0 169.3L1439.7 167.0L1438.7 165.0L1438.0 162.0L1438.0 87.0L1437.0 86.3L1435.7 86.7L1412.3 86.7L1412.0 86.3L1411.0 86.7L1410.7 86.3ZM764.3 86.0L764.3 90.0L764.0 90.3L764.0 148.3L764.3 148.7L764.3 161.0L763.3 165.0L761.7 168.0L760.0 169.7L756.7 170.7L756.0 171.3L756.3 172.3L764.0 172.3L764.3 172.7L770.0 172.7L770.3 172.3L771.0 172.7L772.7 172.7L773.0 172.3L827.3 172.3L827.7 172.7L834.0 172.7L834.3 172.3L852.7 172.3L853.0 172.0L853.0 157.3L853.3 157.0L853.3 123.0L853.0 122.7L852.3 122.7L851.7 123.7L850.7 127.7L848.7 132.3L848.7 133.3L847.7 135.0L845.7 140.7L841.7 148.7L836.7 156.3L831.3 161.7L826.0 164.7L819.0 167.0L817.0 167.0L815.0 167.7L802.7 167.7L802.3 167.3L800.0 167.3L799.3 166.3L799.3 90.7L799.7 90.3L799.7 88.0L798.7 87.0L784.0 86.7L783.7 86.3L779.3 86.3L779.0 86.0L775.7 86.0L775.3 85.7L764.7 85.7ZM238.7 86.7L238.7 102.7L238.3 103.0L238.3 110.7L238.7 111.0L238.7 161.0L237.7 165.0L236.7 167.0L234.3 169.3L230.7 170.7L230.3 171.7L230.7 172.3L231.3 172.7L239.7 172.7L240.0 172.3L261.3 172.3L261.7 172.7L266.0 172.7L266.3 172.3L294.7 172.3L295.0 172.7L314.7 172.3L315.0 172.7L321.3 172.7L322.3 172.3L322.7 171.7L323.0 127.3L322.3 126.7L321.7 127.0L320.7 131.3L320.0 132.3L319.7 134.3L319.0 135.3L316.7 142.3L311.7 152.3L306.7 159.0L303.3 162.0L299.3 164.7L294.7 166.7L292.7 166.7L290.7 167.3L274.7 167.3L273.7 166.0L273.7 87.0L274.0 86.3L273.3 85.7L261.3 85.7L261.0 86.0L249.3 86.0L249.0 86.3L239.3 86.3ZM286.3 85.7L286.3 86.0L292.0 89.0L295.3 92.3L298.7 98.0L298.7 99.0L300.3 103.0L301.0 106.7L301.7 107.3L303.0 107.3L303.7 106.3L303.7 97.0L303.3 96.7L303.3 87.3L303.7 86.0L303.0 84.7L296.3 84.7L296.0 85.0L287.0 85.3ZM641.0 84.0L640.7 84.3L640.7 162.3L639.7 166.3L638.7 168.0L637.3 169.3L633.7 170.7L633.0 171.7L633.7 172.3L681.7 172.7L682.3 172.0L682.3 171.3L678.7 169.3L676.7 167.3L675.7 165.3L675.0 162.3L675.0 85.7L675.3 85.3L675.0 84.7L674.0 84.3ZM525.3 84.7L524.7 84.0L512.7 84.0L512.3 84.3L488.3 84.3L487.7 85.0L487.7 101.7L487.3 102.0L486.7 112.0L485.7 116.3L485.7 118.3L482.7 131.3L477.7 144.7L475.3 149.3L471.7 155.0L468.3 159.3L465.0 162.7L458.3 167.3L455.7 168.7L450.7 170.0L446.3 170.0L441.0 169.0L437.3 167.7L432.3 164.7L428.7 161.7L424.7 157.3L421.3 153.0L417.3 146.3L412.7 135.7L408.7 122.0L408.3 118.3L407.7 117.0L407.3 113.7L406.3 110.3L406.0 105.3L405.3 102.7L405.3 100.0L404.7 96.7L404.7 92.0L404.3 91.7L404.3 85.0L404.0 84.7L366.3 85.0L365.7 85.7L365.7 98.3L366.3 100.7L366.7 106.0L367.3 107.3L367.7 111.3L368.3 113.0L369.0 117.3L371.0 123.7L371.7 124.7L371.7 125.7L377.0 137.3L381.7 145.0L387.0 151.7L393.7 158.3L398.7 162.3L404.7 166.3L410.3 169.3L417.7 172.3L418.7 172.3L421.0 173.3L422.3 173.3L424.7 174.3L427.7 174.7L429.0 175.3L437.0 176.0L437.3 176.3L447.0 176.3L447.3 176.0L456.7 175.3L458.3 174.7L462.0 174.3L463.0 173.7L465.7 173.3L466.7 172.7L468.7 172.3L476.7 169.3L483.0 166.0L490.7 160.7L501.3 151.0L507.7 143.0L513.0 134.7L515.3 130.0L515.3 129.3L516.3 128.0L516.7 126.3L520.3 117.3L520.3 116.3L521.3 114.3L521.3 113.0L522.3 110.7L522.3 109.0L523.3 106.0L523.3 104.0L524.3 100.3L525.0 92.0L525.3 91.7ZM559.3 83.7L558.7 84.3L558.7 161.3L557.7 165.0L556.3 167.3L553.7 169.7L549.7 170.7L549.3 172.0L549.7 172.3L554.7 172.3L555.0 172.7L558.3 172.7L558.7 172.3L570.3 172.3L570.7 172.7L602.0 172.3L602.3 172.0L602.0 170.7L601.0 170.7L598.0 169.3L595.7 167.0L594.7 165.3L594.0 162.3L594.0 84.0L593.3 83.3ZM1394.3 3.0L1394.0 4.7L1394.7 5.3L1396.0 5.3L1398.3 6.3L1401.0 9.0L1402.7 12.7L1402.7 14.3L1403.3 16.3L1403.0 18.0L1403.3 85.0L1404.3 85.7L1405.0 85.3L1406.3 85.7L1414.0 85.7L1414.3 85.3L1436.7 85.3L1439.7 84.7L1446.3 84.7L1446.7 85.0L1450.3 85.3L1454.7 86.7L1459.0 89.3L1462.7 93.0L1465.7 98.3L1465.7 99.3L1467.7 104.7L1468.0 107.0L1468.3 107.3L1470.0 107.3L1470.3 107.0L1470.3 59.3L1469.7 58.7L1468.7 58.7L1467.7 59.3L1467.3 61.3L1463.7 69.3L1461.7 72.3L1458.3 75.3L1454.0 77.7L1453.0 77.7L1451.0 78.7L1438.7 78.7L1438.0 78.0L1438.0 12.0L1438.3 11.7L1438.3 9.0L1439.0 8.3L1457.7 8.3L1459.3 8.7L1460.3 9.3L1462.0 9.3L1464.0 10.0L1469.7 13.3L1473.3 17.0L1477.3 22.7L1481.7 33.0L1482.7 37.0L1484.3 41.0L1485.3 46.0L1486.0 47.0L1486.7 47.0L1487.0 46.7L1487.0 3.3L1486.3 2.7L1395.0 2.7ZM1291.3 3.0L1290.7 3.7L1291.0 5.0L1293.7 5.7L1296.3 7.3L1298.0 9.3L1299.7 13.7L1299.7 21.3L1300.0 21.7L1300.0 27.3L1299.7 27.7L1299.7 50.7L1300.0 51.0L1299.7 77.3L1300.0 77.7L1300.0 83.3L1299.7 84.3L1300.3 85.3L1334.3 85.3L1335.0 85.0L1335.3 84.3L1335.3 14.3L1336.3 11.0L1337.7 8.7L1339.7 6.7L1341.7 5.7L1344.7 5.0L1345.0 3.3L1344.0 2.7L1293.0 2.7ZM1033.0 3.0L1032.7 3.7L1033.0 5.0L1035.3 5.3L1037.3 6.3L1040.0 9.0L1041.3 11.3L1042.3 14.7L1042.3 75.0L1042.7 75.3L1042.7 79.7L1043.0 80.0L1047.7 80.0L1048.0 79.7L1051.3 79.3L1053.0 78.3L1069.0 78.7L1069.3 79.0L1074.0 79.0L1075.0 79.3L1078.7 82.0L1077.7 83.7L1042.7 83.7L1042.3 84.0L1042.3 161.3L1041.7 162.3L1040.7 166.7L1038.3 169.3L1036.3 170.3L1033.7 170.7L1033.0 171.3L1033.0 172.0L1033.3 172.3L1054.0 172.3L1054.3 172.7L1067.3 172.7L1067.7 172.3L1084.0 172.7L1084.7 172.3L1085.0 171.3L1084.0 170.3L1081.7 169.7L1079.3 167.7L1078.3 166.0L1077.3 162.7L1077.3 85.3L1078.3 83.7L1092.3 84.3L1092.7 84.0L1113.7 83.3L1114.0 83.7L1113.0 84.7L1113.3 86.3L1113.3 103.3L1113.0 103.7L1113.0 123.3L1113.3 123.7L1113.0 153.7L1113.3 154.0L1113.3 161.3L1112.7 164.7L1111.7 167.0L1109.0 169.7L1106.3 170.3L1105.0 171.7L1106.0 172.7L1156.0 172.3L1156.3 171.3L1155.7 170.7L1152.3 169.7L1149.7 167.0L1148.3 163.0L1148.3 84.3L1148.0 84.0L1148.3 82.3L1148.3 15.0L1149.0 13.7L1149.3 11.0L1150.3 9.0L1153.0 6.3L1155.3 5.3L1157.3 5.0L1157.7 3.3L1157.0 2.7L1106.0 2.7L1105.0 3.3L1105.3 5.0L1107.7 5.3L1109.7 6.3L1111.3 8.0L1112.3 9.7L1112.7 12.3L1113.3 14.0L1113.3 77.3L1112.7 78.0L1077.7 78.0L1077.0 77.0L1077.3 13.7L1078.3 9.3L1081.0 6.3L1083.0 5.3L1084.3 5.3L1085.0 4.7L1085.0 3.3L1084.0 2.7L1034.0 2.7ZM858.7 3.3L859.0 5.3L861.0 5.7L863.0 6.7L865.7 10.0L866.7 13.0L866.7 84.0L867.3 84.7L901.3 84.3L902.0 83.7L902.0 9.0L902.7 8.0L903.3 7.7L910.0 7.7L912.3 8.3L914.7 8.3L915.7 9.0L917.3 9.3L920.7 11.3L924.3 15.0L926.7 19.0L929.7 27.3L930.7 32.7L930.7 36.7L931.3 40.0L931.3 49.0L930.7 51.7L930.7 55.3L929.7 59.3L929.7 61.3L926.7 70.3L924.3 74.3L921.3 78.0L916.3 83.0L914.3 84.3L909.7 86.7L903.7 87.3L903.3 87.7L891.3 87.7L891.0 88.0L887.7 88.0L887.3 88.3L876.7 88.3L873.3 87.7L867.7 87.7L867.0 88.0L867.0 118.7L866.7 119.0L866.7 126.7L867.0 127.0L867.0 141.3L866.7 141.7L867.0 157.7L866.7 158.0L867.0 161.0L865.7 166.0L864.7 167.7L862.7 169.7L861.3 170.3L859.0 170.7L858.7 172.0L859.0 172.3L863.3 172.3L863.7 172.7L872.0 172.7L872.3 172.3L875.7 172.3L876.0 172.7L888.3 172.7L888.7 172.3L904.7 172.3L905.0 172.7L908.0 172.7L908.7 172.3L909.3 172.7L910.7 172.0L910.3 170.7L907.3 170.0L904.0 167.7L902.7 165.3L902.0 162.7L902.0 93.3L901.7 92.7L902.7 91.3L905.0 91.3L905.3 91.7L907.3 91.7L908.7 93.0L911.3 99.3L911.7 101.0L913.7 105.7L914.7 107.0L918.7 116.3L919.7 119.7L924.7 130.3L925.0 132.0L930.7 145.0L931.0 146.7L932.7 150.0L934.7 155.7L939.0 163.3L943.3 167.7L949.3 171.0L951.3 171.3L953.3 172.3L983.0 172.3L983.3 172.7L986.3 172.7L987.0 172.3L987.3 171.7L987.0 170.7L983.0 169.7L979.3 167.7L973.0 161.3L967.3 152.3L966.3 149.7L957.7 134.7L957.3 133.3L954.3 128.3L954.3 127.7L951.3 122.7L951.3 122.0L948.3 117.0L948.3 116.3L945.3 111.7L944.3 109.0L939.3 101.3L936.3 98.7L931.3 96.0L922.7 93.7L916.3 92.7L915.0 92.0L915.7 91.3L920.0 91.0L922.0 90.3L924.3 90.3L929.7 89.3L932.3 88.3L933.7 88.3L934.7 87.7L936.7 87.3L938.3 86.3L941.7 85.3L943.0 84.3L946.3 83.0L951.7 79.7L955.3 76.7L961.0 70.3L964.3 64.3L965.3 62.0L965.7 60.0L966.3 59.0L968.0 50.3L968.3 41.7L967.7 38.7L967.7 36.0L966.0 29.3L964.0 24.7L960.7 19.3L954.3 12.7L951.0 10.3L941.3 5.7L934.0 3.7L932.0 3.7L927.7 2.7L859.7 2.7ZM756.3 2.7L755.7 3.3L755.7 5.0L756.7 5.7L759.3 6.3L761.3 8.0L763.3 11.3L764.3 16.0L764.0 16.3L764.0 22.3L764.3 22.7L764.3 83.3L767.7 84.0L779.7 84.0L780.0 84.3L807.7 84.3L809.3 85.0L815.3 85.7L816.7 86.3L821.0 90.0L823.7 93.0L826.3 97.7L828.3 103.3L828.7 106.0L829.3 107.0L830.7 107.0L831.3 104.0L831.3 87.7L831.0 87.3L831.0 85.3L831.3 85.0L831.3 75.7L831.0 75.3L831.0 73.3L831.3 73.0L831.3 61.7L831.0 61.3L831.0 58.7L829.3 58.3L828.3 59.0L827.7 62.0L824.0 69.3L822.3 71.7L817.7 75.7L811.0 78.3L800.0 78.7L799.3 78.0L799.3 66.3L799.0 66.0L799.0 63.7L799.3 63.3L799.3 48.3L799.0 48.0L799.0 43.0L799.3 42.7L799.3 28.0L799.0 27.7L799.3 9.0L800.0 8.3L818.7 8.3L825.3 10.3L830.3 13.3L834.3 17.7L836.7 21.0L839.7 27.3L840.0 29.0L842.3 34.3L842.7 36.3L843.7 38.0L845.7 44.3L846.0 46.7L847.3 47.0L847.3 36.7L847.7 36.3L847.3 3.0L846.7 2.7ZM632.7 3.3L632.7 5.0L633.0 5.3L637.0 6.3L639.7 9.0L641.3 14.3L641.3 77.3L642.0 78.3L645.3 78.3L645.7 78.0L648.0 78.0L650.3 77.0L667.3 77.3L668.7 78.0L668.0 78.7L666.3 79.3L669.3 80.7L674.0 81.3L677.0 82.3L682.3 82.7L682.7 83.0L688.0 83.0L688.3 83.3L697.3 83.3L697.7 83.7L706.0 83.7L706.3 84.0L708.7 83.7L709.7 85.0L709.7 162.0L708.7 166.0L707.7 167.7L705.3 169.7L702.0 170.7L701.3 171.7L701.7 172.3L704.7 172.3L705.0 172.7L712.3 172.7L712.7 172.3L713.7 172.7L752.0 172.3L752.3 172.0L752.0 170.7L751.0 170.7L748.0 169.3L746.3 167.7L745.3 166.0L744.3 162.7L744.3 83.3L743.7 82.7L710.7 83.0L710.3 82.3L710.7 82.0L713.7 82.0L714.0 81.7L733.3 81.7L733.7 82.0L743.3 82.0L744.0 81.7L744.3 81.0L744.3 14.3L745.3 12.0L745.3 11.0L746.7 8.7L748.7 6.7L752.7 5.0L752.7 3.3L752.0 2.7L702.3 2.7L701.7 3.0L701.3 4.7L702.0 5.3L703.3 5.3L705.7 6.3L707.7 8.3L708.7 10.0L709.7 13.7L709.7 77.7L709.0 78.3L707.0 78.3L706.7 78.0L678.0 78.0L677.7 78.3L673.7 78.3L673.0 77.7L673.3 76.0L673.3 15.0L674.3 12.7L674.3 10.7L675.3 8.3L677.3 6.3L679.3 5.3L681.3 5.0L681.7 4.3L681.3 3.0L680.7 2.7L633.7 2.7ZM524.0 3.3L524.0 32.0L523.7 32.3L523.7 37.3L524.0 37.7L524.0 46.3L524.3 46.7L525.0 46.7L525.7 45.7L526.3 40.7L527.3 38.3L527.7 35.7L528.3 34.7L528.3 33.3L529.3 31.3L530.3 27.3L533.7 20.0L537.3 14.7L541.3 11.3L546.0 9.3L551.3 8.7L551.7 8.3L557.7 8.3L558.7 9.7L558.7 82.0L559.3 82.7L561.0 82.7L561.3 82.3L562.3 82.7L564.0 82.7L564.3 82.3L567.0 82.3L567.3 82.7L592.0 82.3L593.0 82.7L594.0 81.3L594.0 14.7L594.3 14.3L594.3 9.3L595.3 8.3L605.3 8.3L610.0 9.7L614.7 12.0L619.3 16.7L621.3 20.0L624.7 27.3L626.0 34.3L626.7 35.7L627.0 38.3L628.3 42.7L628.7 45.7L629.7 46.0L630.0 45.3L630.0 23.3L630.3 23.0L630.3 21.3L630.0 21.0L630.0 7.0L630.3 6.7L630.3 3.7L629.3 2.7L527.3 2.7ZM231.0 2.7L230.0 4.3L230.3 5.3L234.0 6.7L236.3 9.0L237.3 10.7L238.7 15.7L238.7 83.3L239.0 83.7L290.7 83.7L291.0 83.3L303.0 83.3L303.3 83.0L303.3 66.3L303.7 66.0L303.7 63.0L303.3 62.7L303.3 58.7L302.7 58.3L301.0 58.7L299.7 64.3L296.7 70.0L293.3 73.7L290.7 75.7L286.7 77.7L283.3 78.3L275.0 78.7L273.7 77.3L273.7 17.7L274.0 17.3L274.3 9.0L275.0 8.3L293.0 8.3L298.7 9.7L305.0 13.0L309.7 18.0L312.7 23.3L316.7 33.0L316.7 34.0L318.7 39.7L319.0 42.3L319.7 43.7L319.7 45.7L320.7 46.0L321.0 45.7L321.0 42.3L321.3 42.0L321.3 34.0L321.0 33.7L321.3 3.7L321.0 3.0L320.3 2.7ZM111.3 3.0L111.0 3.7L111.3 5.3L113.7 5.7L115.0 6.3L117.7 9.3L118.3 10.7L118.7 14.7L119.0 15.0L119.0 84.3L119.3 84.7L134.7 84.3L135.0 84.0L145.7 84.0L146.0 83.7L157.7 83.7L158.0 83.3L186.0 83.0L186.3 82.7L190.3 82.7L190.7 82.3L195.7 82.3L196.0 82.0L204.7 81.3L207.7 80.7L211.7 80.7L212.0 81.0L218.3 81.3L218.7 81.7L220.0 81.3L220.3 80.7L220.3 77.0L220.0 76.7L220.0 72.0L220.3 71.7L220.3 15.0L221.0 13.3L221.3 10.3L222.3 8.3L224.3 6.3L227.3 5.0L227.7 4.3L227.3 3.0L226.7 2.7L183.3 2.7L182.7 3.0L182.3 3.7L182.7 5.0L184.7 5.3L186.7 6.3L188.3 8.3L189.3 10.7L189.7 14.3L190.0 14.7L190.0 75.7L190.3 77.3L189.3 78.3L169.3 78.3L169.0 78.7L155.0 78.7L154.0 77.7L154.0 14.3L154.7 11.0L156.3 8.0L158.3 6.3L162.0 5.0L162.0 3.3L161.0 2.7L112.3 2.7ZM0.0 3.3L0.0 46.7L0.7 47.0L1.7 47.0L2.3 46.0L2.3 44.0L3.3 42.0L3.7 39.3L7.3 28.3L11.3 21.0L15.0 16.0L20.7 11.3L26.0 9.3L31.0 8.3L36.0 8.3L37.0 9.7L37.0 78.0L37.3 78.3L37.0 85.0L37.7 85.7L71.3 86.0L72.0 85.3L72.0 11.7L72.3 11.3L72.3 9.0L73.0 8.3L82.0 8.3L83.0 9.0L86.7 9.7L91.7 12.3L95.7 16.0L98.3 19.7L102.7 29.3L102.7 30.3L103.3 31.3L103.7 33.7L104.3 35.0L105.7 42.0L106.7 44.0L106.7 45.7L107.7 46.7L108.7 46.0L108.3 3.0L107.7 2.7L1.3 2.7ZM1223.0 1.3L1221.7 3.7L1217.3 17.3L1216.7 18.3L1216.3 20.3L1215.7 21.3L1215.3 23.3L1214.7 24.3L1214.7 25.3L1212.7 30.3L1212.3 32.3L1211.7 33.3L1211.7 34.3L1211.0 35.3L1208.7 42.3L1208.7 43.3L1207.7 45.3L1205.7 53.0L1204.7 55.0L1204.7 56.0L1201.7 64.3L1198.7 75.3L1198.0 76.3L1197.7 78.3L1195.7 83.7L1196.0 85.7L1194.7 87.0L1194.7 88.0L1192.7 92.7L1192.7 93.7L1191.7 96.0L1191.7 97.3L1190.7 99.3L1188.7 106.7L1188.0 107.7L1186.7 112.7L1184.7 117.3L1182.7 124.7L1181.7 126.7L1181.7 127.7L1179.7 132.7L1178.7 136.7L1177.7 138.3L1177.7 139.3L1175.7 144.7L1174.7 149.0L1174.0 150.0L1172.7 155.0L1170.7 159.7L1170.7 160.7L1167.7 166.0L1163.7 169.7L1161.3 170.7L1160.0 170.7L1159.7 172.0L1160.3 172.7L1172.0 172.7L1172.3 172.3L1190.0 172.3L1190.3 172.7L1191.7 172.3L1192.0 171.7L1191.3 171.0L1187.7 170.7L1185.3 169.7L1182.3 167.7L1181.0 166.0L1179.3 161.7L1179.3 159.7L1180.3 156.7L1180.3 155.3L1181.3 153.0L1181.3 151.7L1182.3 149.3L1183.3 144.3L1184.3 142.3L1184.3 141.0L1185.3 138.7L1185.3 137.3L1186.3 135.0L1186.3 134.0L1187.0 133.3L1233.0 133.3L1234.3 135.3L1234.7 137.3L1235.7 139.3L1235.7 140.3L1236.7 142.7L1236.7 144.0L1237.7 146.3L1237.7 147.7L1241.7 160.3L1241.7 164.0L1240.3 167.3L1238.3 169.3L1236.3 170.3L1233.0 171.0L1233.3 172.3L1234.3 172.7L1234.7 172.3L1236.0 172.7L1288.3 172.3L1288.7 171.3L1288.0 170.7L1286.3 170.3L1284.0 169.0L1282.3 167.3L1280.3 164.0L1279.3 161.7L1279.0 159.7L1278.3 158.7L1278.0 156.7L1275.7 151.3L1275.3 149.3L1268.3 131.0L1268.3 130.0L1265.3 122.3L1265.3 121.3L1264.3 119.7L1264.3 118.7L1262.3 113.7L1262.3 112.3L1260.7 108.3L1259.0 107.3L1258.3 106.3L1258.0 104.0L1257.3 103.0L1257.3 101.7L1255.3 97.0L1255.3 96.0L1253.3 90.0L1252.0 88.0L1246.7 88.0L1246.3 87.7L1222.7 87.7L1222.0 88.3L1223.7 95.3L1224.7 97.3L1224.7 98.7L1225.7 100.7L1227.0 106.0L1227.7 107.0L1227.7 108.0L1230.7 117.0L1230.7 118.7L1232.3 123.7L1233.3 125.0L1234.3 125.3L1239.3 125.7L1240.3 126.3L1239.7 127.0L1189.7 127.0L1188.7 126.3L1190.0 122.3L1190.3 120.0L1192.3 115.3L1192.3 114.3L1193.3 112.3L1193.3 111.3L1194.3 109.3L1194.3 108.3L1196.3 103.3L1196.7 101.3L1197.3 100.3L1198.3 96.0L1200.3 91.0L1200.3 90.0L1201.3 87.7L1201.0 85.7L1202.3 84.7L1203.0 83.0L1203.3 81.0L1204.3 79.0L1204.3 77.7L1206.3 72.3L1206.3 71.3L1207.0 70.3L1208.3 65.3L1209.3 63.3L1210.3 59.0L1211.7 56.3L1212.7 57.0L1213.7 59.3L1216.7 69.0L1216.7 70.3L1217.3 71.3L1217.7 74.0L1218.7 76.3L1218.7 77.7L1219.7 79.7L1221.0 85.0L1222.0 86.0L1237.0 86.0L1237.3 85.7L1251.0 85.7L1251.3 85.3L1251.3 83.7L1249.3 78.3L1249.3 77.3L1247.3 72.7L1247.3 71.7L1246.7 70.7L1246.3 68.7L1245.7 67.7L1245.3 65.7L1243.3 60.7L1243.3 59.7L1241.3 55.0L1241.3 53.7L1240.7 52.7L1239.3 47.7L1236.3 40.0L1235.3 35.7L1234.7 34.7L1234.3 32.7L1233.7 31.7L1233.3 29.7L1232.7 28.7L1231.3 23.7L1230.7 22.7L1230.7 21.7L1227.0 10.7L1226.3 9.7L1226.3 8.3L1225.7 7.3L1225.3 5.3L1224.3 3.7L1224.0 2.0ZM366.0 82.7L366.7 83.3L379.7 83.3L380.0 83.0L393.0 83.0L393.3 82.7L403.0 82.7L403.3 82.3L403.7 68.3L404.0 68.0L404.3 61.7L405.3 57.0L405.3 54.3L406.3 51.0L406.3 49.0L407.0 47.7L407.3 45.0L408.0 44.0L408.3 42.0L410.3 37.3L410.3 36.3L414.7 27.0L421.0 18.0L426.7 12.7L434.0 8.3L441.7 6.3L446.3 6.7L450.7 7.7L457.3 10.7L460.3 12.7L467.3 19.7L473.7 28.7L476.7 34.3L478.7 40.0L480.7 44.0L480.7 45.0L481.3 46.0L483.7 53.7L483.7 55.0L484.7 58.0L486.3 66.3L487.3 77.7L487.7 78.0L487.7 82.0L488.3 82.7L524.7 82.3L525.3 81.7L525.3 79.3L525.0 79.0L524.3 68.3L522.3 59.0L521.3 56.7L521.3 55.3L520.3 53.3L520.3 52.3L515.3 39.7L513.3 36.7L513.3 36.0L508.3 28.7L504.3 24.0L498.7 18.3L490.7 12.3L484.7 8.7L484.0 8.7L482.7 7.7L476.3 5.0L471.3 3.7L469.3 2.7L468.0 2.7L465.3 1.7L463.0 1.7L459.7 0.7L456.3 0.7L453.0 0.0L442.3 0.0L442.0 0.3L438.7 0.3L438.3 0.7L434.7 0.7L429.3 1.7L416.3 5.7L411.3 8.0L410.7 8.7L409.3 9.0L408.7 9.7L408.0 9.7L402.3 13.0L395.7 18.3L390.0 23.7L385.3 29.0L381.7 34.0L376.0 43.3L373.7 48.3L368.7 63.0L366.7 73.7L366.3 82.0Z"}, "en2": {"w": 1479.3, "h": 800.7, "d": "M758.7 728.3L758.0 729.0L758.0 732.0L758.3 732.3L758.3 735.3L758.7 735.7L758.7 740.7L759.3 743.0L759.7 750.7L760.0 751.0L760.3 756.3L760.7 756.7L760.7 760.3L761.0 760.7L761.0 763.3L761.7 766.7L761.7 770.0L762.0 770.3L762.0 772.7L762.7 775.7L762.7 780.3L763.0 780.7L763.7 790.0L764.7 795.3L764.7 800.0L765.3 800.7L766.0 800.7L766.3 800.3L766.3 794.0L766.0 793.7L765.3 782.3L764.7 779.3L764.7 775.3L764.3 775.0L764.0 767.7L763.7 767.3L763.7 764.3L763.3 764.0L763.3 759.3L763.0 759.0L762.7 753.0L762.3 752.7L762.3 747.7L762.0 747.3L761.7 741.7L761.3 741.3L760.7 729.3L760.0 728.3ZM1164.3 308.7L1163.7 309.3L1163.7 312.3L1164.0 312.7L1172.3 314.0L1183.3 317.7L1191.7 322.3L1195.0 325.0L1198.7 329.0L1201.3 332.7L1204.7 340.3L1206.7 349.7L1206.7 355.7L1207.0 356.0L1207.0 359.0L1207.3 359.3L1207.0 662.7L1206.7 663.0L1206.3 678.0L1205.7 680.3L1205.3 686.7L1204.7 688.3L1204.7 690.0L1203.7 692.3L1203.7 693.7L1199.3 703.3L1196.0 708.0L1190.0 713.7L1184.7 717.0L1176.3 720.7L1174.0 721.0L1172.0 722.0L1170.3 722.0L1169.3 722.7L1167.7 723.0L1167.3 723.3L1167.3 726.7L1170.0 727.3L1172.3 727.3L1172.7 727.0L1303.3 727.0L1303.7 727.3L1305.7 727.3L1306.0 727.0L1307.0 727.3L1321.3 727.3L1321.7 727.0L1335.0 727.0L1335.3 727.3L1337.0 727.3L1337.3 727.0L1375.7 727.0L1376.0 727.3L1379.3 727.3L1379.7 727.0L1388.3 727.0L1388.7 724.0L1388.0 723.0L1374.7 721.7L1372.7 721.0L1370.3 721.0L1368.7 720.3L1364.0 719.7L1362.7 719.0L1361.0 719.0L1348.0 715.0L1347.3 714.3L1343.7 713.0L1340.7 711.3L1335.0 707.3L1330.0 702.0L1326.3 696.3L1324.0 690.3L1322.3 683.3L1322.3 680.0L1321.7 677.7L1321.7 671.7L1321.3 671.3L1321.7 524.0L1322.7 523.0L1327.0 523.0L1327.3 522.7L1340.7 522.7L1341.0 523.0L1349.7 523.3L1350.0 523.7L1352.0 523.7L1354.0 524.3L1357.3 524.7L1362.0 526.0L1368.7 529.0L1373.3 531.7L1379.3 536.3L1386.0 542.7L1393.7 552.3L1398.3 559.7L1402.3 567.0L1407.7 578.3L1407.7 579.3L1412.7 591.7L1412.7 592.7L1416.7 605.3L1416.7 606.7L1417.7 607.7L1420.3 607.7L1420.7 607.3L1420.7 433.0L1419.7 432.3L1418.3 432.3L1417.0 433.0L1415.7 438.3L1415.0 439.3L1414.7 441.3L1410.0 454.3L1403.7 467.3L1396.7 478.3L1390.7 486.0L1380.3 495.7L1374.7 499.7L1368.7 503.0L1361.3 506.0L1360.3 506.0L1358.0 507.0L1356.3 507.0L1355.0 507.7L1351.3 508.0L1349.0 508.7L1346.0 508.7L1345.7 509.0L1323.0 509.0L1322.0 508.3L1321.7 507.7L1322.0 322.3L1323.0 321.3L1349.0 321.3L1349.3 321.7L1360.0 322.0L1362.0 322.7L1364.7 322.7L1368.0 323.7L1370.0 323.7L1373.7 324.7L1375.3 324.7L1382.7 326.7L1395.7 331.7L1405.3 336.7L1413.3 342.0L1422.7 349.3L1432.3 359.0L1439.3 367.0L1444.7 374.3L1454.7 390.0L1461.0 402.3L1461.7 403.0L1461.7 403.7L1466.7 413.7L1467.7 417.0L1469.7 421.0L1469.7 422.0L1470.7 423.7L1473.7 432.0L1473.7 433.3L1474.7 435.3L1474.7 436.3L1475.7 437.0L1478.0 437.0L1479.0 436.7L1479.3 435.3L1478.7 432.0L1478.0 421.7L1477.3 418.7L1477.3 413.3L1477.0 413.0L1477.0 409.7L1476.3 406.7L1476.3 401.0L1475.7 398.0L1475.7 394.0L1475.3 393.7L1475.3 390.3L1475.0 390.0L1475.0 387.0L1474.7 386.7L1474.3 377.3L1474.0 377.0L1473.7 371.3L1473.3 371.0L1473.3 366.0L1472.7 362.7L1472.3 354.7L1472.0 354.3L1471.7 348.3L1471.3 348.0L1471.3 344.0L1471.0 343.7L1471.0 341.3L1470.3 338.3L1470.3 332.7L1469.7 329.7L1469.3 321.3L1468.7 318.0L1468.3 309.7L1468.0 309.0L1467.3 308.7ZM632.0 309.0L631.0 308.0L602.7 308.0L602.3 308.3L600.0 308.3L599.0 309.0L598.3 311.7L596.7 315.3L596.7 316.3L593.7 323.7L593.7 324.7L591.7 329.3L591.7 330.3L590.7 332.0L590.3 334.0L588.7 337.7L588.3 339.7L585.7 345.7L585.7 346.7L583.7 351.3L583.7 352.3L581.7 357.0L581.7 358.0L580.7 359.7L580.7 360.7L577.7 368.3L577.7 369.3L576.7 371.0L575.7 375.0L572.7 382.3L572.3 384.3L567.7 396.3L567.7 397.3L567.0 398.3L563.3 409.7L562.7 410.7L562.7 411.7L562.0 412.7L561.7 414.7L558.7 422.3L558.7 423.3L557.7 425.0L557.7 426.0L557.0 427.0L555.7 431.7L552.0 441.0L551.7 443.0L550.7 444.7L549.7 448.7L548.7 450.3L548.7 451.3L547.7 453.3L547.7 454.3L547.0 455.3L545.7 460.0L545.0 461.0L543.7 466.0L542.7 467.7L542.3 469.7L540.0 475.0L539.3 477.7L538.7 478.7L538.7 479.7L537.7 481.3L537.7 482.3L534.7 489.7L534.7 490.7L533.7 492.7L533.7 493.7L532.7 495.7L531.7 499.7L530.7 501.3L530.7 502.3L529.7 504.3L528.7 508.3L527.7 510.0L527.7 511.0L525.7 515.7L525.7 516.7L523.7 521.3L523.7 522.3L522.7 524.0L522.7 525.0L518.7 535.0L515.7 544.7L514.7 546.3L514.7 547.3L513.7 549.3L512.7 553.3L511.7 555.0L511.7 556.0L510.7 557.7L510.7 558.7L509.7 560.7L509.7 561.7L509.0 562.7L507.7 567.3L504.7 574.3L504.7 575.3L502.7 580.0L502.7 581.0L499.7 588.7L498.7 592.7L497.7 594.3L497.7 595.3L497.0 596.3L495.7 601.3L493.7 605.7L493.7 606.7L492.7 608.7L491.7 612.7L491.0 613.3L490.7 615.3L488.7 619.7L487.7 623.3L485.7 628.0L485.7 629.0L483.7 633.7L483.7 634.7L481.7 639.3L481.7 640.3L480.7 642.0L480.7 643.0L476.3 654.3L468.7 670.3L468.7 671.0L464.0 679.7L462.7 681.3L462.7 682.0L457.3 690.7L451.3 698.7L445.7 705.3L437.0 713.0L428.7 718.0L426.3 719.0L423.3 719.3L419.7 718.0L412.3 713.3L407.7 708.7L405.7 706.0L403.3 702.0L401.7 698.0L401.0 695.0L400.3 694.0L398.7 685.7L398.3 679.0L398.0 678.7L398.0 358.0L398.3 357.7L398.3 352.3L400.3 341.7L403.3 334.3L406.3 330.0L413.3 323.3L417.3 320.7L418.0 320.7L423.0 318.0L436.3 314.0L440.3 313.7L445.0 312.7L445.7 312.0L445.7 309.3L445.0 308.7L239.3 308.7L239.0 309.0L238.7 311.3L239.3 312.7L246.7 314.0L247.7 314.7L249.0 314.7L251.3 315.7L253.3 316.0L254.3 316.7L255.3 316.7L256.0 317.3L259.7 318.7L263.3 320.7L267.7 323.7L273.0 329.0L276.3 334.0L279.7 342.3L281.3 350.7L281.7 359.7L282.0 360.0L282.0 502.3L281.0 503.3L269.7 503.3L269.3 503.7L265.0 503.7L264.7 503.3L236.0 503.3L235.7 503.7L228.7 503.7L228.3 503.3L227.3 503.7L226.3 503.3L220.7 503.3L220.3 503.7L167.7 503.3L167.3 503.7L162.0 503.7L161.7 503.3L158.0 503.3L157.3 502.7L157.3 357.3L157.7 357.0L157.7 352.7L158.0 352.3L158.7 345.7L161.3 337.0L163.7 332.7L166.0 329.3L172.0 323.7L176.3 320.7L185.3 316.7L186.3 316.7L188.3 315.7L195.7 313.7L201.3 313.0L202.7 312.0L202.7 309.7L202.0 308.7L0.7 308.7L0.0 309.7L0.0 312.0L0.7 312.7L6.0 313.7L14.3 316.0L23.3 320.0L27.3 322.7L33.7 328.7L36.7 332.7L39.7 339.0L40.0 341.0L40.7 342.0L42.7 352.3L42.7 359.0L43.0 359.3L43.0 365.0L43.3 365.3L43.3 371.0L43.0 371.3L43.0 394.3L43.3 394.7L43.3 399.7L43.0 400.0L43.0 659.0L42.7 659.3L42.7 669.7L42.0 672.0L42.0 677.0L41.7 677.3L41.3 684.0L40.7 686.0L40.7 688.0L39.7 690.7L39.7 692.0L36.7 700.0L33.7 705.0L31.0 708.3L25.7 713.3L17.7 718.0L10.0 721.0L0.3 723.3L0.3 726.7L0.7 727.0L181.3 727.0L181.7 727.3L202.0 727.0L202.3 726.7L202.3 723.3L202.0 723.0L199.3 722.7L198.0 722.0L196.0 722.0L193.3 721.0L191.7 721.0L190.7 720.3L185.7 719.0L178.7 715.7L174.3 713.0L171.0 710.3L167.7 707.0L163.7 701.3L160.7 694.7L160.3 692.7L159.3 690.3L158.3 685.3L157.7 676.7L157.3 676.3L157.3 519.3L158.0 518.7L200.3 518.7L200.7 518.3L212.3 518.3L212.7 518.7L239.3 518.7L239.7 518.3L278.0 518.7L278.3 518.3L280.3 518.3L282.0 519.3L282.0 602.3L281.7 602.7L282.0 603.7L282.0 649.0L281.7 649.3L281.7 673.3L281.3 673.7L281.3 677.7L280.7 680.7L280.3 686.3L279.7 688.0L279.3 691.0L278.7 692.3L278.7 693.7L275.7 701.0L271.7 707.0L266.7 712.0L259.7 716.7L254.7 719.0L253.7 719.0L252.7 719.7L245.0 722.0L239.3 723.0L238.7 723.7L238.7 726.3L239.3 727.0L262.7 727.0L263.0 727.3L268.7 727.3L269.0 727.0L399.7 727.0L400.0 727.3L419.3 727.3L419.7 727.0L515.7 727.0L516.0 727.3L531.0 727.3L531.3 727.0L541.0 727.0L541.3 726.7L541.3 723.7L540.7 723.0L538.3 722.7L537.0 722.0L535.3 722.0L534.3 721.3L532.3 721.0L521.3 716.0L516.3 712.7L509.7 706.7L504.3 700.0L501.3 695.3L498.7 690.0L495.3 679.3L495.3 677.3L494.3 674.3L494.3 670.7L494.0 670.3L494.0 660.3L494.3 660.0L494.7 655.7L495.3 654.3L495.3 652.3L496.0 651.3L496.3 648.7L497.3 646.3L497.7 644.3L498.3 643.3L498.3 642.0L500.3 636.7L500.3 635.7L501.0 634.7L501.3 632.7L502.0 631.7L502.3 629.7L504.3 624.7L504.3 623.7L507.0 617.3L507.3 615.3L508.3 613.7L508.3 612.7L510.3 607.7L511.3 603.7L512.7 600.7L514.0 599.7L632.3 599.7L633.3 600.3L635.7 605.7L635.7 606.7L637.3 610.3L638.0 613.0L642.3 623.0L644.7 630.0L647.3 635.7L649.7 642.7L650.7 644.3L650.7 645.3L653.7 651.7L653.7 652.7L654.7 654.3L654.7 655.3L656.7 659.7L657.7 663.3L658.7 665.0L661.7 673.7L662.3 674.7L666.0 686.7L666.0 688.3L667.0 692.3L667.0 695.0L666.7 695.3L666.7 698.7L664.3 705.0L662.3 708.0L658.3 712.0L654.0 715.0L645.0 719.0L638.0 721.0L625.3 723.0L624.7 723.3L624.7 726.7L625.7 727.3L632.3 727.3L632.7 727.0L653.3 727.0L653.7 727.3L655.0 727.0L657.0 727.0L657.3 727.3L659.0 727.0L671.0 727.0L671.3 727.3L678.3 727.3L678.7 727.0L756.3 727.0L756.7 725.7L756.3 725.3L756.3 721.7L756.0 721.3L755.7 716.0L755.3 715.7L755.3 711.3L754.3 706.3L754.3 702.0L753.7 699.0L753.3 691.0L752.7 688.3L752.7 685.3L752.3 685.0L752.0 679.0L751.3 675.7L751.3 671.7L750.3 666.7L750.3 662.7L749.3 657.3L749.3 652.0L748.7 649.3L748.3 643.0L747.7 640.7L747.3 632.0L746.3 627.0L746.3 621.7L745.3 617.0L745.3 613.3L745.0 613.0L744.7 606.7L744.0 603.7L744.0 600.0L743.7 599.7L742.7 587.3L738.3 577.0L737.7 576.3L735.3 569.7L730.3 558.3L730.3 557.3L727.3 551.0L724.0 541.3L721.3 535.3L720.3 532.0L719.3 530.3L719.3 529.3L718.3 527.7L717.3 524.0L716.3 522.3L716.3 521.3L711.3 509.7L711.3 508.7L710.3 507.0L708.3 501.0L705.3 494.3L705.3 493.3L702.3 486.7L702.3 485.7L700.3 481.3L700.3 480.3L695.3 468.7L695.3 467.7L694.3 466.0L694.0 464.3L691.3 458.0L691.3 457.0L688.3 450.7L687.3 447.3L686.3 445.7L686.3 444.7L685.3 443.0L685.3 442.0L684.3 440.3L684.3 439.3L680.3 430.3L680.3 429.3L677.3 422.7L677.3 421.7L676.3 420.0L675.3 416.7L670.3 405.0L670.3 404.0L669.3 402.3L666.3 394.0L664.3 390.0L664.3 389.0L663.3 387.3L662.3 384.0L660.3 380.0L659.3 376.3L655.3 367.7L650.3 354.0L639.3 328.3L636.3 319.3L635.3 317.7ZM570.0 440.3L570.7 441.0L573.7 448.0L574.7 451.3L575.7 453.0L575.7 454.0L576.7 455.7L577.0 457.3L580.7 465.7L582.0 470.0L585.3 477.7L585.7 479.3L586.7 481.0L592.7 497.3L593.7 499.0L593.7 500.0L599.3 514.0L601.0 519.3L603.7 525.0L607.7 536.3L609.7 540.3L609.7 541.3L610.3 542.3L611.0 545.0L612.7 548.3L612.7 549.3L613.7 551.0L614.7 554.3L615.7 556.0L615.7 557.0L616.7 558.7L616.7 559.7L617.7 561.3L619.0 565.7L620.3 568.0L620.7 569.7L624.7 578.7L624.7 579.7L626.3 583.3L626.0 585.0L619.7 585.0L619.3 585.3L524.7 585.3L524.3 585.0L519.0 585.0L518.7 584.7L518.7 583.3L522.0 574.7L522.3 572.7L524.0 569.3L525.3 564.3L526.0 563.3L526.3 561.3L528.3 556.3L528.3 555.3L530.3 551.0L530.3 550.0L531.0 549.0L531.3 547.0L532.0 546.0L532.3 544.0L534.3 539.0L535.3 535.0L536.0 534.0L537.7 528.3L538.3 527.3L538.3 526.3L542.3 516.3L542.3 515.3L546.3 505.0L546.3 504.0L547.0 503.0L547.7 500.3L549.3 496.7L549.3 495.7L550.3 493.7L551.7 488.7L553.3 485.0L553.3 484.0L554.3 482.3L555.3 478.3L556.3 476.7L556.3 475.7L558.3 471.3L558.3 470.3L560.0 466.3L560.3 464.3L563.3 457.3L563.3 456.3L565.3 451.7L565.3 450.7L566.0 449.7L567.3 444.7L568.7 441.7ZM1259.3 66.3L1258.7 67.0L1258.7 68.0L1259.3 68.7L1261.3 68.7L1263.7 69.7L1267.0 70.3L1270.3 72.3L1272.7 74.7L1274.7 78.0L1275.7 81.3L1275.7 84.0L1276.3 85.3L1276.3 199.7L1276.0 200.0L1276.0 215.0L1276.3 215.3L1276.0 252.0L1276.3 252.3L1276.3 256.3L1275.7 259.0L1275.7 263.7L1273.7 269.7L1271.7 272.7L1269.0 275.0L1264.0 277.0L1258.7 278.0L1258.3 279.7L1259.0 280.3L1350.7 280.3L1351.3 279.7L1351.3 278.3L1350.7 278.0L1349.3 278.0L1348.0 277.3L1345.0 277.0L1344.0 276.3L1341.7 276.0L1337.3 273.7L1334.3 270.7L1333.3 269.0L1332.3 266.3L1331.3 261.3L1331.3 181.3L1332.3 180.3L1337.0 180.3L1337.3 180.7L1339.3 180.3L1340.3 180.7L1341.3 181.7L1343.3 185.0L1348.0 195.0L1348.7 195.7L1350.3 200.0L1353.0 205.7L1353.7 206.3L1356.7 213.3L1357.7 214.7L1357.7 215.3L1364.7 229.7L1368.7 239.0L1378.0 258.0L1378.7 258.7L1379.0 260.0L1384.0 267.7L1390.0 273.7L1396.3 277.7L1402.3 279.7L1404.0 279.7L1406.0 280.3L1466.7 280.3L1467.3 279.7L1467.0 278.0L1462.3 276.7L1461.3 276.0L1460.3 276.0L1459.7 275.3L1456.3 274.0L1452.3 271.3L1445.3 265.0L1440.3 259.0L1432.7 247.3L1427.0 237.0L1419.3 224.3L1418.3 222.0L1398.7 189.0L1391.3 181.7L1389.0 180.0L1384.3 178.0L1383.7 177.3L1384.7 176.3L1392.0 174.7L1398.0 172.7L1399.7 171.7L1400.7 171.7L1405.3 169.7L1406.7 168.7L1407.3 168.7L1411.7 166.0L1419.7 159.7L1426.0 152.0L1431.3 141.7L1431.7 139.7L1432.3 138.7L1432.3 137.3L1433.3 135.0L1433.7 131.0L1434.3 129.3L1434.3 117.3L1434.0 117.0L1433.0 109.7L1430.3 101.7L1427.0 95.3L1422.7 89.3L1416.3 83.0L1408.0 77.0L1407.3 77.0L1401.3 73.7L1399.0 73.0L1397.3 72.0L1395.3 71.7L1394.3 71.0L1392.0 70.7L1391.0 70.0L1388.0 69.7L1386.7 69.0L1385.0 69.0L1381.3 68.0L1377.0 67.7L1376.7 67.3L1369.3 67.0L1369.0 66.7L1365.7 66.7L1365.3 66.3ZM1332.0 72.7L1345.0 72.7L1345.3 73.0L1351.0 73.7L1356.7 76.0L1361.0 79.0L1366.0 84.3L1369.7 90.7L1372.7 99.0L1372.7 100.3L1374.3 106.3L1374.7 113.7L1375.3 116.7L1375.3 130.7L1374.7 132.3L1375.0 133.7L1374.7 139.7L1374.0 141.3L1374.0 143.0L1372.7 148.0L1372.7 149.3L1371.7 151.0L1371.3 153.0L1366.7 162.7L1361.0 168.7L1356.7 171.3L1354.3 172.0L1352.7 173.0L1350.3 173.3L1349.3 174.0L1347.0 174.0L1346.7 174.3L1332.7 174.3L1331.3 173.3L1331.3 73.3ZM900.3 67.0L900.7 68.7L903.3 69.0L907.7 70.3L911.0 72.3L913.0 74.3L915.3 78.3L916.0 81.0L916.0 83.0L916.7 84.7L916.7 258.7L916.3 259.0L916.3 262.0L915.7 263.7L915.7 265.3L915.0 266.3L914.7 268.0L912.3 272.0L910.3 274.0L907.0 276.0L905.0 276.3L903.0 277.3L899.0 278.0L898.3 278.7L898.7 280.0L899.3 280.3L992.3 280.3L993.3 279.7L993.3 278.7L992.7 278.0L991.0 278.0L989.7 277.3L984.7 276.3L979.0 273.0L976.3 270.0L974.3 266.0L974.0 263.3L973.3 261.7L973.3 258.3L973.0 258.0L973.0 172.3L973.7 171.3L975.3 171.3L975.7 171.0L1031.7 171.0L1032.7 171.3L1033.7 172.7L1033.7 177.0L1033.3 177.3L1033.3 259.0L1032.7 261.0L1032.7 264.0L1031.7 266.3L1031.7 267.3L1029.7 271.3L1027.3 273.7L1025.3 275.0L1020.7 277.0L1014.0 278.3L1013.7 279.3L1014.7 280.3L1251.0 280.3L1252.0 279.7L1253.0 269.3L1253.3 269.0L1253.3 266.0L1253.7 265.7L1253.7 262.7L1254.3 259.7L1254.3 255.7L1255.3 250.7L1255.3 246.0L1256.3 242.3L1256.3 238.7L1257.3 234.0L1257.3 229.7L1258.0 228.0L1258.0 224.7L1258.3 224.3L1259.3 213.0L1259.7 212.7L1259.7 210.7L1259.0 210.0L1258.0 210.0L1257.0 210.7L1253.7 219.0L1253.0 219.7L1250.3 225.7L1245.7 234.0L1240.3 241.7L1235.0 248.3L1226.0 257.3L1220.3 262.0L1212.7 267.0L1209.7 268.0L1206.7 269.7L1199.3 272.0L1197.3 272.0L1195.3 272.7L1192.3 272.7L1192.0 273.0L1179.7 273.0L1178.3 271.7L1178.3 172.3L1179.7 171.3L1180.7 171.7L1189.3 171.7L1190.7 172.3L1194.0 172.7L1195.0 173.3L1196.7 173.7L1202.3 176.7L1208.0 182.0L1212.0 187.0L1216.7 196.0L1216.7 197.0L1217.7 198.7L1218.7 202.3L1219.3 203.3L1220.3 207.3L1222.0 207.7L1222.7 207.0L1222.7 192.7L1222.3 192.3L1222.3 182.3L1222.7 182.0L1222.7 163.0L1222.3 162.7L1222.7 134.7L1222.3 134.3L1222.3 132.3L1222.7 131.7L1222.0 130.7L1221.0 130.7L1220.3 131.3L1220.0 133.3L1217.7 139.7L1213.0 149.0L1211.3 151.3L1204.0 158.3L1197.7 162.0L1195.3 163.0L1192.3 163.3L1191.0 164.0L1189.3 164.0L1189.0 164.3L1179.7 164.3L1178.7 163.7L1178.3 162.7L1178.3 74.3L1179.3 73.3L1191.3 73.3L1191.7 73.7L1196.7 73.7L1198.3 74.3L1201.7 74.7L1207.7 76.7L1213.7 79.7L1220.0 84.0L1228.7 92.3L1233.3 98.3L1236.7 104.0L1238.3 106.0L1242.7 113.7L1248.7 128.3L1250.3 128.7L1250.7 128.3L1250.3 113.7L1250.0 113.3L1250.0 110.3L1249.7 110.0L1248.7 86.0L1248.3 85.7L1248.3 80.7L1248.0 80.3L1248.0 76.3L1247.7 76.0L1247.3 67.0L1247.0 66.3L1014.3 66.3L1013.7 67.0L1014.0 68.3L1021.0 69.7L1027.0 72.7L1031.0 77.0L1032.7 81.3L1032.7 83.0L1033.3 84.3L1033.3 153.3L1033.7 153.7L1033.7 159.3L1033.3 159.7L1033.3 162.3L1032.0 163.3L974.0 163.3L973.0 162.0L973.0 91.0L973.3 90.7L973.3 84.7L974.0 83.3L974.3 80.3L975.0 79.3L975.3 77.7L976.3 76.0L979.7 72.7L983.3 70.7L986.3 69.7L989.3 69.3L990.7 68.7L992.7 68.7L993.7 67.7L993.7 67.0L993.0 66.3L901.0 66.3ZM1107.3 68.3L1114.3 70.0L1118.3 72.3L1120.3 74.3L1122.3 78.0L1122.7 82.0L1123.3 84.0L1123.3 257.7L1123.0 258.0L1122.7 263.7L1121.7 266.3L1121.7 267.7L1120.0 271.0L1118.7 272.7L1115.7 275.0L1113.3 276.0L1112.3 276.0L1110.0 277.0L1108.7 277.0L1107.3 277.7L1105.7 277.7L1100.0 276.0L1097.3 274.7L1094.3 272.0L1092.3 268.7L1091.0 264.3L1090.7 260.3L1090.3 260.0L1090.3 85.7L1091.3 82.3L1091.3 80.3L1092.0 79.3L1092.3 77.7L1094.0 75.0L1098.0 71.7L1101.3 70.0ZM745.0 66.3L744.3 67.0L744.3 73.0L743.7 75.7L743.7 82.3L743.3 82.7L743.3 87.0L743.0 87.3L742.0 115.0L741.7 115.3L741.7 120.7L741.3 121.0L741.3 124.7L741.0 125.0L741.0 128.0L742.0 128.7L743.0 128.7L744.0 128.0L744.3 126.3L745.3 124.7L745.3 123.7L750.3 112.0L756.3 100.7L761.7 92.3L766.7 86.3L770.7 82.3L778.7 76.7L783.3 74.7L789.0 73.3L791.3 73.3L792.0 74.7L792.0 257.3L791.7 257.7L791.7 261.7L790.0 268.3L788.3 271.3L786.0 273.7L781.7 276.0L778.7 277.0L777.0 277.0L775.7 277.7L773.3 278.0L773.0 279.7L775.7 280.3L807.3 280.3L807.7 280.0L812.7 280.0L813.0 280.3L866.7 280.3L867.3 280.0L867.7 278.7L867.0 278.0L859.0 276.0L858.0 275.3L856.3 275.0L853.3 273.0L850.7 270.0L848.3 263.7L848.3 260.0L848.0 259.7L848.0 74.0L849.3 73.0L851.3 73.7L853.3 73.7L854.7 74.3L857.0 74.7L861.7 76.7L869.0 81.7L874.7 87.3L879.0 92.7L884.3 101.3L890.7 113.3L891.7 116.3L892.7 117.7L895.7 124.7L895.7 125.7L896.3 126.7L897.7 131.7L898.3 132.7L900.0 133.0L901.0 132.3L901.0 131.3L900.7 131.0L900.7 125.7L900.3 125.3L900.3 114.3L899.7 111.7L899.3 91.7L899.0 91.3L899.0 86.3L898.7 86.0L898.7 82.0L898.3 81.7L898.0 67.0L897.3 66.3ZM164.7 67.3L165.0 68.7L170.0 69.7L172.7 70.7L175.3 72.3L177.3 74.3L179.3 78.0L180.7 84.0L180.7 259.7L180.3 260.0L180.3 263.7L179.7 265.3L179.7 267.0L177.7 271.3L174.7 274.3L171.7 276.0L163.3 278.3L163.7 280.0L167.0 280.0L167.3 280.3L252.3 280.3L253.0 280.0L253.3 279.0L252.7 278.0L247.3 277.0L244.3 276.0L239.7 273.0L237.3 269.7L237.0 268.0L236.3 267.0L236.3 265.3L235.7 263.3L235.7 261.3L235.3 261.0L235.3 172.0L236.7 171.0L237.0 171.3L243.0 171.3L243.3 171.0L281.7 171.0L282.0 171.3L285.0 171.3L285.7 172.3L285.7 260.3L285.3 260.7L285.3 264.0L284.7 265.7L284.7 267.3L282.7 271.7L279.7 274.7L278.0 275.7L274.7 277.0L273.3 277.0L270.0 278.0L269.3 278.7L269.3 279.3L270.3 280.3L494.3 280.3L496.0 280.0L496.3 276.7L496.7 276.3L496.7 273.3L497.3 271.0L497.3 266.3L498.0 264.3L498.7 254.3L499.3 252.0L499.7 244.3L500.3 241.7L501.0 230.0L501.3 229.7L501.3 226.3L501.7 226.0L502.0 219.3L502.3 219.0L502.7 211.0L502.0 210.3L501.3 210.3L500.3 211.3L497.7 218.0L492.3 228.3L483.3 242.3L478.7 248.3L466.0 260.7L460.7 264.7L455.3 267.7L445.0 271.7L441.7 272.3L439.0 272.3L436.7 273.0L424.0 273.0L423.3 272.3L423.3 172.3L424.0 171.7L434.7 171.7L441.7 173.7L447.0 176.7L450.7 180.0L456.3 187.3L458.7 191.3L458.7 192.0L459.7 193.3L461.7 198.0L464.7 207.7L466.0 208.0L466.7 207.3L466.7 134.7L466.3 134.3L466.3 131.3L466.0 131.0L464.3 131.3L463.7 134.3L462.7 136.3L462.7 137.3L461.7 139.0L460.7 142.3L457.7 148.0L454.0 153.0L448.0 158.7L443.0 161.7L435.3 164.0L424.3 164.3L423.3 163.3L423.3 74.0L424.0 73.3L437.0 73.3L437.3 73.7L442.0 73.7L443.7 74.3L445.0 74.3L452.0 76.7L452.7 77.3L456.3 79.0L461.7 82.7L469.3 90.0L475.3 97.7L482.3 108.7L488.7 121.7L491.7 129.3L492.3 130.0L493.3 130.0L493.7 129.7L493.7 126.3L493.3 126.0L493.3 120.7L493.0 120.3L492.7 112.3L492.3 112.0L492.3 105.7L492.0 105.3L492.0 101.7L491.7 101.3L491.7 98.0L491.3 97.7L491.0 84.3L490.3 82.0L490.3 74.7L489.7 72.0L489.7 67.3L489.0 66.3L269.7 66.3L269.0 67.0L269.0 68.0L269.7 68.7L274.7 69.7L280.0 72.3L283.0 75.3L284.3 78.0L285.0 81.0L285.0 83.7L285.7 85.3L285.7 162.3L284.7 163.3L236.3 163.3L235.3 162.3L235.3 84.3L236.0 82.3L236.3 79.0L238.0 75.3L242.0 71.7L247.0 69.7L253.0 68.3L253.0 66.7L252.7 66.3L165.3 66.3ZM353.7 68.7L355.3 68.7L362.0 70.7L363.7 71.7L367.0 75.0L368.7 78.7L368.7 81.3L369.7 85.0L369.7 257.3L369.0 260.3L368.7 266.3L366.3 271.7L362.7 275.0L358.7 276.7L356.0 277.0L354.7 277.7L351.3 277.0L346.7 275.0L343.0 271.7L340.7 266.3L340.3 261.3L340.0 261.0L340.0 84.0L340.7 81.7L340.7 79.7L342.3 75.3L346.0 71.7L347.7 70.7ZM6.0 66.3L5.3 67.7L5.3 73.7L5.0 74.0L5.0 78.0L4.7 78.3L4.7 86.7L4.3 87.0L4.0 98.3L3.7 98.7L3.7 106.3L3.3 106.7L3.3 110.7L3.0 111.0L3.0 115.0L2.7 115.3L2.7 121.7L2.3 122.0L2.0 127.7L1.7 128.0L1.7 132.7L2.0 133.0L3.7 133.0L4.7 131.7L5.3 128.7L6.3 126.7L6.3 125.7L8.3 121.3L8.3 120.3L16.3 103.7L23.7 92.0L28.3 86.7L34.0 81.3L41.3 76.7L50.0 73.7L55.0 73.0L56.0 74.0L56.0 258.7L55.7 259.0L55.7 262.0L54.7 265.3L54.7 266.7L53.7 269.0L50.3 273.0L44.7 276.0L35.0 278.3L35.0 279.7L38.0 280.3L127.0 280.3L127.3 280.0L130.0 280.3L131.3 279.7L131.0 278.0L129.7 278.0L127.0 277.0L125.3 277.0L119.7 275.0L117.0 273.3L114.0 270.0L112.7 267.3L111.3 262.7L111.3 258.7L111.0 258.3L111.0 74.3L112.0 73.0L115.0 73.7L117.3 73.7L123.7 75.7L128.0 78.0L133.0 81.7L139.7 88.0L144.7 94.3L150.7 104.0L154.7 111.7L155.0 113.0L155.7 113.7L155.7 114.3L156.7 115.7L159.7 122.7L162.7 132.0L163.7 133.0L165.0 133.0L165.7 132.3L165.7 127.0L165.3 126.7L165.3 118.0L165.0 117.7L165.0 112.7L164.7 112.3L164.7 107.3L164.3 107.0L164.3 97.3L163.7 94.0L163.0 67.0L162.3 66.3ZM693.3 0.0L692.7 0.7L692.7 6.0L693.0 6.3L693.0 9.7L693.7 13.0L694.0 20.7L694.7 23.7L694.7 28.0L695.0 28.3L695.3 34.7L695.7 35.0L695.7 39.3L696.7 44.3L696.7 48.7L697.0 49.0L697.0 52.7L697.7 55.3L697.7 59.7L698.3 61.7L698.3 64.7L698.7 65.0L698.7 70.7L699.0 71.0L699.3 76.3L698.0 76.7L695.7 75.0L691.7 73.0L691.0 73.0L687.3 71.0L683.7 70.0L682.0 69.0L672.0 66.3L668.3 66.0L664.0 65.0L658.0 64.7L657.7 64.3L645.7 64.3L644.0 65.0L640.0 65.0L635.3 66.0L633.3 66.0L630.7 67.0L629.0 67.0L626.3 68.0L625.0 68.0L620.0 70.0L619.0 70.0L605.7 76.0L594.7 83.3L585.7 91.0L577.3 100.3L569.0 112.7L561.7 127.3L561.7 128.3L560.7 130.0L560.7 131.0L559.7 133.0L559.7 134.0L559.0 135.0L556.7 142.7L556.7 144.3L556.0 145.3L555.7 148.7L555.0 150.0L554.7 153.7L553.7 157.0L553.3 164.3L552.7 167.0L552.7 183.0L553.3 185.0L553.3 188.7L553.7 189.0L554.0 193.7L554.7 195.3L554.7 197.7L559.7 217.0L560.7 218.7L563.0 225.3L563.7 226.0L563.7 226.7L564.3 227.3L566.7 232.7L570.7 239.3L578.0 249.0L589.0 259.7L595.7 264.7L602.3 268.7L612.3 273.7L623.7 277.7L625.0 277.7L630.3 279.3L632.0 279.3L637.3 280.7L641.0 280.7L641.3 281.0L644.3 281.0L644.7 281.3L650.0 281.3L650.3 281.7L660.0 281.3L663.0 280.7L666.0 280.7L673.0 279.3L674.0 278.7L675.7 278.7L677.0 278.0L680.3 277.3L692.3 272.7L697.3 269.7L698.0 269.7L706.0 264.7L713.7 258.7L714.7 259.7L714.7 265.3L715.3 267.7L715.7 276.7L716.3 279.0L716.7 288.0L717.0 288.3L717.3 294.0L717.7 294.3L717.7 299.0L718.3 301.3L719.0 312.0L719.7 315.0L719.7 319.7L720.0 320.0L720.3 326.0L720.7 326.3L720.7 330.3L721.3 332.7L721.3 336.7L721.7 337.0L721.7 340.7L722.0 341.0L722.0 344.0L722.7 347.3L722.7 351.7L723.0 352.0L723.0 354.7L723.7 357.7L724.0 365.0L724.3 365.3L724.7 371.0L725.0 371.3L725.3 376.7L725.7 377.0L725.7 381.0L726.0 381.3L726.0 384.3L726.7 387.7L726.7 392.0L727.0 392.3L727.0 395.3L727.3 395.7L727.3 398.7L727.7 399.0L727.7 403.0L728.7 408.3L729.0 415.7L729.7 418.0L729.7 423.3L730.0 423.7L730.0 426.3L730.7 429.0L731.0 436.3L731.7 438.3L731.7 442.7L732.3 445.7L732.7 453.0L733.0 453.3L733.0 456.3L733.3 456.7L733.3 459.7L733.7 460.0L733.7 464.0L734.3 467.0L734.7 473.3L735.0 473.7L735.3 479.7L735.7 480.0L735.7 484.0L736.0 484.3L736.3 490.0L736.7 490.3L736.7 494.7L737.0 495.0L737.3 501.0L737.7 501.3L737.7 505.3L738.3 508.3L738.7 516.0L739.0 516.3L739.3 521.3L739.7 521.7L740.0 529.0L740.7 532.0L740.7 536.3L741.7 541.7L741.7 545.7L742.0 546.0L742.7 556.0L743.3 559.3L743.7 567.0L744.0 567.3L744.0 570.0L744.7 572.7L744.7 577.3L745.3 579.7L745.7 587.7L746.3 591.0L747.7 593.3L747.7 595.0L748.3 596.7L748.7 602.7L749.7 607.7L749.7 611.0L750.7 615.0L750.7 618.7L751.7 622.0L752.0 629.0L752.7 631.0L752.7 635.7L753.7 639.7L753.7 644.0L754.3 646.0L754.7 653.0L755.0 653.3L756.0 664.3L756.7 667.0L756.7 672.3L757.3 674.3L757.7 681.7L758.7 685.7L758.7 690.7L759.0 691.0L759.0 694.0L759.7 696.0L760.0 703.3L760.7 705.7L760.7 710.3L761.7 715.0L762.3 726.7L763.0 727.3L774.0 727.3L774.3 727.0L809.0 727.0L809.3 727.3L815.0 727.3L815.3 727.0L830.3 727.0L830.7 727.3L840.0 727.3L840.3 727.0L848.0 727.0L848.3 727.3L862.7 727.3L863.0 727.0L986.7 727.0L987.0 727.3L1005.0 727.3L1005.3 727.0L1015.0 727.0L1015.3 727.3L1031.0 727.3L1031.3 727.0L1039.3 727.0L1039.7 727.3L1051.7 727.3L1052.0 727.0L1154.3 727.0L1155.3 723.3L1155.3 720.7L1156.0 718.7L1156.3 713.3L1157.3 708.7L1157.3 705.7L1158.3 701.3L1158.7 694.3L1159.3 692.3L1159.3 689.0L1160.0 687.0L1160.7 678.7L1161.3 677.0L1161.3 673.3L1162.0 671.3L1162.7 663.7L1163.3 661.0L1163.3 658.0L1163.7 657.7L1164.7 648.3L1165.3 645.7L1165.3 642.7L1166.3 638.0L1166.7 633.0L1167.3 631.0L1167.3 627.3L1168.0 625.3L1168.3 620.0L1169.3 615.3L1169.3 612.7L1170.3 608.3L1170.3 605.0L1171.3 599.7L1171.3 597.0L1172.3 592.3L1172.3 589.0L1172.7 588.7L1173.0 583.3L1173.7 581.3L1173.7 578.3L1174.0 578.0L1174.0 575.0L1173.3 574.7L1170.0 574.7L1169.0 575.7L1165.7 585.3L1160.7 597.0L1156.7 605.0L1156.7 605.7L1152.7 613.3L1152.7 614.0L1150.7 617.0L1145.3 627.0L1134.7 644.0L1125.0 657.0L1114.7 669.0L1105.0 679.0L1092.3 690.0L1084.3 695.7L1069.7 704.0L1060.7 707.7L1058.7 708.0L1053.7 710.0L1052.3 710.0L1047.0 711.7L1039.0 712.7L1038.7 713.0L1034.3 713.0L1032.0 713.7L1027.7 713.7L1027.3 714.0L1006.7 714.0L1006.3 713.7L1002.0 713.7L1001.7 713.3L997.7 713.3L997.3 713.0L993.0 713.0L992.0 712.0L992.0 704.3L991.7 704.0L992.0 416.3L992.3 416.0L992.3 358.3L992.7 358.0L993.3 348.7L995.3 340.7L998.3 334.3L1002.3 329.3L1008.0 324.3L1015.3 320.3L1024.0 317.3L1025.0 316.7L1026.3 316.7L1028.3 315.7L1030.0 315.7L1031.3 315.0L1034.7 314.7L1036.3 314.0L1045.3 312.7L1046.0 310.3L1045.3 308.7L830.7 308.7L830.0 309.3L830.0 312.0L830.7 312.7L834.7 313.7L838.7 314.0L840.0 314.7L841.3 314.7L848.0 316.7L855.3 320.0L861.0 323.7L866.3 329.0L869.3 333.3L872.7 341.0L874.7 350.0L875.3 364.3L875.7 364.7L875.7 377.0L875.3 377.3L875.3 385.7L875.7 386.0L875.7 417.3L875.3 417.7L875.7 442.7L875.3 443.0L875.3 648.7L875.0 649.0L875.0 669.3L874.7 669.7L874.7 676.3L874.3 676.7L874.3 679.7L873.7 682.3L873.7 685.3L872.7 688.7L872.3 691.7L871.7 693.0L871.7 694.3L870.7 696.0L870.7 697.0L868.7 701.7L864.3 708.3L859.7 713.0L851.7 718.0L843.7 721.0L842.0 721.0L836.7 719.3L833.0 717.7L832.3 717.0L831.7 717.0L827.0 714.0L821.7 709.3L817.7 704.7L813.0 698.0L808.0 688.3L804.3 678.3L800.7 670.3L800.0 667.7L797.3 661.3L797.3 660.3L794.3 653.3L794.3 652.3L791.3 646.0L791.3 645.0L790.3 643.3L787.3 634.7L786.3 633.0L782.3 621.7L779.3 615.0L779.0 613.3L776.3 607.3L771.3 593.7L769.3 589.7L769.3 588.7L767.3 584.7L767.3 583.7L766.3 582.0L766.3 581.0L765.3 579.3L764.3 575.7L763.3 574.0L763.3 573.0L760.3 566.7L760.3 565.7L759.3 564.0L755.3 552.7L754.3 551.0L750.3 540.0L749.3 538.3L747.3 532.0L746.3 530.3L745.3 527.0L744.7 526.3L744.0 523.7L743.3 523.0L741.7 516.3L741.3 509.7L740.7 507.3L740.0 496.3L739.7 496.0L739.3 489.3L739.0 489.0L738.7 482.7L738.3 482.3L738.3 479.0L737.7 476.0L737.3 469.3L737.0 469.0L737.0 466.0L736.7 465.7L736.7 462.7L736.3 462.3L736.0 455.0L735.7 454.7L735.3 448.7L735.0 448.3L734.7 443.0L734.3 442.7L734.3 438.3L733.7 435.0L733.3 427.7L733.0 427.3L732.7 422.0L732.3 421.7L732.0 415.3L731.3 412.7L731.3 408.0L731.0 407.7L731.0 404.7L730.3 401.7L730.3 397.0L730.0 396.7L729.3 387.3L729.0 387.0L728.7 382.0L728.3 381.7L728.3 377.3L728.0 377.0L727.3 366.7L727.0 366.3L727.0 363.3L726.3 360.0L726.3 355.7L726.0 355.3L726.0 352.7L725.3 350.0L725.3 345.7L725.0 345.3L725.0 342.7L724.3 340.0L724.3 336.3L724.0 336.0L723.7 330.3L723.3 330.0L723.3 326.0L723.0 325.7L722.7 320.0L722.3 319.7L722.3 315.3L721.7 312.3L720.3 295.3L719.3 290.0L719.3 284.7L719.0 284.3L719.0 281.3L718.3 278.3L718.3 273.7L718.0 273.3L718.0 270.0L717.7 269.7L717.7 266.7L717.3 266.3L717.0 258.3L716.3 257.3L716.3 255.7L719.0 253.0L723.0 247.7L731.3 233.7L731.3 233.0L733.3 229.7L739.3 213.3L739.3 211.7L741.3 204.3L741.3 202.3L742.0 201.0L742.3 196.0L743.3 190.7L743.3 181.3L743.7 181.0L743.3 163.0L743.0 162.7L742.0 152.7L741.3 151.0L741.3 149.3L740.7 148.0L740.0 144.0L739.3 142.7L739.3 141.3L737.3 135.3L732.3 123.7L730.3 120.7L730.3 120.0L728.3 117.0L727.3 114.7L719.0 103.0L714.7 98.0L709.7 93.0L704.7 89.0L702.3 86.3L702.0 77.0L701.3 74.0L701.3 69.0L701.0 68.7L701.0 65.7L700.3 62.7L700.3 56.3L699.3 51.3L699.3 47.7L699.0 47.3L699.0 44.3L698.3 41.3L698.3 36.7L697.7 35.0L697.7 32.0L697.3 31.7L697.0 25.3L696.3 23.0L696.3 19.0L696.0 18.7L696.0 16.0L695.3 12.7L695.3 8.7L694.3 3.3L694.3 0.7ZM701.7 92.0L702.3 93.7L702.7 98.3L703.0 98.7L703.0 102.7L703.3 103.0L704.3 115.0L704.7 115.3L705.3 127.3L705.7 127.7L706.0 133.3L706.7 136.3L706.7 139.3L707.3 141.3L708.0 154.0L708.7 155.7L709.3 167.7L709.7 168.0L710.0 174.3L710.7 177.0L711.7 193.7L712.0 194.0L712.3 201.0L713.0 204.3L713.0 208.7L713.3 209.0L713.7 216.0L714.0 216.3L714.0 222.7L714.3 223.0L714.3 228.3L714.0 228.7L713.3 226.0L713.3 221.7L712.7 220.3L712.7 218.3L712.3 218.0L712.3 215.0L712.0 214.7L711.7 209.3L711.3 209.0L711.3 205.3L710.7 202.7L710.3 194.0L710.0 193.7L709.3 184.3L708.7 181.0L708.7 177.7L708.3 177.3L708.3 172.3L707.3 167.7L707.3 163.0L706.7 160.0L706.7 156.3L706.0 153.3L705.3 142.7L705.0 142.3L704.7 136.3L704.3 136.0L704.3 131.0L704.0 130.7L703.7 124.7L703.3 124.3L703.3 119.3L703.0 119.0L703.0 116.0L702.3 113.7L702.0 104.0L701.3 101.3L701.0 92.7ZM650.7 71.0L654.0 71.0L654.3 71.3L658.7 71.7L664.3 73.7L668.7 76.0L672.0 78.7L677.3 84.3L681.7 90.7L684.7 96.0L688.7 106.3L690.0 112.3L690.7 113.7L690.7 115.3L691.7 118.0L691.7 120.0L692.3 121.3L692.3 123.7L693.7 130.0L693.7 135.0L694.3 137.0L695.0 149.3L695.3 149.7L695.3 156.0L695.7 156.3L695.7 194.0L695.3 194.3L695.3 202.0L694.7 205.0L694.3 213.0L693.7 215.0L693.7 219.0L692.7 223.7L692.7 226.3L691.7 229.3L691.7 231.3L690.7 233.7L690.7 235.3L687.7 244.7L687.0 245.7L686.7 247.3L681.7 256.7L677.0 263.0L673.7 266.3L668.7 270.0L662.7 273.0L659.0 274.0L654.0 274.3L653.7 274.7L645.3 274.0L644.3 273.3L642.0 273.0L637.0 270.7L632.3 267.3L627.3 262.3L623.3 257.0L618.7 246.7L617.3 241.7L616.3 239.7L616.0 236.3L615.3 234.7L615.0 230.7L614.3 228.7L614.0 223.7L613.7 223.3L613.7 220.3L613.3 220.0L613.3 215.0L613.0 214.7L612.7 207.7L612.3 207.3L612.3 195.0L612.0 194.7L612.3 142.0L612.7 141.7L613.3 129.0L614.3 124.0L614.7 118.0L615.3 116.3L615.7 112.3L616.3 111.0L616.3 109.0L617.3 107.0L617.3 105.7L618.3 103.7L618.3 102.3L619.3 100.3L620.3 96.7L623.3 90.0L628.0 83.0L631.7 79.0L635.7 76.0L640.0 73.7L646.0 71.7L648.7 71.7Z"}, "cn": {"w": 1422.0, "h": 470.0, "d": "M957.0 251.7L938.0 228.0L936.0 225.0L931.0 219.3L927.0 213.7L925.7 212.7L923.3 212.7L923.0 213.0L920.3 213.0L920.0 213.3L918.0 213.3L917.7 213.7L915.7 213.7L915.3 214.0L913.3 214.0L913.0 214.3L908.7 214.7L908.3 215.0L906.3 215.0L901.3 216.0L899.0 216.0L894.0 217.0L891.3 217.0L886.3 218.0L881.7 218.3L879.7 219.0L874.7 219.3L872.7 220.0L861.3 221.3L859.0 222.0L849.0 223.0L846.7 223.7L842.0 224.0L841.7 224.3L835.0 225.0L832.3 225.7L830.0 225.7L823.0 227.0L820.3 227.0L818.3 227.7L813.7 228.0L813.3 228.3L804.7 229.3L802.3 230.0L797.3 230.3L795.3 231.0L792.7 231.0L788.0 232.0L785.3 232.0L785.0 232.3L778.0 233.0L775.7 233.7L770.7 234.0L770.3 234.3L763.7 235.0L753.0 237.0L741.3 238.3L739.0 239.0L736.0 239.0L731.0 240.0L728.3 240.0L728.0 240.3L719.0 241.3L718.7 241.7L714.7 242.0L710.0 243.0L707.3 243.0L702.3 244.0L699.7 244.0L697.3 244.7L692.7 245.0L688.3 246.0L685.7 246.0L681.3 247.0L678.7 247.0L673.7 248.0L669.0 248.3L668.7 248.7L662.3 249.3L660.0 250.0L657.0 250.0L652.3 251.0L649.7 251.0L645.7 252.0L633.3 253.3L631.3 254.0L629.0 254.0L624.3 255.0L613.0 256.0L612.7 256.3L610.7 256.3L604.0 257.7L601.7 257.7L601.3 258.0L596.3 258.3L596.0 258.7L591.7 259.0L587.0 260.0L584.7 260.0L582.7 260.7L574.3 261.3L572.0 262.0L569.3 262.0L569.0 262.3L562.0 263.0L559.3 263.7L553.7 264.0L551.7 264.7L543.3 265.3L541.3 266.0L538.0 266.0L534.0 267.0L530.3 267.0L530.0 267.3L524.3 268.0L524.0 268.7L529.0 268.7L529.3 268.3L533.0 268.3L533.3 268.0L536.3 268.0L536.7 267.7L542.3 267.7L542.7 267.3L546.0 267.3L549.0 266.7L569.3 266.0L569.7 265.7L575.0 265.7L575.3 265.3L580.0 265.3L580.3 265.0L605.3 264.3L605.7 264.0L611.7 264.0L612.0 263.7L624.3 263.7L624.7 263.3L639.0 263.0L639.3 262.7L652.3 262.7L652.7 262.3L661.7 262.3L662.0 262.0L695.0 261.3L695.3 261.0L716.0 260.7L716.3 260.3L746.7 259.7L747.0 259.3L757.7 259.3L758.0 259.0L767.7 259.0L768.0 258.7L783.3 258.7L783.7 258.3L789.7 258.3L790.0 258.0L820.0 257.3L820.3 257.0L828.0 257.0L828.3 256.7L841.0 256.7L841.3 256.3L853.3 256.3L853.7 256.0L864.0 256.0L864.3 255.7L891.0 255.3L891.3 255.0L913.3 254.7L913.7 254.3L933.3 254.0L933.7 253.7L948.0 253.7L948.3 253.3L956.7 253.0ZM480.0 245.3L475.3 242.0L464.3 236.0L463.7 236.0L455.0 231.0L454.3 231.0L453.7 230.3L452.3 230.0L445.0 226.0L444.3 226.0L443.7 225.3L436.0 221.7L435.3 221.0L434.7 221.0L427.7 217.0L424.3 215.7L420.7 213.3L417.3 211.7L415.7 211.3L414.3 212.0L412.7 212.0L409.7 213.0L386.7 216.0L385.0 217.0L377.3 224.3L368.7 231.7L364.0 235.0L327.0 235.3L326.7 235.7L314.3 235.7L314.0 236.0L270.0 236.0L269.7 236.3L268.0 236.0L266.3 236.7L260.3 237.3L258.0 238.0L247.0 239.0L246.7 239.3L236.7 240.3L236.3 240.7L229.3 241.3L226.7 242.0L223.7 242.0L218.7 243.0L207.3 244.0L202.3 245.0L197.3 245.3L195.0 246.0L190.0 246.3L187.7 247.0L173.7 248.3L171.7 249.0L168.7 249.0L164.3 250.0L160.3 250.0L156.7 251.0L154.0 251.0L153.3 251.7L161.7 251.7L162.0 251.3L171.3 251.0L172.3 252.0L172.3 253.0L171.7 254.3L171.3 257.0L169.3 262.3L169.3 263.3L168.7 264.3L167.3 269.3L166.3 271.0L165.3 275.0L164.3 276.7L164.3 277.7L162.3 283.3L157.3 295.0L156.3 296.3L155.3 299.3L151.3 307.3L151.3 308.0L146.3 317.0L146.3 317.7L141.3 326.3L138.3 330.7L137.3 333.0L126.7 349.0L120.0 358.0L108.3 372.3L99.0 382.7L78.3 403.0L64.7 415.0L41.7 433.0L28.3 442.0L23.3 446.0L15.3 451.0L8.3 456.0L1.0 460.3L0.0 461.3L0.0 462.3L1.0 463.7L3.3 463.3L19.7 459.3L21.0 458.7L23.7 458.3L25.0 457.7L27.7 457.3L35.3 455.0L38.0 454.7L40.3 453.7L44.7 452.7L46.7 451.7L48.0 451.7L50.0 450.7L57.3 448.7L59.3 447.7L63.7 446.7L68.7 444.7L69.7 444.7L71.3 443.7L75.3 442.7L77.0 441.7L88.7 437.7L98.0 433.7L99.3 432.7L107.3 429.7L112.3 427.3L113.0 426.7L113.7 426.7L115.0 425.7L116.3 425.3L117.0 424.7L117.7 424.7L119.0 423.7L119.7 423.7L124.7 421.3L125.3 420.7L126.7 420.3L127.3 419.7L128.0 419.7L150.7 406.3L160.7 399.7L167.0 394.7L175.7 388.7L189.7 376.3L200.3 365.7L203.0 362.3L207.0 358.3L220.0 342.3L232.0 325.0L241.0 309.7L250.0 291.3L251.0 288.3L256.0 277.7L256.3 276.0L260.0 267.0L260.0 266.0L261.7 262.0L265.3 250.0L267.0 248.3L329.3 247.7L329.7 247.3L345.0 247.3L345.3 247.0L369.7 247.0L371.0 248.7L370.7 249.0L370.7 253.0L370.3 253.3L370.3 256.7L369.7 260.0L369.3 268.3L368.7 271.0L368.3 277.0L367.7 279.0L367.3 285.3L366.7 287.3L366.3 292.3L365.3 296.3L365.3 299.0L364.3 302.3L364.3 304.7L363.3 308.7L363.3 311.0L362.3 314.7L362.3 316.7L361.7 318.3L361.3 321.3L360.3 324.3L359.3 330.0L357.3 336.0L357.3 337.3L352.3 352.7L346.3 365.0L343.3 369.0L339.3 373.0L334.7 376.0L329.7 378.0L325.7 379.0L321.0 379.3L319.3 380.0L306.0 380.0L305.7 379.7L299.3 379.7L299.0 379.3L294.3 379.3L294.0 379.0L277.0 378.7L276.7 378.3L273.0 378.3L272.7 378.0L263.3 378.0L263.0 377.7L251.3 377.3L251.0 377.0L241.3 377.0L241.0 377.3L241.0 379.3L245.7 381.7L249.0 382.7L256.0 385.7L256.7 386.3L268.0 391.7L273.7 395.0L282.7 401.7L287.0 406.0L291.3 411.3L294.3 416.3L294.3 417.0L295.0 417.7L297.3 422.7L300.3 434.0L300.3 436.0L301.0 437.7L301.0 441.0L301.3 441.3L301.3 445.3L302.0 446.7L302.0 452.3L301.3 454.0L301.3 459.7L300.7 462.0L300.7 464.0L301.0 464.3L303.7 464.7L304.0 464.3L307.7 464.3L308.0 464.0L312.7 464.0L313.0 463.7L317.7 463.7L318.0 463.3L322.3 463.3L322.7 463.0L326.0 463.0L326.3 462.7L330.3 462.7L330.7 462.3L333.3 462.3L333.7 462.0L336.3 462.0L336.7 461.7L341.7 461.3L344.0 460.7L348.7 460.3L367.7 456.3L372.3 454.7L373.3 454.7L383.3 450.7L396.0 443.3L401.3 439.3L408.0 433.3L415.0 425.3L420.0 418.3L425.0 410.0L425.0 409.3L425.7 408.7L430.0 400.0L434.0 390.7L434.0 389.7L435.0 388.0L435.0 387.0L438.0 379.7L438.0 378.7L439.0 376.3L442.0 364.7L442.7 363.3L443.0 360.7L444.0 358.3L444.0 357.0L445.0 354.7L446.0 348.3L447.0 345.7L447.0 344.0L447.7 342.7L448.3 338.3L449.0 336.7L449.0 334.7L450.0 331.3L450.3 327.7L451.0 326.0L451.0 323.7L451.7 322.0L452.3 315.7L453.0 313.7L453.3 308.7L454.0 306.3L454.0 302.7L455.0 297.3L455.0 294.0L455.3 293.7L455.3 290.7L456.0 287.3L456.0 283.3L456.3 283.0L456.3 280.0L456.7 279.7L457.0 268.7L458.0 265.7L468.3 256.0L477.7 248.7L479.7 246.7ZM290.3 195.7L289.7 195.0L279.7 194.7L277.0 194.0L269.3 194.0L269.0 193.7L265.7 193.7L265.3 193.3L262.3 193.3L262.0 193.0L251.7 192.7L248.7 192.0L242.3 192.0L242.0 191.7L231.3 191.0L231.0 190.7L225.0 190.3L224.7 190.0L220.7 190.0L215.3 189.0L211.7 189.0L209.3 188.3L203.7 188.0L198.7 187.0L195.7 187.0L190.7 186.0L184.3 185.7L183.7 186.3L183.3 204.0L182.3 209.3L182.3 212.3L181.3 216.0L181.3 218.3L180.3 221.0L180.3 223.0L179.3 226.0L179.0 229.0L178.3 230.3L178.0 233.3L177.3 234.7L177.3 235.7L176.0 237.3L165.3 237.7L162.7 238.3L154.3 238.3L154.0 238.7L150.0 238.7L149.7 239.0L140.0 239.0L136.7 239.7L124.7 240.0L124.3 240.3L120.0 240.0L119.7 240.3L116.7 240.3L116.3 240.7L103.3 241.0L103.0 241.3L91.7 241.7L91.3 242.0L83.7 242.0L83.3 242.3L77.3 242.3L77.0 242.7L71.3 242.7L71.0 243.0L65.7 243.0L65.3 243.3L34.0 244.3L33.7 244.7L29.0 244.7L28.7 245.0L20.7 245.0L20.3 246.0L26.0 258.0L29.3 258.0L29.7 257.7L36.7 257.3L38.7 256.7L42.3 256.7L42.7 256.3L45.7 256.3L48.7 255.7L54.7 255.3L57.3 254.7L61.3 254.7L61.7 254.3L64.7 254.3L68.0 253.7L71.7 253.7L73.7 253.0L81.3 252.7L83.7 252.0L91.0 251.7L95.7 250.7L99.0 250.7L104.0 249.7L110.0 249.3L112.3 248.7L114.7 248.7L119.7 247.7L124.7 247.3L127.0 246.7L132.0 246.3L134.0 245.7L139.3 245.3L141.3 244.7L156.3 242.7L160.3 241.7L162.7 241.7L168.3 240.3L171.0 240.3L179.0 238.7L183.7 238.3L185.3 237.7L189.0 237.7L192.7 236.7L195.7 236.7L197.7 236.0L204.3 235.3L206.3 234.7L212.0 234.3L213.7 233.7L225.7 232.3L228.0 231.7L233.3 231.3L235.3 230.7L238.3 230.7L243.0 229.7L248.7 229.3L250.7 228.7L254.3 228.7L258.0 227.7L261.0 227.7L265.3 226.7L268.3 226.7L269.3 226.3L270.0 225.3L270.0 223.0L271.0 219.3L271.3 216.0L273.3 212.3L278.3 207.3L285.7 201.3L289.7 197.3ZM1114.0 181.3L1107.7 181.3L1107.3 181.7L1096.7 182.0L1096.3 182.3L1089.3 182.3L1089.0 182.7L1084.7 182.7L1084.3 183.0L1077.0 183.0L1076.7 183.3L1073.7 183.3L1073.3 183.7L1067.3 183.7L1067.0 184.0L1062.7 184.0L1062.3 184.3L1045.0 185.0L1044.7 185.3L1034.3 185.7L1034.0 186.0L1020.3 186.3L1020.0 186.7L1016.0 186.7L1015.7 187.0L1008.7 187.0L1008.3 187.3L1003.3 187.3L1003.0 187.7L998.7 187.7L998.3 188.0L991.3 188.0L991.0 188.3L982.0 188.7L981.7 189.0L961.7 189.7L961.3 191.0L966.7 201.7L966.7 202.3L967.3 203.3L968.3 203.7L968.7 203.3L971.3 203.3L974.7 202.7L978.0 202.7L982.3 201.7L985.7 201.7L986.0 201.3L987.7 201.3L990.0 200.7L993.0 200.7L997.7 199.7L1000.7 199.7L1002.7 199.0L1007.7 198.7L1009.3 198.0L1016.0 197.3L1018.0 196.7L1021.3 196.7L1024.7 195.7L1027.3 195.7L1031.0 194.7L1034.0 194.7L1036.0 194.0L1040.3 193.7L1048.0 192.0L1052.7 191.7L1054.3 191.0L1059.0 190.7L1063.0 189.7L1065.7 189.7L1069.0 188.7L1072.0 188.7L1075.3 187.7L1077.7 187.7L1078.0 187.3L1084.7 186.7L1089.0 185.7L1091.3 185.7L1095.0 184.7L1097.0 184.7L1101.0 183.7L1112.7 182.0ZM929.7 199.3L916.3 186.0L877.0 148.7L875.7 148.7L854.3 172.3L833.3 197.0L827.3 203.3L824.0 208.0L823.0 208.7L793.3 209.0L793.0 209.3L787.0 209.3L786.7 209.7L771.7 209.7L771.3 210.0L737.3 210.0L737.0 210.3L719.3 210.3L719.0 210.7L703.7 210.7L703.3 211.0L680.0 211.0L679.7 211.3L663.7 211.3L663.3 211.7L647.7 211.7L647.3 212.0L606.3 212.0L606.0 212.3L573.0 212.3L572.7 212.7L492.3 212.7L492.0 213.0L486.3 213.0L486.3 213.7L491.0 220.0L497.7 230.3L500.3 233.7L506.3 243.3L512.0 251.3L514.3 255.7L515.3 256.7L516.3 257.0L516.7 256.7L519.3 256.7L521.3 256.0L526.0 255.7L530.3 254.7L533.0 254.7L537.7 253.7L540.3 253.7L542.7 253.0L555.0 251.7L559.3 250.7L562.0 250.7L562.3 250.3L568.7 249.7L573.3 248.7L576.0 248.7L578.3 248.0L585.3 247.3L587.7 246.7L590.3 246.7L595.0 245.7L598.0 245.7L602.3 244.7L605.3 244.7L609.7 243.7L619.7 242.7L620.0 242.3L626.7 241.7L631.3 240.7L634.3 240.7L639.3 239.7L641.7 239.7L646.0 238.7L656.0 237.7L660.3 236.7L663.0 236.7L663.3 236.3L665.3 236.3L665.7 236.0L670.0 235.7L672.7 235.0L678.0 234.7L678.3 234.3L685.0 233.7L687.0 233.0L691.7 232.7L694.0 232.0L718.0 229.3L720.0 228.7L731.3 227.3L733.7 226.7L736.3 226.7L741.3 225.7L743.7 225.7L748.0 224.7L750.3 224.7L750.7 224.3L759.7 223.3L762.0 222.7L772.0 221.7L776.7 220.7L779.7 220.7L781.7 220.0L787.0 219.7L787.3 219.3L794.3 218.7L799.3 217.7L802.0 217.7L807.0 216.7L809.7 216.7L814.0 215.7L817.3 215.7L822.0 214.7L825.7 214.7L826.0 214.3L833.7 213.7L834.0 213.3L841.0 212.7L847.7 211.3L850.0 211.3L852.7 210.7L864.7 209.3L866.7 208.7L868.7 208.7L873.3 207.7L876.3 207.7L881.0 206.7L891.3 205.7L893.3 205.0L898.0 204.7L902.7 203.7L908.7 203.3L911.0 202.7L915.7 202.3L917.7 201.7L929.3 200.3ZM1422.0 294.3L1418.0 290.0L1390.0 264.3L1387.3 262.3L1373.3 249.3L1368.3 245.3L1352.7 231.3L1351.7 231.3L1346.3 237.0L1315.7 272.7L1312.7 276.7L1307.7 282.0L1305.3 285.3L1302.3 288.0L1215.7 288.0L1214.7 287.3L1214.7 191.3L1215.3 190.3L1216.7 190.0L1235.7 190.0L1236.0 189.7L1282.3 189.7L1282.7 189.3L1307.7 189.3L1308.0 189.0L1388.3 188.7L1388.7 188.3L1393.7 188.3L1394.7 187.7L1396.0 184.0L1395.0 182.3L1389.3 177.0L1360.7 153.3L1348.0 144.0L1328.3 128.3L1327.3 128.3L1324.7 131.0L1295.3 165.3L1285.3 176.3L1283.7 177.7L1280.3 177.7L1280.0 178.0L1273.0 178.0L1272.7 177.7L1269.7 177.7L1269.3 178.0L1215.7 178.0L1214.3 176.0L1213.3 176.0L1211.3 176.7L1201.3 178.0L1199.3 178.7L1194.7 179.0L1192.7 179.7L1188.0 180.0L1183.3 181.0L1180.7 181.0L1178.7 181.7L1174.0 182.0L1169.3 183.0L1166.7 183.0L1162.3 184.0L1157.0 184.3L1155.0 185.0L1149.7 185.3L1147.7 186.0L1145.0 186.0L1144.7 186.3L1135.7 187.3L1133.3 188.0L1128.3 188.3L1126.3 189.0L1121.3 189.3L1119.7 190.0L1115.0 190.3L1113.0 191.0L1110.3 191.0L1108.3 191.7L1106.7 191.7L1096.0 193.7L1095.7 194.0L1109.3 194.0L1109.7 193.7L1117.0 193.7L1117.3 193.3L1126.3 193.3L1127.0 194.0L1127.0 196.3L1127.3 196.7L1127.3 259.0L1127.0 259.3L1127.0 261.3L1127.3 261.7L1127.3 279.0L1127.0 279.3L1127.0 283.0L1127.3 284.3L1127.0 284.7L1127.0 287.3L1126.3 288.0L1110.3 288.0L1110.0 288.3L1043.0 288.3L1042.7 288.7L1018.7 288.7L1018.3 289.0L960.7 289.0L960.3 289.3L959.3 289.0L944.0 289.0L943.7 289.3L948.3 301.0L949.7 302.0L1039.3 301.3L1039.7 301.0L1060.3 301.0L1060.7 300.7L1101.7 300.7L1102.0 300.3L1126.3 300.3L1127.3 301.7L1127.3 311.3L1127.0 311.7L1127.0 326.3L1127.3 326.7L1127.3 332.0L1127.0 332.3L1127.0 337.0L1127.3 337.3L1127.3 339.7L1127.0 340.0L1127.0 342.7L1127.3 343.0L1127.0 420.7L1126.7 421.0L1126.7 425.3L1126.3 425.7L1126.3 435.0L1126.0 435.3L1126.0 439.0L1125.3 442.3L1125.0 448.7L1124.3 450.7L1124.3 453.0L1123.3 456.0L1123.3 457.7L1122.3 460.0L1122.3 461.7L1121.3 464.0L1121.3 465.3L1120.0 468.7L1120.0 469.3L1120.7 470.0L1124.3 469.7L1128.0 468.7L1130.0 468.7L1140.3 466.7L1144.3 466.3L1146.3 465.7L1148.7 465.7L1150.7 465.0L1154.7 464.7L1159.0 463.7L1161.3 463.7L1165.7 462.7L1168.0 462.7L1173.0 461.7L1175.7 461.7L1180.7 460.7L1183.7 460.7L1184.0 460.3L1194.3 459.3L1197.3 458.7L1200.7 458.7L1201.0 458.3L1203.3 458.3L1206.3 457.7L1213.0 457.3L1218.0 456.3L1217.0 451.0L1217.0 448.3L1216.3 446.3L1215.3 436.0L1215.0 435.7L1215.0 427.7L1214.7 427.3L1214.7 420.7L1214.3 420.3L1214.3 409.0L1214.7 408.7L1214.7 301.0L1215.7 300.0L1413.3 299.0L1413.7 298.7L1418.7 298.7L1419.7 298.3L1421.7 296.0ZM981.3 30.7L980.7 31.3L980.7 32.7L989.3 46.3L997.3 61.7L997.3 62.3L1003.3 75.0L1003.7 76.7L1006.3 83.0L1006.3 84.0L1009.0 90.3L1009.3 92.3L1010.0 93.3L1011.3 98.7L1012.3 101.0L1012.3 102.0L1013.0 103.0L1013.3 105.0L1014.3 107.3L1014.3 108.7L1015.3 111.0L1016.7 118.0L1017.3 119.3L1017.3 121.0L1018.3 124.0L1018.3 126.3L1019.0 128.0L1019.3 132.3L1020.3 136.0L1020.3 139.0L1020.7 139.3L1021.3 145.7L1023.3 152.0L1025.3 155.3L1029.3 159.7L1037.0 164.7L1043.7 166.7L1049.0 167.3L1049.3 167.7L1060.7 167.7L1062.0 167.0L1065.7 166.7L1067.0 166.0L1069.3 165.7L1072.3 164.7L1079.0 161.3L1087.0 155.3L1093.3 148.7L1097.0 142.7L1101.0 132.0L1101.0 130.7L1102.0 128.3L1102.0 126.7L1102.3 126.3L1102.3 123.3L1103.0 121.7L1103.0 112.3L1102.3 111.0L1102.0 106.7L1101.0 103.7L1100.7 101.0L1096.0 89.7L1094.0 86.3L1089.0 79.7L1081.3 72.0L1070.7 64.0L1061.0 58.3L1050.3 53.0L1049.7 53.0L1039.0 48.0L1038.0 48.0L1036.3 47.0L1017.0 40.0L1016.0 40.0L1007.0 37.0L1005.7 37.0L1003.3 36.0L1002.0 36.0L992.7 33.0L987.3 32.0L984.7 31.0ZM1382.7 62.0L1379.0 60.0L1369.0 56.0L1366.0 54.3L1364.3 54.0L1348.7 47.0L1345.3 46.0L1326.7 37.7L1312.7 32.0L1309.7 30.3L1308.0 30.0L1288.0 20.7L1281.7 18.3L1280.3 22.3L1280.3 24.0L1279.3 26.7L1279.3 28.7L1278.3 31.3L1278.3 33.3L1277.3 36.3L1277.3 38.0L1276.7 39.3L1275.0 47.3L1273.3 52.3L1273.3 53.7L1272.3 56.0L1272.3 57.0L1271.3 59.3L1271.3 60.7L1270.7 61.7L1270.3 64.0L1269.3 66.3L1269.3 67.7L1266.3 76.3L1266.0 78.3L1265.3 79.3L1264.3 83.7L1260.3 94.0L1260.3 95.0L1259.3 97.0L1258.3 101.0L1253.3 114.0L1253.3 115.0L1249.3 125.3L1249.3 126.3L1244.3 137.7L1240.3 148.7L1238.3 152.3L1234.3 162.7L1233.3 164.0L1233.3 165.0L1234.7 165.7L1237.0 165.7L1252.7 156.3L1254.7 154.7L1263.7 149.3L1289.7 131.3L1292.7 128.7L1312.7 113.7L1324.3 103.7L1328.0 101.0L1339.3 90.3L1346.0 84.7L1356.0 75.0L1360.3 73.7L1362.0 72.7L1363.0 72.7L1364.7 71.7L1365.7 71.7L1366.7 71.0L1369.3 70.3L1380.0 66.0L1382.3 64.3L1383.0 63.0ZM1122.0 2.0L1121.7 2.3L1121.7 4.0L1124.3 13.7L1124.3 15.3L1126.3 25.0L1126.3 28.3L1127.0 31.7L1127.0 36.3L1127.3 36.7L1127.3 177.3L1128.0 178.0L1128.7 177.7L1131.7 177.7L1132.0 177.3L1138.3 176.7L1142.7 175.7L1145.0 175.7L1149.7 174.7L1159.7 173.7L1164.0 172.7L1166.3 172.7L1168.3 172.0L1173.0 171.7L1175.0 171.0L1180.3 170.7L1182.3 170.0L1187.3 169.7L1195.7 168.0L1208.3 166.7L1208.7 166.3L1214.0 165.7L1214.3 165.3L1214.3 99.3L1214.7 99.0L1214.7 88.3L1214.3 88.0L1214.3 82.0L1214.7 81.7L1214.3 53.3L1214.7 53.0L1214.7 49.0L1214.3 48.7L1214.3 43.7L1215.0 41.3L1215.0 38.7L1216.0 35.0L1218.0 31.3L1233.0 18.3L1234.7 15.7L1234.7 14.3L1234.0 13.7L1231.7 13.7L1228.7 13.0L1224.7 13.0L1224.3 12.7L1221.7 12.7L1218.3 12.0L1214.3 12.0L1214.0 11.7L1211.0 11.7L1210.7 11.3L1199.0 10.7L1196.0 10.0L1181.0 9.0L1177.7 8.3L1168.3 7.7L1165.7 7.0L1153.0 6.0L1148.0 5.0L1144.7 5.0L1139.7 4.0L1133.0 3.7L1130.7 3.0L1128.0 3.0L1126.0 2.3ZM449.0 49.7L448.7 49.0L414.7 27.0L413.7 26.0L411.7 25.0L410.7 24.0L408.7 23.0L407.7 22.0L396.7 15.0L389.3 9.7L374.7 0.0L373.3 0.7L352.0 22.0L336.7 36.7L153.3 37.0L151.3 36.0L150.3 36.0L148.3 35.0L147.3 35.0L146.3 34.3L143.7 33.7L142.7 33.0L141.7 33.0L137.3 31.0L136.3 31.0L134.7 30.0L131.0 29.0L123.7 26.0L122.7 26.0L121.0 25.0L112.0 22.0L105.7 19.3L103.0 18.7L99.7 17.0L96.0 16.0L94.3 15.0L90.7 14.0L89.0 13.0L78.0 9.0L76.3 8.0L75.3 8.0L73.7 7.0L72.7 7.0L69.3 5.7L68.7 6.3L68.7 7.7L69.0 8.0L69.3 25.7L69.7 26.0L70.0 37.0L70.3 37.3L70.3 184.7L70.0 185.0L70.0 189.3L69.7 189.7L69.0 203.7L68.3 206.7L68.3 211.7L68.7 212.0L73.3 211.7L75.0 211.0L78.3 210.7L81.7 209.7L83.3 209.7L85.0 209.0L88.3 208.7L90.0 208.0L93.3 207.7L96.7 206.7L98.7 206.7L102.3 205.7L104.3 205.7L107.7 204.7L109.7 204.7L113.3 203.7L115.3 203.7L125.7 201.7L128.0 201.7L132.0 200.7L141.0 199.7L145.7 198.7L150.7 198.3L153.3 197.7L153.7 197.0L153.7 177.3L154.7 176.3L340.0 176.3L341.0 177.7L341.0 179.3L340.7 179.7L341.0 189.7L340.7 190.0L340.7 197.7L340.3 198.0L340.7 198.3L340.7 203.3L341.0 203.7L349.0 202.7L353.3 201.7L355.3 201.7L358.7 200.7L361.3 200.7L363.0 200.0L367.0 199.7L369.3 199.0L381.3 197.7L391.7 195.7L405.0 194.3L407.0 193.7L409.7 193.7L414.0 192.7L416.3 192.7L416.7 192.3L425.0 191.3L426.0 190.3L426.0 71.3L426.3 71.0L426.3 69.3L427.0 68.0L430.7 64.7L447.7 52.3L449.0 51.0ZM153.7 49.7L155.3 48.7L339.7 48.7L340.3 49.0L341.0 50.0L341.0 154.7L340.7 155.0L340.7 163.0L340.0 163.7L338.3 163.7L338.0 164.0L154.7 164.0L153.7 163.0L153.7 132.7L153.3 132.3L153.3 125.3L153.7 125.0L153.7 62.7L153.3 62.3Z"}};

;
window.SHAPES = {"girl_hit": "url(data:image/webp;base64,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)", "girl_back": "url(data:image/webp;base64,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)", "girl_guard": "url(data:image/webp;base64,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)", "girl_idle": "url(data:image/webp;base64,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)", "boy_hit": "url(data:image/webp;base64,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)", "boy_back": "url(data:image/webp;base64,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)", "boy_guard": "url(data:image/webp;base64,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)", "boy_idle": "url(data:image/webp;base64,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)"};

;
'use strict';
/* Japanese, looked up by the English: numbers are written # in the key and {0}, {1} where they go */
(function (root) { root.JA = {
 "CALL": "呼ぶ",
 "KNOCK": "叩く",
 "HIDE": "隠れる",
 "POINT": "指す",
 "LOOK": "見る",
 "THROW": "投げる",
 "BITE": "噛む",
 "KICK": "蹴る",
 "CUT": "切る",
 "PUSH": "押す",
 "HOLD": "抱く",
 "CLOSE": "閉める",
 "WAIT": "待つ",
 "LAUGH": "笑う",
 "BREATHE": "息する",
 "SCATTER": "撒く",
 "HUM": "歌う",
 "COUNT": "数える",
 "BURN": "燃やす",
 "SLAM": "割る",
 "LOCK": "閉ざす",
 "DREAM": "夢見る",
 "PRICK": "刺す",
 "KNEAD": "こねる",
 "LIE": "騙す",
 "LEAN": "甘える",
 "WAVE": "振る",
 "RUN": "走る",
 "SCREAM": "叫ぶ",
 "REMEMBER": "憶える",
 "FORGET": "忘れる",
 "TRADE": "換える",
 "EMPTY": "空の",
 "HARD": "思いきり",
 "A WHILE": "しばらく",
 "TWICE": "二度",
 "AROUND": "ぐるりと",
 "AWAY": "遠くへ",
 "BACK": "仕返しに",
 "DOWN": "とことん",
 "OFF": "すっぱり",
 "THROUGH": "向こうへ",
 "TIGHT": "ぎゅっと",
 "QUIETLY": "そっと",
 "ALL NIGHT": "一晩中",
 "OUT LOUD": "大声で",
 "SLOWLY": "ゆっくり",
 "EVERYWHERE": "あちこち",
 "ALONG": "つられて",
 "AGAIN": "もう一度",
 "BRIGHT": "赤々と",
 "SHUT": "ばたんと",
 "INSIDE": "内側で",
 "ON": "まだまだ",
 "DEEP": "深く",
 "TOGETHER": "一緒に",
 "BADLY": "下手に",
 "ON ME": "この身に",
 "GOODBYE": "さよなら",
 "HOME": "家まで",
 "FOREVER": "ずっと",
 "EVERYTHING": "ぜんぶ",
 "ME": "自分を",
 "PLACES": "居場所を",
 "AT THE DOOR": "戸口で",
 "EVERY NAME": "名前を",
 "CHAIR": "椅子",
 "Your first two tears or swaps each fight are free.": "破るのも入れ替えも、毎戦2回まで針なし",
 "First #+ card you sew each turn, costs # less.": "毎ターン最初に縫う{0}以上の札が{1}安い",
 "CRUMB": "パンくず",
 "BOILED-DRY KETTLE": "空焚きのやかん",
 "THE UMBRELLA SHE LEFT": "あの子が置いていった傘",
 "PLATE FOR TWO": "ひとつ多い皿",
 "UNSENT LETTER": "出せなかった手紙",
 "TEN BIRTHDAY CAKES": "十年分の誕生日ケーキ",
 "THE CLOCK THAT SAYS SOON": "もうすぐと言う時計",
 "THE WAITING HOUND": "戸口で待つ犬",
 "BOOTS NOBODY RETURNED": "返されなかった軍靴",
 "A CHESTFUL OF TIN": "胸いっぱいのブリキ",
 "THE ROLL CALL": "点呼簿",
 "CRACKED BUGLE": "音の外れたラッパ",
 "THE CROPPED PHOTO": "半分切られた集合写真",
 "TIN WREATH": "ブリキの花輪",
 "HIS OWN STATUE": "広場の銅像",
 "THE MAP WITH RED PINS": "赤い画鋲の地図",
 "THE COAT WITH NOBODY IN IT": "誰も着ていない外套",
 "WARM BUN": "あつあつのパン",
 "Draw # more on the first turn.": "最初のターン、{0}枚多く引く",
 "CLEAN APRON": "きれいなエプロン",
 "Start each fight with # Block.": "防御{0}で戦いを始める",
 "TIN WHISTLE": "ブリキの笛",
 "Start each fight with # Strength.": "力{0}で戦いを始める",
 "THIMBLE": "指ぬき",
 "Start each fight with # Thorns.": "トゲ{0}で戦いを始める",
 "PEPPER POT": "胡椒びん",
 "Enemies start each fight Vulnerable #.": "敵はみんな脆弱{0}から始まる",
 "BENT NEEDLE": "曲がった針",
 "One more needle on the first turn.": "最初のターン、針が1本多い",
 "RED THREAD": "赤い糸",
 "Sewing gives # Block.": "縫うたびに防御{0}",
 "PAPER LANTERN": "紙の提灯",
 "# more Energy on the first turn.": "最初のターン、気力が{0}多い",
 "MUSIC BOX": "オルゴール",
 "Every third card each turn deals # to everyone.": "毎ターン、3枚目の札で敵全員に{0}ダメージ",
 "PLUM JAM": "すもものジャム",
 "Heal # after each fight.": "戦いのあと、体力が{0}戻る",
 "HOLED PURSE": "穴のあいた財布",
 "Find # more buttons after each fight.": "戦いのあと、ボタンを{0}個多く拾う",
 "DOUGH CROWN": "パン生地の冠",
 "# more Energy every turn. Draw # fewer.": "毎ターン気力が{0}多い。引く札は{1}枚減る",
 "CRACKED MIRROR": "ひびの入った鏡",
 "Card rewards show a fourth card. Lose # max HP.": "選べる札が4枚になる。最大体力が{0}減る",
 "ONE RED SHOE": "片方だけの赤い靴",
 "Draw # fewer on the first turn. Someone is looking for it.": "最初のターン、引く札が{0}枚減る。誰かが探している",
 "BUGLE MOUTHPIECE": "ラッパの吹き口",
 "# less Energy on the first turn. It belongs to somebody.": "最初のターン、気力が{0}減る。人のものだ",
 "He gives it to the tower. The bread is very sweet today.": "彼はそれを塔にあずけた。今日のパンはやけに甘い。",
 "He sits by the door until morning.": "戸口に座ったまま、朝になった。",
 "The ninth cake. Nobody blows out the candles.": "九つ目のケーキ。ろうそくを吹き消す人はいない。",
 "Someone saw her at the harbour. It was not her.": "港で見かけたと聞いて、行ってみた。別の子だった。",
 "He writes a letter. He has nowhere to send it.": "手紙を書いた。送り先がわからない。",
 "Her umbrella is still behind the door. When it rains he gets wet.": "あの子の傘はまだ戸の裏にある。雨の日、彼は濡れて出かける。",
 "He still bakes for two.": "今日もふたり分焼いた。",
 "He fixes the doorbell. In case she rang and it was broken.": "呼び鈴を直した。鳴らしたのに、壊れていたのかもしれないから。",
 "\"Just a little trip,\" he tells the customers.": "客に聞かれると、ちょっと旅行にね、と答えた。",
 "He leaves the door unlocked.": "鍵はかけなかった。",
 "The soup has been warmed three times.": "スープを三度温めなおした。",
 "That morning.": "あの朝。",
 "Hm. It looks hungry.": "うーん……お腹すいてそう。",
 "Do not look at me like that.": "そんな目で見ないでよ。",
 "Somebody threw this away.": "これも、誰かが捨てたのかな。",
 "You have been waiting too?": "あなたも、誰か待ってるの？",
 "Let me through? Please?": "ちょっと通して。ね？",
 "These two get along.": "この二枚、気が合うみたい。",
 "Wrong half. Better, though.": "あ、違う半分。でも、こっちのがいいや。",
 "Good idea. ...Whose idea was that?": "名案だね。……誰の案だっけ。",
 "Do not come undone, all right?": "ほどけないでね。",
 "Tiny stitches. So it will not notice.": "細かく縫えば、気づかれないよね。",
 "Ow.": "いたっ。",
 "I am fine. I am fine.": "平気、平気。",
 "Mind the skirt!": "スカート引っぱらないで！",
 "That was my good sleeve.": "あーあ、また袖が……",
 "I can sew that. I can sew that.": "縫える縫える。まだ縫える。",
 "Sorry.": "ごめんね。",
 "It got quiet.": "静かになった。",
 "You can rest now.": "もう待たなくていいよ。",
 "I will remember you. Promise.": "忘れないよ。ほんとに。",
 "Did it hurt?": "さっきの、痛かった？",
 "The tower does not mind. I think.": "塔も怒らない……よね。",
 "There. That way is closer.": "よし、こっちのが近い。",
 "It was going to come loose anyway.": "どうせ取れかけてたし。",
 "Somebody drew this map by hand.": "この地図、誰が描いたんだろ。",
 "Sorry, map.": "地図さん、ごめん。",
 "Two cups. I only took one.": "カップがふたつ。飲んだのは、ひとつだけ。",
 "Still hot.": "まだあったかい。",
 "My feet hurt.": "足、くたくた。",
 "Just until it goes cold.": "お茶が冷めるまで。",
 "It smells like somebody I know.": "知ってる人のにおいがする。",
 "Stay there. I mean it.": "来ないで。本気だからね。",
 "Hungry, are you?": "腹減ってんのか。",
 "Who leaves a thing like this lying around.": "誰だよ、こんなとこに置いたの。",
 "Fine. Come on, then.": "いいぜ、来いよ。",
 "Somebody is waiting for me at home. I think.": "家で待ってるやつがいるんだ。……たぶん。",
 "It holds.": "まあ、使えりゃいい。",
 "See? Fine.": "ほら、いけるだろ。",
 "I do not sew like that. ...Who taught me?": "俺の縫い方じゃないな。……誰に教わったんだ？",
 "Crooked. It will do.": "曲がった。まあいいか。",
 "Ow. Finger.": "って、指刺した。",
 "Tch.": "ちっ。",
 "Just a scratch.": "かすり傷だ。",
 "Hit me, then. That is fine.": "殴るなら俺にしとけ。",
 "Again? Really?": "まだやるのか？",
 "Behind me. ...Right, nobody is.": "後ろにいろ。……って、誰もいないか。",
 "Go to sleep.": "もういい。寝ろ。",
 "Next.": "次。",
 "Not bad, you.": "なかなかやるな、おまえ。",
 "Sorry about that.": "悪かったな。",
 "You held on a long time.": "よくここまで持ったよ。",
 "Pulled a bit hard.": "ちょっと力入れすぎた。",
 "Shortcut.": "近道だ。",
 "Nobody saw that.": "誰も見てないよな。",
 "If it will not come to me, I will pull it.": "来ないなら、こっちに引っぱるまでだ。",
 "I will put it back. Later.": "あとで貼っとく。",
 "Two cups. Who is the other one for?": "カップがふたつ。もうひとつは誰のだ？",
 "One minute.": "一分だけ。",
 "Too sweet. ...Who takes it this sweet?": "甘すぎだろ。……誰だっけ、こんな甘いの飲むの。",
 "I poured the other one too. Habit.": "つい、もうひとつにも注いじまった。",
 "Five more minutes and I go.": "あと五分したら行く。",
 "THE QUEUE": "行列",
 "Everyone here is in line. Everyone is smiling. Nobody knows what it is for.": "みんな並んでいる。みんな笑っている。何の列かは誰も知らない。",
 "Line up": "並んでみる",
 "Lose # HP. Mend one half of a card.": "体力を{0}失い、札の半分を繕う",
 "Ask what it is for": "何の列か聞く",
 "Gain # buttons.": "ボタン{0}個",
 "They all stop smiling at once. Someone presses their place money into your hand.": "みんな一斉に真顔になった。誰かが場所代をこっそり握らせてきた。",
 "THE PAINTED DOOR": "絵に描いた扉",
 "The bell is ringing. The door is only painted on.": "呼び鈴が鳴っている。扉は壁に描いた絵だ。",
 "Answer it": "出てみる",
 "Heal #. Take an Empty Chair.": "体力が{0}戻る。「空の椅子」が1枚増える",
 "Nobody. It is warm on the other side, though.": "誰もいない。でも、向こう側はあたたかかった。",
 "Let it ring": "鳴らせておく",
 "Take a random item. Lose # HP.": "何か1つ手に入る。体力を{0}失う",
 "It rings until your ears hurt. Then something drops off the wall.": "耳が痛くなるまで鳴って、壁から何か落ちてきた。",
 "RAIN, UPWARD": "のぼる雨",
 "It is raining from the floor. A man holds out his umbrella.": "床から空へ雨が降る。男が傘を差し出してきた。",
 "\"There is room for all three of us,\" he says.": "「三人なら入れますよ」",
 "Get under": "入れてもらう",
 "Heal #.": "体力が{0}戻る",
 "Take the umbrella": "傘をもらう",
 "Gain an uncommon card.": "珍しい札を1枚",
 "He keeps smiling, dripping wet.": "男はずぶ濡れのまま、まだ笑っている。",
 "TWO BUNS": "ふたつのパン",
 "One is still warm. The other has your name on it in icing.": "片方はまだ温かい。片方には、砂糖であなたの名前。",
 "The warm one": "温かいほう",
 "The one with your name": "名前のあるほう",
 "Lose # max HP. Gain a rare card.": "最大体力が{0}減る。とても珍しい札を1枚",
 "It tastes like the last time.": "前と同じ味がした。",
 "THE SCALE": "天秤",
 "It wants something from you. It is not picky.": "何かよこせと言っている。何でもいいらしい。",
 "Put a card on it": "札を載せる",
 "Remove a card.": "札を1枚手放す",
 "Put your hand on it": "手を載せる",
 "Take something strong that has a price.": "強くていわくつきの品を得る",
 "Walk on": "行こう",
 "Nothing.": "何も起きない",
 "A ROOM": "ある部屋",
 "A chair, facing the wall.": "壁を向いた椅子がひとつ。",
 "No. Facing you.": "違う。こっちを向いている。",
 "Feels like someone is watching. I do not mind it.": "誰かに見られてる気がする。嫌じゃないけど。",
 "Somebody sat here. The seat is still warm.": "さっきまで誰か座ってたんだ。まだ温かい。",
 "Go on": "先へ",
 "There are two sets of footprints in the dust.": "埃の上に、足跡がふたり分。",
 "One of them is yours.": "ひとつは自分のだ。",
 "Did I leave that mark last time?": "この跡、前に来たときのかな。",
 "Small feet. Walking right next to mine.": "小さい足跡。俺のすぐ隣を歩いてる。",
 "ECHO": "こだま",
 "Someone who looks like you is sitting on the stairs. They did not get further than this.": "あなたそっくりの人が階段に座っている。ここまでしか来られなかったのだ。",
 "They hold out what they have left.": "残ったものを差し出してきた。",
 "THE OTHER HALF": "半分当て",
 "A child with two faces holds up half a card.": "顔がふたつある子どもが、半分だけの札を掲げている。",
 "\"Which half does it belong to?\"": "「これのもう半分、どーれだ」",
 "LOST AND FOUND": "落とし物預かり所",
 "One red shoe, child size. The tag says: TEN YEARS. NOT COLLECTED.": "小さな赤い靴が片方。札には「十年、引き取りなし」。",
 "Take it": "持っていく",
 "Draw # fewer cards on the first turn of each fight.": "毎戦、最初のターンに引く札が{0}枚減る",
 "It weighs more than it should.": "見た目よりずっと重い。",
 "Leave it": "戻しておく",
 "SALT": "しょっぱいパン",
 "Give it back to him.": "彼に返した。",
 "ONE TOO MANY": "ひとつ多い皿",
 "Keep it for yourself.": "自分で持っていた。",
 "COMING!": "はーい！",
 "The lost and found has the other shoe. Carry it to the door.": "預かり所にもう片方の靴がある。戸口まで持っていくこと。",
 "CAPTAIN MOSS": "モス大尉",
 "He owed the whole company money. Everyone remembers how much.": "中隊全員に借金があった。額は全員が覚えている。",
 "LIEUTENANT BRANDT": "ブラント中尉",
 "He always said the soup was fine. It was never fine.": "スープはうまいと言い張った。うまかったことは一度もない。",
 "SERGEANT PIKE": "パイク軍曹",
 "Shaved every morning. Even when there was no water.": "毎朝ひげを剃った。水がなくても剃った。",
 "OLLIE THE COOK": "炊事係のオリー",
 "He kept a hen. Nobody was allowed to look at it hungrily.": "めんどりを飼っていた。物欲しそうに見ると怒られた。",
 "CORPORAL HALE": "ヘイル伍長",
 "He snored. They drew lots for the bed next to his.": "いびきがひどい。隣の寝台はくじ引きだった。",
 "TAM THE DRIVER": "運転手のタム",
 "Heard a song once and could whistle it back.": "一度聞いた歌は、もう口笛で吹けた。",
 "ROSA THE MEDIC": "衛生兵のローザ",
 "She cut everyone’s hair. It was all the same haircut.": "全員の髪を切ってくれた。全員同じ髪型になった。",
 "PRIVATE FINN": "フィン二等兵",
 "Bet his boots at cards. Won three left ones.": "靴を賭けて札遊び。左足ばかり三つ勝った。",
 "THE TWINS": "双子",
 "They answered for each other. The general never noticed.": "点呼は互いに代返していた。将軍は最後まで気づかなかった。",
 "PRIVATE WICK": "ウィック二等兵",
 "Wrote home on Sundays. Never learned to spell “safely”.": "日曜には家に手紙。「無事」の字をいつも間違えた。",
 "PIP THE BUGLER": "ラッパ手のピップ",
 "He said he was nineteen. The general wrote down nineteen.": "十九だと言うので、将軍は十九と書いた。",
 "THE LAST LINE": "最後の行",
 "It is the general’s own name. In his own hand.": "将軍の名前だ。本人の字で書いてある。",
 "A bugle mouthpiece. The tag says: PIP, #. The # is crossed out.": "ラッパの吹き口。札には「ピップ、十九歳」。十九に線が引いてある。",
 "# less Energy on the first turn of each fight.": "毎戦、最初のターンの気力が{0}減る",
 "It is still warm, like somebody just stopped playing.": "まだ温かい。さっきまで吹いていたみたいに。",
 "FORTY DOORS": "四十の扉",
 "Give the general his book back.": "将軍に名簿を返した。",
 "ONE MORE MEDAL": "勲章もうひとつ",
 "Keep the book for yourself.": "名簿は自分で持っていた。",
 "PRESENT": "はい",
 "The bugler lost something on the second floor.": "ラッパ手が二階で落とし物をしたらしい。",
 "APPLAUSE": "拍手",
 "A full theatre, clapping. The stage is empty.": "満員の客席が拍手している。舞台には何もない。",
 "Nobody wants to be the first one to stop.": "最初にやめる人にはなりたくないらしい。",
 "Clap along": "一緒に叩く",
 "Lose # HP. Gain # buttons.": "体力を{0}失い、ボタン{1}個",
 "Your hands sting. People throw buttons at you for it.": "手がひりひりする。客席からボタンが飛んできた。",
 "Stop first": "最初にやめる",
 "One by one the others put their hands down. Somebody says thank you.": "ひとり、またひとりと手を下ろした。誰かが小さく、ありがとうと言った。",
 "NIGHT WATCH": "夜番",
 "A lantern on a post, still burning. Beside it a note: BACK IN FIVE MINUTES.": "柱の灯りがまだついている。そばに書き置き。「五分で戻る」",
 "The paper is very yellow.": "紙はすっかり黄ばんでいる。",
 "Take the watch": "代わりに立つ",
 "Nobody comes to relieve you. You fill the lamp before you go.": "交代は来なかった。灯りに油を足して、その場を離れた。",
 "Take the lamp": "灯りをもらう",
 "It is darker behind you now.": "後ろが少し暗くなった。",
 "FIELD POST": "軍事郵便",
 "A sack of letters from home. All of them opened, none of them delivered.": "家からの手紙がひと袋。どれも封は切られ、どれも届いていない。",
 "Read one": "一通読む",
 "“The dog has learned to open the door. Come and see.”": "「犬が戸を開けるようになりました。見に帰っておいで」",
 "Look for money": "金を探す",
 "Gain # buttons. Take an Empty Chair.": "ボタン{0}個。「空の椅子」が1枚増える",
 "It was for a new pair of shoes. The letter said so.": "新しい靴を買うお金だった。手紙にそう書いてあった。",
 "THREE LEFT BOOTS": "左の軍靴が三つ",
 "A card table, four hands dealt. Three of the players are only hands.": "札の配られた卓に、四人分の席。三人は手しか見えない。",
 "\"Sit down, sit down. I have boots to bet.\"": "「座った座った。賭けるもんなら靴がある」",
 "Play a round": "一勝負",
 "Pay # buttons. Take a random item.": "ボタン{0}個を払い、何か1つ手に入る",
 "He lets you win. He is bad at hiding it.": "わざと負けてくれた。芝居が下手だ。",
 "Let him win": "勝たせてやる",
 "He is so happy that he forgets to take the boots.": "喜びすぎて、靴を持っていくのを忘れている。",
 "A SPARE MEDAL": "余った勲章",
 "A man at a desk pins medals on whoever walks past.": "机の男が、通る人に片っぱしから勲章をつけている。",
 "\"What did you do?\" \"Does not matter. Stand still.\"": "「何かしましたっけ」「どうでもいい。動くな」",
 "Stand still": "じっとする",
 "Lose # HP. Take something strong that has a price.": "体力を{0}失い、強いけれどいわくつきの品が手に入る",
 "It is heavier than it looks. The pin went through the shirt.": "見た目より重い。ピンがシャツの下まで刺さった。",
 "Give it back": "返す",
 "Gain # max HP.": "最大体力が{0}増える",
 "\"Nobody has ever given one back,\" he says, and does not know where to put it.": "「返されたのは初めてだ」男は勲章を持ったまま、置き場に困っている。",
 "THE BROKEN BRIDGE": "途切れた橋",
 "A bridge that stops in the middle. On the far side somebody is waving.": "途中でなくなっている橋。向こう岸で誰かが手を振っている。",
 "Wave back": "振り返す",
 "They wave harder. Then they go home.": "もっと大きく振って、それから家に帰っていった。",
 "Jump": "跳ぶ",
 "Lose # HP. Gain a rare card.": "体力を{0}失い、とても珍しい札を1枚",
 "There is nobody on this side either. Only a glove on a stick.": "こっちにも誰もいない。棒に手袋がかぶせてあるだけ。",
 "A MADE BED": "整えた寝台",
 "Forty beds. Thirty-nine are made.": "寝台が四十。三十九はきちんと整っている。",
 "The last one is still warm.": "最後のひとつは、まだ温かい。",
 "I hope whoever it was slept well.": "ぐっすり眠れたんならいいな。",
 "He overslept. Good for him.": "寝坊したな。いいことだ。",
 "Hits harder": "もっと強く",
 "+# Block": "防御+{0}",
 "Twice, a bit weaker": "2回、少し弱く",
 "Draw #, a bit weaker": "{0}枚引く、少し弱く",
 "Much stronger, once per fight": "ずっと強い、1戦1回",
 "Vulnerable #": "脆弱{0}",
 "Weak #": "弱体{0}",
 "Ignores Block": "防御を無視",
 "Stays in hand": "手札に残る",
 "Costs # less, weaker": "{0}安い、弱め",
 "Again next turn, weaker": "次のターンにもう1回、弱め",
 "To all enemies": "敵全員に",
 "Next turn, much stronger": "次のターンに、ずっと強く",
 "To all enemies, +# to all": "敵全員に、さらに{0}ずつ",
 "Next hit +#": "次の一撃+{0}",
 "Back on top of the draw pile": "山札の上に戻る",
 "Costs # more, nearly double": "{0}高い、ほぼ倍",
 "+# Thorns": "トゲ+{0}",
 "Gain # Energy, weaker": "気力+{0}、弱め",
 "Extra on Vulnerable": "脆弱な敵に強い",
 "Nearly double, you get Vulnerable": "ほぼ倍、自分が脆弱に",
 "Next hits on you −#": "受ける一撃ごとに−{0}",
 "Draw #, once per fight": "{0}枚引く、1戦1回",
 "+# Block, cleanse": "防御+{0}、不調を消す",
 "Every turn, once played": "出したら毎ターン",
 "Uses all Energy, once each": "残り気力の分だけくり返す",
 "Nearly double, lose # HP": "ほぼ倍、体力−{0}",
 "One more needle": "針+1",
 "Half as good, once per fight": "効果は半分、1戦1回",
 "Stays in hand, stronger": "手札に残る、強め",
 "Stronger, draw #": "強め、{0}枚引く",
 "Deal #.": "{0}ダメージ。",
 "Deal # to all.": "敵全員に{0}ダメージ。",
 "Deal # per card played this turn.": "このターン出した札1枚ごとに{0}ダメージ。",
 "Deal # to all per card played this turn.": "このターン出した札1枚ごとに、敵全員に{0}ダメージ。",
 "Deal #. Block as much.": "{0}ダメージ。与えた分だけ防御。",
 "Deal # to all. Block as much.": "敵全員に{0}ダメージ。与えた分だけ防御。",
 "Block #.": "防御{0}。",
 "Block # per card in hand.": "手札1枚ごとに防御{0}。",
 "Next hit +#.": "次の一撃+{0}。",
 "Vulnerable #.": "脆弱{0}。",
 "Vulnerable # to all.": "敵全員に脆弱{0}。",
 "Weak #.": "弱体{0}。",
 "Weak # to all.": "敵全員に弱体{0}。",
 "Fade #.": "色あせ{0}。",
 "Fade # to all.": "敵全員に色あせ{0}。",
 "You get Weak #.": "自分に弱体{0}。",
 "Draw #.": "{0}枚引く。",
 "Gain # Energy.": "気力+{0}。",
 "+# Strength.": "力+{0}。",
 "+# Thorns.": "トゲ+{0}。",
 "Take # back from the discard.": "捨て札から{0}枚戻す。",
 "Lose # HP.": "体力を{0}失う。",
 "You get Vulnerable #.": "自分に脆弱{0}。",
 "Cleanse.": "不調を消す。",
 "Hits on you −#.": "受ける一撃ごとに−{0}。",
 "+# needle.": "針+{0}。",
 "Strip its Block and Strength.": "相手の防御と力をはぎ取る。",
 "Sew it to a card. Waits one turn.": "ほかの札に縫って使う。1ターンだけ待ってくれる。",
 "Next turn: ": "次のターン：",
 "Every turn: ": "毎ターン：",
 "+# per card in hand.": "手札1枚ごとに+{0}。",
 "+# per card sewn this fight.": "この戦いで縫うたびに+{0}。",
 "+# per card used up.": "使いきった札1枚ごとに+{0}。",
 "Much more below half HP.": "体力が半分を切ると強くなる。",
 "More as your first card.": "最初に出すと強い。",
 "Ignores Block.": "防御を無視。",
 "More on Vulnerable.": "脆弱な敵に強い。",
 "One more per Energy left. They cost # less this turn.": "残り気力の分だけ多く戻す。このターン、戻した札は{0}安い。",
 "Repeat per Energy left.": "残り気力の分だけくり返す。",
 "Stays in hand.": "手札に残る。",
 "Waits one turn.": "1ターンだけ待ってくれる。",
 "Goes on top of the draw pile.": "山札の上に戻る。",
 "Once per fight.": "1戦1回。",
 "Sew it into something.": "何かに縫いこもう。",
 "HIT": "打つ",
 "HIT ALL": "全員打つ",
 "PER CARD": "札ごと打つ",
 "ALL, PER CARD": "札ごと全員",
 "HIT + BLOCK": "打って防ぐ",
 "ALL + BLOCK": "全員打ち防ぐ",
 "BLOCK": "防ぐ",
 "BLOCK PER CARD": "手札ごと防ぐ",
 "NEXT HIT": "次の一撃",
 "VULNERABLE": "脆弱",
 "ALL VULNERABLE": "全員脆弱",
 "WEAK": "弱体",
 "ALL WEAK": "全員弱体",
 "FADE": "色あせ",
 "ALL FADE": "全員色あせ",
 "HEAL": "回復",
 "DRAW": "引く",
 "ENERGY": "気力",
 "STRENGTH": "力",
 "THORNS": "トゲ",
 "TAKE BACK": "戻す",
 "SOFTER HITS": "軽くする",
 "NEEDLES": "針",
 "NEEDLE": "針",
 "LATER: ": "次に",
 "EACH TURN: ": "毎回",
 "Draw #": "{0}枚引く",
 "Block #": "防御{0}",
 "Deal #": "さらに{0}",
 "Lose # HP": "体力−{0}",
 "Strip Block": "防御をはぐ",
 "One use": "1戦1回",
 "Block +#": "防御+{0}",
 "Draw +#": "{0}枚引く",
 "Fade +#": "色あせ{0}",
 "Fade to all +#": "全員に色あせ{0}",
 "Weak +#": "弱体{0}",
 "Vulnerable +#": "脆弱{0}",
 "Thorns +#": "トゲ+{0}",
 "Energy +#": "気力+{0}",
 "Damage +#": "さらに{0}",
 "Damage to all +#": "全員にさらに{0}",
 "Strength +#": "力+{0}",
 "HP +#": "体力+{0}",
 "Needle +#": "針+{0}",
 "From discard +#": "捨て札から{0}枚",
 "Softer hits +#": "受ける一撃−{0}",
 "Nearly double": "ほぼ倍",
 "Stronger": "強め",
 "Weaker": "弱め",
 "Costs # more": "{0}高い",
 "Costs # less": "{0}安い",
 "# times": "{0}回",
 "Every enemy": "敵全員",
 "Better on a sewn card": "縫った札だと強い",
 "+# per card sewn this fight": "この戦いで縫うたび+{0}",
 "+# per card used up": "使いきった札ごとに+{0}",
 "Better below half HP": "体力が半分未満で強い",
 "Better as your first card": "最初に出すと強い",
 "+# per card in hand": "手札1枚ごとに+{0}",
 "Better on Vulnerable": "脆弱な敵に強い",
 "Cleanse": "不調を消す",
 "You get Vulnerable": "自分が脆弱に",
 "Next turn": "次のターンに",
 "Again next turn": "次のターンにも少し",
 "Back on top of the pile": "山札の上に戻る",
 "Every turn": "毎ターン",
 "Once per fight": "1戦1回",
 "KNOCK HARD": "ノック",
 "HIDE A WHILE": "かくれんぼ",
 "THAT ONE": "あれだ",
 "LOOK AROUND": "きょろきょろ",
 "THROW IT AWAY": "投げ捨てる",
 "BITE BACK": "噛みつき返す",
 "KICK IT DOWN": "蹴破る",
 "CUT IT OFF": "縁切り",
 "PUSH THROUGH": "ひと押し",
 "HOLD TIGHT": "ぎゅっと抱く",
 "CLOSE IT QUIETLY": "そっと閉める",
 "WAIT ALL NIGHT": "夜どおし待つ",
 "LAUGH OUT LOUD": "大笑い",
 "BREATHE SLOWLY": "ひと息つく",
 "HUM ALONG": "鼻歌",
 "COUNT AGAIN": "数えなおす",
 "BURN BRIGHT": "よく燃える",
 "SMASH A PLATE": "皿を割る",
 "LOCK IT IN": "内鍵",
 "DREAM ON": "まだ夢の中",
 "PRICK DEEP": "指を刺す",
 "KNEAD TOGETHER": "パンこね",
 "LIE BADLY": "下手な嘘",
 "LEAN ON ME": "もたれていいよ",
 "WAVE GOODBYE": "手を振る",
 "RUN HOME": "走って帰る",
 "REMEMBER IT ALL": "ぜんぶ思い出す",
 "FORGET ME": "忘れてくれ",
 "TRADE PLACES": "入れ替わる",
 "LEFT AT THE DOOR": "戸口の靴",
 "CALL EVERY NAME": "名前を呼ぶ",
 "EMPTY CHAIR": "空の椅子",
 "Sew it away": "縫いこもう",
 "Nothing here.": "何もない。",
 "DISCARD": "捨て札",
 "Hits you for #": "{0}ダメージくる",
 "Hits you for # ×#": "{0}ダメージ×{1}くる",
 "Blocks #": "防御{0}",
 "Gets stronger by #": "力+{0}",
 "Slips an Empty Chair into your cards": "あなたの札に「空の椅子」をまぜる",
 "# of your cards will cost # more until sewn": "次のターン、札{0}枚が{1}高くなる。縫えば直る",
 "Makes you Weak": "あなたを弱体にする",
 "Makes you Vulnerable": "あなたを脆弱にする",
 "You Fade #": "あなたに色あせ{0}",
 "Heals #": "体力が{0}戻る",
 "Tears your next hand and swaps the halves": "次の手札を破って、でたらめにつなぐ",
 "Ties your hands: # fewer needle next turn": "手を縛る。次のターン、針が{0}本減る",
 "Takes half again as much damage": "受けるダメージが1.5倍",
 "Deals a quarter less damage": "与えるダメージが4分の3",
 "Added to every hit": "すべての一撃にこの分を足す",
 "Added to the next attack": "次の攻撃にこの分を足す",
 "Whoever hits you takes this much": "殴ってきた相手がこの分痛い",
 "Each hit on you is this much smaller": "このターン受ける一撃がこの分軽い",
 "Loses this much each turn, then one less": "毎ターンこの分だけ体力が減り、数字も1減る",
 "Next": "次のターン",
 "Torn": "ちぎれ",
 "Stale": "ぱさぱさ",
 "Costs # more. Sew it to fix it.": "{0}高い。縫えば直る。",
 "the tags spill out": "名札がこぼれ落ちた",
 "IT CALLS THE ROLL": "点呼が始まる",
 "a big one": "大物だ",
 "Lay one on another: they trade halves, and what you sew hits harder. Click one: you can tear it.": "札を重ねると半分が入れ替わる。自分で縫った札は強い。1枚選べば、破ることもできる。",
 "the baker, that morning": "パン屋、あの朝",
 "the general, every night": "老将軍、毎晩",
 "Scratching inside": "扉をひっかく音",
 "Something big": "大物の気配",
 "The door": "あの扉",
 "Rest": "ひと休み",
 "Button seller": "ボタン売り",
 "Left behind": "忘れ物",
 "One year later": "一年後",
 "The tailor": "仕立て屋",
 "Lost and found": "落とし物",
 "Someone is there": "誰かいる",
 "Two ways": "分かれ道",
 "A game": "賭け",
 "An echo": "こだま",
 "An empty room": "空き部屋",
 "Cannot tell": "よく見えない",
 "Something is chewing": "何か食べている",
 "A kettle boiled dry": "空だきのやかん",
 "An umbrella by the door": "戸口に傘がある",
 "Plates rattling": "皿が鳴っている",
 "Unopened letters": "封を切らない手紙",
 "Crumbs under an umbrella": "傘の下にパンくず",
 "More than one is chewing": "食べているのは一匹じゃない",
 "Crumbs by the kettle": "やかんのそばにパンくず",
 "It smells of ten candles": "ろうそく十本のにおい",
 "It has not stopped ticking": "ずっと時計の音がする",
 "Boots, out of step": "そろわない靴音",
 "Something jingles": "じゃらじゃら鳴っている",
 "A name, then a step": "名前を呼んで、一歩",
 "Marching and jingling": "一歩ごとにじゃらり",
 "Half a photo": "写真の半分",
 "Names over a bugle": "ラッパの中で点呼",
 "Flowers made of tin": "ブリキの花",
 "A flat note, applause": "外れた音と拍手",
 "The band is lost": "楽隊が迷子",
 "A very large chin": "大きなあご",
 "Red pins on the floor": "床じゅう赤い画鋲",
 "THAT MORNING": "あの朝",
 "THAT EVENING": "あの晩",
 "LEFT": "左へ",
 "RIGHT": "右へ",
 "LEAVE IT": "やめておく",
 "The tower above slides over. Once per climb.": "上の塔がひと区画ずれる。破れるのは一度きり。",
 "TEAR THE MAP": "地図を破る",
 "THE BAKER": "パン屋",
 "HIS DAUGHTER": "パン屋の娘",
 "THE GENERAL": "老将軍",
 "THE BUGLER": "ラッパ手",
 "SOMEONE": "通りすがり",
 "SKIP": "とばす",
 "Mend which?": "どの札を繕う？",
 "LEAVE THEM": "いらない",
 "buttons": "ボタン",
 "You wait. Your feet hurt. At the front there is a needle on a string, and nobody behind you.": "並んだ。足が痛い。先頭には糸のついた針が一本。振り返ると、もう誰もいなかった。",
 "Which one?": "どれにする？",
 "HP": "体力",
 "max HP": "最大体力",
 "SIT DOWN": "ひと休み",
 "There is tea. Two cups of it.": "お茶が、ふたつ。",
 "Drink": "お茶を飲む",
 "You are not hurt.": "けがはしていない",
 "Mend": "繕う",
 "Make one half of a card better.": "札の半分を強くする",
 "THE TAILOR": "仕立て屋",
 "Nobody is wearing the coat. It bows anyway.": "誰も着ていない上着が、おじぎをした。",
 "It can sew two of your cards the other way round. For good.": "札二枚の半分を入れ替えて縫ってくれる。もう戻せない。",
 "Hand over two cards": "札を二枚渡す",
 "Swap their halves for the whole climb.": "この先ずっと、半分を入れ替える",
 "Not today": "またにする",
 "Which two?": "どの二枚？",
 "Red thread. Very neat.": "赤い糸。きれいな縫い目だ。",
 "LEFT BEHIND": "忘れ物",
 "Play": "やる",
 "Lose # buttons if wrong. The prize doubles.": "はずれたらボタン{0}個。当たるたび賞金は倍",
 "Which half was it printed with?": "もう半分はどれ？",
 "Wrong costs you #.": "はずれたら{0}個。",
 "\"No,\" says one face. The other one laughs.": "片方の顔が「はずれ」と言い、もう片方が笑った。",
 "\"Right.\" There are # buttons in its hand.": "「あたり」その手にボタンが{0}個。",
 "Again": "もう一回",
 "For #.": "次は{0}個",
 "Take them": "もらっておく",
 "Leave them be": "そっとしておく",
 "BUTTONS": "ボタン売り",
 "GONE": "売切",
 "LEAVE A CARD": "札を手放す",
 "The bird will eat it.": "この鳥が食べてくれる。",
 "LEAVE": "出る",
 "GIVE IT BACK": "返す",
 "He will know every name.": "名前をぜんぶ思い出す。",
 "KEEP IT": "持っておく",
 "He goes on being a hero. The card is yours.": "彼は英雄のまま。札はあなたのもの。",
 "He will remember her.": "あの子を思い出す。",
 "He stays happy. The card is yours.": "彼は幸せなまま。札はあなたのもの。",
 "THE MOUTHPIECE": "あの吹き口",
 "Put it on the last page.": "最後のページに置く。",
 "THE RED SHOE": "あの赤い靴",
 "Put it by the door.": "戸口に置く。",
 "YOUR CARDS": "手持ちの札",
 "Keep going": "続ける",
 "Sound on": "音：入",
 "Sound off": "音：切",
 "Back to title": "タイトルへ",
 "GO ON": "続きから",
 "CLIMB AGAIN": "もう一度のぼる",
 "CLIMB": "のぼる",
 "WHAT I KEPT": "手元に残ったもの",
 "SOUND ON": "音 入",
 "SOUND OFF": "音 切",
 "Wait.": "待って。",
 "SHE": "彼女",
 "HE": "彼",
 "There is a second name next to it. I cannot read it.": "隣にもうひとつ名前がある。読めない。",
 "WON": "勝",
 "CARDS": "枚",
 "Title": "タイトルへ",
 "Morning! Try this one. It came out sweet today.": "おはよう！ これ食べてみな。今日のは甘いぞ。",
 "You set two plates.": "お皿、ふたり分ですね。",
 "Did I?": "そうだっけ？",
 "Ha. I live alone. No idea why I keep doing that.": "はは、ひとり暮らしなのにな。なんでかいつもこうしちまう。",
 "You two are early today.": "今日はふたりとも早いねえ。",
 "...Two?": "……ふたり？",
 "Nobody ever looks up.": "誰も上を見ないんだ。",
 "Fine. I will go and see.": "よし、見てくる。",
 "So this is the inside.": "中って、こうなってるんだ。",
 "There is a name scratched into the first step.": "いちばん下の段に、名前が彫ってある。",
 "It is mine.": "わたしの名前。",
 "Two eggs. Two cups. Two chairs.": "卵がふたつ。カップがふたつ。椅子がふたつ。",
 "If I only make one, she will think I was not expecting her.": "ひとつしか作らなかったら、待ってなかったと思われちまう。",
 "He knew, back then.": "このころは、誰を待ってるかわかってたんだ。",
 "You are not guarding the door.": "番をしてるんじゃないんだね。",
 "You are making sure nobody leaves again.": "もう誰にも、出ていってほしくないだけ。",
 "Those shoes...": "あの靴……",
 "Dad, I am off.": "お父さん、いってきまーす。",
 "Mm.": "ああ。",
 "I will be back for dinner.": "晩ごはんには帰るね。",
 "Shut the door behind you. The dough will catch cold.": "戸、閉めてってくれ。生地が冷える。",
 "He did not turn around.": "彼は振り向かなかった。",
 "This is his. All ten years of it.": "これ、あの人のだ。十年分ぜんぶ。",
 "The bakery is closed the next day.": "次の日、パン屋は閉まっていた。",
 "The day after, the door is open. It stays open all night.": "その次の日、戸は開いていた。一晩中、開いたままだった。",
 "It is a bit salty today. Sorry.": "今日のはちょっとしょっぱいんだ。悪いね。",
 "She likes the heel of the loaf. Did I ever tell you that?": "あの子はパンの端っこが好きでね。話したことあったっけ？",
 "No. Tell me.": "ううん。聞かせて。",
 "Morning! It came out sweet today.": "おはよう！ 今日のは甘いぞ。",
 "He picks up the second plate and turns it over.": "彼は二枚目の皿を手に取って、裏返した。",
 "Strange. One too many.": "おかしいな。一枚多い。",
 "He puts it away.": "そして、棚にしまった。",
 "It is heavy in my pocket.": "ポケットの中で、ずっしり重い。",
 "I put the red shoe down by the door. Next to the other one.": "赤い靴を戸口に置いた。もう片方の隣に。",
 "The hound lies down.": "犬が伏せた。",
 "The doorbell rings.": "呼び鈴が鳴った。",
 "Coming!": "はーい！",
 "I did not stay to see who it was.": "誰だったのかは、見ないで来た。",
 "There is another floor.": "まだ上がある。",
 "You are coming too, right?": "一緒に来るよね？",
 "...Who am I talking to.": "……わたし、誰と話してるんだろ。",
 "I think I have been here before.": "ここ、来たことある気がする。",
 "You laid one plate too many.": "皿、一枚多いぞ。",
 "Two? Who else?": "ふたり？ ほかに誰が？",
 "And that thing up there bothers nobody?": "あんなでかいのが上にあって、誰も気にしないのか？",
 "Right. I am going up.": "わかった。俺がのぼる。",
 "Not even locked.": "鍵もかかってない。",
 "A name on the first step. Somebody was in a hurry.": "いちばん下の段に名前がある。慌てて彫ったな。",
 "Mine. I never carved that.": "俺のだ。彫った覚えはない。",
 "Then keep waiting. Who told you to stop?": "だったら待ってりゃいいだろ。誰がやめろって言った。",
 "Move.": "どけよ。",
 "...You are scared somebody will leave. I am only passing through.": "……また誰か出ていくのが怖いんだな。俺は通るだけだ。",
 "His. Ten years, not a day missing.": "あの人のだ。十年、一日も欠けてない。",
 "Never. Go on, I have time.": "初耳だ。話してくれ、急いでない。",
 "I will hold on to it for him. For now.": "俺が預かっとく。……今のところは。",
 "I put the red shoe by the door and lined it up with the other one.": "赤い靴を戸口に置いて、もう片方ときちんとそろえた。",
 "I left before the door opened. Walked a bit fast.": "戸が開く前に出た。ちょっと早足で。",
 "It keeps going.": "まだ上がある。",
 "Stay behind me.": "俺の後ろにいろ。",
 "...Who was that for.": "……誰に言ったんだ、今の。",
 "Here again.": "またここか。",
 "Good to see young people climbing! I climbed too, you know. I got a medal for it.": "若いもんがのぼるのはいいことだ！ わしも昔のぼってな、勲章をもらった。",
 "What for?": "何の勲章ですか？",
 "Ha! No idea. There are so many.": "はっ！ 忘れた。多すぎてな。",
 "There is a list on the wall. It starts at the bottom.": "壁に名簿がある。いちばん下から始まってる。",
 "Sir, the bridge is out.": "将軍、橋が落ちました。",
 "Then they cannot come back that way.": "なら、あいつらは戻れんな。",
 "No, sir. ...Do I still blow the call?": "はい。……それでも吹きますか？",
 "Blow it. So they know somebody is up here.": "吹け。上に誰かいると、知らせてやれ。",
 "There is nobody in the coat.": "外套の中には誰もいない。",
 "It is still standing at attention.": "それでも、気をつけの姿勢のまま。",
 "Those are not medals. They are name tags.": "勲章じゃない。名札だ。",
 "Moss.": "モス。",
 "Nobody answers.": "返事はない。",
 "Brandt. Pike. Hale.": "ブラント。パイク。ヘイル。",
 "Pip.": "ピップ。",
 "He waits longer after that one.": "その名前のあとだけ、長く待った。",
 "All present. Close the book.": "全員そろった。名簿を閉じろ。",
 "His. Forty-one names, and one of them is his.": "あの人のだ。名前が四十一。ひとつは自分の。",
 "There is a parade the next day. The general does not come.": "次の日は行進があった。将軍は来なかった。",
 "He is on a bus with a paper bag. The medals are in the bag.": "紙袋を抱えて、長距離バスに乗っている。勲章は袋の中。",
 "Does the Wick family live here?": "ウィックさんのお宅は、こちらですか。",
 "I am late. I am very late. I know.": "遅くなりました。何年も遅れたのは、わかっています。",
 "Thirty-nine more doors after this one.": "このあと、まだ三十九軒ある。",
 "Another one! Look at that. It is getting hard to stand up.": "またもらった！ 見ろ、重くて立てんわ。",
 "Everybody claps. He claps too.": "みんな拍手した。彼も拍手した。",
 "Funny. I woke up saying a name this morning.": "妙だな。今朝、誰かの名前を呼んで目が覚めた。",
 "Gone. Never mind. Have a biscuit.": "忘れた。まあいい、ビスケットでも食え。",
 "I put the mouthpiece on the last page of the book.": "名簿の最後のページに、吹き口を置いた。",
 "Somewhere below, a bugle plays the call. One note is wrong.": "下のほうでラッパが鳴った。ひとつ音が外れている。",
 "Always that note.": "いつもその音だ。",
 "He laughs until he has to sit down.": "彼は座りこむまで笑った。",
 "One more floor. It is very quiet up there.": "あと一階。上は、すごく静か。",
 "You would tell me if you wanted to stop, right?": "もうやめたくなったら、言ってくれるよね？",
 "Somebody read my name out. I almost answered.": "名前を呼ばれた。もう少しで返事するとこだった。",
 "For climbing?": "のぼっただけで勲章？",
 "There is a list here. Somebody pressed hard with the pen.": "名簿がある。書いたやつ、ずいぶん筆圧が強いな。",
 "Empty.": "空っぽだ。",
 "Who are you saluting?": "誰に敬礼してるんだ？",
 "Tags. All of them are tags.": "名札だ。これ全部、名札だ。",
 "Forty-one. I counted twice.": "四十一。二回数えた。",
 "I put the mouthpiece down on the last page. Wiped it first.": "吹き口を拭いてから、最後のページに置いた。",
 "One more. Too quiet.": "あと一階。静かすぎる。",
 "Say something if you get tired.": "疲れたら言えよ。",
 "Not on that list. Not yet.": "あの名簿に俺はいない。まだな。",
 "END TURN": "ターン終了",
 "TEAR": "破る",
 "the blindfold comes off": "目隠しの前掛けが外れた",
 "IT SEES YOU": "見つかった",
 "YOUR TURN": "あなたの番",
 "Sew": "縫う",
 "No": "考えなおす",
 "Which half?": "どっちの半分？",
 "TAKE ONE": "1枚選ぶ",
 "GIVE IT BACK?": "返す？",
 "HOLD ON": "ちょっと待って",
 "NOT YET": "まだ着かない",
 "DRAW|牌堆": "山札",
 "SCATTER|撒一地": "ばらまく",
 "SCREAM|喊破嗓子": "絶叫",
 "\"Come back richer.\"": "「お金、足りないね」",
 "\"It eats anything.\"": "「何でも食べるよ」",
 "\"Somebody left that here.\"": "「誰かの忘れ物さ」",
 "\"Heavy, for half a card.\"": "「半分なのに重いだろ」",
 "\"Pleasure.\"": "「はい、どうぞ」",
 "THE YES-HEADS": "うなずき人形",
 "SOMEBODY ELSE'S BAG": "人のランドセル",
 "TEN TIMES EACH": "十回ずつ書くノート",
 "THE SIT-STILL CHAIR": "おりこう椅子",
 "THE WALL OF GOLD STARS": "壁いっぱいの賞状",
 "ONE SIZE TOO SMALL": "ひと回り小さい制服",
 "ONCE MORE FROM THE TOP": "もう一回、頭からのメトロノーム",
 "THE LUNCH HE GAVE AWAY": "分けてあげたお弁当",
 "EVERY SMILE SO FAR": "ためこんだ笑顔",
 "RED CRAYON": "赤いクレヨン",
 "Start each fight Vulnerable #. He was saving it for later.": "毎戦、自分が脆弱{0}から始まる。もったいなくて使えなかった",
 "NOT": "嫌",
 "NOW": "だってば",
 "NOT NOW": "やだってば",
 "Stronger, # Energy back": "もっと強く、気力+{0}",
 "YOU FIRST": "先に起きて",
 "\"You are the big one, you get up first.\" He said yes.": "「お兄ちゃんでしょ、先に起きて」。うん、と言った。",
 "THE LAST EGG": "卵は弟に",
 "\"There is only one egg. Your brother can have it, can’t he?\" He said yes.": "「卵、一個しかないの。弟にあげていい？」うん、と言った。",
 "HOLD MY BAG": "かばん持ってて",
 "\"Hold this for a second.\" Four people said it. He held four.": "「ちょっと持ってて」。四人に言われて、四つ持った。",
 "SWAP SEATS": "席かわって",
 "His new seat is next to the bin. He said yes.": "新しい席はゴミ箱の隣。うん、と言った。",
 "WIPE THE BOARD": "黒板ふいて",
 "It was not his turn. The chalk came down on his hair.": "今日は当番じゃない。チョークの粉をかぶった。",
 "NOT HUNGRY?": "お腹すいてないよね",
 "\"You are not hungry, are you?\" He put his chopsticks down.": "「お腹すいてないよね？」箸を置いて、すいてない、と言った。",
 "TO THE SIDE": "もっと端に",
 "\"A bit more. A bit more.\" In the photo there is half of his shoulder.": "「もうちょい端、もうちょい」。写真に写ったのは肩が半分だけ。",
 "YOUR UMBRELLA": "傘貸して",
 "\"You run fast, lend me yours.\" He does not run fast.": "「足速いんだから、傘貸して」。本当は速くない。",
 "ONCE MORE": "もう一回弾いて",
 "The fortieth time. Nobody is listening, and he does not stop.": "これで四十回目。誰も聴いていないのに、やめない。",
 "GIVE US A SMILE": "笑ってみせて",
 "He smiled for the guests. Nobody told him when to stop.": "お客さんに笑ってみせた。いつやめていいか、誰も言わない。",
 "NO TROUBLE": "手がかからない子",
 "The light is off. Outside the door they say he is the easy one.": "明かりが消えた。ドアの外で、あの子がいちばん楽だって言ってる。",
 "AND YOU?": "きみは？",
 "\"What do you want?\" He thought about it for a very long time.": "「何がほしい？」ずっと、ずっと考えていた。",
 "Come in, come in! I opened all the doors for you.": "どうぞどうぞ！ドア、ぜんぶ開けといたよ。",
 "All of them? By yourself?": "ぜんぶ一人で開けたの？",
 "Mm. I am not tired.": "うん。疲れてないよ。",
 "I did not ask if you were tired.": "疲れたかなんて、まだ聞いてないよ。",
 "You two go first. I will go last.": "ふたりとも先に行って。ぼくは最後でいい。",
 "You did all of these?": "これぜんぶお前が？",
 "Nobody asked. ...Your lace is undone. Come here.": "聞いてないって。……靴ひも、ほどけてる。こっち来い。",
 "Two? There is just me.": "ふたり？ 俺だけだけど。",
 "The last piece. Your brother can have it, can’t he?": "最後の一個ね。弟にあげていいよね？",
 "Yes.": "うん。",
 "See how sensible he is.": "ほら、ききわけがいい。",
 "I looked at it the whole way here.": "ここまで、ずっと見てたんだけどな。",
 "He did not say that last bit out loud.": "最後のひと言、声に出てなかった。",
 "Then say so. Louder.": "じゃあそう言えよ。もっと大きい声で。",
 "It is holding the door for us.": "ドア、押さえててくれてる。",
 "Its face has gone stiff. It is still smiling.": "顔がこわばってるのに、まだ笑ってる。",
 "You can stop smiling.": "もう笑うなよ。",
 "I mean it. You can stop.": "本当に、もういいから。",
 "It said no. Did you hear that? It said no!": "いま「嫌だ」って言った。ねえ、聞こえた？ 言ったよ！",
 "There it is. Say it again.": "それでいい。もう一回言え。",
 "Everybody claps.": "みんなが拍手した。",
 "Make a wish! Nice and loud.": "願いごとして！ 大きい声でね。",
 "I wish everybody good health.": "みんなが元気でいますように。",
 "What a good boy. ...And you? What do you want?": "いい子だねえ。……で、きみは？ 何がほしい？",
 "He opens his mouth.": "口を開けた。",
 "The candle goes out first.": "ろうそくのほうが、先に消えた。",
 "It is one word. \"No.\" He saved it for years and never used it.": "たったひと言、「嫌だ」。何年もためて、一度も使ってない。",
 "One \"no\". Never been used.": "「嫌だ」がひとつ。新品のまま。",
 "Give your brother the egg.": "卵、弟にあげて。",
 "No.": "いや。",
 "The spoon stops in the air.": "スプーンが宙で止まった。",
 "...Thank you.": "……ありがとう。",
 "He eats the whole egg. It takes him a long time.": "卵をまるごと食べた。すごくゆっくり。",
 "Was it good?": "おいしかった？",
 "A bit cold. It was good.": "ちょっと冷めてた。おいしかった。",
 "Twenty years later he is still holding that door.": "二十年たっても、まだあのドアを押さえている。",
 "Cheers.": "どうも。",
 "There is somebody behind. There is always somebody behind.": "後ろにまだ人がいる。いつだって、後ろに誰かいる。",
 "Where are your shoes?": "靴は？",
 "Shoes. Where are they?": "おい、靴は？",
 "He says he lent them to somebody. He says he is not cold.": "人に貸したんだって。寒くないんだって。",
 "Am I allowed?": "描いていいの？",
 "You tell me.": "どう思う？",
 "Why are you looking at me? Draw.": "こっち見てないで、描けよ。",
 "From the door to the curtain, round the corner, and all the way back.": "ドアからカーテンまで、角を曲がって、また戻ってきた。",
 "Who did this?": "誰が描いたの！",
 "Me!": "ぼく！",
 "He had never been so quick to answer.": "こんなに早く返事したのは、初めてだった。",
 "The top is right above us.": "この上が、もうてっぺん。",
 "He said \"you two\". You heard it as well.": "さっき「ふたり」って言った。きみも聞いたよね。",
 "That is the top, up there.": "もう一つ上がれば、てっぺんだ。",
 "\"You two,\" he said. I looked round. Nobody.": "あの子、「ふたり」って言った。振り返ったけど、誰もいない。",
 "I said I was fine. I was not, really.": "大丈夫って言ったけど、ほんとは大丈夫じゃなかった。",
 "Should have said no back there.": "あそこで嫌だって言えばよかった。",
 "A red crayon, never used. The tag says: TOO NICE. SAVE IT FOR LATER.": "一度も使ってない赤いクレヨン。札には「もったいないから、あとで」。",
 "Start each fight Vulnerable #.": "毎戦、自分が脆弱{0}から始まる",
 "The point is still sharp.": "先がまだとがっている。",
 "NO, THANK YOU": "いらない、ありがとう",
 "Give the kid his \"no\" back.": "あの子に「嫌だ」を返す。",
 "NO TROUBLE AT ALL": "手がかからない子",
 "Keep his \"no\" for yourself.": "あの子の「嫌だ」を、自分で持っておく。",
 "THE LINE ON THE WALL": "壁の赤い線",
 "He was saving something nice for later.": "三階に、あの子が使えずにいたものがある。",
 "WHATEVER YOU LIKE": "何でもいいですよ",
 "A long counter of clerks, all nodding at you, each holding something out.": "長い窓口に係の人がずらり。みんなうなずきながら、何かを差し出している。",
 "\"Of course.\" \"Certainly.\" \"Take mine.\"": "「もちろん」「どうぞどうぞ」「私のを」",
 "Take one": "ひとつもらう",
 "Lose # HP. Take a random item.": "体力を{0}失い、何か1つ手に入る",
 "The clerk rubs his arm. He had been holding it up all day.": "係の人が腕をさすった。一日じゅう上げていたらしい。",
 "Ask what they want": "何がほしいか聞く",
 "The nodding stops. Nobody has an answer ready.": "うなずきが止まった。誰も考えたことがなかった。",
 "HOLD THIS A SECOND": "ちょっと持ってて",
 "A pile of coats at the bottom of the stairs. There is a kid inside it.": "階段の下にコートの山。中に子どもがいる。",
 "\"They said they would be right back.\"": "「すぐ戻るって言ってた」",
 "Take half": "半分持つ",
 "With his hand free, the first thing he does is scratch his nose.": "片手が空いて、まず鼻をかいた。",
 "Drop the lot": "ぜんぶ床に落とす",
 "Buttons everywhere. He looks terrified, and then he laughs.": "ボタンが散らばった。ぎょっとして、それから吹き出した。",
 "A BIT TO THE SIDE": "もうちょい端に",
 "\"You there, a bit more to the side.\" More to the side is a hedge.": "「そこの子、もうちょい端に」。その先は、もう生け垣だ。",
 "Pull him back in": "引っぱって戻す",
 "In the photo everybody is squashed, and he is right in the middle.": "写真ではみんなぎゅうぎゅうで、あの子が真ん中にいる。",
 "Stand next to him": "隣に立つ",
 "In the photo there are two halves of two people, side by side.": "写真には半分だけの人がふたり、並んで写っている。",
 "AFTER YOU": "お先にどうぞ",
 "A slide so tall you cannot see the top. The whole queue steps aside.": "てっぺんが見えないすべり台。並んでいた子がみんなよけた。",
 "\"You go first. I am in no hurry.\"": "「先にいいよ。急いでないから」",
 "Go first": "じゃあ先に",
 "Very high, very fast, and nobody waiting at the bottom.": "すごく高くて、すごく速くて、下には誰も待っていなかった。",
 "All together": "みんなで滑る",
 "Everybody comes down in one long squashed line. One shoe is lost.": "ぎゅうぎゅうの一列で下りてきた。靴が片方なくなった。",
 "A PRESENT": "プレゼント",
 "He is wrapping up his own bear.": "自分のくまを包んでいる。",
 "\"My brother likes it.\" \"And you?\" \"I am big now.\"": "「弟がほしいって」「きみは？」「もう大きいから」",
 "Help him wrap": "包むのを手伝う",
 "One paw keeps sticking out. It will not go in.": "手が片方だけはみ出して、どうしても入らない。",
 "Unwrap it": "開ける",
 "He holds the bear for a while. He folds the paper up, too.": "しばらくくまを抱いていた。紙もちゃんとたたんでいた。",
 "PARENTS’ EVENING": "保護者会",
 "Two little chairs are free in the front row.": "いちばん前に、小さな椅子がふたつ空いている。",
 "\"Such a good boy,\" says the teacher. \"He never says a word.\"": "「とてもいい子です」と先生。「ひと言もしゃべりません」",
 "Sit down": "座って聞く",
 "Lose # HP. Gain # max HP.": "体力を{0}失い、最大体力が{1}増える",
 "Your knees are up to your chin. The other chair stays empty.": "ひざがあごにつく。隣の椅子は空いたまま。",
 "Ask where he is": "どこにいるか聞く",
 "The teacher points at the door. He is holding it open.": "先生がドアを指した。みんなのために押さえている。",
 "A TIDY ROOM": "片づいた部屋",
 "The slippers are perfectly straight.": "スリッパがぴったりそろっている。",
 "One patch of the wall is paler than the rest.": "壁に一か所だけ、白いところがある。",
 "Something used to hang here. I would like to see it.": "ここ、絵が掛かってたんだね。見たかったな。",
 "Who took it down? Put it back.": "誰が外したんだよ。戻しとけ。",
 "THE GOOD KID": "いい子",
 "A GROWN-UP": "大人",
 "He will need it at breakfast.": "明日の朝ごはんで、さっそく使う。",
 "He stays good. The card is yours.": "あの子はいい子のまま。札はきみのもの。",
 "THE RED CRAYON": "赤いクレヨン",
 "Put it in his hand.": "手に握らせる。",
 "the threads snap": "糸がぜんぶ切れた",
 "IT SAYS NO": "「嫌だ」と言った",
 "the good kid, all day": "いい子、一日じゅう",
 "Two of them, agreeing": "ふたりでうなずいてる",
 "Pencils, a lot of them": "鉛筆の音がいっぱい",
 "A bag for four": "四人分のかばん",
 "Gold stars, all over": "賞状だらけ",
 "Nobody is allowed to move": "誰も動いちゃだめ",
 "Collar buttoned to the top": "襟元までボタン",
 "Scribbling and nodding": "書く音と、うなずく首",
 "It carries, he agrees": "持つ子と、うなずく子",
 "Yes, yes, yes": "うん、うん、うん",
 "The same bar, again": "また同じ小節",
 "Somebody is not hungry": "すいてないって言ってる",
 "GO BACK": "戻る",
 "TO SPEND": "ボタン",
 "Vulnerable": "脆弱",
 "Weak": "弱体",
 "Strength": "力",
 "Next hit": "次の一撃",
 "Thorns": "トゲ",
 "Softer hits": "軽減",
 "Fade": "色あせ",
 "GUARD": "防御",
 "Block": "防ぐ",
 "Draw": "引く",
 "Fade to all": "全員に色あせ",
 "Energy": "気力",
 "Damage": "追い打ち",
 "Damage to all": "全員に追い打ち",
 "Needle": "針",
 "From discard": "捨て札から",
 "Two cups. Again.": "カップがふたつ。またふたつ。",
 "Sit down. It is still hot.": "座って。まだ熱いよ。",
 "Who are you?": "あなた、だれ？",
 "You. The one from last time.": "きみだよ。前のときのきみ。",
 "We do not look alike.": "ぜんぜん似てないよ。",
 "Last time I was the one who got picked.": "前はこっちが選ばれたからね。",
 "Picked? By who?": "選ばれた？だれに？",
 "...He is not looking at me.": "……わたしのこと、見てない。",
 "He is looking at you.": "彼はあなたを見ている。",
 "Hello. You came back.": "やあ。また来たね。",
 "All this way she has been talking to you. She thinks she talks to herself.": "この子、ここまでずっとあなたに話しかけてたんだ。本人はひとりごとのつもりだけど。",
 "Every time we get this far, we hand you over to the tower. Then we go home and have a lovely breakfast.": "ここまで来るたび、あなたを塔に渡して、うきうき帰って朝ごはんを食べる。",
 "I would never.": "わたしはしないよ。",
 "That is what I said.": "前もそう言った。",
 "I sewed myself a deck while I waited. It is yours, card for card.": "待ってるあいだに札をひと組縫ったよ。きみのと一枚も違わない。",
 "Then I know every one of them.": "じゃあ、ぜんぶ知ってる札だね。",
 "You taught me this one. Remember?": "これ、あなたに教わったやつ。おぼえてる？",
 "All right, all right. Enough.": "わかった、わかった。もうおしまい。",
 "You finish, and then you go. I was the only one who remembered, and it was horrible.": "終わったら、あなたは行っちゃう。ひとりだけおぼえてるの、つらかったんだ。",
 "So you forgot.": "だから忘れたんだ。",
 "So we forgot. Every single time.": "ふたりとも忘れたんだよ。毎回ね。",
 "So it was you. All the way up, it was you.": "あなただったんだ。ここまで、ずっと。",
 "Lend me your hand. You pick this time.": "手、貸して。今度はあなたが選んで。",
 "Morning! Just the one today?": "おはよう！今日はおひとり？",
 "Two.": "ふたり。",
 "And where is the other one?": "もうひとりは？",
 "They will come. Or they will not. I am pouring it anyway.": "来るよ。来なくてもいいけど。先に注いどく。",
 "Careful, it is hot.": "熱いから気をつけてね。",
 "Mm! So sweet!": "ん！あまい！",
 "Where is the one who came with you?": "いっしょに来た人は？",
 "Who?": "だれのこと？",
 "The tea on the wall goes cold by itself.": "塀の上のお茶は、ひとりで冷めていく。",
 "I always put out three. I never knew why.": "いつも三つ出しちゃうんだ。なんでかな。",
 "One for you. One for me.": "ひとつはきみの。ひとつはわたしの。",
 "And this one is yours.": "これは、あなたの。",
 "Nobody is in a hurry to go down.": "だれも急いで降りようとしない。",
 "Your turn. Tell us something.": "次はあなたの番。何か話してよ。",
 "So close.": "もうちょっとだったのに。",
 "Two cups again. Can nobody here count?": "またカップがふたつ。ここの連中は数も数えられないのか。",
 "And you are?": "で、あんたは？",
 "You look nothing like me.": "どこが似てるんだよ。",
 "Picked? Who does the picking?": "選ばれた？だれが選ぶんだよ。",
 "...She is not looking at me.": "……俺を見てない。",
 "She is looking at you.": "彼女はあなたを見ている。",
 "All this way he has been talking to you. He thinks he talks to himself.": "この人、ここまでずっとあなたに話しかけてたの。本人はひとりごとのつもりだけど。",
 "Not me.": "俺はしない。",
 "Good. Saves me explaining.": "ちょうどいい。説明の手間が省ける。",
 "So that was you, behind me the whole time.": "ずっと後ろにいたのは、あんただったのか。",
 "Give me your hand. You pick, I am no good at this.": "手を出せ。あんたが選んでくれ。こういうのは苦手なんだ。",
 "On the way. Always late.": "向かってる。いつも遅いんだ。",
 "Hot. Do not gulp it.": "熱いぞ。一気に飲むなよ。",
 "Not bad. Sweet.": "悪くない。甘いな。",
 "Yours. Mine.": "そっちの。俺の。",
 "And that one was yours all along.": "それは最初からあんたのだ。",
 "Again. I was this close.": "もう一回だ。あとちょっとだった。",
 "THE VERY TOP": "塔のてっぺん",
 "Two cups on the table. One of them is still full.": "テーブルにカップがふたつ。片方はまだいっぱい。",
 "YOU, LAST TIME": "前のときのきみ",
 "got this far, too": "ここまで来たことがある",
 "they take up the needle": "針まで持ち出した",
 "THEY CAN SEW, TOO": "向こうも縫える",
 "YOU": "あなた",
 "REMEMBER?": "おぼえてる？",
 "REMEMBER YOU": "おぼえてる",
 "It will hurt. Let it.": "つらいよ。つらくていい。",
 "FORGET YOU": "忘れる",
 "Home by breakfast.": "朝ごはんには間に合う。",
 "THE THIRD CUP": "三つめのカップ",
 "Pull up a chair.": "椅子をもうひとつ。",
 "TABLE FOR TWO": "おふたりさま",
 "Climb all three floors, and stay.": "三階まで登りきって、残る。",
 "SWEET TODAY": "今日はとくべつ甘い",
 "Climb all three floors, and go home.": "三階まで登りきって、帰る。",
 "Three lost things, all put back in one climb.": "一度の登りで、忘れ物を三つとも返す。",
 "There is a second name next to it. It is yours.": "となりに、もうひとつ名前がある。……あなたの名前だ。",
 "The Other Half": "片割れ",
 "WHAT # IS HOLDING": "{0}番の手札",
 "SEWN BY TWO": "ふたりで縫った",
 "# poured you a cup. +#": "{0}番がお茶をいれてくれた。+{1}",
 "# gave you a copy of": "{0}番が写してくれた：",
 " (two of you)": "（ふたり）",
 "CLIMB TOGETHER": "いっしょに登る",
 "As it was.": "もとのまま",
 "STEP": "難度",
 "Mine.": "まかせて",
 "This one!": "こいつ！",
 "Help.": "助けて",
 "Got a half for me?": "半分もらえる？",
 "Ready.": "できた",
 "Nice.": "いいね",
 "One computer": "このパソコンで",
 "You play both of them.": "ふたりともあなたが動かす",
 "Open a room": "部屋をひらく",
 "Two to four.": "2人から4人",
 "Go to a room": "部屋へ行く",
 "You need its five letters.": "5文字の部屋番号がいる",
 "Go on where you were": "前の続きから",
 "# of you": "{0}人",
 "Opening the door": "ドアを開けています",
 "No line out. Try again.": "つながらない。もう一度。",
 "Room": "部屋番号",
 "Knock": "ノックする",
 "Knocking": "ノックしています",
 "Coming in": "入ります",
 "Nobody is in that room.": "その部屋には誰もいない。",
 "No line to them. Try again.": "つながらない。もう一度。",
 "not here yet": "まだ来ない",
 "you": "あなた",
 "ready": "できた",
 "choosing": "選んでる",
 "empty": "空き",
 "HER": "彼女",
 "HIM": "彼",
 "Copy the link": "リンクをコピー",
 "Copied.": "コピーした。",
 "Climb": "登る",
 "Whoever is missing can come in later.": "いない人は、あとから入れる",
 "Waiting for somebody.": "誰か来るのを待っている",
 "Somebody is still choosing.": "まだ選んでいる人がいる",
 "Wait, not yet": "やっぱり待って",
 "Ready": "できた",
 "Say something": "話す",
 "# lost the thread.": "{0}番の糸が切れた",
 "The line broke. Knocking again": "線が切れた。つなぎ直しています",
 "The room is closed.": "部屋は閉まった。",
 "They are in a room. You come in at the next one": "今は部屋の中。次の部屋から入れる",
 "Coming in at the next room": "次の部屋から入れる",
 "One of you has an older game.": "ふたりの版がちがう。",
 "That room is full.": "その部屋はいっぱい。",
 "Waiting": "待っている",
 "Your pocket is full. Which one stays here?": "ポケットがいっぱい。どれを置いていく？",
 "Then it is:": "じゃあ、",
 "Which one gets copied?": "どれを写す？",
 "His now, too.": "彼も持った",
 "Hers now, too.": "彼女も持った",
 "Which one goes?": "どれを手放す？",
 "Pour for him": "彼にいれる",
 "Pour for her": "彼女にいれる",
 "Heal # for him.": "彼の体力が{0}戻る",
 "Heal # for her.": "彼女の体力が{0}戻る",
 "HP for him": "彼の体力",
 "HP for her": "彼女の体力",
 "Your pocket is full.": "ポケットがいっぱい。",
 "Fade #": "色あせ{0}",
 "Strips Block and Strength": "防御と力をはぐ",
 "Heal #, once per fight": "体力+{0}、1戦1回",
 "+# Strength, once per fight": "力+{0}、1戦1回",
 "Much better as your first card": "最初の1枚ならずっと強い",
 "Better on a card you sewed": "縫った札だと強い",
 "Much better below half HP": "体力半分以下でずっと強い",
 "# Block for the other one": "相手に防御{0}",
 "# Energy for the other one, weaker": "相手に気力+{0}、弱め",
 "The other one draws #": "相手が{0}枚引く",
 "Hits on the other one −#": "相手が受ける一撃−{0}",
 "The other one blocks #.": "相手に防御{0}。",
 "The other one heals #.": "相手の体力が{0}戻る。",
 "The other one draws #.": "相手が{0}枚引く。",
 "The other one gains # Energy.": "相手に気力+{0}。",
 "Hits on the other one −#.": "相手が受ける一撃ごとに−{0}。",
 "THEY BLOCK": "相手が防ぐ",
 "THEY HEAL": "相手が回復",
 "THEY DRAW": "相手が引く",
 "THEIR ENERGY": "相手の気力",
 "Hits −#": "一撃−{0}",
 "They block #": "相手に防御{0}",
 "WASH OUT": "色落とし",
 "HANG ON": "しがみつく",
 "JUMP FIRST": "まず跳ぶ",
 "FOLD BADLY": "折りそこない",
 "BLOW OUT": "吹き消す",
 "KISS BETTER": "いたいの飛んでけ",
 "STITCHING": "縫いっぱなし",
 "TO DUST": "粉々",
 "GROW UP": "大きくなった",
 "COVER YOU": "傘に入って",
 "PULL UP": "引っぱる",
 "BACK TO BACK": "背中あわせ",
 "HALF A BUN": "パンはんぶん",
 "WASH": "洗う",
 "BLOW": "吹く",
 "KISS": "撫で",
 "GROW": "伸び",
 "STITCH": "縫う",
 "JUMP": "跳ぶ",
 "FOLD": "折る",
 "CLAW": "掴む",
 "GRIND": "挽く",
 "COVER": "庇う",
 "FEED": "食べ",
 "PULL": "引く",
 "PALE": "色ぬけ",
 "OUT": "消えた",
 "BETTER": "治った",
 "OLDER": "大人に",
 "ALL DAY": "一日中",
 "FIRST": "まっ先",
 "CROOKED": "ゆがみ",
 "FOR DEAR LIFE": "必死に",
 "HALF OF IT": "半分こ",
 "TO BACK": "背中に",
 "CANDLE STUB": "ろうそくの燃えさし",
 "Under half your HP: # Block every turn.": "体力が半分以下なら、毎ターン防御{0}",
 "SPARE BUTTON": "予備のボタン",
 "Every tenth card gives # Energy.": "札を10枚出すごとに、気力+{0}",
 "HAIR RIBBON": "髪のリボン",
 "Every third time you sew, draw #.": "3回縫うごとに、{0}枚引く",
 "ONE SOCK": "片方の靴下",
 "End a turn with no Block: gain #.": "防御なしでターンを終えると、防御{0}",
 "UMBRELLA TIP": "傘の先",
 "Every fourth attack also deals # to somebody.": "攻撃4枚ごとに、誰かに{0}ダメージ",
 "MATCHBOX": "マッチ箱",
 "When an enemy falls: # Energy, draw #.": "敵が倒れると、気力+{0}、{1}枚引く",
 "TEASPOON": "ティースプーン",
 "When you lose HP, # Block.": "体力が減るたび、防御{0}",
 "TRAIN TICKET": "切符",
 "The first attack of each fight deals # more.": "毎戦、最初の攻撃は{0}多く当たる",
 "MOTH": "蛾",
 "A card used up for the fight deals # to everyone.": "「1戦1回」の札を使うたび、敵全員に{0}ダメージ",
 "LONG SCARF": "長いマフラー",
 "Every third turn, # Block.": "3ターンごとに、防御{0}",
 "DOORBELL": "小さな呼び鈴",
 "Every third turn, # more Energy.": "3ターンごとに、気力+{0}",
 "GLASS MARBLE": "ビー玉",
 "Every fifth time you sew in a fight, # Strength.": "{0}戦で5回縫うごとに、力+1",
 "LAST SLICE": "最後のひと切れ",
 "Start a fight at full HP: # Strength.": "体力満タンで戦いを始めると、力+{0}",
 "ONE GLOVE": "片方の手袋",
 "A turn without sewing ends with # Block.": "縫わなかったターンの終わりに、防御{0}",
 "WOODEN COMB": "木の櫛",
 "On the first turn every hit on you is # smaller.": "最初のターン、受ける一撃ごとに−{0}",
 "FISH HOOK": "釣り針",
 "Enemies start each fight Weak #.": "毎戦、敵は弱体{0}から始まる",
 "INK BOTTLE": "インク瓶",
 "Enemies start each fight with Fade #.": "毎戦、敵は色あせ{0}から始まる",
 "MILK TOOTH": "乳歯",
 "Every third attack, # Block.": "攻撃3枚ごとに、防御{0}",
 "SNOW GLOBE": "スノードーム",
 "Every third time you lose HP, # to everyone.": "体力が3回減るごとに、敵全員に{0}ダメージ",
 "CHIPPED CUP": "欠けたカップ",
 "Tea heals # more.": "お茶で戻る体力が{0}増える",
 "PIGGY BANK": "貯金箱",
 "The button seller asks a fifth less.": "ボタン売りの値段が2割引き",
 "BIG SCISSORS": "大きなはさみ",
 "One more needle every turn. Draw # fewer.": "毎ターン針が{0}本多い。引く札は1枚減る",
 "EMPTY BOTTLE": "空き瓶",
 "# more Energy every turn. Three Empty Chairs join every fight.": "毎ターン気力が{0}多い。毎戦「空の椅子」が3枚まざる",
 "A GROWN-UP'S COAT": "大人のコート",
 "# more max HP. Draw # fewer on the first turn.": "最大体力+{0}。最初のターン、引く札が{1}枚減る",
 "TORN KITE": "破れた凧",
 "Every second card used up for the fight: draw #.": "「{0}戦1回」の札を2枚使うごとに、1枚引く",
 "TIN DRUM": "ブリキの太鼓",
 "Every fifth attack: everyone over there gets Vulnerable #.": "攻撃5枚ごとに、敵全員に脆弱{0}",
 "MAGNIFYING GLASS": "虫めがね",
 "Every third turn, draw # more.": "3ターンごとに、{0}枚多く引く",
 "BALL OF YARN": "毛糸玉",
 "Sewing deals # to somebody.": "縫うたびに、誰かに{0}ダメージ",
 "PATCH": "つぎあて",
 "Every sixth time you sew, heal #.": "6回縫うごとに、体力が{0}戻る",
 "HAND BELL": "ハンドベル",
 "When an enemy falls, heal #.": "敵が倒れると、体力が{0}戻る",
 "DOMINOES": "ドミノ",
 "Every sixth card deals # to everyone.": "札を6枚出すごとに、敵全員に{0}ダメージ",
 "MITTENS ON A STRING": "ひもつきミトン",
 "Every third turn, one more needle.": "3ターンごとに、針+1",
 "SPILLED SALT": "こぼれた塩",
 "Every fourth attack: Fade # to everyone.": "攻撃4枚ごとに、敵全員に色あせ{0}",
 "CROW QUILL": "カラスの羽ペン",
 "Under half your HP: draw # more every turn.": "体力が半分以下なら、毎ターン{0}枚多く引く",
 "PAPER BOAT": "紙の舟",
 "Every second time you lose HP, draw #.": "体力が2回減るごとに、{0}枚引く",
 "OPEN PADLOCK": "あいた南京錠",
 "Every second turn ends with # Block.": "2ターンごとに、終わりに防御{0}",
 "BUTTON JAR": "ボタンの瓶",
 "# buttons, right away.": "すぐにボタン{0}個",
 "ACORN": "どんぐり",
 "# more max HP.": "最大体力+{0}",
 "WHISK": "泡立て器",
 "Every twelfth card, # Strength.": "札を12枚出すごとに、力+{0}",
 "LITTLE STOOL": "小さな腰かけ",
 "Every fourth turn, # Block.": "4ターンごとに、防御{0}",
 "HALF A BADGE": "半分のバッジ",
 "Every fourth time you sew, everyone else gets # Energy.": "4回縫うごとに、仲間に気力+{0}",
 "TWO TIED CUPS": "結んだカップ",
 "Every second turn, everyone else gets # Block.": "2ターンごとに、仲間に防御{0}",
 "TIN CAN TELEPHONE": "糸電話",
 "On the first turn everyone else draws # more.": "最初のターン、仲間が{0}枚多く引く",
 "TWO-ENDED SPOON": "両端のスプーン",
 "When you lose HP, everyone else gets # Block.": "自分の体力が減るたび、仲間に防御{0}",
 "BOILED SWEET": "あめ玉",
 "HOT COCOA": "ホットココア",
 "# Block.": "防御{0}",
 "SODA POP": "ソーダ水",
 "# Energy.": "気力+{0}",
 "THUMBTACKS": "画びょう",
 "# to everyone.": "敵全員に{0}ダメージ",
 "A GOOD STONE": "ちょうどいい石",
 "CHALK": "チョーク",
 "Everyone over there is Vulnerable #.": "敵全員に脆弱{0}",
 "FEATHER": "羽根",
 "GLUE": "のり",
 "# more needles this turn.": "このターン、針+{0}",
 "CHILI": "とうがらし",
 "# Strength for the fight.": "この戦いのあいだ、力+{0}",
 "BANGERS": "爆竹",
 "# to everyone, and Weak #.": "敵全員に{0}ダメージ、弱体{1}",
 "PLASTER": "ばんそうこう",
 "Off with everything bad. # Block.": "不調をぜんぶ消す。防御{0}",
 "STAMP": "切手",
 "# cards come back from the discard pile.": "捨て札から{0}枚戻す",
 "More of the big ones on the way.": "道中の大物が増える",
 "Ordinary ones hit a tenth harder.": "ふつうの敵の攻撃が1割増し",
 "The big ones are tougher and hit harder.": "大物がしぶとく、痛くなる",
 "Whoever is behind the door is tougher.": "扉の向こうの相手がしぶとい",
 "Between floors you only get half of what you lost back.": "階を上がるとき、体力は半分しか戻らない",
 "An Empty Chair is in your cards from the start.": "最初から「空の椅子」が1枚",
 "A quarter fewer buttons.": "拾うボタンが4分の1減る",
 "Everyone else is tougher, too.": "敵がみんなしぶとい",
 "Tea is lukewarm: it heals a third less.": "お茶がぬるい。戻る体力が3分の1減る",
 "At the top, they can sew from the start.": "てっぺんの相手が、最初から縫ってくる",
 "THE SEESAW": "シーソー",
 "One of you is up in the air. Whoever gets off first drops the other.": "片方は空の上。先に降りたら、もう片方が落ちる。",
 "Nobody has said anything for a while.": "しばらく、どちらも黙っている。",
 "She takes the fall": "彼女が落ちる",
 "He takes the fall": "彼が落ちる",
 "Loses # HP. Everyone else heals #.": "体力を{0}失う。ほかの人は{1}戻る",
 "On three, together": "せーので降りる",
 "Everyone heals #.": "みんな体力が{0}戻る",
 "You were both holding your breath.": "ふたりとも息を止めていた。",
 "ONE BLANKET": "一枚の毛布",
 "Two beds, one blanket. It is not a big one.": "ベッドは二つ、毛布は一枚。大きくはない。",
 "Push the beds together": "ベッドをくっつける",
 "Give it to her": "彼女にかける",
 "Give it to him": "彼にかける",
 "She gets # more max HP. Everyone else loses # HP.": "彼女の最大体力+{0}。ほかの人は体力を{1}失う",
 "He gets # more max HP. Everyone else loses # HP.": "彼の最大体力+{0}。ほかの人は体力を{1}失う",
 "In the morning it is on the floor and nobody will admit to anything.": "朝には床に落ちていた。蹴ったのは、どちらも自分じゃないと言う。",
 "THREE LEGS": "二人三脚",
 "A ribbon around two ankles. Somebody fires a paper gun.": "足首ふたつにリボンがひとつ。紙の鉄砲が鳴った。",
 "Run": "走る",
 "Everyone loses # HP and takes a random item.": "みんな体力を{0}失い、品がひとつずつ",
 "Walk, and wave": "手を振って歩く",
 "Everyone gains # buttons.": "みんなボタン{0}個",
 "You come in last. They have kept the ribbon up for you.": "びりだった。ゴールのテープは、ずっと張ってあった。",
 "A SAW WITH TWO HANDLES": "両手のこぎり",
 "A log across the corridor. The saw is no good for one person.": "廊下に丸太。このこぎりは、ひとりでは引けない。",
 "Take a handle each": "片方ずつ持つ",
 "Everyone removes a card.": "みんな札を1枚手放す",
 "Boost each other over": "押し上げて、引っぱる",
 "Everyone mends half a card and loses # HP.": "みんな札の半分を繕い、体力を{0}失う",
 "Halfway through you find the right speed for both of you.": "半分切ったころ、やっと息が合った。",
 "PHOTO BOOTH": "写真ボックス",
 "The bench is made for one and a half.": "椅子は一人半ぶんしかない。",
 "Four flashes. In the third one you are both looking the wrong way.": "四回光った。三枚目は、ふたりともよそ見。",
 "Give a copy away": "一枚あげる",
 "Pick one of your cards. The next one gets a copy.": "自分の札を1枚選ぶ。となりの人が同じ札をもらう",
 "Keep the strip": "とっておく",
 "Everyone gets a card that needs two.": "みんな、ふたり用の札を1枚",
 "It smells of vinegar in there. You go in again.": "中は酢のにおい。もう一回撮りに入った。",
 "BIG DOOR, SMALL DOOR": "大きい扉、小さい扉",
 "One key for two doors.": "扉は二つ、鍵は一本。",
 "The small one": "小さいほう",
 "Everyone loses # max HP and gains a rare card.": "みんな最大体力−{0}、とても珍しい札を1枚",
 "The big one": "大きいほう",
 "Everyone heals # and takes an Empty Chair.": "みんな体力が{0}戻り、「空の椅子」が1枚増える",
 "You hold it open for each other so long that neither goes first.": "お先にどうぞ、と言いあって、なかなか進まない。",
 "Why are you following me?": "どうしてついてくるの？",
 "There is only one staircase.": "階段はこれしかないだろ。",
 "...Then hold this end of the thread.": "……じゃあ、糸のこっち側、持ってて。",
 "...The one sitting there is me.": "……座ってるあれ、自分だ。",
 "It was the two of you last time, too.": "この前も、来たのはふたりだった。",
 "And then?": "それから？",
 "We went home. For breakfast.": "家に帰って、朝ごはんを食べた。",
 "Two plates. Is your daughter back?": "お皿がふたつ。娘さん、帰ってきたの？",
 "Daughter? What daughter?": "娘？　うちに娘なんていないよ。",
 "You waited ten years for her. You told me so yesterday.": "十年も待ってるって、昨日わたしに話してくれたよ。",
 "Ha! Wrong man. I live alone.": "はは、人違いだろ。ずっとひとり暮らしだよ。",
 "So he went into the tower last night. Everybody who does forgets somebody.": "ゆうべ塔に入ったんだ。入った人はみんな、誰かをひとり忘れる。",
 "Then I forgot somebody, too.": "じゃあ、わたしも誰かを忘れてるんだ。",
 "I am going up. I want them back. His, and mine.": "上に行って、返してもらう。この人のも、わたしのも。",
 "Two plates? So your girl is back?": "皿がふたつ？　娘さん帰ってきたのか？",
 "You talked my ear off about her. Yesterday.": "昨日ひと晩じゅう、その話を聞かされたんだけど。",
 "The tower again. You go in, and you come out one person short.": "またあの塔か。入って出てきたら、誰かをひとり忘れてる。",
 "...Great. It got me, too.": "……そうか、俺もひとり失くしてるのか。",
 "I am going up to get them back. Both of them.": "上に行って取り返す。おっさんのも一緒にな。",
 "Day #. That is today.": "{0}日目。今日のことだ。",
 "One floor up it says #. The higher, the longer ago.": "ひとつ上は{0}。上に行くほど、昔になる。",
 "So at the top she has not left yet.": "じゃあ、いちばん上なら、あの子はまだ出ていってない。",
 "There is a name scratched into the first step. Mine.": "最初の段に名前が彫ってある。わたしの名前。",
 "Day # down here, # up there. It runs backwards.": "ここが{0}日目で、上が{1}。逆に進んでるのか。",
 "Fine. All the way up, then. To the day before she left.": "なら、てっぺんまでだ。出ていく前の日まで。",
 "A name on the first step. Mine. I never carved that.": "最初の段に名前。俺のだ。彫った覚えはない。",
 "He left his daughter in the tower. The bread is very sweet today.": "彼は娘のことを塔に置いてきた。今日のパンはとても甘い。",
 "He kept all of this. He could not throw it out.": "ぜんぶ、あの人が捨てられなかったもの。",
 "He did not stop wanting her back. He got tired of waiting.": "会いたくなくなったんじゃない。待ちくたびれたんだ。",
 "Mine must be up there, too. Waiting.": "わたしの忘れた人も、上で待ってるのかな。",
 "His old things. No wonder they bite.": "捨てられなかったガラクタか。そりゃ噛みつくわけだ。",
 "Ten years at that door. I would be tired, too.": "戸口で十年。俺だって疲れる。",
 "Mine is up there somewhere. Hold on.": "俺のも、どこか上にいる。待ってろ。",
 "Not the top yet. The one I forgot is still up there.": "まだ頂上じゃない。わたしの忘れた人は、まだ上にいる。",
 "One more floor.": "あとひとつ。",
 "Another floor. Fine. They are up there.": "まだ上があるのか。いいよ、きっと上にいる。",
 "Last one. Almost there.": "最後の階だ。もうすぐだな。",
 "THE WHOLE WAY": "道ぜんぶ",
 "THE WAY UP": "のぼる道",
 "TO THE DOOR": "扉まで",
 "ROLL IT UP": "巻く",
 "FIGHT": "戦い",
 "BIG ONE": "大物",
 "THE DOOR": "あの扉",
 "REST": "ひと休み",
 "SELLER": "行商",
 "A THING": "ひろい物",
 "A MEMORY": "一年後",
 "TAILOR": "仕立屋",
 "LOST & FOUND": "忘れ物",
 "SOMEBODY": "誰かいる",
 "TWO WAYS": "二択",
 "A GAME": "賭け",
 "AN ECHO": "こだま",
 "EMPTY ROOM": "空き部屋",
 "CANNOT TELL": "見えない",
 "I KNOW THIS": "知ってる",
 "HOW TO PLAY": "遊び方",
 "Drag it onto them.": "あいつまで引っぱる。",
 "The number up there is coming for you. Hide.": "頭の上の数字がこっちに来る。隠れて。",
 "Their turn.": "次は向こうの番。",
 "Click it, then tear it.": "これを押して、破る。",
 "Half a card hits too.": "半分でも殴れる。",
 "Out of energy. End the turn.": "力ぎれ。ターン終了。",
 "Sew the other half onto this one.": "残りの半分を、このカードに縫う。",
 "No needle left. You get one next turn.": "針がない。次のターンにまた来る。",
 "What you sew works better. Use it.": "自分で縫ったほうが強い。使って。",
 "That is all of it. Go on.": "これで全部。あとは好きに。",
 "And the other one?": "どれと替える？",
 "Another one": "ほかのカード",
 "Your pocket is full. Swap it for which one?": "ポケットがいっぱい。どれと替える？",
 "Never mind": "やめる",
 "Eat it": "食べる",
 "Throw it away": "捨てる",
 "Put it back": "しまう",
 "LEAVE ONE, TAKE ONE": "ひとつ置いて、ひとつ取る",
 "You have nothing to leave.": "置いていける物がない。",
 "What will you leave?": "どれを置いていく？",
 "GRAB IT": "盗んで逃げる",
 "It will come after you.": "追いかけてくる",
 "\"HEY!\"": "「おい！！」",
 "You owe it.": "お代を払ってない",
 "THE BUTTON SELLER": "追ってきたボタン売り",
 "SWAP": "物々交換",
 "Leave one, take one": "置いて、取る",
 "Touch to begin": "クリックして開始",
 "DIFFICULTY": "難易度",
 "No extra rules.": "追加ルールなし",
 "DONE": "これでいい",
 "They go easy on you.": "敵は手加減してくれる",
 "Enemies toughen up a little. More of the big ones on the way.": "敵が少し強い。道中の大物も増える",
 "A little tougher again. Ordinary ones hit harder still.": "さらに少し強い。ザコの攻撃が痛い",
 "A little tougher again, the big ones most of all.": "さらに少し強い。とくに大物",
 "A little tougher again, and so is whoever is behind the door.": "さらに少し強い。扉の向こうの相手も",
 "Enemies go all out. Between floors you only get half your lost HP back.": "敵が本気。階を上がっても減った体力は半分しか戻らない",
 "AGE #": "{0}歳",
 "Day #": "{0}日目"
};
  if (typeof module !== 'undefined') module.exports = root.JA; })(typeof window !== 'undefined' ? window : globalThis);

;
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

;
'use strict';
var SNDS={"m":{"boss":[41.40118,75.77229,1,0],"climb":[0.12,36.11639,1,0.25],"end":[0.12,64.68628,1,0.25],"fight":[0.12,41.97748,1,0.25],"town":[0.12,37.9917,1,0.25]},"s":{"bad":0.55,"bell":0.7,"big":1,"block":0.75,"buff":0.55,"coinflip":0.7,"door":0.8,"draw":0.5,"fire":0.7,"gold":0.7,"hit":0.85,"howl":0.8,"hurt":0.75,"no":0.6,"pick":0.35,"sew":0.7,"step":0.55,"tear":0.75,"tear2":0.8,"throw":0.6,"win":0.7,"b_charge":0.42,"b_shot":0.6,"b_hit_a":0.8,"b_hit_b":0.8,"b_hit_c":0.8,"b_tap_a":0.6,"b_tap_b":0.6,"b_cut":0.85,"b_kick":0.95,"b_push":0.95,"b_burn":0.8,"b_bite":0.9,"b_slam":1,"b_scream":0.55,"b_wave":0.8,"b_dark":0.8,"b_crack":0.7,"b_boom":1,"b_guard":0.75,"b_parry":0.9,"b_shatter":0.9,"b_claw":0.85,"b_rip":0.8,"b_seam":0.75,"b_kill":1,"b_rise":0.5,"b_fall":0.5},"v":{"baker_10tcrl1":1,"baker_17hwpfk":1,"baker_186dwul":1,"baker_1dtjbvi":1,"baker_1jv6bcr":1,"baker_1l90exa":1,"baker_1mhj3au":1,"baker_1p8j2qn":1,"baker_1tk96wu":1,"baker_1w55vd0":1,"baker_64nb":1,"baker_6zvx06":1,"baker_lv6sci":1,"baker_vwwewp":1,"baker_wu96p7":1,"baker_ztea":1,"dau_185q9zt":1,"dau_30jm0":1,"gen_17ii5s2":1,"gen_1bc0t9p":1,"gen_1ckpycg":1,"gen_1h8mg87":1,"gen_1ipkukc":1,"gen_1kil95m":1,"gen_1lbbyi4":1,"gen_1n7jzj0":1,"gen_4ag4q9":1,"gen_4jou1x":1,"gen_5bvoe":1,"gen_cfbwj9":1,"gen_d9vng9":1,"gen_wa6p5i":1,"her_10o3g9s":1,"her_115v6kh":1,"her_11x53as":1,"her_12pgs4x":1,"her_12wo0gi":1,"her_13auc2p":1,"her_148unbi":1,"her_1550l9z":1,"her_155pzh5":1,"her_17muao6":1,"her_17yxhy":1,"her_1824xm7":1,"her_18swp47":1,"her_18z8mof":1,"her_19bb7cb":1,"her_1acxdyp":1,"her_1ag8sng":1,"her_1b37196":1,"her_1bhfcuw":1,"her_1c4fmz9":1,"her_1dy2jcp":1,"her_1dzc9b0":1,"her_1e72yz2":1,"her_1ejfnd4":1,"her_1ekdlcs":1,"her_1gtka30":1,"her_1hxtew5":1,"her_1jeyxte":1,"her_1me7mv":1,"her_1mfh4t3":1,"her_1mooesh":1,"her_1ni1by5":1,"her_1owljkc":1,"her_1p3m240":1,"her_1pe1wqa":1,"her_1pfgc9u":1,"her_1pk5gry":1,"her_1pqe42n":1,"her_1q1sj4f":1,"her_1qew60":1,"her_1qvmyin":1,"her_1r6lm9":1,"her_1rb2dj4":1,"her_1rl1o1f":1,"her_1rvqrbs":1,"her_1s2zfhw":1,"her_1snkkkd":1,"her_1ts3pun":1,"her_1tshk80":1,"her_1u9mr":1,"her_1vo8m8d":1,"her_1vtq6xx":1,"her_1vzeyh7":1,"her_1x0yiw9":1,"her_1xcxuuv":1,"her_1xemmj4":1,"her_1xiw1a3":1,"her_1xpd8iz":1,"her_1xzm6ta":1,"her_1ylqtb0":1,"her_1zw8d":1,"her_2eic0n":1,"her_2tlp3y":1,"her_3gb8lz":1,"her_3s5euk":1,"her_4fe13h":1,"her_4kbstu":1,"her_4qp7wn":1,"her_541oce":1,"her_5epzd":1,"her_5gbu0":1,"her_66db":1,"her_6aounn":1,"her_6c4so3":1,"her_6dpo0m":1,"her_6mgsvf":1,"her_6p9u63":1,"her_7nwxe4":1,"her_7pr61s":1,"her_82u329":1,"her_8oh4pl":1,"her_ag7oj6":1,"her_b2gk9h":1,"her_by3lzs":1,"her_ci1hx8":1,"her_creh7e":1,"her_cthnbi":1,"her_d1ff3u":1,"her_drwqne":1,"her_dybqgr":1,"her_fdaapf":1,"her_fggtcz":1,"her_gedwq1":1,"her_h6elni":1,"her_hj6q0p":1,"her_htsmtg":1,"her_k2e8gi":1,"her_kq5qgl":1,"her_krxvky":1,"her_lt1j7j":1,"her_mjg0jk":1,"her_n137x8":1,"her_n6kza9":1,"her_nzgx8w":1,"her_olj5y6":1,"her_oo19vz":1,"her_pvh13h":1,"her_pyp2in":1,"her_qan4uh":1,"her_qdqsx8":1,"her_qkhcsu":1,"her_qz4zbq":1,"her_r12eyv":1,"her_scypm0":1,"her_sf9o1v":1,"her_so6dgg":1,"her_sv87ib":1,"her_t1gia6":1,"her_uud8te":1,"her_uxu0ln":1,"her_v68drj":1,"her_v761o8":1,"her_vniiqo":1,"her_vsc8dd":1,"her_w3kzje":1,"her_x08e1n":1,"her_xmblpe":1,"her_xrgjam":1,"her_ytpsjl":1,"her_yv3u3h":1,"her_zm7xrc":1,"her_znedub":1,"him_10o3g9s":1,"him_115v6kh":1,"him_11kcpk4":1,"him_11o90ga":1,"him_13ox7pa":1,"him_15678iq":1,"him_17dyuww":1,"him_19bb7cb":1,"him_1a2i6dd":1,"him_1a7d4ac":1,"him_1acxdyp":1,"him_1b006f3":1,"him_1bd15a1":1,"him_1bw2btt":1,"him_1bxcqo8":1,"him_1cpnz47":1,"him_1crblcu":1,"him_1dy2jcp":1,"him_1ekdlcs":1,"him_1esv1r2":1,"him_1fdlcqq":1,"him_1fg5mt9":1,"him_1gmit5n":1,"him_1heg229":1,"him_1hkst6k":1,"him_1hpzu5z":1,"him_1jokx9r":1,"him_1jpm5z3":1,"him_1mgz1pc":1,"him_1mkub8x":1,"him_1muncts":1,"him_1n6t4sa":1,"him_1o09t5i":1,"him_1obcvf5":1,"him_1ogv0hr":1,"him_1okjxs1":1,"him_1okppe0":1,"him_1onmc7t":1,"him_1ordl93":1,"him_1ovtrww":1,"him_1p3m240":1,"him_1p9ppu2":1,"him_1pe1wqa":1,"him_1pxn6n4":1,"him_1pyo69e":1,"him_1qvmyin":1,"him_1ra7fq9":1,"him_1rl1o1f":1,"him_1s2zfhw":1,"him_1saa666":1,"him_1t1oa4f":1,"him_1t6meiu":1,"him_1tshk80":1,"him_1u3rey0":1,"him_1ucieog":1,"him_1vm5bfo":1,"him_1vo8m8d":1,"him_1vtlfw2":1,"him_1xemmj4":1,"him_1xji1xb":1,"him_1zrvde":1,"him_23nwm0":1,"him_24lyf":1,"him_2ggfwh":1,"him_2pf4mn":1,"him_3c53rq":1,"him_3gb8lz":1,"him_3sq9k9":1,"him_4jovxy":1,"him_4k2cic":1,"him_4mrzh":1,"him_5eazg":1,"him_5epzd":1,"him_5gbu0":1,"him_5hhk7j":1,"him_5z377t":1,"him_6c4so3":1,"him_6p9u63":1,"him_75rao0":1,"him_7nwxe4":1,"him_81keqy":1,"him_8p36x2":1,"him_8un5g2":1,"him_a7tbf8":1,"him_amhr5w":1,"him_b2yk94":1,"him_brhlx2":1,"him_ci1hx8":1,"him_clorck":1,"him_cop2ph":1,"him_creh7e":1,"him_d7x4fu":1,"him_df2cjl":1,"him_dmjdgq":1,"him_dqtb5z":1,"him_fggtcz":1,"him_gntgv0":1,"him_hj5mg4":1,"him_ifrv8e":1,"him_inrwkn":1,"him_j8lyhg":1,"him_jm5xtw":1,"him_mbwo5m":1,"him_on8pqv":1,"him_opsqj5":1,"him_pdjmgr":1,"him_pep0ox":1,"him_pk2e08":1,"him_pou6nv":1,"him_pyp2in":1,"him_qdqsx8":1,"him_qkhcsu":1,"him_qwrqaz":1,"him_qz4zbq":1,"him_rqnp5a":1,"him_sjvqj3":1,"him_u05qyn":1,"him_u2tl9u":1,"him_ug6snp":1,"him_v761o8":1,"him_wiq8oa":1,"him_wjkhwo":1,"him_wmxtec":1,"him_wu5e4j":1,"him_xu9kc7":1,"him_xuobq5":1,"him_y8cedx":1,"him_ync3ve":1,"him_yrbvfm":1,"him_yyknls":1,"him_z43qen":1,"him_zcucnj":1,"him_zsh3kp":1,"kid_1amd5lp":1,"kid_1si4jf5":1,"kid_5hjny":1,"kid_64g2":1,"kid_65fq":1,"kid_8al099":1,"kid_9e32nd":1,"kid_gykjej":1,"kid_o09ec4":1,"kid_qgc4wc":1,"kid_upkgv7":1,"man_1784us1":1,"man_19jlyzr":1,"man_1qijp3r":1,"man_1rnpsl9":1,"man_2af7o2":1,"man_3b2jr4":1,"man_k73rx0":1,"man_ote6al":1,"man_sh48pt":1,"sol_135385z":1,"sol_1l78r2k":1,"tell_102jtho":1,"tell_108lm5g":1,"tell_10cu98d":1,"tell_10hfwoc":1,"tell_131gggm":1,"tell_13qlhei":1,"tell_14shgku":1,"tell_14z4ss":1,"tell_17nacwt":1,"tell_18lj5qc":1,"tell_19k50tk":1,"tell_1avk6sv":1,"tell_1ayofxk":1,"tell_1c7bkdk":1,"tell_1cecg8e":1,"tell_1eb5tz7":1,"tell_1f56g6c":1,"tell_1h4qrfv":1,"tell_1jdm0dv":1,"tell_1l3mwno":1,"tell_1l64dii":1,"tell_1lg4pek":1,"tell_1mqv3ms":1,"tell_1n60zky":1,"tell_1pa0i06":1,"tell_1pa62lv":1,"tell_1pkbhlw":1,"tell_1qp1z8p":1,"tell_1r36qxs":1,"tell_1s09n42":1,"tell_1s0hb73":1,"tell_1v90b3r":1,"tell_1vrq3d6":1,"tell_1w92wt6":1,"tell_1xee4gq":1,"tell_1ytmgy0":1,"tell_4i3flg":1,"tell_4ml25b":1,"tell_72x3w5":1,"tell_7yn4b4":1,"tell_84eqql":1,"tell_atyj8y":1,"tell_b20vpl":1,"tell_b5imbg":1,"tell_b94pch":1,"tell_bnpcrz":1,"tell_bzql9k":1,"tell_drbmlg":1,"tell_ejzwc5":1,"tell_eq4iir":1,"tell_fd9gqq":1,"tell_ha0x3z":1,"tell_jyqvr2":1,"tell_l262pg":1,"tell_mqoiy1":1,"tell_nbmwph":1,"tell_omnoiz":1,"tell_oqz6bp":1,"tell_pnn73e":1,"tell_qar3g2":1,"tell_u7lqrv":1,"tell_w7o0sh":1,"tell_wqeeix":1,"tell_xhxjt2":1,"tell_xiuoqw":1,"tell_z1asdq":1}};
