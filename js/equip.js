// My Equipment drawer on the Equip tab (#inv, #invHandle): layout, tap and drag.
// Classic script, loaded after js/adventure.js: shares its globals (S, T, run, $, Scene, ...). Everything here runs after the core file has loaded.
// ---------- Equip tab: the My Equipment panel is a drawer over the stats. Tap its title bar to flip it, or drag it up (stats hidden) or down (stats shown); it snaps and remembers (S.eqUp) ----------
let invRange = { up: 0, down: 0 };
function layoutInv() {
  const pg = $('p-equip'), inv = $('inv'); if (!pg.offsetHeight) return;
  const up = $('hero').offsetHeight, em = parseFloat(getComputedStyle(inv).fontSize) || 16, st = $('stats');
  invRange = { up, down: Math.max(up, Math.min(st.offsetTop + st.offsetHeight + 8, pg.clientHeight - 9 * em)) };
  inv.style.top = (S.eqUp ? invRange.up : invRange.down) + 'px'; inv.classList.toggle('isUp', !!S.eqUp);
}
(function () {
  const inv = $('inv'), hd = $('invHandle'); let d = null;
  hd.addEventListener('contextmenu', e => e.preventDefault());
  hd.addEventListener('pointerdown', e => {
    d = { y0: e.clientY, top0: inv.offsetTop, on: false };
    try { hd.setPointerCapture(e.pointerId); } catch (x) {}
  });
  hd.addEventListener('pointermove', e => {
    if (!d) return;
    if (!d.on) { if (Math.abs(e.clientY - d.y0) <= 6) return; d.on = true; inv.classList.add('drag'); }      // more than a tiny move = a drag, no hold needed
    e.preventDefault(); inv.style.top = Math.max(invRange.up, Math.min(invRange.down, d.top0 + e.clientY - d.y0)) + 'px';
  });
  const end = e => {
    if (!d) return; const was = d; d = null; inv.classList.remove('drag');
    if (!was.on) { S.eqUp = !S.eqUp; layoutInv(); SFX('click_001'); save(); return; }      // a tap flips the drawer
    const dy = e.clientY - was.y0; S.eqUp = Math.abs(dy) > 25 ? dy < 0 : S.eqUp;      // a clear drag goes that way, a short one stays
    layoutInv(); SFX('click_001'); save();
  };
  hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', () => { d = null; inv.classList.remove('drag'); layoutInv(); });
  document.querySelector('.tab[data-p="equip"]').addEventListener('click', () => requestAnimationFrame(layoutInv));
  window.addEventListener('resize', () => requestAnimationFrame(layoutInv));
})();

// ---------- gear on the Equip tab: the six slots around the hero, the equipment bag in the drawer, the item window (#gearOv). Rules and numbers are in js/gear.js ----------
function renderGear() {
  gearNorm();
  const h = hero(), eq = S.gear.eq[h.id] || {}, bag = S.gear.bag;
  document.querySelectorAll('#hero .slot[data-slot]').forEach(el => {
    const sl = el.dataset.slot, it = eq[sl];
    el.innerHTML = `<img src="${it ? gearIcon(it.id, it.r, gearLook(it)) : 'assets/items/gear/' + (sl === 'weapon' && WGHOST[h.spr] ? WGHOST[h.spr].fam : GSLOT_IC[sl]) + '.svg'}?v=${VER}" alt=""${it ? '' : ' class="gh"'}>`;
    if (it && gearUp(it)) el.insertAdjacentHTML('beforeend', '<i class="up">▲</i>');
    if (it && gearA(it)) el.insertAdjacentHTML('beforeend', '<i class="arc">A' + (gearA(it) + 1) + '</i>');
    el.style.borderColor = it ? gearRar(it.r).color : '';
    el.onclick = () => openGear({ slot: sl });
  });
  const mine = bag.map((s, i) => i).filter(i => gearUse(h, bag[i].id));      // only what this hero can use
  $('grid').innerHTML = mine.map(i => { const s = bag[i];
    return `<div class="gc" data-i="${i}" style="border-color:${gearRar(s.r).color}"><img src="${gearIcon(s.id, s.r, gearLook(s))}?v=${VER}" alt="">${s.n > 1 ? `<b>${s.n}</b>` : ''}${gearUp(s) ? '<i class="up">▲</i>' : ''}${gearA(s) ? `<i class="arc">A${gearA(s) + 1}</i>` : ''}</div>`; }).join('') + '<div></div>'.repeat(Math.max(0, equipSlots() - bag.length));
  $('invHandle').textContent = 'My Equipment ' + bag.length + '/' + equipSlots();
  const nx = equipNext(); $('invBar').style.display = nx ? '' : 'none'; $('invBuy').textContent = '+' + T.EQUIP_STEP + ' slots · ' + nx.toLocaleString('en-US') + ' coins'; $('invBuy').disabled = S.coins < nx;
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
  const h = hero(); let it = null, n = 0, slot;
  if (gSel.slot) { it = (S.gear.eq[h.id] || {})[gSel.slot]; slot = gSel.slot; }
  else { const s = S.gear.bag[gSel.i]; if (!s) return closeGear(); gSel.j = Math.min(gSel.j || 0, s.n - 1); it = gearCopy(s, gSel.j); n = s.n; slot = GEAR[s.id].slot; }
  const worn = !!gSel.slot, can = !run, merge = !worn && it && gearNeed(it) > 0;
  const all = !worn && it ? gearMergeCount(S.gear.bag[gSel.i]) : 0;
  drawGearPic(it); $('gPick').innerHTML = '';
  $('gTitle').textContent = it ? GEAR[it.id].name : GSLOT_NAME[slot];
  $('gTitle').style.color = it ? gearRar(it.r).color : '';
  $('gInfo').innerHTML = it ? `<b style="color:${gearRar(it.r).color}">${gearRar(it.r).name}</b> · ${GSLOT_NAME[slot]}${GEAR[it.id].fam ? ' · ' + GEAR[it.id].fam : ''}${gearUp(it) ? `<br>▲ Upgraded from ${gearRar(it.o).name} (stats ×${GSCALE[it.r][it.o]})` : ''}<br>${gearArcTxt(it)}<br>${gearStats(it.id, it.r, it.o, it.a, it).map((s, i) => gearLine(s) + (i && can ? ` <button class="gsw" data-i="${i - 1}" aria-label="Swap this stat">⇄</button>` : '')).join('<br>')}` + (n ? `<br>You have ×${n}` + (merge && all > n ? ` (×${all} to merge, with other designs)` : '') + (n > 1 ? '<br><small>Your copies (the lit one is used):</small><div class="gcps">' + S.gear.bag[gSel.i].c.map((_, k) => { const ci = gearCopy(S.gear.bag[gSel.i], k); return `<button class="gsw gcp${k === gSel.j ? ' on' : ''}" data-j="${k}">${gearStats(ci.id, ci.r, ci.o, ci.a, ci).slice(1).map(gearLine).join(' · ')}</button>`; }).join('') + '</div>' : '') : '') + (run ? '<br><small>' + GEAR_LOCK + '</small>' : '') : 'Nothing equipped. Tap an item in My Equipment to equip it.';
  $('gErr').textContent = gNote;
  $('gMain').style.display = it ? '' : 'none'; $('gMain').textContent = worn ? 'Unequip' : 'Equip'; $('gMain').disabled = !can || (!worn && !gearUse(h, it.id));
  $('gMerge').style.display = merge ? '' : 'none';
  if (merge) { const need = gearNeed(it), cost = it.r === GMAGIC.r - 1 ? GMAGIC.cost : 0; $('gMerge').textContent = `Merge ${need} → ${gearRar(it.r + 1).name}`; $('gMerge').disabled = !can || all < need || shards() < cost;
    if (cost) $('gInfo').insertAdjacentHTML('beforeend', `<br><small>${GMAGIC.currency} needed: ${cost} (you have ${shards()}).</small>`); }
}
function drawSwap(i) {          // the list of stats small stat i can become, with the value each would have
  const h = hero(), it = gSel.slot ? (S.gear.eq[h.id] || {})[gSel.slot] : gearCopy(S.gear.bag[gSel.i], gSel.j || 0);
  const x = GEAR[it.id].fam === 'charm' ? GCHARM_X : 1;
  $('gPick').innerHTML = `<small>Swap ${gearLine(gearStats(it.id, it.r, it.o, it.a, it)[i + 1])} for another stat.<br>${GSWAP.currency} needed: ${GSWAP.cost} (you have ${reforge()}).</small><div>` +
    gearSwapList(it, i).map(k => `<button class="gsw" data-k="${k}" data-i="${i}"${reforge() < GSWAP.cost ? ' disabled' : ''}>${gearLine({ stat: k, v: GMINI[k] * gearMul(it.r, gearAm(it)) * GSCALE[it.r][gearOrigin(it)] * x })}</button>`).join('') + '</div>';
  $('gPick').scrollIntoView({ block: 'nearest' });
}
$('gearOv').querySelector('.box').addEventListener('click', e => {
  const b = e.target.closest('.gsw'); if (!b) return;
  if (b.dataset.j != null) { gSel.j = +b.dataset.j; drawGear(); SFX('click_001'); return; }      // another copy of the stack
  if (!b.dataset.k) { drawSwap(+b.dataset.i); SFX('click_001'); return; }
  const res = gearSwap(hero(), gSel, +b.dataset.i, b.dataset.k);
  if (res.err != null) { gNote = res.err; drawGear(); SFX('back_001'); return; }
  gSel = res.sel; gNote = ''; drawGear(); renderGear(); showStats(); save(); SFX('click_001');
});
function gearDone(msg) {          // an action's result: text = it did not work (stay open and say why), '' = done
  if (msg) { gNote = msg; drawGear(); SFX('back_001'); return; }
  closeGear(); renderGear(); showStats(); save(); SFX('click_001');
}
$('gMain').onclick = () => gearDone(gSel.slot ? gearUnequip(hero(), gSel.slot) : gearEquip(hero(), gSel.i, gSel.j));
$('gMerge').onclick = () => gearDone(gearMerge(gSel.i, gSel.j));
$('gClose').onclick = closeGear;
$('gearOv').onclick = e => { if (e.target === $('gearOv')) closeGear(); };
$('grid').onclick = e => { const c = e.target.closest('.gc'); if (c) openGear({ i: +c.dataset.i }); };
$('invBuy').onclick = async () => {
  if (!(await ask('Bigger bag?', '+' + T.EQUIP_STEP + ' equipment slots for ' + equipNext().toLocaleString('en-US') + ' coins.', 'Buy'))) return;
  const msg = gearGrow(); SFX(msg ? 'back_001' : 'click_001'); renderGear(); showStats(); save();
};
document.querySelector('.tab[data-p="equip"]').addEventListener('click', renderGear);
renderGear();
