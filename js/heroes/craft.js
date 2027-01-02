// Craft Gear (GAME_DESIGN 5, Craft Gear): page p-craft (picker and item page), the forging scene #cfForge and the result screen #cfRes. Opened by Craft Gear on the Gear tab: openCraft().
// Classic script, loaded after js/menus/bagpage.js. Title and Back come from mainmenu.js through craftTitle() and craftBack().
(function () {
  const CRAFT_COST = [{ ore: 2, timber: 2, coins: 100 }, { ore: 4, timber: 4, coins: 300 }, { ore: 8, timber: 8, coins: 1000 }, { ore: 15, timber: 15, coins: 3000 }];      // per item, by rarity [placeholders]
  const MATS = [['ore', 'Ore'], ['timber', 'Timber']];
  const pg = document.createElement('div'); pg.className = 'page stub'; pg.id = 'p-craft'; $('p-shop').before(pg);
  const res = document.createElement('div'); res.id = 'cfRes'; $('wrap').appendChild(res);
  const note = document.createElement('div'); note.id = 'cfNote'; $('wrap').appendChild(note);
  const forge = document.createElement('div'); forge.id = 'cfForge'; $('wrap').appendChild(forge);
  const LINE = 'Oho, I can feel it! Right here, right now, a fine piece is about to be born!';      // [placeholder]
  let pick = null, qty = 1, fil = '', low = false, top = 0, chips = false; const want = new Set();      // want = the stats filtered for, chips = their panel is open
  // pick = { id, r } on the item page; low = lowest rarity first
  const HAMMER = '<svg class="cfh" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2l8.500 8.500-3.500 3.500-2.600-2.600L6 21.300 2.700 18l9.900-9.900L10 5.500z"/></svg>';
  const mat = k => `assets/items/goods/${k}.svg?v=${VER}`;
  const have = k => S[k] || 0;
  const letter = r => `<b class="cfr" style="color:${gearRar(r).color}">${gearRar(r).name[0]}</b>`;
  const uniq = a => [...new Set(a)];
  const charmMs = id => id === 'lucky_charm' ? Object.keys(GCHARM) : [undefined];
  const stat = (k, v) => `${statIcon(GSI[k] || k)}<span>${GSTAT[k].n}</span><b>${gearNum({ stat: k, v })}</b>`;
  // the stats a craft is sure to give ([stat, value]; a Lucky Charm's main is one of them)
  const mains = (id, r) => charmMs(id).map(m => { const k = gearMainK(id, m, r); return [k, gearMainV(id, { r }, k, 0).v]; });
  // Legendary weapons share one square per type: its versions, chosen on the item page
  const group = (id, r) => r === 3 && GEAR[id].slot === 'weapon' ? gearVersions(GEAR[id].base || id) : [id];
  const pool = (id, r) => uniq(charmMs(id).flatMap(m => gearPool(id, m))).map(k => [k, gearSmall(id, k, r)]);
  const tile = (id, r, list = mains(id, r)) => `<span class="sis">${list.map(([k]) => statIcon(GSI[k] || k)).join('')}</span><img class="pic" style="filter:${gearTint(id)}" src="${gearIcon(id, r)}?v=${VER}" alt=""><img class="sl" src="${gSlotSrc(GEAR[id].slot)}" alt=""><em style="color:${gearRar(r).color}">${gearRar(r).name[0]}</em>`;
  // what is rolled is never written as a stat line: n question marks, then everything it can be
  const roll = (name, list, n = 1) => `<p class="cfroll">${'<i>?</i>'.repeat(n)}<span>${name}, random</span></p><div class="cfpool"><em>can be:</em>${list.map(([k, v]) => `<span>${GSTAT[k].n} ${gearNum({ stat: k, v })}</span>`).join('')}</div>`;
  const FSTATS = ['atk', 'atkf', 'maxhp', 'hpf', 'def', 'mdef', 'crit', 'critDmg', 'ppen', 'mpen', 'combo', 'block', 'dodge', 'steal', 'vamp', 'rgn', 'spd', 'aspd'];
  const fname = k => GSTAT[k].n + ((k === 'atk' || k === 'maxhp') ? ' %' : (k === 'atkf' || k === 'hpf') ? ' points' : '');
  // can one item of this rarity carry every wanted stat at once? The main is given; the rest need a pool entry and a free line (small stats, plus a Legendary's second main)
  const fits = (id, r) => !want.size || charmMs(id).some(m => { const main = gearMainK(id, m, r), p = gearPool(id, m), need = [...want].filter(k => k !== main);
    return need.every(k => p.includes(k)) && need.length <= gearOpen(r) + (r === 3 ? 1 : 0); });
  const free = () => Math.max(0, equipSlots() - S.gear.bag.length);
  const most = r => { const c = CRAFT_COST[r]; return Math.min(free(), ...MATS.map(([k]) => Math.floor(have(k) / c[k])), Math.floor(S.coins / c.coins)); };
  const inBag = (id, r) => S.gear.bag.filter(s => s.id === id && s.r === r).length;
  const why = r => !free() ? GEAR_FULL : S.coins < CRAFT_COST[r].coins ? 'Not enough Gold.' : 'Not enough materials.';

  function card(id, r) {
    const rc = gearRar(r).color, st = `border-color:${rc};background:linear-gradient(155deg,${rc}55,#2c3342 72%)`, k = id + ':' + r;
    const g = group(id, r), many = g.length > 1, show = many ? g[0] : id, name = GEAR[show].name, list = g.flatMap(v => mains(v, r));
    if (!gDetOn) return `<button class="gi" data-k="${k}" style="${st}" aria-label="${name} (${gearRar(r).name})">${tile(show, r, list)}</button>`;
    const rows = list.map(([s, v]) => `<p title="${GSTAT[s].n}">${statIcon(GSI[s] || s)}<b>${gearNum({ stat: s, v })}</b></p>`).join('')
      + (r === 3 ? '<p><b>+ random main</b></p>' : '') + `<p class="cfn"><b>${gearOpen(r)} small stat${gearOpen(r) > 1 ? 's' : ''}</b></p>`;
    return `<button class="gi gd" data-k="${k}" style="${st}"><div class="gp">${tile(show, r, list)}</div><span class="nm">${name}</span><div class="gr">${many || id === 'lucky_charm' ? '<p><b>One of:</b></p>' : ''}${rows}</div></button>`;
  }
  function picker() {
    const order = low ? [0, 1, 2, 3] : [3, 2, 1, 0];
    const list = order.map(r => { const ids = collGearIds(r).filter(id => (!fil || GEAR[id].slot === fil) && fits(id, r))
      .filter((id, i, a) => group(id, r).length === 1 || a.findIndex(x => (GEAR[x].base || x) === (GEAR[id].base || id)) === i);
      // (above: one square per Legendary weapon type, showing its first fitting version)
      return ids.length ? `<h4>${letter(r)}</h4><div class="cfg">${ids.map(id => card(id, r)).join('')}</div>` : ''; }).join('');
    pg.innerHTML = `<img class="cfa" src="${portrait('armorer')}" alt="The armorer"><div class="cfp">
      <div class="cfbar"><label>See Details <input type="checkbox" id="cfDet"${gDetOn ? ' checked' : ''}></label>
      ${GROW.map(s => `<button data-f="${s}" class="${fil === s ? 'on' : ''}" aria-label="${GSLOT_NAME[s]}"><img src="${gSlotSrc(s)}" alt=""></button>`).join('')}
      <button id="cfStats" class="${want.size ? 'on' : ''}" aria-expanded="${chips}">Stats${want.size ? ' ' + want.size : ''}</button>
      <button id="cfSort" aria-label="Sort by rarity: ${low ? 'lowest' : 'highest'} first"><svg viewBox="0 0 24 24"><path d="${low ? 'M12 3l4 5H8z' : 'M12 8L8 3h8z'}M5 11h14M5 15h14M5 19h14"/></svg></button></div>
      ${chips ? `<div class="cfchips">${FSTATS.map(k => `<button data-s="${k}" class="${want.has(k) ? 'on' : ''}">${fname(k)}</button>`).join('')}<button id="cfClear">Clear</button></div>` : ''}
      <div id="cfGrid" class="${gDetOn ? 'gdet' : ''}">${list || '<p>No item can have all of these.</p>'}</div></div>`;
    $('cfGrid').scrollTop = top;
  }
  function itemPage() {
    const { id, r } = pick, max = most(r), c = CRAFT_COST[r], m = mains(id, r), charm = id === 'lucky_charm', g = group(id, r);
    qty = Math.max(1, Math.min(qty, max));
    const fam = gearHasD(id);
    pg.innerHTML = `<div class="cfl">
      <h3>${letter(r)} ${GEAR[id].name}</h3><div class="cfs"><img src="${gSlotSrc(GEAR[id].slot)}" alt="">${GSLOT_NAME[GEAR[id].slot]}<em>${inBag(id, r)} in bag</em></div>
      ${g.length > 1 ? `<div class="cfchips">${g.map(v => `<button data-v="${v}" class="${v === id ? 'on' : ''}${fits(v, r) ? '' : ' no'}">${fname(gearMainK(v, null, r))}</button>`).join('')}</div>` : ''}
      <div class="cfat"><div><h5>Basic Attributes</h5>${charm ? roll('Main stat', m) : m.map(([k, v]) => `<p class="m">${stat(k, v)}</p>`).join('')}${r === 3 ? roll('Second main, from +1', gearPool(id, charm ? 'crit' : undefined).map(k => [k, gearMainV(id, { r }, k, 0).v])) : ''}</div>
      <div><h5>Option</h5>${roll(`${gearOpen(r)} small stat${gearOpen(r) > 1 ? 's' : ''}`, pool(id, r), gearOpen(r))}${charm ? '<small>Which ones fit depends on the main.</small>' : ''}</div></div>
      <h5>Ingredients</h5><div class="cfm">${MATS.map(([k, n]) => `<span title="${n}"><img src="${mat(k)}" alt="${n}"><b class="${have(k) < c[k] * qty ? 'no' : ''}">${have(k)}/${c[k] * qty}</b></span>`).join('')}</div>
      <div class="cfq">${[['min', 'MIN'], ['-10', '-10'], ['10', '+10'], ['max', 'MAX']].map(([a, t]) => `<button data-q="${a}">${t}</button>`).join('')}</div>
      <div class="cfc${max ? '' : ' no'}">${qty}</div>
      <div class="cfsl"><button data-q="-1" aria-label="One less">−</button><input type="range" id="cfSl" min="1" max="${Math.max(1, max)}" value="${qty}"${max > 1 ? '' : ' disabled'} style="--p:${max > 1 ? (qty - 1) / (max - 1) * 100 : 0}%"><button data-q="1" aria-label="One more">+</button></div></div>
      <div class="cfbig" style="--rc:${gearRar(r).color}">${fam ? '<canvas></canvas>' : `<img src="${gearIcon(id, r)}?v=${VER}" alt="">`}</div>
      <span class="cfgold"><i></i>${S.coins.toLocaleString('en-US')}</span>
      <button id="cfGo" class="${max ? '' : 'no'}">${HAMMER}<span>Craft</span><i></i>${(c.coins * qty).toLocaleString('en-US')}</button><div class="cfmsg"></div>`;
    paint(pg.querySelector('.cfbig'), id, r);
  }
  function paint(box, id, r) {          // the large picture: a weapon or shield shows its own design, the rest their icon
    const cv = box.querySelector('canvas'), el = cv || box.querySelector('img');
    el.style.filter = gearTint(id);
    if (cv) drawGearPic({ id, r }, cv, () => { if (cv.isConnected) paint(box, id, r); });
  }
  const render = () => pick ? itemPage() : picker();
  function craft() {
    const { id, r } = pick, max = most(r), c = CRAFT_COST[r];
    if (!max) { pg.querySelector('.cfmsg').textContent = why(r); return; }
    const n = Math.min(qty, max); let made = 0;
    for (; made < n; made++) {
      const m = id === 'lucky_charm' ? gearPick(Object.keys(GCHARM)) : undefined;
      if (!gearAdd(id, r, 1, r, 1, m && m !== 'crit' ? { m } : {})) break;
    }
    for (const [k] of MATS) S[k] = have(k) - c[k] * made;
    S.coins -= c.coins * made; save(); SFX('open_001');
    const got = gearCopy(S.gear.bag[S.gear.bag.length - 1]);
    qty = 1; render(); strike(id, r, made, made === 1 ? got : null);
  }
  // the forging scene: three hammer strikes, the piece glows in, then her line. A double tap skips it; once she speaks one tap goes on.
  const HITS = [750, 1350, 1950], TALK = 2700;
  let timers = [], done = null, talking = false, tapped = 0;
  function strike(id, r, n, got) {
    forge.innerHTML = `<div class="cffig"><img class="cfher" src="${portrait('armorer')}" alt=""><img class="cfpiece" style="--rc:${gearRar(r).color};filter:${gearTint(id)} drop-shadow(0 0 .4em var(--rc)) drop-shadow(0 0 1em var(--rc))" src="${gearIcon(id, r)}?v=${VER}" alt=""></div><i class="cfflash"></i>
      <div class="cfsay"><i style="background-image:url('${portrait('armorer')}')"></i><div><b>Armorer</b><p>${LINE}</p></div></div>`;
    note.classList.remove('on'); talking = false; tapped = 0;
    forge.classList.remove('talk', 'made'); forge.classList.add('on');
    done = () => {
      timers.forEach(clearTimeout); timers = []; done = null; forge.classList.remove('on');
      toast(id, r, n); if (got) result(got);
    };
    const fig = forge.querySelector('.cffig');
    timers = HITS.map((t, i) => setTimeout(() => {
      const fl = forge.querySelector('.cfflash');
      for (const el of [fig, fl]) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      fig.insertAdjacentHTML('beforeend', Array.from({ length: 12 + i * 6 }, () => {          // sparks from the anvil in her picture
        const a = Math.PI * (1.05 + Math.random() * .9), d = 2 + Math.random() * (4 + i);
        return `<s style="--x:${(Math.cos(a) * d).toFixed(1)}em;--y:${(Math.sin(a) * d).toFixed(1)}em"></s>`;
      }).join(''));
      GSFX('bump'); if (i === HITS.length - 1) { forge.classList.add('made'); GSFX('gem'); }
    }, t));
    timers.push(setTimeout(() => { talking = true; forge.classList.add('talk'); }, TALK));
  }
  forge.addEventListener('click', () => {
    const now = performance.now();
    if (done && (talking || (tapped && now - tapped < 400))) done(); else tapped = now;
  });
  let noteT = 0;
  function toast(id, r, n) {
    note.innerHTML = `<span style="border-color:${gearRar(r).color}"><img src="${gearIcon(id, r)}?v=${VER}" style="filter:${gearTint(id)}" alt=""></span><b>${GEAR[id].name} ×${n}</b>`;
    note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 2600);
  }
  // the result screen: one tap closes it after 2 s; before that only a double tap does
  let shown = 0, last = 0;
  function result(it) {
    const rc = gearRar(it.r).color, all = gearStats(it), k = all.length - gearOpen(it.r);
    const stars = Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 97}%;top:${(i * 61) % 93}%;animation-delay:-${(i % 7) * .3}s"></i>`).join('');
    res.innerHTML = `<div class="cfray"></div>${stars}<div class="cfw" style="--rc:${rc}"><img class="cfsi" src="${gSlotSrc(GEAR[it.id].slot)}" alt=""><button aria-label="Close">×</button>
      <div class="cft"><h3>${GEAR[it.id].name} ${letter(it.r)}</h3><div class="cfs"><img src="${gSlotSrc(GEAR[it.id].slot)}" alt="">${GSLOT_NAME[GEAR[it.id].slot]}</div>
      <h5>Basic Attributes</h5>${all.slice(0, k).map(s => `<p class="m">${stat(s.stat, s.v)}</p>`).join('')}
      ${it.r === 3 ? '<p>? Second main, unlocks at +1</p>' : ''}
      <h5>Option</h5>${all.slice(k).map(s => `<p>◆ ${GSTAT[s.stat].n} ${gearNum(s)}</p>`).join('')}</div>
      <div class="cfbig">${gearHasD(it.id) ? '<canvas></canvas>' : `<img src="${gearIcon(it.id, it.r, it.r, gearD(it))}?v=${VER}" alt="">`}</div></div>`;
    paint(res.querySelector('.cfbig'), it.id, it.r);
    shown = performance.now(); last = 0; res.classList.add('on');
  }
  const close = () => { res.classList.remove('on'); note.classList.remove('on'); SFX('close_001'); };
  res.addEventListener('click', e => {
    const now = performance.now();
    if (e.target.closest('button') || now - shown >= 2000 || (last && now - last < 400)) close(); else last = now;
  });

  pg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.k) { const [id, r] = d.k.split(':'); top = $('cfGrid').scrollTop; pick = { id, r: +r }; qty = 1; render(); SFX('click_001'); }
    else if (b.id === 'cfStats') { chips = !chips; render(); SFX('click_001'); }
    else if (d.v) { pick.id = d.v; render(); SFX('click_001'); }
    else if (d.s) { want.has(d.s) ? want.delete(d.s) : want.add(d.s); top = 0; render(); SFX('click_001'); }
    else if (b.id === 'cfClear') { want.clear(); top = 0; render(); SFX('click_001'); }
    else if (d.f) { fil = fil === d.f ? '' : d.f; top = 0; render(); SFX('click_001'); }
    else if (b.id === 'cfSort') { low = !low; top = 0; render(); SFX('click_001'); }
    else if (d.q) { const max = Math.max(1, most(pick.r)); qty = d.q === 'min' ? 1 : d.q === 'max' ? max : Math.max(1, Math.min(max, qty + +d.q)); render(); SFX('click_001'); }
    else if (b.id === 'cfGo') craft();
  });
  pg.addEventListener('input', e => {          // while dragging only the numbers change, so the slider keeps the finger
    if (e.target.id !== 'cfSl') return;
    qty = +e.target.value; const c = CRAFT_COST[pick.r], max = +e.target.max;
    e.target.style.setProperty('--p', (qty - 1) / (max - 1) * 100 + '%');
    pg.querySelector('.cfc').textContent = qty;
    pg.querySelectorAll('.cfm b').forEach((b, i) => { b.textContent = have(MATS[i][0]) + '/' + c[MATS[i][0]] * qty; });
    $('cfGo').lastChild.textContent = (c.coins * qty).toLocaleString('en-US');
  });
  pg.addEventListener('change', e => { if (e.target.id === 'cfDet') { gDetOn = e.target.checked; top = 0; gDetSync(); render(); } });
  window.openCraft = () => { pick = null; fil = ''; top = 0; chips = false; want.clear(); render(); $('tCraft').click(); };
  window.craftTitle = () => HAMMER + 'Gear Craft' + (pick ? ` <small>${gearRar(pick.r).name}</small>` : '');
  window.craftBack = id => {
    if (id !== 'p-craft') return false;
    if (done) done(); else if (res.classList.contains('on')) close(); else if (pick) { pick = null; render(); } else { note.classList.remove('on'); openHero(); gearDraw(gH()); }
    return true;
  };
})();
