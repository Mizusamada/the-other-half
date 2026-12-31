'use strict';
/* How the tower changes pages. She turns, and a sheet of paper comes round with her: one bent line swings across the picture, and a second one after it
   that lets the next page through. Where the second line comes to rest is the edge of the strip the next page is written on. Nothing stops on the way and
   nothing flies off for show: whatever moves ends up as part of the page. On the paper she is three flat colours; the real ones fill in from her head down. */
(function (root) {
  const {el, $, anim} = UI, INK = '#1b1033', CREAM = '#fbeedb', RED = '#f0492b', VIO = '#6420b8', APR = '#ff9f58', LIL = '#b9a2e3', DUSK = '#2a184c', FAST = 'cubic-bezier(.16,.84,.3,1)';
  /* the paper, what is lettered on it, her dark / between / light, the stripe behind the line */
  const on = (a, b) => [CREAM, '#f3e0c6', INK, b, a, a], LOOK = {
    fight: [DUSK, '#34205c', VIO, LIL, CREAM, APR], elite: [DUSK, '#34205c', VIO, LIL, CREAM, APR], boss: [DUSK, '#34205c', RED, '#c93a20', CREAM, RED],
    shop: on(RED, '#c93a20'), choice: on(RED, '#c93a20'), rest: on(APR, '#e07f3a'), gamble: on(APR, '#e07f3a'), item: on(APR, '#e07f3a'), swap: on(APR, '#e07f3a'), tailor: on(VIO, '#4a1690'), event: on(VIO, '#4a1690'), memory: on(VIO, '#4a1690'), lost: on(LIL, '#8f74c9'), echo: on(LIL, '#8f74c9'), empty: on(LIL, '#8f74c9'),
    map: [VIO, '#5a1ca8', INK, LIL, CREAM, APR]
  };
  const VS = 'attribute vec2 a;varying vec2 p;uniform vec4 box;void main(){p=box.xy+(vec2(a.x,-a.y)*.5+.5)*box.zw;gl_Position=vec4(a,0.,1.);}', FS = `precision highp float;varying vec2 p;
uniform vec3 cs,cw,hd,hm,hl,ca,ct,fd;uniform vec4 rh,r0,r1,r2,rw,la,lb;uniform vec2 ba,bb,mir;uniform float px,boy,band,fy,fade,thr,wr;uniform sampler2D th,t0,t1,t2,tw;
vec4 tx(sampler2D t,vec4 r){vec2 u=(p-r.xy)/r.zw;if(r.z<1.||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);vec4 c=texture2D(t,u);return vec4(c.rgb/max(c.a,.004),c.a);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
/* how far beyond a bent line: l = point on it, angle, half its length; b = belly, wave */
float side(vec4 l,vec2 b){vec2 q=vec2(mir.x>.5?mir.y-p.x:p.x,p.y)-l.xy,n=vec2(-cos(l.z),-sin(l.z)),d=vec2(sin(l.z),-cos(l.z));float f=clamp(dot(q,d)/l.w,-1.6,1.6);return dot(q,n)-b.x*cos(f*1.5708)-b.y*sin(f*3.1416);}
float st(float x){return clamp(x/px+.5,0.,1.);}
void main(){float A=st(side(la,ba)),sb=side(lb,bb),B=st(sb);vec4 H=tx(th,rh),F0=tx(t0,r0),F1=tx(t1,r1),F2=tx(t2,r2);
vec3 c=cs;vec2 w=p-rw.xy;w=vec2(cos(wr)*w.x+sin(wr)*w.y,-sin(wr)*w.x+cos(wr)*w.y)/rw.zw+.5;if(rw.z>1.&&w.x>0.&&w.y>0.&&w.x<1.&&w.y<1.)c=mix(c,cw,texture2D(tw,w).a);
c=mix(c,ca,st(sb+band));
c=mix(c,mix(fd,hl,smoothstep(.77,.82,lum(F2.rgb))),F2.a);c=mix(c,mix(fd,hl,smoothstep(.77,.82,lum(F1.rgb))),F1.a);c=mix(c,mix(fd,hl,smoothstep(.77,.82,lum(F0.rgb))),F0.a);
float l=lum(H.rgb),lo=boy>.5?.24:.42,hi=boy>.5?.74:.84;vec3 h=mix(mix(hd,hm,smoothstep(lo-.02,lo+.02,l)),hl,smoothstep(hi-.025,hi+.025,l));float al=A*(1.-B)*fade,filled=st(fy-p.y);
c=mix(c,h,H.a);al*=1.-H.a*filled;
float T=st(thr-abs(sb))*A*step(.1,thr)*(1.-H.a*filled);c=mix(c,ct,T);al=max(al,T);gl_FragColor=vec4(c*al,al);}`;
  let G = null; function sheet() {
    if (G && !G.g.isContextLost()) return G; if (G === 0) return null; const c = document.createElement('canvas'), g = c.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance'}); if (!g) { G = 0; return null; }
    const sh = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); return o; }, P = g.createProgram(), fs = sh(g.FRAGMENT_SHADER, FS); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, fs); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) { console.error(g.getShaderInfoLog(fs)); G = 0; return null; }
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    const U = {}, u = n => n in U ? U[n] : (U[n] = g.getUniformLocation(P, n)), T = ['th', 't0', 't1', 't2', 'tw'].map((n, i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.uniform1i(u(n), i); return {seen: '', size: ''}; }); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    G = {c, g, set: (n, ...v) => g['uniform' + v.length + 'f'](u(n), ...v), pic(i, e, tag) { const t = T[i]; if (t.seen === tag) return !t.bad; t.seen = tag; t.bad = false; g.activeTexture(g.TEXTURE0 + i); const z = e.width + 'x' + e.height; try { if (t.size === z) g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, e); else { t.size = z; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, e); } } catch (x) { t.bad = true; t.size = ''; } return !t.bad; }, draw() { g.drawArrays(g.TRIANGLES, 0, 3); }}; return G;
  }
  UI.sheet = () => !!sheet();
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), clamp = x => Math.max(0, Math.min(1, x)), frame = () => new Promise(r => requestAnimationFrame(r)), mix = (a, b, e) => a + (b - a) * e;
  /* off at once, quickest in the first third, long and soft to the end */
  const E = u => 1 - Math.pow(1 - Math.pow(clamp(u), 1.35), 2.6);
  const spot = {x: 800, y: 450, t: -1e9}; addEventListener('pointerdown', e => { const p = UI.point(e); spot.x = p.x; spot.y = p.y; spot.t = performance.now(); }, true);
  const LOOSE = '.day,.said,.leaf,.shears,.wares,.held,.ware.bird,.seller,.patter,h1,.act,.body,.flick,.thing,.back,.loot,.cell,.talk,.page .acts,.grab,.mine,.there,.unroll';
  function lettering(word, size, k) { const e = el('w', word); e.style.fontSize = size + 'px'; $('#over').before(e); const cs = getComputedStyle(e), c = document.createElement('canvas'), g = c.getContext('2d'), W1 = e.offsetWidth, H1 = e.offsetHeight; c.width = Math.ceil(W1 * k); c.height = Math.ceil(H1 * 1.3 * k); g.scale(k, k); g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; g.letterSpacing = cs.letterSpacing; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(word, 0, H1 * .65); e.remove(); return [c, W1, H1 * 1.3]; }
  UI.splice = async function (old, screen, o, v) {
    const {x0, y0, w, h, extra} = v, kind = LOOK[o.kind] ? o.kind : 'event', [cs, cw, hd, hm, hl, ca] = LOOK[kind], away = kind === 'map', S = sheet(), k = Math.min(1, UI.scale * (devicePixelRatio || 1)), cut = el('splice ' + kind, ''); $('#over').before(cut); extra.push(cut);
    const P = performance.now() - spot.t < 900 ? spot : o.rect ? {x: o.rect.x + o.rect.w / 2, y: o.rect.y + o.rect.h / 2} : null;
    /* pressed: it answers in the same frame, and everything else that was lettered there is gone */
    const keep = P && [...old.querySelectorAll('.leaf,.act,.back,.ware,.cell,button')].find(e => { const q = UI.box(e); return e.offsetWidth && P.x >= q.x - 8 && P.x <= q.x + q.w + 8 && P.y >= q.y - 8 && P.y <= q.y + q.h + 8; });
    if (keep) { keep.classList.add('struck'); anim(keep, [{scale: .92}, {scale: 1.1, offset: .45}, {scale: 1.05}], 170, 'ease-out'); } old.classList.add('hushed'); old.querySelectorAll(LOOSE).forEach(e => { if (e !== keep && !e.contains(keep) && !(keep && keep.contains(e))) e.style.visibility = 'hidden'; }); SND.play('throw'); FIG.twang(30);
    let covered = false; const cover = () => { if (covered) return; covered = true; old.style.opacity = 0; screen.style.zIndex = 6; screen.style.opacity = ''; if (o.cover) o.cover(); }; v.finish = () => { cover(); screen.style.willChange = screen.style.zIndex = ''; S.c.remove(); };
    /* the next page is painted before anything moves, so that nothing waits for it in the middle */
    old.style.willChange = screen.style.willChange = 'opacity'; screen.style.opacity = .004; screen.style.zIndex = 6; FIG.wait();
    S.c.width = Math.round(w * k); S.c.height = Math.round(h * k); S.c.style.cssText = `position:absolute;left:${x0}px;top:${y0}px;width:${w}px;height:${h}px;opacity:0`; cut.append(S.c); S.g.viewport(0, 0, S.c.width, S.c.height);
    let tw = [0, 0]; if (o.word) { const n = [...o.word].reduce((a, c) => a + (/[^\x00-\xff]/.test(c) ? 1 : .56), 0), [c, a, b] = lettering(o.word, Math.floor(Math.min(h * .82, w * 1.02 / n)), k); S.pic(4, c, 'w' + performance.now()); tw = [a, b]; }
    [['cs', cs], ['cw', cw], ['hd', hd], ['hm', hm], ['hl', hl], ['ca', ca], ['ct', RED], ['fd', RED]].forEach(([n, c]) => S.set(n, ...rgb(c))); S.set('box', x0, y0, w, h); S.set('px', 1 / k); S.set('boy', UI.hero === 'boy' ? 1 : 0); S.set('mir', away ? 1 : 0, 2 * x0 + w); S.set('wr', -.12);
    const url = e => (getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1], pics = [...screen.querySelectorAll('.bg')].map(url).filter(Boolean).map(u => Object.assign(new Image(), {src: u})).concat([...screen.querySelectorAll('img')].slice(0, 24)); await Promise.race([Promise.all(pics.map(m => m.decode().catch(() => {}))), UI.wait(420)]); await frame(); await frame(); if (!v.live()) return;
    const foes = o.foe ? [...screen.querySelectorAll('.foe .actor')].slice(0, 3) : []; let stamp = 0;
    /* she and whoever is waiting: the very drawings that are on the page, so the paper and the page always agree */
    const cast = () => { stamp++; const put = (n, i, e) => { if (!e || !e.isConnected || !e.width) { S.set(n, 0, 0, 0, 0); return; } const b = UI.box(e); if (S.pic(i, e, e.dataset.f || 'n' + stamp)) S.set(n, b.x, b.y, b.w, b.h); else S.set(n, 0, 0, 0, 0); }; put('rh', 0, document.querySelector('.figure .actor') || screen.querySelector('.stand .actor')); for (let i = 0; i < 3; i++) put('r' + i, i + 1, foes[i]); };
    /* where the line comes to rest */
    const page = screen.querySelector('.foot:not(.slip) .page') || (screen.matches('.foot:not(.slip)') ? screen.querySelector('.page') : null), war = !!o.foe, rest = page ? UI.box(page).y + 14 : war ? UI.H * (UI.tall ? .61 : .705) : y0 + h + 60, belly = war && !UI.tall ? -h * .05 : 0;
    const L1 = [0, 260], L2 = [170, 620], END = 860, title = o.land && screen.querySelector(o.land), T0 = performance.now(); screen.getAnimations({subtree: true}).forEach(a => a.currentTime = 0);
    if (title) anim(title, [{translate: `${away ? -90 : 330}px -190px`, scale: 1.9}, {translate: '0 0', scale: 1}], 400, FAST, {delay: 270, fill: 'backwards'}); if (screen.querySelector('.page') && !page) anim(screen.querySelector('.page'), [{translate: '-150px -120px', rotate: '-5deg'}, {translate: '0 0', rotate: '0deg'}], 420, FAST, {delay: 230, fill: 'backwards'});
    { const bg = screen.querySelector('.bg'); if (bg && !war) anim(bg, [{translate: `${away ? 70 : -70}px -30px`, scale: 1.1}, {translate: '0 0', scale: 1}], 640, FAST, {delay: 200, fill: 'backwards'}); }
    FIG.swoop(680, away); SND.play('door');
    await new Promise(done => {
      let last = 0, V = 0, heard = false; const f = () => {
        if (!v.live()) return done(); const t = performance.now() - T0, a = E(t / L1[1]), b = E((t - L2[0]) / (L2[1] - L2[0])), db = b - E((t - 17 - L2[0]) / (L2[1] - L2[0])), da = a - E((t - 17) / L1[1]), ring = t > L2[1] - 60 ? Math.exp(-(t - L2[1] + 60) / 85) * Math.sin((t - L2[1] + 60) / 22) * 15 : 0; cast();
        S.set('la', mix(x0 - 160, x0 + w / 2, a), mix(y0 + h / 2, y0 + h + 220, a), a * 1.5708, Math.max(w, h) * .62); S.set('ba', -da * 2600, da * 900);
        S.set('lb', mix(x0 - 520, x0 + w / 2, b), mix(y0 + h / 2, rest, b), b * 1.5708, mix(Math.max(w, h) * .62, w * .56, b)); S.set('bb', belly * b - db * 3600 + ring, db * 1900 * (1 - b)); S.set('band', 6 + db * 2600); S.set('thr', 5 * clamp((END - t) / 90) + db * 40);
        S.set('fade', page || war ? clamp((L2[1] + 60 - t) / 90) : 1); S.set('fy', mix(y0 - 20, y0 + h + 40, clamp((t - 330) / 250))); S.set('rw', x0 + w * (away ? .44 : .56) + (away ? 1 : -1) * (t - 300) * .22, y0 + h * .47, ...tw);
        if (a >= .999) cover(); if (!heard && b > .5) { heard = true; SND.play('sew'); }
        S.draw(); S.c.style.opacity = 1; if (t >= END) { S.c.style.opacity = 0; return done(); } requestAnimationFrame(f);
      }; f();
    });
  };
})(this);
