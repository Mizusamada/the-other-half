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
