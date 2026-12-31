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
