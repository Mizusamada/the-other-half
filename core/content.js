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
