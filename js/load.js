'use strict';
/* everything that comes down the line goes through here, the things somebody is waiting for first.
   rank: 0 the page cannot open without it, 1 pictures of the pages after this one, 2 films the page comes alive with, 3 and up the rest.
   A line that breaks or goes quiet is dialled again and carries on where it stopped; a big file steps aside when something small is wanted now */
(function (root) {
  const FILE = location.protocol === 'file:', VER = root.VER || null, jobs = new Map(), queue = [], busy = new Set(); let serial = 0, bytes = 0, open = 0, spent = 0, clock = 0;
  const key = u => VER && VER[u] ? `${u}?h=${VER[u]}` : null, shelf = VER && root.caches ? caches.open('half').catch(() => null) : Promise.resolve(null);
  /* bytes a second, counted only while something is on its way */
  const rate = () => { const s = spent + (busy.size ? performance.now() - clock : 0); return s > 400 ? bytes / s * 1000 : Infinity; };
  const on = j => { if (!busy.size) clock = performance.now(); busy.add(j); }, off = j => { if (busy.delete(j) && !busy.size) spent += performance.now() - clock; if (spent > 20000) { spent /= 2; bytes /= 2; } };
  const count = f => { let n = 0; for (const j of busy) if (f(j)) n++; return n; };
  function turn() {
    if (!queue.length) return; const now = performance.now(); queue.sort((a, b) => a.rank - b.rank || a.n - b.n);
    for (let i = 0; i < queue.length; i++) {
      const j = queue[i]; if (j.at > now) continue; const r = j.rank, free = r < 1 ? count(x => x.rank < 1) < 8 : r < 2 ? count(x => x.rank < 2) < 6 : busy.size < 2 && !queue.some(x => x.rank < 2 && x.at <= now); if (!free) break;
      queue.splice(i--, 1); if (r < 2 && rate() < 9e5) for (const b of busy) if (b.rank >= 2 && !b.held) { b.held = true; b.stop.abort(); } run(j);
    }
  }
  const later = (j, ms) => { j.at = performance.now() + ms; queue.push(j); setTimeout(turn, ms + 5); };
  async function run(j) {
    on(j); const stop = j.stop = new AbortController(); j.held = false; let t = 0; const watch = ms => { clearTimeout(t); t = setTimeout(() => stop.abort(), ms); }; watch(j.tries ? 9000 : 12000);
    try {
      const box = j.got ? null : await shelf, had = box && key(j.url) && await box.match(key(j.url)).catch(() => null); if (had) { const b = await had.arrayBuffer(); bytes += b.byteLength; clearTimeout(t); off(j); jobs.delete(j.url); j.ok(b); return turn(); }
      const h = j.got ? {Range: `bytes=${j.got}-`} : {}; if (j.got && j.tag) h['If-Range'] = j.tag;
      /* asked again under another name: the same name would queue up behind the request that hangs */
      const r = await fetch(j.tries ? `${j.url}?r=${j.tries}` : j.url, {signal: stop.signal, headers: h, cache: j.tries ? 'no-store' : 'no-cache', priority: j.rank < 1 ? 'high' : j.rank < 2 ? 'auto' : 'low'});
      if (r.status !== 206) { j.parts = []; j.got = 0; } if (!r.ok) { if (r.status >= 400 && r.status < 500 && ![408, 416, 425, 429].includes(r.status)) j.lost = true; throw Error(r.status); }
      const size = r.headers.get('content-encoding') ? 0 : j.got + +(r.headers.get('content-length') || 0); j.tag = r.headers.get('content-encoding') ? '' : r.headers.get('etag') || ''; const from = r.body.getReader(); watch(9000);
      for (;;) { const {done, value} = await from.read(); if (done) break; j.parts.push(value); j.got += value.length; bytes += value.length; watch(9000); } if (size && j.got < size) throw Error('short');
      clearTimeout(t); const all = new Uint8Array(j.got); let a = 0; for (const p of j.parts) { all.set(p, a); a += p.length; } off(j); j.parts = [];
      const put = key(j.url) && await shelf; if (put) { const type = r.headers.get('content-type') || ''; await put.put(key(j.url), new Response(all.slice(), {headers: {'content-type': type, 'content-length': String(all.length)}})).catch(() => {}); } if (jobs.get(j.url) === j) jobs.delete(j.url); j.ok(all.buffer);
    } catch (e) {
      clearTimeout(t); off(j); if (j.gone) { j.no(e); } else if (j.lost) { jobs.delete(j.url); j.no(e); } else if (j.held) later(j, 0); else { j.tries++; rough.add(j.url); /* a picture that nobody keeps for us has to come in one piece */ if (!j.tag) { j.parts = []; j.got = 0; } later(j, Math.min(5000, 250 * 2 ** Math.min(j.tries, 5))); }
    }
    turn();
  }
  addEventListener('online', () => { queue.forEach(j => j.at = 0); turn(); });
  function get(url, rank) {
    if (!(rank >= 0)) rank = 3; if (FILE) { const no = Promise.reject(Error('no line')); no.catch(() => {}); return no; } let j = jobs.get(url); if (j) { hurry(url, rank); return j.p; }
    j = {url, rank, n: serial++, parts: [], got: 0, tries: 0, at: 0}; j.p = new Promise((ok, no) => { j.ok = ok; j.no = no; }); j.p.catch(() => {}); jobs.set(url, j); queue.push(j); if (!open) { open = 1; queueMicrotask(() => { open = 0; turn(); }); } return j.p;
  }
  function hurry(url, rank) { const j = jobs.get(url); if (j && rank < j.rank) { j.rank = rank; turn(); } }
  /* nobody will want it after all */
  function drop(url) { const j = jobs.get(url); if (!j) return; j.gone = true; jobs.delete(url); const i = queue.indexOf(j); if (i >= 0) { queue.splice(i, 1); j.no(Error('gone')); } else if (j.stop) j.stop.abort(); }
  /* a picture is fetched here and then unpacked from what the browser kept. It resolves with the picture, or with nothing if there is no such file */
  const nap = ms => new Promise(r => setTimeout(r, ms)), rough = new Set(), sw = !FILE && VER && navigator.serviceWorker;
  /* the browser asks for the file once more by itself. If it had to be asked for twice already, that is left to the shelf in the house: a line like this one may swallow the question */
  const inHouse = () => sw && !sw.controller ? Promise.race([new Promise(r => sw.addEventListener('controllerchange', r, {once: true})), nap(5000)]) : Promise.resolve();
  const unpack = (m, url) => { m.src = url; return m.decode().then(() => m); };
  const img = async (url, rank, m) => { m = m || new Image(); if (FILE) return unpack(m, url).catch(() => null); try { await get(url, rank); } catch (e) { return null; } if (rough.has(url)) await inHouse();
    for (let i = 0; i < 6; i++) { const v = await Promise.race([unpack(m, i ? `${url}?again=${i}` : url).catch(() => 0), nap(4000 + i * 1500)]); if (v) return v; await nap(300); } return null; };
  /* a picture on the page that broke on the way is put back as soon as it is here */
  addEventListener('error', e => { const t = e.target; if (FILE || !t || t.tagName !== 'IMG' || !t.isConnected || (t.again = (t.again || 0) + 1) > 4) return; const u = t.src.split(/[?#]/)[0], base = new URL('.', location.href).href; if (u.startsWith(base)) img(u.slice(base.length), 0).then(m => { if (m && t.isConnected) t.src = `${u}?again=${t.again}`; }); }, true);
  /* the letters are used as they came, straight from memory */
  const faces = {}, face = (file, fam, weight, rank) => { const u = `font/${file}.woff`; if (faces[u]) { hurry(u, rank); return faces[u]; } return faces[u] = get(u, rank).then(b => { let range = ''; for (const c of document.styleSheets) try { for (const r of c.cssRules) if (r.type === 5 && r.cssText.includes('/' + file + '.woff')) range = r.style.getPropertyValue('unicode-range'); } catch (e) {} const f = new FontFace(fam, b, Object.assign({weight: String(weight)}, range ? {unicodeRange: range} : {})); document.fonts.add(f); return f.load(); }).catch(() => document.fonts.load(`${weight} 20px ${fam}`, 'A另').catch(() => {})); };
  root.LOAD = {face, get, img, hurry, drop, get slow() { return rate() < 7e5; }, get rate() { return Math.round(rate() / 1024); }, get line() { return [...busy].map(j => `*${j.url} ${j.rank} ${j.got >> 10}K${j.tries ? ' try ' + (j.tries + 1) : ''}`).concat(queue.map(j => `${j.url} ${j.rank}`)); }};
})(this);
