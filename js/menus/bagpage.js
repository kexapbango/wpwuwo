// Bag screen (page p-bag), follows BD2's bag: four round icons on the left (Goods, Gear, Costume, Collection), the shopkeeper, a grid on the right.
// Goods = currency, mushrooms, food and loot (not keepsakes); Gear = the equipment bag; Costume = the costumes you own; Collection = keepsakes (kind 'keep').
// Classic script, loaded after js/menus/gearpage.js. Food is eaten with eatSel (bags.js); gear opens the item window (openGear).
(function () {
  let sec = 'items', fil = '', list = [], sel = -1, sortK = { items: 0, cos: 0, col: 0 };
  const pg = $('p-bag'), on = () => pg.classList.contains('on');
  const pic = f => `<img class="pic" src="${f}?v=${VER}" alt="">`, dot = c => `<i class="cur" style="background:${c}"></i>`;
  const SORT = { items: ['Default', 'By Amount', 'By Name'], cos: ['By Order of Acquisition', 'By Stars', 'By Name'], col: ['Default', 'By Name'] };
  const IC = {          // rail icons (white, drawn here so no files are needed)
    items: '<path d="M9 3h6l-1.4 3.200c3 1.500 5 4.300 5 7.800A6 6 0 0 1 12.600 20h-1.200A6 6 0 0 1 5.400 14c0-3.500 2-6.300 5-7.800z"/><path d="M8.600 9.500h6.800" class="ln"/>',
    gear: '<path d="M12 3C7.500 3 4.500 6.500 4.500 11v3.500c0 1 .5 1.500 1.500 1.500H8v4h8v-4h2c1 0 1.500-.5 1.500-1.500V11C19.500 6.500 16.500 3 12 3z"/><path class="cut" d="M8.500 11.500h7"/>',
    cos: '<path class="ln" d="M12 4.500a2 2 0 0 1 2 2c0 1.200-1.200 1.700-2 2.700V11l9 6.500V19H3v-1.500L12 11"/>',
    col: '<path d="M4 9h16v10H4z"/><path class="ln" d="M7 9V5h5v4M14.500 12.500H18"/>' };
  pg.querySelectorAll('#bRail button').forEach(b => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[b.dataset.s]}</svg>`; });
  const marks = r => r ? `<u>${'\u25c6'.repeat(r)}</u>` : '';
  const merged = L => { const m = {}, o = []; L.forEach((s, i) => { if (m[s.id]) m[s.id].n += s.n; else o.push(m[s.id] = { id: s.id, n: s.n, i }); }); return o; };      // one entry per item; i = its first stack (food is eaten from it)
  const things = () => [
    { name: 'Coins', n: S.coins, art: dot('var(--gold)'), r: 1, cat: 'Currency', info: 'Pays for upgrades and bag slots.' },
    ...MK.map((k, i) => ({ name: MUSH[k].name, n: S.mush[k], art: pic(MUSH[k].icon), r: 1 + i, cat: 'Growth item', info: `+${MUSH[k].xp} EXP for a hero. Feed it on the Growth page.` })),
    { name: 'Scrap', n: S.junk, art: pic('assets/items/scrap.png'), r: 1, cat: 'Currency', info: 'Made from junk.' },
    { name: 'Fortune Cookie', n: S.cookie || 0, art: pic('assets/items/fortune_cookie.svg'), r: 3, cat: 'Draw ticket', info: 'A ticket for Draw. One cookie pays for one draw on any banner.' },
    { name: 'Event Token', n: S.etok || 0, art: pic('assets/items/event_token.svg'), r: 2, cat: 'Event currency', info: 'Earned from Event Missions.' },
    { name: 'Golden Soul', n: S.soul || 0, art: pic('assets/items/golden_soul.svg'), r: 4, cat: 'Currency', info: 'Given for a costume you already own. No use yet.' },
    { name: 'Ore', n: S.ore || 0, art: pic('assets/items/ore.svg'), r: 1, cat: 'Craft material', info: 'Used by Craft Gear.' },
    { name: 'Timber', n: S.timber || 0, art: pic('assets/items/timber.svg'), r: 1, cat: 'Craft material', info: 'Used by Craft Gear.' },
    { name: 'Aether Shards', n: shards(), art: dot('#c97bff'), r: 4, cat: 'Gear material', info: 'Needed for the +5 upgrade of a Legendary.' },
    { name: GSTONE.stoneN, n: stones('stoneN'), art: dot('#9fb4c7'), r: 2, cat: 'Gear material', info: 'Upgrades Common and Rare gear.' },
    { name: GSTONE.stoneS, n: stones('stoneS'), art: dot('#f0b64a'), r: 3, cat: 'Gear material', info: 'Upgrades Epic and Legendary gear.' },
    { name: 'Reforge fragments', n: frags(), art: dot('#a8e6dd'), r: 2, cat: 'Gear material', info: GFRAG + ' make 1 Reforge Stone.' },
    { name: GSWAP.currency, n: reforge(), art: dot('#6fd3c7'), r: 3, cat: 'Gear material', info: 'Swaps one small stat on gear.' },
    ...merged(S.bag).map(s => ({ name: FOODS[s.id].name, n: s.n, art: pic(FOODS[s.id].icon), r: 1, cat: 'Food', info: '+' + FOODS[s.id].hunger + ' hunger', food: s.i })),
    ...merged(S.loot.filter(s => LOOT[s.id].kind !== 'keep' && LOOT[s.id].kind !== 'gear')).map(s => { const f = LOOT[s.id]; return { name: f.name, n: s.n, art: pic(f.icon), r: 1, cat: 'Junk', info: f.kind === 'junk' ? `Sells for ${f.coins} coins or makes ${f.scrap} scrap each, from the Loot bag.` : f.info || '' }; }),
  ].filter(x => x.n > 0);
  const keeps = () => merged(S.loot.filter(s => LOOT[s.id].kind === 'keep')).map(s => { const f = LOOT[s.id]; return { name: f.name, n: s.n, art: pic(f.icon), r: 3, cat: 'Keepsake', info: f.info || '' }; });
  const costumes = () => {          // every costume you own; playable heroes first, then the drawn ones in the order drawn
    const out = [];
    allHeroes().forEach((h, hi) => costumesOf(h).forEach((c, i) => { if (!owns(h, i)) return;
      const stars = Math.min(5, window.costumeStars ? costumeStars(c) : 3), pl = !h.ph, n = pl && h.ab ? upOf(h.id, 'ab').u : 0;
      out.push({ h, c, stars, n, name: c.n, cat: 'Costume', ord: pl ? hi : 100 + (S.own || []).indexOf(h.id + ':' + c.id), art: `<img class="cp" src="${portrait(h.ph ? 'ph_' + c.id : h.spr)}" alt="">` }); }));
    return out;
  };
  const skillText = x => {
    const h = x.h;
    if (h.ph) return (x.c.sk || []).map(s => `<p><b>${s.n}</b><br><span class="spm">Used SP \u25c6 ${s.sp} \u00b7 Cooldown ${s.cd} turn(s)</span><br>${kw(s.d)}</p>`).join('');
    const def = h.ab && UP_ABILITY[h.ab], rk = h.ab ? upOf(h.id, 'ab').u : 0;
    return def ? `<p><b>${def.name}</b><br><span class="spm">Rank ${rk} / ${def.max}</span><br>${kw(def.d(Math.max(1, rk)))}</p>` : '<p>This costume has no skill.</p>';
  };
  const skillIcons = x => {          // BD2: the round skill icon under the description; a playable hero's ability (rank 5 has its own art), or one numbered chip per skill
    const h = x.h;
    if (h.ph) return (x.c.sk || []).map((s, k) => `<i class="sk" title="${s.n}">${k + 1}</i>`).join('');
    return h.ab ? `<img class="sk" src="${abilPic(h.ab, upOf(h.id, 'ab').u)}" alt="${UP_ABILITY[h.ab].name}">` : '';
  };
  const sorted = (a, kind) => {
    const k = sortK[kind], b = a.slice();
    if (kind === 'cos') { if (k === 0) b.sort((x, y) => x.ord - y.ord); else if (k === 1) b.sort((x, y) => y.stars - x.stars || x.ord - y.ord); else b.sort((x, y) => x.name.localeCompare(y.name)); }
    else if (k === 1 && kind === 'items') b.sort((x, y) => y.n - x.n); else if (k === (kind === 'items' ? 2 : 1)) b.sort((x, y) => x.name.localeCompare(y.name));
    return b;
  };
  const count = n => n.toLocaleString('en-US');
  window.bagTitle = () => sec === 'gear' ? `Gear ${S.gear.bag.length}/${equipSlots()}` : sec === 'cos' ? `Costume ${count(costumes().length)}` : sec === 'col' ? `Collection ${count(keeps().length)}` : `Goods ${count(things().length)}`;
  window.bagDraw = () => {
    gearNorm(); pg.dataset.s = sec;
    pg.querySelectorAll('#bRail button').forEach(b => b.classList.toggle('on', b.dataset.s === sec));
    if (sec === 'gear') {
      $('bFilt').innerHTML = GROW.map(sl => `<button data-f="${sl}" class="${fil === sl ? 'on' : ''}" aria-label="${GSLOT_NAME[sl]}"><img src="${gSlotSrc(sl)}" alt=""></button>`).join('');
      $('bGrid').innerHTML = S.gear.bag.map((s, i) => fil && GEAR[s.id].slot !== fil ? '' : gCell(s, i, false, true)).join('') || '<p class="dim">No gear here.</p>'; gDetSync();
      const nx = equipNext(); $('bBuy').style.display = nx ? '' : 'none'; $('bBuy').title = '+' + T.EQUIP_STEP + ' slots \u00b7 ' + nx.toLocaleString('en-US'); $('bBuy').disabled = S.coins < nx;
      return;
    }
    $('bSortB').innerHTML = `<span>${SORT[sec][sortK[sec]]}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>`;
    if (sec === 'cos') {
      list = sorted(costumes(), 'cos');
      $('bGrid').innerHTML = list.map((x, k) => `<div class="gi co" data-k="${k}" aria-label="${x.name}">${x.art}${x.n ? `<s>+${x.n}</s>` : ''}</div>`).join('') || '<p class="dim">No costumes yet.</p>';
    } else {
      list = sorted(sec === 'col' ? keeps() : things(), sec);
      $('bGrid').innerHTML = list.map((x, k) => `<div class="gi" data-k="${k}" aria-label="${x.name}">${x.art}${marks(x.r)}<b>${count(x.n)}</b></div>`).join('') || `<p class="dim">${sec === 'col' ? 'No keepsakes yet.' : 'No items yet.'}</p>`;
    }
  };
  const item = () => {          // the wide details window (BD2): text left, picture right
    const x = list[sel], food = x.food != null, cs = sec === 'cos', junk = x.cat === 'Junk';
    $('iName').textContent = x.name;
    $('iCat').innerHTML = cs ? `<span class="st">${'\u2605'.repeat(x.stars)}</span> ${heroNm(x.h)}<br>Costume` : x.cat;
    $('iHave').textContent = cs ? '' : `${count(x.n)} in bag`;
    $('iInfo').innerHTML = cs ? skillText(x) : x.info;
    $('iSk').innerHTML = cs ? skillIcons(x) : '';
    $('iArt').innerHTML = x.art; $('iArt').classList.toggle('cs', cs);
    $('iEat').style.display = food ? '' : 'none'; $('iEat').disabled = S.hunger >= 100; $('iEat').textContent = S.hunger >= 100 ? 'Not hungry' : 'Eat';
    $('iTrash').style.display = junk ? '' : 'none';
    $('itemOv').classList.add('on');
  };
  const close = () => $('itemOv').classList.remove('on');
  window.openCostumeItem = h => {          // the Info tab's skill icon: the same window as Bag > Costume, for the worn costume
    const x = costumes().find(x => x.h.id === h.id && x.c.id === costumeOf(h).id); if (!x) return;
    const was = sec; sec = 'cos'; list = [x]; sel = 0; item(); sec = was; SFX('open_001');
  };
  pg.addEventListener('click', e => {
    const r = e.target.closest('#bRail button'), f = e.target.closest('#bFilt button'), t = e.target.closest('.gi'), s = e.target.closest('#bSortB');
    if (r) { sec = r.dataset.s; SFX('click_001'); bagDraw(); bagTitleSync(); }
    else if (s) { sortK[sec] = (sortK[sec] + 1) % SORT[sec].length; SFX('click_001'); bagDraw(); }
    else if (f) { fil = fil === f.dataset.f ? '' : f.dataset.f; SFX('click_001'); bagDraw(); }
    else if (t && sec === 'gear') openGear({ i: +t.dataset.i });
    else if (t) { sel = +t.dataset.k; SFX('open_001'); item(); }
  });
  const bagTitleSync = () => { pg.classList.add('bx'); pg.classList.remove('bx'); };      // a class change makes mainmenu.js redraw the header title at once
  $('bDetC').onchange = () => { gDetOn = $('bDetC').checked; gDetSync(); bagDraw(); };
  $('iClose').onclick = () => { close(); SFX('close_001'); };
  $('itemOv').onclick = e => { if (e.target === $('itemOv')) close(); };
  $('iEat').onclick = () => { const x = list[sel], name = x.name; bagSel = x.food; eatSel(); bagDraw(); sel = list.findIndex(y => y.name === name && y.food != null); if (sel < 0) close(); else item(); };
  $('iTrash').onclick = async () => { const x = list[sel]; if (await ask('Throw away?', `Throw away all ${count(x.n)} ${x.name}?`, 'Throw away')) { S.loot = S.loot.filter(s => LOOT[s.id].name !== x.name); save(); close(); bagDraw(); bagTitleSync(); } };
  $('bBuy').onclick = () => $('gBuy').onclick();
  new MutationObserver(() => { if (on()) bagDraw(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
})();
