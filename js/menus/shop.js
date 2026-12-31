// Shop screen (page p-shop). The goods are the list SHOP in js/data/upgrades.js; ITEM below says how each kind is shown and given. Tap a card to buy ONE (the price is for one).
// The number on a card is how many you can still buy; it comes back by itself when the period (day, week, month) turns over, or never ('never').
// Classic script, loaded after js/menus/bagpage.js (it uses MUSH, S, spend, save, showStats, GSFX, message).
(function () {
  const pg = $('p-shop'), grid = $('sGrid'), on = () => pg.classList.contains('on');
  // currencies and materials: [name, picture or colour, what it is for]. A colour = no art yet, drawn as a dot like in the Bag
  const RES = { ore: ['Ore', 'assets/items/goods/ore.svg', 'Used by Craft Gear.'], timber: ['Timber', 'assets/items/goods/timber.svg', 'Used by Craft Gear.'],
    stoneN: [GSTONE.stoneN, '#9fb4c7', 'Upgrades Common and Rare gear.'], stoneS: [GSTONE.stoneS, '#f0b64a', 'Upgrades Epic and Legendary gear.'],
    frags: ['Reforge fragments', '#a8e6dd', GFRAG + ' make 1 Reforge Stone, at the next Legendary dismantle.'], reforge: [GSWAP.currency, '#6fd3c7', 'Swaps one small stat on gear.'],
    shards: ['Aether Shards', '#c97bff', 'Needed for the +5 upgrade of a Legendary.'], junk: ['Scrap', 'assets/items/goods/scrap.png', 'Pays for Draw.'],
    cookie: ['Fortune Cookie', 'assets/items/goods/fortune_cookie.svg', 'One cookie pays for one draw.'], soul: ['Golden Soul', 'assets/items/goods/golden_soul.svg', 'No use yet.'],
    etok: ['Event Token', 'assets/items/goods/event_token.svg', 'Event currency.'] };
  const dot = c => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${c}"/></svg>`);
  const src = i => i.startsWith('data:') ? i : i + '?v=' + VER;
  const res = s => { const [name, art, info] = RES[s.k], q = s.n || 1; return { name: q > 1 ? `${name} x${q}` : name, icon: art[0] === '#' ? dot(art) : art, info, own: S[s.k] || 0, give: () => { S[s.k] = (S[s.k] || 0) + q; } }; };
  const ITEM = { res, mush: s => ({ name: MUSH[s.k].name, icon: MUSH[s.k].icon, info: `Gives a hero +${MUSH[s.k].xp} EXP.`, own: S.mush[s.k], give: () => S.mush[s.k]++ }) };
  const PER = { day: 'Resets daily', week: 'Resets weekly', month: 'Resets monthly', never: 'Never resets' };
  const n = v => v.toLocaleString('en-US'), pad = v => String(v).padStart(2, '0');
  const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // the name of the period a date is in; a purchase from another period no longer counts
  function period(per, d = new Date()) {
    if (per === 'week') d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7);      // weeks start on Monday
    return per === 'never' ? 'x' : per === 'month' ? dkey(d).slice(0, 7) : dkey(d);
  }
  window.shopPeriod = period;
  const used = s => { const e = S.shop[s.id]; return e && e.p === period(s.per) ? e.n : 0; };
  const left = s => s.cap == null ? Infinity : Math.max(0, s.cap - used(s));
  function draw() {
    const cards = SHOP.map(s => {
      const it = ITEM[s.kind](s), l = left(s), out = l === 0, poor = S.coins < s.price;
      return `<div class="sc buy${out ? ' out off' : poor ? ' off' : ''}" data-id="${s.id}" role="button" aria-label="Buy ${it.name}"><div class="shg"><img src="${src(it.icon)}" alt=""><i class="shq" data-id="${s.id}" role="button" aria-label="Info"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg></i>${l === Infinity ? '' : `<b class="shn">${n(l)}</b>`}</div><h4 class="shname">${it.name}</h4><small class="shres">${s.cap == null ? '' : PER[s.per]}</small><div class="shp">${out ? 'Sold out' : `<img src="assets/items/goods/genericItem_color_159.png?v=${VER}" alt=""><b>${n(s.price)}</b>`}</div></div>`;
    });
    grid.innerHTML = cards.join('') + '<div class="sc"></div>'.repeat(Math.max(0, 8 - cards.length));
    $('sSpeech').innerHTML = 'Welcome! Take a look around.';
  }
  grid.addEventListener('click', e => {
    const q = e.target.closest('.shq');
    if (q) { const s = SHOP.find(x => x.id === q.dataset.id), it = ITEM[s.kind](s); return message(it.name, `${it.info}<br>Owned: ${n(it.own)}${s.cap == null ? '' : `<br>You can buy ${n(left(s))} more. ${PER[s.per]}.`}`); }
    const b = e.target.closest('.buy'); if (!b || b.classList.contains('off')) return;
    const s = SHOP.find(x => x.id === b.dataset.id); if (S.coins < s.price || left(s) < 1) return;
    spend(s.price); ITEM[s.kind](s).give(); S.shop[s.id] = { n: used(s) + 1, p: period(s.per) }; GSFX('coin'); save(); showStats(); draw();
  });
  new MutationObserver(() => { if (on()) draw(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
})();
