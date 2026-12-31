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
