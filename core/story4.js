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
