// Gear tab of the hero screen (page p-hero, tab Gear): the small hero, Combat Power, Remove All / Auto Equip, a row of six slots, his stat rows, and the equipment bag with a slot filter. Tapping a slot or a bag item opens the item window (#gearOv).
// Classic script, loaded after js/herosel.js. It works on the VIEWED hero (viewedHero()), so no swap is needed. Rules and numbers are in js/gear.js; the bag size is bought here.
const gH = () => (window.viewedHero ? viewedHero() : hero());
const GSIDE = { l: ['weapon', 'off', 'acc'], r: ['head', 'armor', 'boots'] };
const gScore = it => it.r * 100 + gearA(it);          // what Auto Equip ranks by: rarity first, then arc tier
const gMsg = t => { const m = $('gMsg'); if (m) m.textContent = t || ''; };
const GROW = ['weapon', 'armor', 'head', 'acc', 'boots', 'off'];   // slot order of the row and the filter
let gFil = '';                    // bag filter: one slot, '' = all
const gSlotSrc = sl => `assets/items/gear/${GSLOT_IC[sl]}.svg?v=${VER}`;
const gTile = (it, slot) => `<img class="pic" src="${gearIcon(it.id, it.r, gearLook(it))}?v=${VER}" alt=""><img class="sl" src="${gSlotSrc(slot)}" alt=""><em style="color:${gearRar(it.r).color}">${gearRar(it.r).name[0]}</em>${gearUp(it) ? '<i class="up">▲</i>' : ''}${gearA(it) ? `<i class="arc">A${gearA(it) + 1}</i>` : ''}`;
function gearStatRows(h) {        // the hero's sheet, with what gear adds in gold
  $('gStats').innerHTML = statSheet(heroBase(h), h);
  const worn = S.gear.eq[h.id], bare = document.createElement('div');
  delete S.gear.eq[h.id]; bare.innerHTML = statSheet(heroBase(h), h); if (worn) S.gear.eq[h.id] = worn;
  $('gStats').querySelectorAll('span[data-k]').forEach(sp => {
    const was = bare.querySelector(`span[data-k="${sp.dataset.k}"]`), v = sp.dataset.v;
    const d = Math.round((parseFloat(v) - (was ? parseFloat(was.dataset.v) : 0)) * 10) / 10;
    if (d) sp.querySelector('b').insertAdjacentHTML('beforeend', ` <u>(${d > 0 ? '+' : ''}${d}${v.includes('%') ? '%' : ''})</u>`);
  });
}
function gearSd() {               // the small hero, idling while the Gear tab is on screen
  const c = $('gSd'); if (!c || !c.offsetParent) return requestAnimationFrame(gearSd);
  const h = gH(), dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * dpr), ht = Math.round(c.clientHeight * dpr);
  if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }
  const g = c.getContext('2d'); g.clearRect(0, 0, w, ht);
  if (!h.legacy) { const bx = Rig.box(h.spr), u = Math.min(ht * .94 / bx[2], w * .98 / (bx[1] - bx[0]));
    Rig.draw(g, h.spr, 'idle', performance.now() / 1000, true, w / 2 - (bx[0] + bx[1]) / 2 * u, ht * .97, false, u, 0, null, heroWeaponSpec(h)); }
  requestAnimationFrame(gearSd);
}
function gearDraw(h) {          // paint the Gear tab for hero h
  gearNorm();
  const eq = S.gear.eq[h.id] || {}, bag = S.gear.bag;
  $('gCP').textContent = combatPower(h).toLocaleString('en-US');
  $('gFit').innerHTML = GROW.map(sl => { const it = eq[sl];
    return `<button class="gs" data-slot="${sl}" aria-label="${GSLOT_NAME[sl]}" style="border-color:${it ? gearRar(it.r).color : ''}">${it ? gTile(it, sl) : `<img class="gh" src="${gSlotSrc(sl)}" alt="">`}</button>`; }).join('');
  $('gFilt').innerHTML = GROW.map(sl => `<button data-f="${sl}" class="${gFil === sl ? 'on' : ''}" aria-label="${GSLOT_NAME[sl]}"><img src="${gSlotSrc(sl)}" alt=""></button>`).join('');
  gearStatRows(h);
  const mine = bag.map((s, i) => i).filter(i => gearUse(h, bag[i].id) && (!gFil || GEAR[bag[i].id].slot === gFil));      // only what this hero can use
  $('gGrid').innerHTML = mine.length ? mine.map(i => { const s = bag[i];
    return `<div class="gi" data-i="${i}" style="border-color:${gearRar(s.r).color}">${gTile(s, GEAR[s.id].slot)}${s.n > 1 ? `<b>×${s.n}</b>` : ''}</div>`; }).join('')
    : '<p class="dim">Nothing in the bag for this hero.</p>';
  $('gBagN').textContent = 'Equipment ' + bag.length + '/' + equipSlots();
  const nx = equipNext(); $('gBuy').style.display = nx ? '' : 'none'; $('gBuy').textContent = '+' + T.EQUIP_STEP + ' slots · ' + nx.toLocaleString('en-US'); $('gBuy').disabled = S.coins < nx;
}
function renderGear() {          // redraw wherever gear shows: the Gear tab, when it is the one on screen
  gearNorm(); if ($('p-bag').classList.contains('on')) bagDraw(); if (window.heroRender && $('p-hero').classList.contains('on')) heroRender();
}
let gSel = null, gNote = '';       // gSel = { slot } (a worn item) or { i } (a bag stack)
function openGear(sel) { gSel = sel.slot ? sel : { i: sel.i, j: 0 }; gNote = ''; drawGear(); $('gearOv').classList.add('on'); SFX('open_001'); }
function closeGear() { $('gearOv').classList.remove('on'); gSel = null; }
function drawGearPic(it) {          // a weapon or shield shows its own design and look in the item window
  const c = $('gPic'), fam = it && gearHasD(it.id) && GEAR[it.id].fam;
  c.style.display = fam ? '' : 'none'; if (!fam) return;
  const cell = weaponCell(fam, gearD(it), gearLook(it)), paint = () => { c.width = cell.sw; c.height = cell.sh; c.getContext('2d').drawImage(cell.img, cell.sx, cell.sy, cell.sw, cell.sh, 0, 0, cell.sw, cell.sh); };
  c.width = cell.sw; c.height = cell.sh;          // cleared while the sheet loads
  if (cell.img.complete) paint(); else cell.img.addEventListener('load', () => { if (gSel) drawGear(); }, { once: true });
}
function drawGear() {
  const h = gH(); let it = null, n = 0, slot;
  if (gSel.slot) { it = (S.gear.eq[h.id] || {})[gSel.slot]; slot = gSel.slot; }
  else { const s = S.gear.bag[gSel.i]; if (!s) return closeGear(); gSel.j = Math.min(gSel.j || 0, s.n - 1); it = gearCopy(s, gSel.j); n = s.n; slot = GEAR[s.id].slot; }
  const worn = !!gSel.slot, can = !run, merge = !worn && it && gearNeed(it) > 0;
  const all = !worn && it ? gearMergeCount(S.gear.bag[gSel.i]) : 0;
  drawGearPic(it); $('gPick').innerHTML = '';
  $('gTitle').textContent = it ? GEAR[it.id].name : GSLOT_NAME[slot];
  $('gTitle').style.color = it ? gearRar(it.r).color : '';
  $('gInfo').innerHTML = it ? `<b style="color:${gearRar(it.r).color}">${gearRar(it.r).name}</b> · ${GSLOT_NAME[slot]}${GEAR[it.id].fam ? ' · ' + GEAR[it.id].fam : ''}${gearUp(it) ? `<br>▲ Upgraded from ${gearRar(it.o).name} (stats ×${GSCALE[it.r][it.o]})` : ''}<br>${gearArcTxt(it)}<br>${gearStats(it.id, it.r, it.o, it.a, it).map((s, i) => gearLine(s) + (i && can ? ` <button class="gsw" data-i="${i - 1}" aria-label="Swap this stat">⇄</button>` : '')).join('<br>')}` + (n ? `<br>You have ×${n}` + (merge && all > n ? ` (×${all} to merge, with other designs)` : '') + (n > 1 ? '<br><small>Your copies (the lit one is used):</small><div class="gcps">' + S.gear.bag[gSel.i].c.map((_, k) => { const ci = gearCopy(S.gear.bag[gSel.i], k); return `<button class="gsw gcp${k === gSel.j ? ' on' : ''}" data-j="${k}">${gearStats(ci.id, ci.r, ci.o, ci.a, ci).slice(1).map(gearLine).join(' · ')}</button>`; }).join('') + '</div>' : '') : '') + (run ? '<br><small>' + GEAR_LOCK + '</small>' : '') : 'Nothing equipped. Tap an item in My Equipment to equip it.';
  $('gErr').textContent = gNote;
  $('gMain').style.display = it && !$('p-bag').classList.contains('on') ? '' : 'none'; $('gMain').textContent = worn ? 'Unequip' : 'Equip'; $('gMain').disabled = !can || (!worn && !gearUse(h, it.id));
  $('gMerge').style.display = merge ? '' : 'none';
  if (merge) { const need = gearNeed(it), cost = it.r === GMAGIC.r - 1 ? GMAGIC.cost : 0; $('gMerge').textContent = `Merge ${need} → ${gearRar(it.r + 1).name}`; $('gMerge').disabled = !can || all < need || shards() < cost;
    if (cost) $('gInfo').insertAdjacentHTML('beforeend', `<br><small>${GMAGIC.currency} needed: ${cost} (you have ${shards()}).</small>`); }
}
function drawSwap(i) {          // the list of stats small stat i can become, with the value each would have
  const h = gH(), it = gSel.slot ? (S.gear.eq[h.id] || {})[gSel.slot] : gearCopy(S.gear.bag[gSel.i], gSel.j || 0);
  const x = GEAR[it.id].fam === 'charm' ? GCHARM_X : 1;
  $('gPick').innerHTML = `<small>Swap ${gearLine(gearStats(it.id, it.r, it.o, it.a, it)[i + 1])} for another stat.<br>${GSWAP.currency} needed: ${GSWAP.cost} (you have ${reforge()}).</small><div>` +
    gearSwapList(it, i).map(k => `<button class="gsw" data-k="${k}" data-i="${i}"${reforge() < GSWAP.cost ? ' disabled' : ''}>${gearLine({ stat: k, v: GMINI[k] * gearMul(it.r, gearAm(it)) * GSCALE[it.r][gearOrigin(it)] * x })}</button>`).join('') + '</div>';
  $('gPick').scrollIntoView({ block: 'nearest' });
}
$('gearOv').querySelector('.box').addEventListener('click', e => {
  const b = e.target.closest('.gsw'); if (!b) return;
  if (b.dataset.j != null) { gSel.j = +b.dataset.j; drawGear(); SFX('click_001'); return; }      // another copy of the stack
  if (!b.dataset.k) { drawSwap(+b.dataset.i); SFX('click_001'); return; }
  const res = gearSwap(gH(), gSel, +b.dataset.i, b.dataset.k);
  if (res.err != null) { gNote = res.err; drawGear(); SFX('back_001'); return; }
  gSel = res.sel; gNote = ''; drawGear(); renderGear(); showStats(); save(); SFX('click_001');
});
function gearDone(msg) {          // an action's result: text = it did not work (stay open and say why), '' = done
  if (msg) { gNote = msg; drawGear(); SFX('back_001'); return; }
  closeGear(); renderGear(); showStats(); save(); SFX('click_001');
}
$('gMain').onclick = () => gearDone(gSel.slot ? gearUnequip(gH(), gSel.slot) : gearEquip(gH(), gSel.i, gSel.j));
$('gMerge').onclick = () => gearDone(gearMerge(gSel.i, gSel.j));
$('gClose').onclick = closeGear;
$('gearOv').onclick = e => { if (e.target === $('gearOv')) closeGear(); };

document.addEventListener('click', e => {
  const f = e.target.closest('#gFilt button'); if (f) { gFil = gFil === f.dataset.f ? '' : f.dataset.f; SFX('click_001'); return gearDraw(gH()); }
  const sl = e.target.closest('#gFit .gs'); if (sl) return openGear({ slot: sl.dataset.slot });
  const c = e.target.closest('#gGrid .gi'); if (c) openGear({ i: +c.dataset.i });
});
$('gRem').onclick = () => {          // everything this hero wears goes back to the bag
  const h = gH(); let note = '', n = 0;
  for (const sl of [...GSIDE.l, ...GSIDE.r]) { if (!(S.gear.eq[h.id] || {})[sl]) continue; const m = gearUnequip(h, sl); if (m) { note = m; break; } n++; }
  SFX(note ? 'back_001' : 'click_001'); renderGear(); showStats(); save(); gMsg(note || (n ? '' : 'Nothing to remove.'));
};
$('gAuto').onclick = () => {          // the best usable item for each slot: higher rarity first, then higher arc
  const h = gH(); let note = '', n = 0;
  for (const sl of [...GSIDE.l, ...GSIDE.r]) {
    const cur = (S.gear.eq[h.id] || {})[sl]; let best = -1, bs = cur ? gScore(cur) : -1;
    S.gear.bag.forEach((s, i) => { if (GEAR[s.id].slot === sl && gearUse(h, s.id) && gScore(s) > bs) { bs = gScore(s); best = i; } });
    if (best < 0) continue;
    const m = gearEquip(h, best, 0); if (m) { note = m; break; } n++;
  }
  SFX(note ? 'back_001' : 'click_001'); renderGear(); showStats(); save(); gMsg(note || (n ? '' : 'Already the best you have.'));
};
$('gBuy').onclick = async () => {
  if (!(await ask('Bigger bag?', '+' + T.EQUIP_STEP + ' equipment slots for ' + equipNext().toLocaleString('en-US') + ' coins.', 'Buy'))) return;
  const msg = gearGrow(); SFX(msg ? 'back_001' : 'click_001'); renderGear(); showStats(); save();
};
requestAnimationFrame(gearSd);
