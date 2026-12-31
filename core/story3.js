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
