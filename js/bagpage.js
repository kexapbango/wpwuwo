// Bag screen (page p-bag): shopkeeper on the left, two sections down the left: Items (currency, food, loot) and Gear (the equipment bag).
// Classic script, loaded after js/gearpage.js. Food is eaten with eatSel (bags.js); gear opens the item window (openGear).
(function () {
  let sec = 'items', fil = '', list = [], sel = -1;
  const pg = $('p-bag'), on = () => pg.classList.contains('on');
  const pic = f => `<img class="pic" src="${f}?v=${VER}" alt="">`, dot = c => `<i class="cur" style="background:${c}"></i>`;
  const things = () => [
    { name: 'Coins', n: S.coins, art: dot('var(--gold)'), info: 'Pays for upgrades and bag slots.' },
    ...MK.map(k => ({ name: MUSH[k].name, n: S.mush[k], art: pic(MUSH[k].icon), info: `+${MUSH[k].xp} EXP for a hero. Feed it on the Growth page.` })),
    { name: 'Scrap', n: S.junk, art: pic('assets/items/scrap.png'), info: 'Made from junk.' },
    { name: GMAGIC.currency, n: shards(), art: dot('#c97bff'), info: 'Makes a Magical item.' },
    { name: GSWAP.currency, n: reforge(), art: dot('#6fd3c7'), info: 'Swaps one small stat on gear.' },
    ...S.bag.map((s, i) => ({ name: FOODS[s.id].name, n: s.n, art: pic(FOODS[s.id].icon), info: '+' + FOODS[s.id].hunger + ' hunger', food: i })),
    ...S.loot.map(s => { const f = LOOT[s.id]; return { name: f.name, n: s.n, art: pic(f.icon), info: f.kind === 'junk' ? `Sells for ${f.coins} coins or makes ${f.scrap} scrap each, from the Loot bag.` : f.info || '' }; }),
  ].filter(x => x.n > 0);
  window.bagTitle = () => sec === 'gear' ? `Gear ${S.gear.bag.length}/${equipSlots()}` : 'Items';
  window.bagDraw = () => {
    gearNorm(); pg.dataset.s = sec;
    pg.querySelectorAll('#bRail button').forEach(b => b.classList.toggle('on', b.dataset.s === sec));
    if (sec === 'items') {
      list = things();
      $('bGrid').innerHTML = list.map((x, k) => `<div class="gi" data-k="${k}" aria-label="${x.name}">${x.art}<b>${x.n.toLocaleString('en-US')}</b></div>`).join('') || '<p class="dim">No items yet.</p>';
    } else {
      $('bFilt').innerHTML = GROW.map(sl => `<button data-f="${sl}" class="${fil === sl ? 'on' : ''}" aria-label="${GSLOT_NAME[sl]}"><img src="${gSlotSrc(sl)}" alt=""></button>`).join('');
      $('bGrid').innerHTML = S.gear.bag.map((s, i) => fil && GEAR[s.id].slot !== fil ? '' : `<div class="gi" data-i="${i}" style="border-color:${gearRar(s.r).color}">${gTile(s, GEAR[s.id].slot)}${s.n > 1 ? `<b>×${s.n}</b>` : ''}</div>`).join('') || '<p class="dim">No gear here.</p>';
      const nx = equipNext(); $('bBuy').style.display = nx ? '' : 'none'; $('bBuy').textContent = '+' + T.EQUIP_STEP + ' slots · ' + nx.toLocaleString('en-US'); $('bBuy').disabled = S.coins < nx;
    }
  };
  const item = () => {          // the details window of one currency, food or loot stack
    const x = list[sel], food = x.food != null;
    $('iName').textContent = x.name; $('iInfo').innerHTML = `${x.info}<br>You have ×${x.n.toLocaleString('en-US')}`;
    $('iEat').style.display = food ? '' : 'none'; $('iEat').disabled = S.hunger >= 100; $('iEat').textContent = S.hunger >= 100 ? 'Not hungry' : 'Eat';
    $('itemOv').classList.add('on');
  };
  const close = () => $('itemOv').classList.remove('on');
  pg.addEventListener('click', e => {
    const r = e.target.closest('#bRail button'), f = e.target.closest('#bFilt button'), t = e.target.closest('.gi');
    if (r) { sec = r.dataset.s; SFX('click_001'); bagDraw(); }
    else if (f) { fil = fil === f.dataset.f ? '' : f.dataset.f; SFX('click_001'); bagDraw(); }
    else if (t && sec === 'gear') openGear({ i: +t.dataset.i });
    else if (t) { sel = +t.dataset.k; SFX('open_001'); item(); }
  });
  $('iClose').onclick = () => { close(); SFX('close_001'); };
  $('itemOv').onclick = e => { if (e.target === $('itemOv')) close(); };
  $('iEat').onclick = () => { const x = list[sel], name = x.name; bagSel = x.food; eatSel(); bagDraw(); sel = list.findIndex(y => y.name === name && y.food != null); if (sel < 0) close(); else item(); };
  $('bBuy').onclick = () => $('gBuy').onclick();
  new MutationObserver(() => { if (on()) bagDraw(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
})();
