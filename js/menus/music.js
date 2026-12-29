// Music page, titled BGM (BD2's BGM): categories on the left, a cover carousel with the player in the middle, a track list on the right. Page p-music, opened by the BGM row of the ETC page through the hidden tab #tMusic (title and back arrow come from mainmenu.js; back returns to ETC).
// It also plays the music for the whole game: one playlist that goes on wherever you are (next in order, repeat one or shuffle). The one exception: the Credits window plays the credits track (`window.bgmCredits`). Files are in assets/music/.
// Track: { id, t: title, k: kind line, c: category 'menu' | 'battle' | 'ost', file: name in assets/music, lock?, art: 'logo' | hue 0-359 }. A track with `lock: true` is locked until bgmUnlock(id) is called (none is locked now).
// The music ball (#bgmFab) is on every screen but the main menu: drag it anywhere and it stays there; a tap turns the music off or on, a double tap plays the next track.
// A mini player sits on the main menu above the bottom-left icon: it slides out to the right (cover, title, previous / play / next) and shrinks back to the left; a tap on its cover or title opens this page (back then returns to the main menu).
// Save: S.bgm = { fav: [ids], cat: 'fav' | 'all' | 'menu' | 'battle' | 'ost', only: Unlocked Only (0/1), sort: 0 default / 1 A-Z / 2 favorites first, cur: id, off: music off 0/1, ball: { x, y } where the ball sits (0-1 of the screen), shuf: 0/1, rep: repeat one 0/1, mini: mini player open 0/1, unl: [unlocked ids] }.
// Classic script, loaded after js/menus/etc.js.
(function () {
  const TRACKS = [
    { id: 'skyward', t: 'Limitless Skyward', k: 'Journey Theme', c: 'menu', file: 'limitless_skyward', art: 'logo' },
    { id: 'waltz', t: 'Wet Asphalt Waltz', k: 'Town Theme', c: 'menu', file: 'wet_asphalt_waltz', art: 200 },
    { id: 'strike', t: 'Before the First Strike', k: 'Battle Theme', c: 'battle', file: 'before_the_first_strike', art: 28 },
    { id: 'grip', t: 'Grip on the Hilt', k: 'Battle Theme', c: 'battle', file: 'grip_on_the_hilt', art: 350 },
    { id: 'overload', t: 'Violet Overload', k: 'Boss Theme', c: 'battle', file: 'violet_overload', art: 290 },
    { id: 'calle', t: 'Calle del Olvido', k: 'Story Theme', c: 'ost', file: 'calle_del_olvido', art: 45 },
    { id: 'credits', t: 'The Road So Far', k: 'Credits Theme', c: 'ost', file: 'the_road_so_far', art: 270 },
  ];
  const VOL = .4;
  const CATS = [['fav', 'Favorites'], ['all', 'All'], ['menu', 'Menu'], ['battle', 'Battle'], ['ost', 'Soundtrack']];
  const SORTS = ['Default', 'A-Z', 'Favorites first'];
  const ic = (d, c) => `<svg viewBox="0 0 24 24"${c ? ` class="${c}"` : ''}><path d="${d}"/></svg>`;
  const I = {
    star: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.4 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z', lock: 'M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14',
    prev: 'M7 5v14M19 5L9 12l10 7z', next: 'M17 5v14M5 5l10 7-10 7z', shuf: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3',
    rep: 'M4 11V9a3 3 0 013-3h12M16 3l3 3-3 3M20 13v2a3 3 0 01-3 3H5M8 21l-3-3 3-3M11.5 9.5L12.5 9v5', sort: 'M4 6h16M4 12h11M4 18h6', note: 'M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z',
  };
  const o = () => { const s = S.bgm || (S.bgm = { fav: [], cat: 'all', only: 0, sort: 0, cur: TRACKS[0].id, off: 0, shuf: 0, rep: 0, mini: 0, unl: [] }); return s; };
  const open = t => !t.lock || o().unl.includes(t.id), byId = id => TRACKS.find(t => t.id === id) || TRACKS[0];
  const isFav = t => o().fav.includes(t.id), favs = () => TRACKS.filter(isFav).length;
  const inCat = (t, c) => c === 'all' || (c === 'fav' ? isFav(t) : t.c === c);
  const list = () => {
    let l = TRACKS.filter(t => inCat(t, o().cat) && (!o().only || open(t)));
    if (o().sort === 1) l = l.slice().sort((a, b) => a.t.localeCompare(b.t)); else if (o().sort === 2) l = l.slice().sort((a, b) => isFav(b) - isFav(a));
    return l;
  };
  const nav = () => list().filter(open);      // what the controls move through
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const cover = t => {      // placeholder cover, drawn here
    const logo = t.art === 'logo', h = logo ? 0 : t.art;
    const svg = logo ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f7f6f3"/><text x="100" y="106" text-anchor="middle" font-family="Georgia,serif" font-size="21" letter-spacing="3" fill="#6b6762">WANDERBLADE</text><path d="M60 120h80" stroke="#6b6762" stroke-width="1.5"/></svg>'
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},62%,46%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},55%,18%)"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><path d="M82 140V68l56-12v70" fill="none" stroke="#ffffffcc" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="142" r="14" fill="#ffffffcc"/><circle cx="124" cy="128" r="14" fill="#ffffffcc"/></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  };

  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-music';
  $('p-shop').before(pg);
  const els = {};      // one Audio per track, made when first needed
  let a = null;
  const playing = () => !o().off;
  const sync = () => { if (pg.classList.contains('on')) draw(); mini(); fabDraw(); };
  const cur = () => { let t = byId(o().cur); if (!open(t)) { t = nav()[0] || TRACKS.find(open) || TRACKS[0]; } o().cur = t.id; return t; };
  const audio = t => els[t.id] || (els[t.id] = Object.assign(new Audio(`assets/music/${t.file}.mp3?v=${VER}`), { volume: VOL, onended: () => { if (els[t.id] === a && !scene()) step(1, true); } }));
  const progress = () => a && a.duration ? Math.min(100, a.currentTime / a.duration * 100) : 0;
  const inRoam = () => !!document.querySelector('#frRoot.on');
  const scene = () => window.bgmCredits ? 'credits' : null;      // the track that takes over for a moment, or null for the playlist
  function drive() {      // make what is heard match the place and the switch
    const fixed = scene(), t = fixed ? byId(fixed) : cur(), el = audio(t);
    if (el !== a) { if (a) a.pause(); a = el; if (t.id === 'credits') a.currentTime = 0; }
    a.loop = !!fixed || !!o().rep;
    if (playing() && !document.hidden) { if (a.paused) { const p = a.play(); if (p) p.catch(() => {}); } }      // refused until the first tap: tried again then
    else if (!a.paused) a.pause();
  }
  window.bgmFrom = 'etc';      // where the page was opened from: 'etc' or 'home' (back goes there)
  function go(t, play) {
    o().cur = t.id; if (play) o().off = 0; save();
    audio(t).currentTime = 0;
    drive(); sync();
  }
  function step(d, auto) {
    const l = nav(), t = cur(); if (!l.length) return;
    if (auto && o().rep) return go(t, true);
    let n;
    if (o().shuf && l.length > 1) { do n = l[Math.floor(Math.random() * l.length)]; while (n.id === t.id); }
    else { const i = l.findIndex(x => x.id === t.id); n = l[(i + d + l.length * 2) % l.length]; }
    go(n, auto);
  }
  function tick() {
    drive(); fabSync();
    const f = pg.querySelector('.mpBar i'); if (f) f.style.width = progress() + '%';
  }

  function draw() {
    const sc = (pg.querySelector('.mpList') || {}).scrollTop || 0;
    const t = cur(), l = list(), n = nav(), i = n.findIndex(x => x.id === t.id), P = n.length > 1 ? n[(i - 1 + n.length) % n.length] : null, N = n.length > 1 ? n[(i + 1) % n.length] : null;
    const cnt = c => c === 'fav' ? favs() : TRACKS.filter(x => inCat(x, c) && open(x)).length + '/' + TRACKS.filter(x => inCat(x, c)).length;
    pg.innerHTML = `<div class="mpCats">${CATS.map(c => `<button class="mpCat${o().cat === c[0] ? ' on' : ''}" data-c="${c[0]}">${o().cat === c[0] ? ic(I.play, 'mpPl') : ''}<b>${c[1]}</b><small>${cnt(c[0])}</small></button>`).join('')}</div>
      <div class="mpMid"><div class="mpCar">${P ? `<img class="mpC l" data-id="${P.id}" src="${cover(P)}" alt="">` : ''}${N ? `<img class="mpC r" data-id="${N.id}" src="${cover(N)}" alt="">` : ''}<img class="mpC c" src="${cover(t)}" alt=""></div>
        <div class="mpNow"><button class="mpFav${isFav(t) ? ' on' : ''}" data-f="${t.id}" aria-label="Favorite">${ic(I.star)}</button><div><b>${t.t}</b><small>${t.k}</small></div></div>
        <div class="mpBar"><i style="width:${progress()}%"></i></div>
        <div class="mpCtl"><button class="mpB${o().shuf ? ' on' : ''}" data-a="shuf" aria-label="Shuffle">${ic(I.shuf)}</button><button class="mpB" data-a="prev" aria-label="Previous">${ic(I.prev)}</button><button class="mpPlay" data-a="play" aria-label="${playing() ? 'Pause' : 'Play'}">${ic(playing() ? I.pause : I.play)}</button><button class="mpB" data-a="next" aria-label="Next">${ic(I.next)}</button><button class="mpB${o().rep ? ' on' : ''}" data-a="rep" aria-label="Repeat one">${ic(I.rep)}</button></div></div>
      <div class="mpR"><div class="mpTop"><label class="mpSw"><span>Unlocked Only</span><button class="mpTg${o().only ? ' on' : ''}" data-a="only" role="switch" aria-checked="${!!o().only}"><i></i></button></label><button class="mpSort" data-a="sort" aria-label="Sort: ${SORTS[o().sort]}"><small>${SORTS[o().sort]}</small>${ic(I.sort)}</button></div>
        <div class="mpList">${l.length ? l.map(x => `<div class="mpRow${open(x) ? '' : ' lock'}${x.id === t.id ? ' on' : ''}" data-id="${x.id}"><button class="mpFav${isFav(x) ? ' on' : ''}" data-f="${x.id}" aria-label="Favorite">${ic(open(x) ? I.star : I.lock)}</button><img src="${cover(x)}" alt=""><div><b>${x.t}</b><small>${x.k}</small></div>${x.id === t.id && playing() ? '<u class="mpEq"><i></i><i></i><i></i></u>' : ''}</div>`).join('') : '<p class="mpNone">No tracks.</p>'}</div></div>`;
    const L = pg.querySelector('.mpList'), on = pg.querySelector('.mpRow.on'); if (L) { L.scrollTop = sc; if (on && (on.offsetTop < L.scrollTop || on.offsetTop + on.offsetHeight > L.scrollTop + L.clientHeight)) L.scrollTop = Math.max(0, on.offsetTop - 6); }
  }

  function toggle() { o().off = o().off ? 0 : 1; save(); drive(); sync(); }

  const mp = document.createElement('div'); mp.id = 'mpMini'; $('home').appendChild(mp);
  function mini() {
    const t = cur(), op = !!o().mini;
    mp.className = op ? 'open' : '';
    mp.innerHTML = `<button class="mmInfo" aria-label="Open BGM"><img src="${cover(t)}" alt=""><div><b>${t.t}</b><small>${t.k}</small></div></button>
      <button class="mmB" data-m="prev" aria-label="Previous">${ic(I.prev)}</button><button class="mmB mmP" data-m="play" aria-label="${playing() ? 'Pause' : 'Play'}">${ic(playing() ? I.pause : I.play)}</button><button class="mmB" data-m="next" aria-label="Next">${ic(I.next)}</button>
      <button class="mmH" data-m="fold" aria-label="${op ? 'Hide player' : 'Show player'}">${op ? ic('M15 5l-7 7 7 7') : playing() ? '<u class="mpEq"><i></i><i></i><i></i></u>' : ic(I.note)}</button>`;
  }
  mp.onclick = e => {
    const b = e.target.closest('[data-m]'), k = b && b.dataset.m; SFX('click_001');
    if (e.target.closest('.mmInfo')) { window.bgmFrom = 'home'; return $('tMusic').click(); }
    if (k === 'fold') { o().mini = o().mini ? 0 : 1; save(); return mini(); }
    if (k === 'play') return toggle();
    if (k === 'prev' || k === 'next') step(k === 'next' ? 1 : -1);
  };

  // the music ball: free to drag, above everything but the loading screens
  const fab = document.createElement('button'); fab.id = 'bgmFab'; fab.type = 'button'; document.body.appendChild(fab);
  const SIZE = 46, SLOP = 10, DOUBLE = 300;      // px, px a finger may wobble in a tap, ms between the taps of a double tap
  let drag = null, one = 0;
  const atMenu = () => document.body.classList.contains('home') && !inRoam();
  const clamp = (v, max) => Math.max(0, Math.min(max, v));
  function place() {
    const b = o().ball || { x: 1, y: .3 };      // right edge, clear of Free Roam's Menu button
    Object.assign(fab.style, { left: clamp(b.x * (innerWidth - SIZE), innerWidth - SIZE) + 'px', top: clamp(b.y * (innerHeight - SIZE), innerHeight - SIZE) + 'px' });
  }
  function fabDraw() {
    fab.setAttribute('aria-label', (playing() ? 'Turn music off' : 'Turn music on') + ', double tap for the next track');
    fab.classList.toggle('off', !playing());
    fab.innerHTML = ic(I.note + (playing() ? '' : 'M3 3l18 18'));
  }
  function fabSync() {
    const menu = atMenu(); if (menu === fab.hidden) return;
    fab.hidden = menu; drag = null; clearTimeout(one); one = 0;
    if (!menu) place();
  }
  function tap() {
    SFX('click_001');
    if (one) { clearTimeout(one); one = 0; step(1); if (!playing()) toggle(); return; }      // second tap: next track
    one = setTimeout(() => { one = 0; toggle(); }, DOUBLE);      // a single tap waits to see if a second one follows
  }
  fab.addEventListener('pointerdown', e => {
    e.preventDefault(); fab.setPointerCapture(e.pointerId);
    const r = fab.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
  });
  fab.addEventListener('pointermove', e => {
    if (!drag || !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLOP) return;
    drag.moved = true;
    Object.assign(fab.style, { left: clamp(e.clientX - drag.dx, innerWidth - SIZE) + 'px', top: clamp(e.clientY - drag.dy, innerHeight - SIZE) + 'px' });
  });
  function drop(e) {
    const d = drag; drag = null; if (!d) return;
    if (!d.moved) { if (e.type === 'pointerup') tap(); return; }
    const r = fab.getBoundingClientRect();
    o().ball = { x: r.left / Math.max(1, innerWidth - SIZE), y: r.top / Math.max(1, innerHeight - SIZE) }; save();
  }
  fab.addEventListener('pointerup', drop); fab.addEventListener('pointercancel', drop);
  fab.addEventListener('contextmenu', e => e.preventDefault());
  fab.addEventListener('click', e => e.stopPropagation());
  addEventListener('resize', place);
  addEventListener('pointerup', () => drive());
  document.addEventListener('visibilitychange', () => drive());
  setInterval(tick, 250); mini(); fabDraw(); fab.hidden = atMenu(); place();

  pg.onclick = e => {
    const c = e.target.closest('.mpCat'); if (c) { o().cat = c.dataset.c; save(); SFX('click_001'); return draw(); }
    const f = e.target.closest('[data-f]'); if (f) { const t = byId(f.dataset.f); if (!open(t)) return message('BGM', 'This track is locked.'); const k = o().fav.indexOf(t.id); if (k < 0) o().fav.push(t.id); else o().fav.splice(k, 1); save(); SFX('click_001'); return draw(); }
    const b = e.target.closest('[data-a]');
    if (b) {
      const k = b.dataset.a; SFX('click_001');
      if (k === 'play') return toggle();
      if (k === 'next' || k === 'prev') return step(k === 'next' ? 1 : -1);
      if (k === 'shuf' || k === 'rep') { o()[k] = o()[k] ? 0 : 1; save(); return draw(); }
      if (k === 'only') { o().only = o().only ? 0 : 1; save(); return draw(); }
      if (k === 'sort') { o().sort = (o().sort + 1) % SORTS.length; save(); return draw(); }
    }
    const s = e.target.closest('.mpC[data-id]'); if (s) return go(byId(s.dataset.id), false);
    const r = e.target.closest('.mpRow'); if (r) { const t = byId(r.dataset.id); if (!open(t)) return message('BGM', 'This track is locked.'); SFX('click_001'); go(t, true); }
  };

  new MutationObserver(() => { if (pg.classList.contains('on')) draw(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  window.bgmUnlock = id => { const u = o().unl; if (!u.includes(id)) { u.push(id); save(); sync(); } };
  const dbg = window.bgmDebug = {
    unlockAll: () => { o().unl = TRACKS.map(t => t.id); save(); sync(); },
    lockAll: () => { o().unl = []; save(); sync(); },
  };
})();
