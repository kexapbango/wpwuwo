// Collection page p-coll: the main view (buff totals, book tiles, Card Book, World Map), the Character, Costume, Gear, Collectibles and Recipes books, and the hero view. Data and buff: js/heroes/collection.js.
// Classic script, loaded after js/menus/mainmenu.js. Title and Back come from mainmenu.js through collTitle() and collBack().
(function () {
  const pg = document.createElement('div'); pg.className = 'page stub'; pg.id = 'p-coll'; $('p-shop').before(pg);
  let view = null, rar = 0, slot = null, grp = false, who = null, star = 3;      // grp = the Character book's Group tab, who = the hero on show, star = the Costume book's star tab
  const F = {};          // the Character and Costume books' filter bars (heroFilter, js/menus/charmenu.js, which loads later)
  const filt = k => F[k] || (F[k] = heroFilter(document.createElement('div'), redraw));
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const PERSON = svg('<circle cx="12" cy="7" r="4.500"/><path d="M4 21v-2c0-4 3.500-6 8-6s8 2 8 6v2z"/>');
  const GROUP = svg('<circle cx="12" cy="7" r="3.500"/><circle cx="4.500" cy="9" r="2.600"/><circle cx="19.500" cy="9" r="2.600"/><path d="M6.500 20v-2.500c0-3 2.500-5 5.500-5s5.500 2 5.500 5V20zM0 18v-1.500c0-2.500 2-4 4.500-4 1 0 1.800.2 2.500.6-1.400 1.1-2.200 2.700-2.200 4.400V18zM24 18v-1.500c0-2.500-2-4-4.500-4-1 0-1.800.2-2.500.6 1.400 1.1 2.200 2.700 2.200 4.400V18z"/>');
  const starIc = n => `<span class="cstar">${svg('<path d="M12 1.500l3.100 6.700 7.400.9-5.400 5 1.400 7.300L12 17.800l-6.500 3.600 1.400-7.300-5.4-5 7.400-.9z"/>')}<b>${n}</b></span>`;
  const BOWL = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 24h36c0 10-8 17-18 17S6 34 6 24zM17 17c-3-4 3-5 0-9M25 17c-3-4 3-5 0-9M33 17c-3-4 3-5 0-9"/></svg>';
  const pct = v => Math.round(v * 10000) / 100 + '%';
  const keeps = () => Object.keys(LOOT).filter(id => LOOT[id].kind === 'keep');
  const stat = s => { const [k, n] = s === 'mp' ? ['mp', 'Magic Power'] : s === 'hp' ? ['maxhp', 'HP'] : ['atk', 'ATK']; return `<span class="bi" title="${n}" role="img" aria-label="${n}">${statIcon(k)}</span>`; };      // the icon before a bonus
  const card = (h, top, noCos) => `<div class="chw">${top ? `<em>${top}</em>` : ''}${heroCard(h, { coll: true, noCos })}</div>`;      // the Character menu's card, Collection version
  const BOOKS = {
    hero: { n: 'Character', count: c => [collHeroes().filter(h => c.hero[h.id]).length, collHeroes().length] },
    cos: { n: 'Costume', count: c => { const all = collHeroes().flatMap(h => collCos(h).map(x => hasCos(c, h, x))); return [all.filter(Boolean).length, all.length]; } },
    gear: { n: 'Gear', count: c => { let have = 0, all = 0; for (let r = 0; r < 4; r++) for (const id of collGearIds(r)) for (let u = 0; u <= GUP_MAX; u++) { all++; if (c.gear[id + ':' + r + ':' + u]) have++; } return [have, all]; } },
    keep: { n: 'Collectibles', count: c => [keeps().filter(id => c.keep[id]).length, keeps().length] },
    rec: { n: 'Recipes', count: c => [RECIPES.filter(x => c.rec[x.id]).length, RECIPES.length] },
  };
  const cell = (on, top, inner, name = '', attr = '') => `<button class="cc${on ? '' : ' no'}"${attr}><em>${top}</em><div>${inner}</div>${name && `<small>${name}</small>`}</button>`;
  const head = () => {
    const b = collBuff(), one = (n, v) => `<span>${n} ${v >= COLL_MAX ? 'MAX' : pct(v)}</span>`;
    return `<div class="chead"><b>Collection Buff <button id="cHelp" aria-label="About the buff">?</button></b>${one('ATK', b.atk)}${one('Magic', b.mp)}${one('HP', b.hp)}<p class="chelp">Everything you have ever owned counts. ATK, Magic Power and HP each go up to ${pct(COLL_MAX)}.</p></div>`;
  };
  // squares are the Gear tab's (gTile, js/menus/gearpage.js), with one star per upgrade level under the rarity letter
  function gearBook(c) {
    const ids = collGearIds(rar).filter(id => !slot || GEAR[id].slot === slot);
    return ids.map(id => {
      const bonus = stat(collGearStat(id));
      return `<h4 class="ghd">${GEAR[id].name}</h4><div class="cgrid">${GUP.map((_, u) => `<button class="cc gc${c.gear[id + ':' + rar + ':' + u] ? '' : ' no'}" aria-label="${GEAR[id].name} +${u}"><em>${bonus}${pct(collGearVal(rar, u))}</em><span class="gs" style="border-color:${gearRar(rar).color}">${gTile({ id, r: rar }, GEAR[id].slot)}<s>${'✦'.repeat(u)}</s></span></button>`).join('')}</div>`;
    }).join('');
  }
  const gearFilt = () => `<div class="cfilt">${GROW.map(s => `<button data-slot="${s}" class="${slot === s ? 'on' : ''}" aria-label="${GSLOT_NAME[s]}"><img src="${gSlotSrc(s)}" alt=""></button>`).join('')}</div>`;
  const heroBook = () => {
    if (grp) return COLL_GROUPS.map(g => { const ms = g.ids.map(id => collHeroes().find(h => h.id === id)); return `<h4>${g.name} ${ms.length}/${ms.length} <span class="cbonus">${stat(g.stat)}${pct(COLL_GROUP(ms.length))}</span></h4><div class="cgrid">${ms.map(h => card(h, '', true)).join('')}</div>`; }).join('');
    const hs = collHeroes().filter(h => filt('hero').match(h));
    return hs.length ? `<div class="cgrid">${hs.map(h => card(h, stat(collHeroStat(h)) + pct(COLL_CHAR))).join('')}</div>` : '<p class="cnone">No hero matches.</p>';
  };
  const hasCos = (c, h, x) => c.cos[h.id + ':' + x.id + ':0'];
  const cosBlock = (c, h, x) => {
    const bar = l => `<span class="${c.cos[h.id + ':' + x.id + ':' + l] ? '' : 'no'}">+${l} Upgrade <b>${stat(collHeroStat(h))}${pct(COLL_COS[l])}</b></span>`;
    return `<div class="cos">${cell(hasCos(c, h, x), stat(collHeroStat(h)) + pct(COLL_COS[0]), `<img class="face" src="${portrait(cosArt(h, x))}" alt="${x.n}">`)}<div>${[1, 3, 5].map(bar).join('')}</div></div>`;
  };
  const cosBook = c => {
    const tier = h => collCos(h).filter(x => costumeStars(x) === star);
    const out = collHeroes().map(h => {
      const all = tier(h), show = all.filter(x => filt('cos').match(h, x));
      return show.length ? `<h4>${starIc(star)}${heroNm(h)} ${all.filter(x => hasCos(c, h, x)).length}/${all.length}</h4><div class="cgrid">${show.map(x => cosBlock(c, h, x)).join('')}</div>` : '';
    }).join('');
    return out || `<p class="cnone">${collHeroes().some(h => tier(h).length) ? 'No costume matches.' : `No ${star}\u2605 costumes yet.`}</p>`;
  };
  function heroView() {
    const h = collHeroes().find(x => x.id === who), rk = h.ab ? upOf(h.id, 'ab').u : 0;
    pg.innerHTML = `<div class="cview"><img class="cfull" src="${portrait(h.spr)}" alt="">${h.ab ? `<button id="cSkill"><b>+</b><img src="${abilPic(h.ab, rk)}" alt="${UP_ABILITY[h.ab].name}">${rk ? `<s>+${rk}</s>` : ''}</button>` : ''}<button id="cGo">Go to Character Menu</button></div>`;
    pageBg(pg.firstChild, h, .35);
  }
  const listed = () => view === 'cos' || view === 'hero' && !grp;          // the two books with a filter bar
  const redraw = () => { const l = pg.querySelector('.clist'); if (l && listed()) { const c = collScan(); l.innerHTML = view === 'cos' ? cosBook(c) : heroBook(); l.scrollTop = 0; } };
  const keepBook = c => `<div class="cgrid">${keeps().map(id => cell(c.keep[id], stat('hp') + pct(COLL_KEEP), `<img src="${LOOT[id].icon}?v=${VER}" alt="">`, LOOT[id].name)).join('')}</div>`;
  const pic = x => x.icon ? `<img src="${x.icon}?v=${VER}" alt="">` : BOWL;
  const recBook = c => `<div class="cgrid">${RECIPES.map(x => cell(c.rec[x.id], stat('hp') + pct(COLL_RECIPE), pic(x), x.name, ` data-rec="${x.id}"`)).join('')}</div>`;
  function recipeWin(x) {
    const d = document.createElement('div'); d.className = 'cpop';
    d.innerHTML = `<div class="cwin"><button class="x" aria-label="Close">×</button><div><h3>${x.name} <span>${'✻'.repeat(x.stars)}</span></h3><div>${x.type}</div><div class="bagn">${(S.dishes && S.dishes[x.id]) || 0} in bag</div><p class="desc">${x.info}</p>
      <div>Ingredients required for cooking</div><div class="cgrid">${x.needs.map(n => `<span class="cc"><div>?<s>0/${n.q}</s></div><small>${n.name}</small></span>`).join('')}</div><button class="loc">◎ Item Location</button></div>${pic(x)}</div>`;
    d.onclick = e => { if (e.target === d || e.target.closest('.x')) { d.remove(); SFX('close_001'); } else if (e.target.closest('.loc')) SFX('click_001'); };      // Item Location does nothing yet
    pg.appendChild(d); SFX('open_001');
  }
  function render(keepScroll) {
    if (who) return heroView();
    const c = collScan(), old = pg.querySelector('.clist') || pg.querySelector('.cbook, .cmain'), top = keepScroll && old ? old.scrollTop : 0;
    if (!view) {
      const tiles = Object.entries(BOOKS).map(([k, b]) => { const [have, all] = b.count(c), p = all ? have / all * 100 : 0; return `<button data-book="${k}">${b.n}<small>${Math.round(p * 100) / 100}%</small><i><u style="width:${p}%"></u></i></button>`; }).join('');
      pg.innerHTML = `<img class="cart" src="${portrait('shopkeeper_summer')}" alt=""><div class="cmain">${head()}<div class="ctiles">${tiles}</div><div class="ctiles">${advOn() && typeof renderBook === 'function' ? '<button id="cBook" data-go="mBook">Card Book</button>' : ''}<button id="cMap">World Map</button></div></div>`;
      $('cMap').onclick = () => $('tWmap').click();
      if ($('cBook')) $('cBook').onclick = () => $('mBook').click();      // the Card Book window opens over the page
    } else {
      const tab = (attr, on, inner, label) => `<button ${attr} class="${on ? 'on' : ''}"${label ? ` aria-label="${label}"` : ''}>${inner}</button>`;
      const tabs = view === 'gear' ? GRAR.map((g, r) => tab(`data-rar="${r}"`, r === rar, `<b class="rdot" style="--rc:${gearRar(r).color}">${gearRar(r).name[0]}</b>`, gearRar(r).name))
        : view === 'hero' ? [PERSON, GROUP].map((ic, i) => tab(`data-grp="${i}"`, !!i === grp, ic, i ? 'Group' : 'Single'))
        : view === 'cos' ? [5, 4, 3].map(n => tab(`data-star="${n}"`, n === star, starIc(n), n + ' star')) : [];
      const rail = tabs.length ? `<div class="crail ic">${tabs.join('')}</div>` : '';
      const main = view === 'hero' ? heroBook() : view === 'cos' ? cosBook(c) : view === 'gear' ? gearBook(c) : view === 'keep' ? keepBook(c) : recBook(c);
      const fixed = view === 'gear';      // totals and filters stay put, only the list scrolls
      pg.innerHTML = rail + `<div class="cbook${listed() || fixed ? ' flt' : ''}">${head()}${fixed ? gearFilt() : ''}${listed() || fixed ? `<div class="clist">${main}</div>` : main}</div>`;
      if (listed()) { const f = filt(view); pg.querySelector('.clist').before(f.bar); f.draw(); }
    }
    (pg.querySelector('.clist') || pg.querySelector('.cbook, .cmain')).scrollTop = top;
  }
  pg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.closest('.cpop')) return;
    const d = b.dataset;
    if (b.id === 'cHelp') pg.querySelector('.chelp').classList.toggle('on');
    else if (b.classList.contains('hc')) { who = d.id; render(); SFX('click_001'); }
    else if (d.grp) { grp = d.grp === '1'; render(); SFX('click_001'); }
    else if (b.id === 'cSkill') openCostumeItem(collHeroes().find(h => h.id === who));
    else if (b.id === 'cGo') { const id = who; who = view = null; openHero(id); }
    else if (d.book) { view = d.book; slot = null; grp = false; star = 3; Object.values(F).forEach(x => x.clear()); render(); SFX('click_001'); }
    else if (d.star) { star = +d.star; render(); SFX('click_001'); }
    else if (d.rar) { rar = +d.rar; render(); SFX('click_001'); }
    else if (d.slot) { slot = slot === d.slot ? null : d.slot; render(); SFX('click_001'); }
    else if (d.rec) recipeWin(RECIPES.find(x => x.id === d.rec));
  });
  document.querySelector('.tab[data-p="coll"]').addEventListener('click', () => { if (!$('p-wmap') || !$('p-wmap').classList.contains('on')) view = who = null; render(); });
  window.collTitle = () => { if (who) return heroNm(collHeroes().find(h => h.id === who)); if (!view) return 'Collection'; const [have, all] = BOOKS[view].count(collScan()); return `${BOOKS[view].n} ${have}/${all}`; };
  window.collBack = id => { if (id !== 'p-coll' || !view) return false; const p = pg.querySelector('.cpop'); if (p) p.remove(); else if (who) { who = null; render(); } else { view = null; render(); } return true; };
})();
