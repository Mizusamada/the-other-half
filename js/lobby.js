'use strict';
/* the room where you meet before a climb, what you can shout to each other during one, and what happens when somebody's line breaks */
(function (root) {
  const {el, btn, wait, anim, $, OUT, IN, BACK} = UI, t = W.t; let page = null, opts = null, stood = [], hero = 'girl', bubble = 0;
  const SAY = [['Wait.', '等一下'], ['Mine.', '我来'], ['This one!', '打这个！'], ['Help.', '救我'], ['Got a half for me?', '有半张给我吗？'], ['Ready.', '好了'], ['Nice.', '漂亮'], ['...', '……']];
  const seatOf = () => { const m = GAME.meta; return {hero, steps: CONTENT.STEPS.length - 1, step: m.step || 0, kept: [m.kept, m.kept2, m.kept3], ghost: m.ghost}; };
  const who = i => t(`${i + 1}`, `${i + 1} 号`);

  function open(o) {
    opts = o || opts || {}; close(true); page = el('sheet lobby', `<div class="far"></div><div class="folk"><img class="a" src="img/boy_back.webp" alt=""><img class="b" src="img/girl_back.webp" alt=""></div><h2>${t('CLIMB TOGETHER', '一起爬')}</h2><div class="in"></div>`); page.append(btn('back', t('GO BACK', '返回'), () => { stood = []; NET.leave(); close(); })); $('#over').append(page); anim(page, [{transform: 'translateY(-1000px)'}, {transform: 'none'}], 260, OUT); first();
  }
  function close(now) { if (!page) return; const p = page; page = null; if (now) p.remove(); else anim(p, [{transform: 'none'}, {transform: 'translateY(-1000px)'}], 200, IN).then(() => p.remove()); }
  const put = h => { const b = page.querySelector('.in'); b.className = 'in'; b.innerHTML = h || ''; page.classList.remove('inside'); return b; };
  const row = (box, n, d, fn, no) => { const b = btn('act' + (no ? ' no' : ''), `<b>${n}</b>${d ? `<span>${d}</span>` : ''}`, () => { SND.play(no ? 'no' : 'pick'); if (!no) fn(); }); box.append(b); return b; };
  /* the one who opens the room says how hard it is */
  const hard = w => { const b = row(w, GAME.stepName(), '', () => GAME.steps(() => { b.firstChild.textContent = GAME.stepName(); })); b.classList.add('sethard'); };
  /* one computer, or two */
  function first(note) {
    const b = put('<div class="ways"></div><p class="note"></p>'), w = b.querySelector('.ways'), old = GAME.store.get('net', null); b.querySelector('.note').textContent = note || '';
    row(w, t('One computer', '同一台电脑'), t('You play both of them.', '两个人都归你'), () => { close(); opts.here(); });
    row(w, t('Open a room', '开个房间'), t('Two to four.', '两到四个人'), () => host(), !NET.can); row(w, t('Go to a room', '去别人的房间'), t('You need its five letters.', '要五个字母的房号'), () => code(), !NET.can);
    if (old && old.run) row(w, t('Go on where you were', '接着上次的'), `${old.code} · ${t(`${old.seats.length} of you`, `${old.seats.length} 个人`)}`, () => host(old), !NET.can);
    hard(w);
    [...w.children].forEach((e, i) => anim(e, [{transform: 'translateX(500px)'}, {transform: 'none'}], 280, OUT, {delay: 80 + i * 60, fill: 'backwards'}));
  }
  async function host(old) { busy(t('Opening the door', '正在开门')); try { await NET.open(seatOf(), old); if (page) room(); } catch (e) { if (page) first(t('No line out. Try again.', '没连上，再试一次。')); } }
  function busy(s) { put(`<div class="busy">${s}<i></i><i></i><i></i></div>`); }
  function code(note, was) {
    const b = put(`<label class="code"><span>${t('Room', '房号')}</span><input maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="latin"></label><p class="note"></p><div class="ways"></div>`), i = b.querySelector('input'); b.querySelector('.note').textContent = note || ''; i.value = was || '';
    const go = () => { const c = i.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 5) knock(c); else { SND.play('no'); i.focus(); } }; row(b.querySelector('.ways'), t('Knock', '敲门'), '', go); i.addEventListener('input', () => { const v = i.value.toUpperCase().replace(/[^A-Z]/g, ''); if (v !== i.value) i.value = v; }); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); }); setTimeout(() => i.focus(), 60);
  }
  async function knock(c) { busy(t('Knocking', '敲门中')); try { await NET.join(c, seatOf()); if (page && page.querySelector('.busy')) busy(t('Coming in', '进来了')); } catch (e) { if (page) code(e.message === 'none' ? t('Nobody is in that room.', '这个房间没人。') : t('No line to them. Try again.', '没连上，再试一次。'), c); } }
  /* everybody in a row, each on a paper of their own */
  function room() {
    if (!page) return; const S = NET.seats, me = S[NET.me], old = NET.host ? !!NET.saved : NET.old, all = S.length > 1 && S.every((s, i) => s.here && (s.ready || i === NET.me)), b = put(`<div class="row"></div><div class="ways"><div class="roomno"><span>${t('Room', '房号')}</span><b>${NET.code}</b></div></div>`), r = b.querySelector('.row'), w = b.querySelector('.ways'); b.classList.add('full'); page.classList.add('inside'); if (!me) return;
    /* whoever is still choosing looks the other way; whoever is ready has the needle out */
    const now = [];
    for (let i = 0; i < (old ? S.length : 4); i++) {
      const s = S[i], set = s && (s.ready || i === NET.me && NET.host), e = el('seat' + (!s ? ' none' : s.here ? '' : ' away') + (i === NET.me ? ' me' : '') + (set ? ' ready' : ''), `${s ? `<img class="${s.hero}" src="img/${s.hero}_${set ? 'idle' : 'back'}.webp" alt="">` : ''}<p><b>${i + 1}</b><span>${!s ? t('empty', '空着') : !s.here ? t('not here yet', '还没来') : i === NET.me ? t('you', '你') : s.ready ? t('ready', '好了') : t('choosing', '在挑')}</span></p>`);
      e.style.setProperty('--k', i); r.append(e); now[i] = s ? s.hero + (set ? 1 : 0) + s.here : ''; const m = e.querySelector('img'); if (m && now[i] !== stood[i]) anim(m, stood[i] ? [{transform: 'translateY(-26px)'}, {transform: 'none'}] : [{transform: 'translateX(-420px)', opacity: 0}, {transform: 'none', opacity: 1}], stood[i] ? 200 : 340, OUT);
    } stood = now;
    if (!old) { const p = el('pick'); ['girl', 'boy'].forEach(h => p.append(btn('who' + (me.hero === h ? ' on' : ''), `<i style="background-image:url(img/${h}_bust.webp)"></i>${h === 'girl' ? t('HER', '她') : t('HIM', '他')}`, () => { hero = h; SND.play('pick'); NET.sit({hero: h}); }))); w.append(p); }
    if (/^http/.test(location.protocol) && NET.host) row(w, t('Copy the link', '复制链接'), '', async () => { const u = location.origin + location.pathname + '?room=' + NET.code; try { await navigator.clipboard.writeText(u); UI.say(t('Copied.', '复制好了。')); } catch (e) { UI.say(u, 6000); } });
    if (NET.host && !old) hard(w);
    if (NET.host) row(w, t('Climb', '出发'), old && !all ? t('Whoever is missing can come in later.', '没到的人路上还能进来') : S.length < 2 ? t('Waiting for somebody.', '等人来') : all ? '' : t('Somebody is still choosing.', '还有人没挑好'), start, S.length < 2 || !old && !all); else row(w, me.ready ? t('Wait, not yet', '等等，再挑挑') : t('Ready', '好了'), '', () => NET.sit({ready: !me.ready}));
  }
  function start() {
    if (NET.saved) { const s = NET.saved; return NET.start({run: s.run}); }
    const S = NET.seats, step = Math.min(GAME.meta.step || 0, ...S.map(s => s.steps || 0)); NET.start({seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, step, who: S.map(s => ({hero: s.hero, ghost: s.ghost, kept: s.kept}))});
  }

  /* ---------- on the way ---------- */
  function mouth() {
    const ear = el('shout', `<div class="words"></div>`), w = ear.querySelector('.words'); SAY.forEach((s, k) => w.append(btn('word', t(s), e => { e.stopPropagation(); NET.talk(k); ear.classList.remove('open'); })));
    ear.append(btn('chipbtn mouth', '<svg viewBox="0 0 60 60"><path d="M6 10l48-4v34l-24 2-14 13 2-12-12 1z"/><path class="h" d="M18 20h6v6h-6zM28 19h6v6h-6zM38 18h6v6h-6z"/></svg>', e => { e.stopPropagation(); ear.classList.toggle('open'); })); ear.lastChild.setAttribute('aria-label', t('Say something', '说句话')); return ear;
  }
  function heard(i, k) {
    const s = NET.seats[i]; if (!s || !SAY[k]) return; SND.play('pick'); const at = BATTLE.head && BATTLE.head(i), e = el('heard' + (at ? '' : ' side'), `${at ? '' : `<i style="background-image:url(img/${s.hero}_bust.webp)"></i>`}<b>${i + 1}</b>${t(SAY[k])}`); if (at) { e.style.left = at.x + 'px'; e.style.top = at.y + 'px'; } else e.style.setProperty('--q', bubble++ % 4);
    $('#over').append(e); anim(e, [{transform: 'translate(-50%,20px) scale(.5) rotate(-6deg)', opacity: 0}, {transform: 'translate(-50%,0) rotate(-1.5deg)', opacity: 1}], 200, BACK); setTimeout(() => anim(e, [{opacity: 1}, {opacity: 0}], 200, 'linear').then(() => e.remove()), 2200);
  }
  /* the line broke: the page stays where it is, with a slip over it */
  let slip = null; function hush(text, end) { if (slip) slip.remove(); slip = null; if (!text) return; slip = el('sheet cut', `<div class="slipb"><h2>${text}</h2><div class="ways"></div></div>`); row(slip.querySelector('.ways'), t('Back to title', '回到标题'), '', () => { slip.remove(); slip = null; GAME.title(); }); $('#stage').append(slip); if (!end) slip.querySelector('.slipb').append(el('busy', '<i></i><i></i><i></i>')); }
  NET.hear({
    room() { if (page && !NET.on) room(); }, go(p, again) { hush(); close(true); GAME.party(JSON.parse(JSON.stringify(p))); if (again) SND.play('gold'); }, do: m => BATTLE.feed(m), say: heard, point: (i, e) => BATTLE.mark && BATTLE.mark(i, e),
    sick: l => NET.heal(l, BATTLE.letter()), fix: m => BATTLE.mend(m), gone(i) { UI.say(t(`${who(i)} lost the thread.`, `${who(i)}掉线了`), 2600); BATTLE.absent(); }, back: () => BATTLE.absent(), lost: () => hush(t('The line broke. Knocking again', '线断了，在重连')), shut() { if (NET.on || slip) hush(t('The room is closed.', '房间关了'), true); else if (page) first(t('The room is closed.', '房间关了。')); },
    soon() { if (page) busy(t('They are in a room. You come in at the next one', '他们在屋里，下一间就能进')); else hush(t('Coming in at the next room', '下一间就能进')); }, no: w => { if (page) first(w === 'ver' ? t('One of you has an older game.', '你们俩的版本不一样。') : t('That room is full.', '那个房间满了。')); }, left() { hush(); }
  });
  /* somebody sent you a link with the room in it */
  addEventListener('DOMContentLoaded', () => { const m = /[?&]room=([A-Za-z]{5})/.exec(location.search); if (m) setTimeout(() => { open({here: () => {}}); knock(m[1].toUpperCase()); }, 900); });
  root.LOBBY = {open, close, mouth, SAY};
})(this);
