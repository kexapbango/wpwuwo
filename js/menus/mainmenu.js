// Main menu (landscape) and the title bar of the other pages. The bottom row is #tabs, restyled in css/*.css.
(function () {
  const ic = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const ROUND = [
    ['mBag', 'Fruit bag', 'M12 8c-3-3-8-1-7 5s5 8 7 6c2 2 6 0 7-6s-4-8-7-5zm0 0c0-3 1-5 4-5'],
    ['mLoot', 'Loot bag', 'M8 8h8l3 7c1 4-2 6-7 6s-8-2-7-6zM8 8L7 3l5 2 5-2-1 5'],
    ['mGlo', 'Glossary', 'M6 4h11a2 2 0 012 2v14H8a2 2 0 01-2-2zM6 18a2 2 0 012-2h11M10 8h5'],
    ['friends', 'Friends', 'M9 5a3 3 0 100 6 3 3 0 000-6zM3 20c0-4 3-6 6-6s6 2 6 6M16 6a3 3 0 010 5M18 14c2 1 3 3 3 6'],
  ];
  const QUICK = [['mExp', 'Expedition', 'M5 21V4h12l-3 4 3 4H5']];      // the right side, where BD2 keeps Quick Hunt
  const ICONS = [      // top right, after the currency pills: [button to click, label, icon]
    ['tNotif', 'Notifications', 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4'],
    ['tMail', 'Mail', 'M3 6h18v12H3zM3 7l9 7 9-7'],
    ['lobby', 'Wallpaper', 'M3 11l9-8 9 8M5 10v10h14V10M12 13.2a2.2 2.2 0 100 4.4 2.2 2.2 0 000-4.4z'],
    ['mSet', 'Settings', 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2l2 3 3.5-.5.5 3.5 3 2-2 3 .5 3.5-3.5.5-2 3-3-2-3 2-2-3-3.5-.5.5-3.5-2-3 3-2 .5-3.5L10 5z'],
    ['tEtc', 'ETC', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  ];
  const PILL = {      // icons of the currency pills
    Coins: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    Scrap: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><circle cx="12" cy="12" r="2.5"/>',
    Hunger: '<path d="M12 8c-3-3-8-1-7 5s5 8 7 6c2 2 6 0 7-6s-4-8-7-5zm0 0c0-3 1-5 4-5"/>',
  };
  const NAMES = { shop: 'Shop', chars: 'Character', equip: 'Equip', hero: 'Hero', skills: 'Skills', upgrade: 'Growth', hstats: 'Stats', bag: 'Bag', draw: 'Draw Costume', coll: 'Collection', craft: 'Gear Craft', wmap: 'World Map', mission: 'Mission', event: 'Event', mail: 'Mailbox', notif: 'Notifications', etc: 'ETC', music: 'BGM', achv: 'Achv' };
  const home = document.createElement('div'); home.id = 'home';
  home.innerHTML = `<img id="hHall" alt="" src="assets/ui/lobby_hall.svg?v=7i"><img id="hArt" alt=""><button id="hProfile"><i></i><span><b></b><small></small></span></button>
    <div id="hRound">${ROUND.map(r => `<button data-go="${r[0]}">${ic(r[2])}${r[1]}</button>`).join('')}</div>
    <div id="hQuick">${QUICK.map(r => `<button data-go="${r[0]}">${ic(r[2])}${r[1]}</button>`).join('')}</div>
    <div id="hMoney"></div><div id="hIcons">${ICONS.map(r => `<button data-go="${r[0]}" aria-label="${r[1]}">${ic(r[2])}</button>`).join('')}</div><div id="hArc"></div>`;
  $('p-adv').insertBefore(home, $('menuDd'));
  const title = document.createElement('div'); title.id = 'title';
  title.innerHTML = '<button aria-label="Back">&#8249;</button><span></span>';
  $('top').prepend(title);
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.textContent = 'Turn your phone sideways to play.';
  document.body.appendChild(rot);
  const tab = p => document.querySelector(`.tab[data-p="${p}"]`);
  title.firstChild.onclick = () => {      // Growth and Stats go back to their hero screen, the hero screen to the cards (the Character tab opens them), the rest to the main menu
    const id = document.querySelector('.page.on').id;
    if (typeof wmapBack === 'function' && wmapBack(id)) return;
    if (typeof collBack === 'function' && collBack(id)) return;
    if (typeof craftBack === 'function' && craftBack(id)) return;
    if (typeof inboxBack === 'function' && inboxBack(id)) return;      // an opened mail or notice closes first
    if (id === 'p-achv') tab('etc').click(); else if (id === 'p-music') tab(window.bgmFrom === 'home' ? 'adv' : 'etc').click(); else if (id === 'p-upgrade' || id === 'p-hstats') openHero(); else (id === 'p-hero' ? tab('equip') : tab('adv')).click();
  };
  $('hProfile').onclick = () => { if (typeof openProfile === 'function') openProfile(); };
  home.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.go === 'lobby') { if (typeof openLobby === 'function') openLobby(); } else if (b.dataset.go === 'friends') Friends.open(); else $(b.dataset.go).click(); });
  // on the main menu the Adventure button starts (or continues) the run
  let wasHome = false;
  tab('adv').addEventListener('pointerdown', () => { wasHome = document.body.classList.contains('home'); });
  tab('adv').addEventListener('click', () => { if (wasHome) $('start').click(); wasHome = false; });

  // 5 quick taps on an empty part of the main menu open Debug (the other pages use the top bar, which the main menu hides)
  let taps = [];
  home.addEventListener('click', e => {
    if (e.target.closest('button, img.tappable')) return;
    const now = Date.now(); taps = taps.filter(t => now - t < 2000); taps.push(now);
    if (taps.length >= 5) { taps = []; openDebug(); }
  });

  const HALL = 'assets/ui/lobby_hall.svg';
  function backdrop(src) {      // a region's art, or the hall (no region, or its file is missing)
    const im = $('hHall'), q = '?v=' + VER;
    im.onerror = () => { im.onerror = null; im.src = HALL + q; };
    im.src = src || HALL + q;
  }
  const set = (el, html) => { if (el.innerHTML !== html) el.innerHTML = html; };
  function draw() {
    const h = hero(), a = arcNow(), lob = typeof lobbyArt === 'function' ? lobbyArt() : { src: portrait(h.spr) };      // lobby.js loads later: the first draw at page load uses the active hero
    const rg = typeof lobbyRegion === 'function' ? lobbyRegion() || '' : '';
    if ($('hHall').dataset.rg !== rg) { $('hHall').dataset.rg = rg; backdrop(rg); }
    tapShow($('hArt'), lob.n || h.spr); $('hArt').classList.toggle('cg', !!lob.cg);
    $('hArt').classList.toggle('full', !!lob.full);
    const av = typeof profileAvatar === 'function' ? profileAvatar() : lob.src;
    if ($('hProfile').dataset.av !== av) { $('hProfile').dataset.av = av; $('hProfile').querySelector('i').style.backgroundImage = `url(${av})`; }
    set($('hProfile').querySelector('b'), typeof profileName === 'function' ? profileName() : 'Wanderer');
    set($('hProfile').querySelector('small'), typeof profilePower === 'function' ? `ID ${profileId()} · Power ${profilePower().toLocaleString('en-US')}` : '');
    const pill = (n, v) => `<span aria-label="${n}"><svg viewBox="0 0 24 24">${PILL[n]}</svg>${v}</span>`;
    set($('hMoney'), pill('Coins', S.coins) + pill('Scrap', S.junk) + pill('Hunger', Math.round(S.hunger)));
    set($('hArc'), `<small>Arc ${a + 1}</small><b>${stage(a).name}</b><div>Day ${run ? run.day : 1}</div>`);
  }
  function sync() {
    const cur = document.querySelector('.page.on'); if (!cur) return;       // a tab click switches pages in two steps; skip the moment in between
    const b = document.body.classList, page = cur.id.slice(2);
    const on = page === 'adv' && !b.contains('run') && !b.contains('rest') && !b.contains('cut');
    document.body.dataset.page = page;
    if (b.contains('home') !== on) b.toggle('home', on);
    if (b.contains('advoff') === advOn()) b.toggle('advoff', !advOn());
    const inb = (page === 'mail' || page === 'notif') && typeof inboxTitle === 'function';
    set(title.querySelector('span'), page === 'coll' && typeof collTitle === 'function' ? collTitle() : page === 'craft' && typeof craftTitle === 'function' ? craftTitle() : page === 'hero' ? heroTitle() : page === 'bag' ? bagTitle() : inb ? inboxTitle(page) : page === 'mission' && typeof missionTitle === 'function' ? missionTitle() : page === 'achv' && typeof achvTitle === 'function' ? achvTitle() : page === 'upgrade' && typeof growthTitle === 'function' ? growthTitle() : NAMES[page] || '');
    title.style.visibility = NAMES[page] ? '' : 'hidden';
    if (on) draw();
  }
  const mo = new MutationObserver(sync);
  [document.body, ...document.querySelectorAll('.page')].forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['class'] }));
  setInterval(sync, 500);   // coins, hunger and the selected hero change without a class change
  sync();
})();
