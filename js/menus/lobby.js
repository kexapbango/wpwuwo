// Player name, avatar and the lobby art (main menu wallpaper). Loaded after roster.js; mainmenu.js calls these only when they exist. The Profile window is js/menus/profile.js, the ID card is js/menus/cardedit.js, the home-icon screen (Standing Illustration / Background slots) is js/menus/homeart.js.
// Each hero has a region (REGION): the main menu shows its backdrop behind the hero unless a slot names another backdrop.
// S.pname = the player's name. S.hs = { cos: [{h, c, bg}], iv, rnd } the wallpaper slots (h = hero id, c = costume index, bg = a region name or 'hall', none = the hero's region), iv = seconds per slot, rnd = random order. No slots = the active hero. S.lobby = the pre-7p single pick (read as one slot until the screen saves).
(function () {
  const NAME = 'Wanderer';
  const FULL = ['ph_marug', 'ph_gmd2', 'ph_rain2', 'ph_robot2'];      // art that is not a standing figure: shown whole instead of cropped hips-up
  const REGION = { ranger1: 'village', ranger2: 'village', ranger3: 'village', dark_oracle3: 'academy', ph_astro: 'academy', ph_blood: 'academy', ph_gmd: 'desert', ph_debala: 'highcliff', ph_carni: 'grove', ph_ronin: 'thunder', ph_fox: 'shrine', ph_raven: 'castle', ph_hollow: 'castle', ph_marug: 'cave', ph_scholar: 'academy', ph_rain: 'grove', ph_alch: 'academy', ph_nun: 'village', ph_sister: 'village', ph_robot: 'highcliff', ph_hare: 'village' };      // hero id -> region backdrop name (assets/ui/region_<name>); a hero not listed keeps the hall
  HEROES.forEach(h => h.region && (REGION[h.id] = h.region));
  const find = id => allHeroes().find(h => h.id === id);
  const artAt = (h, c) => portrait(cosArt(h, costumesOf(h)[Math.min(c || 0, costumesOf(h).length - 1)]));
  const spec = v => { const h = v && find(v.h); return h && owns(h, v.c || 0) ? { h, c: v.c || 0 } : null; };
  const same = (a, b) => a && b && a.h.id === b.h.id && a.c === b.c;
  const WEBP = ['village', 'academy', 'desert', 'highcliff', 'grove', 'thunder', 'shrine', 'castle', 'cave'];      // regions with the user's own region_<name>.webp in assets/ui: it is used instead of the drawn .svg
  const REGIONS = { village: 'Meadow Road', academy: 'Glass Spire', desert: 'Sun Road', highcliff: 'Highcliff', grove: 'Overgrown Grove', thunder: 'Thunder Country', shrine: 'Foxnip Shrine', castle: 'Dark Castle', cave: "Predator's Cave" };
  const HALLSRC = 'assets/ui/lobby_hall.svg';
  const regionSrc = r => `assets/ui/region_${r}.${WEBP.includes(r) ? 'webp' : 'svg'}?v=${VER}`;
  const regionsOwned = () => Object.keys(REGIONS).filter(r => allHeroes().some(h => REGION[h.id] === r && heroOwned(h)));
  const bgKeys = () => ['hall', ...regionsOwned()];      // the backdrops you can pick: the hall and the regions of owned heroes
  const bgName = k => k === 'hall' ? 'Hall' : REGIONS[k] || k;
  const bgSrc = k => k === 'hall' ? HALLSRC : regionSrc(k);
  const bgOk = k => k === 'hall' || regionsOwned().includes(k) ? k : null;
  const slots = () => (S.hs ? S.hs.cos || [] : S.lobby ? [S.lobby] : []).map(v => { const s = spec(v); return s ? { h: s.h, c: s.c, bg: bgOk(v.bg) } : null; }).filter(Boolean);
  let ti = 0, tt = Date.now();      // the slot on show: it moves on every `iv` seconds (in order or at random)
  const now = () => {
    const l = slots(); if (!l.length) return { h: hero(), c: 0, bg: null };
    const iv = Math.max(3, (S.hs && S.hs.iv) || 8) * 1000;
    if (Date.now() - tt >= iv) { tt = Date.now(); ti = S.hs && S.hs.rnd && l.length > 1 ? (ti + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length : ti + 1; }
    return l[ti % l.length];
  };
  const regionOf = h => REGION[h.id] || null;
  window.lobbyArt = () => { const l = now(), src = artAt(l.h, l.c); const n = src.split('/').pop().split('.')[0]; return { src, n, full: FULL.includes(n), cg: CG_ART.includes(n) }; };
  window.lobbyRegion = () => { const l = now(), k = l.bg || regionOf(l.h); return REGIONS[k] ? regionSrc(k) : null; };      // a region without a backdrop (the marsh) shows the hall
  window.profileName = () => (S.pname || NAME);
  const firstArt = () => artAt(hero(), 0);
  window.profileAvatar = firstArt;      // the avatar is the selected hero

  const ov = id => { let o = document.getElementById(id); if (o) return o; o = document.createElement('div'); o.className = 'ov'; o.id = id; $('setOv').parentNode.appendChild(o); return o; };
  const grid = cur => `<div class="lgrid">${allHeroes().map(h => costumesOf(h).map((c, i) => !owns(h, i) ? '' : `<button class="lt${same(cur, { h, c: i }) ? ' on' : ''}" data-h="${h.id}" data-c="${i}"><i style="background-image:url(${artAt(h, i)})"></i><small>${c.n}</small><b>${heroNm(h)}</b></button>`).join('')).join('')}</div>`;
  const wire = (root, fn) => root.querySelectorAll('.lt').forEach(b => b.onclick = () => fn({ h: b.dataset.h, c: +b.dataset.c }));
  const close = o => { o.classList.remove('on'); SFX('close_001'); };
  const open = o => { o.classList.add('on'); SFX('open_001'); };

  window.pageBg = (el, h, dim) => {      // a page's backdrop: the hero's region, the hall without one; dim 0-1. No dim = the page's own background
    const hero_ = typeof h === 'string' ? find(h) : h, r = hero_ && regionOf(hero_);
    Object.assign(el.style, dim == null ? { backgroundImage: '' } : { backgroundImage: `linear-gradient(rgba(16,18,24,${dim}), rgba(16,18,24,${dim})), url("${REGIONS[r] ? regionSrc(r) : HALLSRC + '?v=' + VER}")`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundOrigin: 'border-box', backgroundClip: 'border-box' });
  };
  window.lobbyKit = { ov, close, open, grid, wire, spec, all: allHeroes, costumes: costumesOf, owns, art: artAt, artOfAvatar: firstArt, slots, now, regionOf, regionSrc, bgKeys, bgName, bgSrc, bgOk, REGIONS, HALLSRC, isFull: src => FULL.includes(src.split('/').pop().split('.')[0]) };      // for js/menus/cardedit.js, js/menus/profile.js and js/menus/homeart.js
})();
