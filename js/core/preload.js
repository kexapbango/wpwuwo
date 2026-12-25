// Loading screen and quiet preloading. #boot (index.html: the game name on brown) stays until the main menu's backdrop,
// hero and avatar are ready (at least .6 s, at most 8 s). Then the other pictures are fetched two at a time, so a page
// opened for the first time finds its art already downloaded. Classic script, loaded last.
(function () {
  const boot = document.getElementById('boot'), t0 = performance.now();
  const get = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = src; });

  function rest() {
    const K = window.lobbyKit, list = new Set();
    if (K) {
      for (const h of K.all()) K.costumes(h).forEach((c, i) => list.add(K.art(h, i)));
      for (const k in K.REGIONS) list.add(K.regionSrc(k));
    }
    if (window.evKit) for (const src of Object.values(evKit.ART)) list.add(src);
    for (const n of TAP_ART) list.add(`assets/portraits/tap/${n}.webp?v=${VER}`);
    for (const n of ['shopkeeper', 'fortuna']) list.add(portrait(n));
    const q = [...list];
    const next = () => { const src = q.shift(); if (src) get(src).then(() => setTimeout(next, 60)); };
    next(); next();
  }

  function done() {
    if (boot) { boot.classList.add('off'); setTimeout(() => boot.remove(), 400); }
    setTimeout(rest, 500);
  }

  const first = [...document.querySelectorAll('#hHall, #hArt')].map(i => i.getAttribute('src')).filter(Boolean);
  const av = window.profileAvatar && profileAvatar();
  if (av) first.push(av);
  // the menu may still show the fallback at this moment: also wait for the backdrop and art it is about to switch to
  const rg = window.lobbyRegion && lobbyRegion(), la = window.lobbyArt && lobbyArt();
  if (rg) first.push(rg);
  if (la) first.push(la.src);
  Promise.race([Promise.all(first.map(get)), new Promise(r => setTimeout(r, 8000))])
    .then(() => setTimeout(done, Math.max(0, 600 - (performance.now() - t0))));
})();
