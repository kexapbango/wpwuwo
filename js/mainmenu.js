// Main menu (landscape) and the title bar of the other pages. The bottom row is #tabs, restyled in css/landscape.css.
(function () {
  const ic = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const ROUND = [
    ['mBag', 'Fruit bag', 'M12 8c-3-3-8-1-7 5s5 8 7 6c2 2 6 0 7-6s-4-8-7-5zm0 0c0-3 1-5 4-5'],
    ['mLoot', 'Loot bag', 'M8 8h8l3 7c1 4-2 6-7 6s-8-2-7-6zM8 8L7 3l5 2 5-2-1 5'],
    ['mExp', 'Expedition', 'M5 21V4h12l-3 4 3 4H5'],
    ['mBook', 'Card Book', 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14'],
    ['menuBtn', 'More', 'M4 7h16M4 12h16M4 17h16'],
  ];
  const NAMES = { shop: 'Shop', chars: 'Character', equip: 'Equip', hero: 'Hero', skills: 'Skills', upgrade: 'Growth', hstats: 'Stats', bag: 'Bag' };
  const home = document.createElement('div'); home.id = 'home';
  home.innerHTML = `<img id="hArt" alt=""><button id="hProfile"><i></i><span><b></b><small></small></span></button>
    <div id="hRound">${ROUND.map(r => `<button data-go="${r[0]}">${ic(r[2])}${r[1]}</button>`).join('')}</div>
    <div id="hMoney"></div><div id="hArc"></div>`;
  $('p-adv').insertBefore(home, $('menuDd'));
  const title = document.createElement('div'); title.id = 'title';
  title.innerHTML = '<button aria-label="Back">&#8249;</button><span></span>';
  $('top').prepend(title);
  const rot = document.createElement('div'); rot.id = 'rotate'; rot.textContent = 'Turn your phone sideways to play.';
  document.body.appendChild(rot);
  const tab = p => document.querySelector(`.tab[data-p="${p}"]`);
  title.firstChild.onclick = () => {      // Growth and Stats go back to their hero screen, the hero screen to the cards (the Character tab opens them), the rest to the main menu
    const id = document.querySelector('.page.on').id;
    if (id === 'p-upgrade' || id === 'p-hstats') openHero(); else (id === 'p-hero' ? tab('equip') : tab('adv')).click();
  };
  $('hProfile').onclick = () => tab('equip').click();
  home.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); $(b.dataset.go).click(); });
  // on the main menu the Adventure button starts (or continues) the run
  let wasHome = false;
  tab('adv').addEventListener('pointerdown', () => { wasHome = document.body.classList.contains('home'); });
  tab('adv').addEventListener('click', () => { if (wasHome) $('start').click(); wasHome = false; });

  // 5 quick taps on an empty part of the main menu open Debug (the other pages use the top bar, which the main menu hides)
  let taps = [];
  home.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const now = Date.now(); taps = taps.filter(t => now - t < 2000); taps.push(now);
    if (taps.length >= 5) { taps = []; openDebug(); }
  });

  const set = (el, html) => { if (el.innerHTML !== html) el.innerHTML = html; };
  function draw() {
    const h = hero(), art = `assets/portraits/${h.spr}.webp?v=${VER}`, a = arcNow();
    if ($('hArt').getAttribute('src') !== art) { $('hArt').src = art; $('hProfile').querySelector('i').style.backgroundImage = `url(${art})`; }
    set($('hProfile').querySelector('b'), h.name);
    set($('hProfile').querySelector('small'), 'Lv. ' + (1 + upOf(h.id, 'lv').u));
    set($('hMoney'), `<span><em>Coins</em>${S.coins}</span><span><em>Scrap</em>${S.junk}</span><span><em>Hunger</em>${Math.round(S.hunger)}</span>`);
    set($('hArc'), `<small>Arc ${a + 1}</small><b>${stage(a).name}</b><div>Day ${run ? run.day : 1}</div>`);
  }
  function sync() {
    const cur = document.querySelector('.page.on'); if (!cur) return;       // a tab click switches pages in two steps; skip the moment in between
    const b = document.body.classList, page = cur.id.slice(2);
    const on = page === 'adv' && !b.contains('run') && !b.contains('rest') && !b.contains('cut');
    document.body.dataset.page = page;
    if (b.contains('home') !== on) b.toggle('home', on);
    if (b.contains('advoff') === advOn()) b.toggle('advoff', !advOn());
    set(title.lastChild, page === 'hero' ? heroTitle() : page === 'bag' ? bagTitle() : NAMES[page] || '');
    title.style.visibility = NAMES[page] ? '' : 'hidden';
    if (on) draw();
  }
  const mo = new MutationObserver(sync);
  [document.body, ...document.querySelectorAll('.page')].forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['class'] }));
  setInterval(sync, 500);   // coins, hunger and the selected hero change without a class change
  sync();
})();
