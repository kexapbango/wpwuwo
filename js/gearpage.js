// Gear tab of the hero screen (page p-hero, tab Gear): the small hero, Combat Power, Remove All / Auto Equip, a row of six slots, his stat rows, and the equipment bag with a slot filter. Tapping a slot or a bag item opens the item window (#gearOv).
// Classic script, loaded after js/herosel.js. It works on the VIEWED hero (viewedHero()), so no swap is needed. Rules and numbers are in js/gear.js; the bag size is bought here.
const gH = () => (window.viewedHero ? viewedHero() : hero());
const GSIDE = { l: ['weapon', 'off', 'acc'], r: ['head', 'armor', 'boots'] };
const gScore = it => it.r * 100 + gearA(it);          // what Auto Equip ranks by: rarity first, then arc tier
const gMsg = t => { const m = $('gMsg'); if (m) m.textContent = t || ''; };
const GROW = ['weapon', 'armor', 'head', 'acc', 'boots', 'off'];   // slot order of the row and the filter
let gDetOn = false;              // See Details: the bag and the hero's Gear tab show each item as a card (name and stat rows), same switch in both
const GSI = { atkf: 'atk', hpf: 'maxhp', pdef: 'def', dr: 'def', block: 'def', resil: 'def', ppen: 'pen', mpen: 'pen', combo: 'spd', acc: 'crit', steal: 'maxhp', vamp: 'mp', rgn: 'maxhp', ahl: 'maxhp' };      // gear stats that borrow another stat's icon
const gVal = s => GSTAT[s.stat].k === 'flat' ? String(Math.round(s.v * 10) / 10) : gearPct(s.v) + '%';
function gCell(s, i, sel, tint) {          // one bag square (or, with See Details, a card: picture, name, one row per stat)
  const rc = gearRar(s.r).color, slot = GEAR[s.id].slot, n = s.n > 1 ? `<b>\u00d7${s.n}</b>` : '';
  const st = `border-color:${rc}` + (tint ? `;background:linear-gradient(155deg,${rc}55,#2c3342 72%)` : '');
  if (!gDetOn) return `<div class="gi${sel ? ' sel' : ''}" data-i="${i}" style="${st}">${gTile(s, slot)}${n}</div>`;
  const rows = gearStats(s.id, s.r, s.o, s.a, s).map(x => `<p title="${GSTAT[x.stat].n}">${window.statIcon ? statIcon(GSI[x.stat] || x.stat) : ''}<b>${gVal(x)}</b></p>`).join('');
  return `<div class="gi gd${sel ? ' sel' : ''}" data-i="${i}" style="${st}"><div class="gp">${gTile(s, slot)}${n}</div><span class="nm">${GEAR[s.id].name}</span><div class="gr">${rows}</div></div>`;
}
const gDetSync = () => { document.querySelectorAll('#bDetC,#gDetC').forEach(c => { c.checked = gDetOn; }); document.querySelectorAll('#gGrid,#bGrid').forEach(g => g.classList.toggle('gdet', gDetOn)); };
let gTap = null;                // a bag item picked by one tap: { i, h }. Its slot shows Equip and the stats preview what it would change (BD2); a second tap opens the item window
let gFil = '';                    // bag filter: one slot, '' = all
const gSlotSrc = sl => `assets/items/gear/${GSLOT_IC[sl]}.svg?v=${VER}`;
const gTile = (it, slot) => `<img class="pic" src="${gearIcon(it.id, it.r, gearLook(it))}?v=${VER}" alt=""><img class="sl" src="${gSlotSrc(slot)}" alt=""><em style="color:${gearRar(it.r).color}">${gearRar(it.r).name[0]}</em>${gearUp(it) ? '<i class="up">▲</i>' : ''}${gearA(it) ? `<i class="arc">A${gearA(it) + 1}</i>` : ''}`;
function gearStatRows(h) {        // the hero's sheet, with what gear adds in gold
  $('gStats').innerHTML = statSheet(heroBase(h), h);
  const worn = S.gear.eq[h.id], bare = document.createElement('div');
  delete S.gear.eq[h.id]; bare.innerHTML = statSheet(heroBase(h), h); if (worn) S.gear.eq[h.id] = worn;
  if (gTap && S.gear.bag[gTap.i]) gearPreview(h); else statGains($('gStats'), bare);
  $('gStats').querySelectorAll('span[data-k]').forEach(sp => sp.insertAdjacentHTML('afterbegin', window.statIcon ? statIcon(sp.dataset.k) : ''));
}
function gearPreview(h) {         // what wearing the picked item would change: the new value and a green arrow; rows it does not touch fade
  const it = gearCopy(S.gear.bag[gTap.i], 0), sl = GEAR[it.id].slot, worn = S.gear.eq[h.id], sim = document.createElement('div');
  S.gear.eq[h.id] = Object.assign({}, worn, { [sl]: it }); sim.innerHTML = statSheet(heroBase(h), h);
  if (worn) S.gear.eq[h.id] = worn; else delete S.gear.eq[h.id];
  const num = x => parseFloat(String(x || 0).replace(/,/g, ''));
  $('gStats').querySelectorAll('span[data-k]').forEach(sp => {
    const n = sim.querySelector(`span[data-k="${sp.dataset.k}"]`); if (!n) return;
    const same = n.dataset.v === sp.dataset.v && n.dataset.pp === sp.dataset.pp && n.dataset.pm === sp.dataset.pm;
    if (same) return sp.classList.add('z');
    const d = Math.round((sp.dataset.pp != null ? num(n.dataset.pp) + num(n.dataset.pm) - num(sp.dataset.pp) - num(sp.dataset.pm) : num(n.dataset.v) - num(sp.dataset.v)) * 10) / 10, pc = String(n.dataset.v).includes('%') ? '%' : '';
    sp.querySelector('b').innerHTML = n.querySelector('b').innerHTML + (d ? ` <em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}${pc}</em>` : '');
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
  if (gTap && (gTap.h !== h.id || !bag[gTap.i])) gTap = null;
  const tapSl = gTap ? GEAR[bag[gTap.i].id].slot : '';
  $('gFit').innerHTML = GROW.map(sl => { const it = eq[sl];
    if (sl === tapSl) return `<button class="gs eqn" data-slot="${sl}" data-eq="1" aria-label="Equip">Equip</button>`;
    return `<button class="gs" data-slot="${sl}" aria-label="${GSLOT_NAME[sl]}" style="border-color:${it ? gearRar(it.r).color : ''}">${it ? gTile(it, sl) : `<img class="gh" src="${gSlotSrc(sl)}" alt="">`}</button>`; }).join('');
  $('gFilt').innerHTML = GROW.map(sl => `<button data-f="${sl}" class="${gFil === sl ? 'on' : ''}" aria-label="${GSLOT_NAME[sl]}"><img src="${gSlotSrc(sl)}" alt=""></button>`).join('');
  gearStatRows(h); presetDraw(h);
  const mine = bag.map((s, i) => i).filter(i => gearUse(h, bag[i].id) && (!gFil || GEAR[bag[i].id].slot === gFil));      // only what this hero can use
  $('gGrid').innerHTML = mine.length ? mine.map(i => gCell(bag[i], i, gTap && gTap.i === i, false)).join('')
    : '<p class="dim">Nothing in the bag for this hero.</p>'; gDetSync();
  $('gBagN').textContent = 'Equipment ' + bag.length + '/' + equipSlots();
  const nx = equipNext(); $('gBuy').style.display = nx ? '' : 'none'; $('gBuy').textContent = '+' + T.EQUIP_STEP + ' slots · ' + nx.toLocaleString('en-US'); $('gBuy').disabled = S.coins < nx;
}
function renderGear() {          // redraw wherever gear shows: the Gear tab, when it is the one on screen
  gearNorm(); if ($('p-bag').classList.contains('on')) bagDraw(); if (window.heroRender && $('p-hero').classList.contains('on')) heroRender();
}
let gSel = null, gNote = '';       // gSel = { slot } (a worn item) or { i } (a bag stack)
function openGear(sel) { gSel = sel.slot ? sel : { i: sel.i, j: 0 }; gNote = ''; drawGear(); $('gearOv').classList.add('on'); SFX('open_001'); }
function closeGear() { $('gearOv').classList.remove('on'); gSel = null; if (gTap) { gTap = null; renderGear(); } }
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

function gearTapEquip() {          // the Equip tile on the slot: wear the picked item
  const h = gH(), m = gearEquip(h, gTap.i, 0); gTap = null; SFX(m ? 'back_001' : 'click_001');
  renderGear(); showStats(); save(); gMsg(m);
}
document.addEventListener('click', e => {
  const f = e.target.closest('#gFilt button'); if (f) { gFil = gFil === f.dataset.f ? '' : f.dataset.f; gTap = null; SFX('click_001'); return gearDraw(gH()); }
  const sl = e.target.closest('#gFit .gs'); if (sl) { if (sl.dataset.eq) return gearTapEquip(); gTap = null; gearDraw(gH()); return openGear({ slot: sl.dataset.slot }); }
  const c = e.target.closest('#gGrid .gi'); if (c) { const i = +c.dataset.i; if (gTap && gTap.i === i) return openGear({ i }); gTap = { i, h: gH().id }; SFX('click_001'); gMsg(''); gearDraw(gH()); }
});
$('gDetC').onchange = () => { gDetOn = $('gDetC').checked; gDetSync(); gearDraw(gH()); };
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

// ---------- Gear Presets [DRAFT]: five slots per hero; a slot remembers what the hero wore when you saved it ----------
// S.gear.pre = { heroId: [ { weapon: item, ... } | null x 5 ] } (the items are copies, like S.gear.eq). Equip finds the same copies in the bag (the same item, rarity, origin, design, arc and small stats).
const PRE_N = 5, FLAG = '<svg viewBox="0 0 24 24"><path d="M6 21V4M6 5h12l-3 4 3 4H6"/></svg>';
const gSig = it => it ? JSON.stringify([it.id, it.r, it.o == null ? null : it.o, it.d || 1, it.a || 0, it.m || '', it.s || null]) : '';
const gPres = h => { const p = S.gear.pre = S.gear.pre || {}; return p[h.id] = p[h.id] || []; };
const gWorn = h => GROW.map(sl => gSig((S.gear.eq[h.id] || {})[sl])).join();
function presetDraw(h) {
  const p = gPres(h), cur = gWorn(h);
  $('gPre').innerHTML = '<span>Gear Presets</span>' + Array.from({ length: PRE_N }, (_, i) => { const e = p[i], same = e && GROW.map(sl => gSig(e[sl])).join() === cur;
    return `<button data-n="${i}" class="${e ? 'set' : ''}${same ? ' on' : ''}" aria-label="Preset ${i + 1}">${FLAG}<small>${i + 1}</small></button>`; }).join('');
}
let gPn = 0;
function presetOpen(n) {
  const h = gH(), e = gPres(h)[n]; gPn = n;
  let o = $('gPreOv'); if (!o) { o = document.createElement('div'); o.className = 'ov'; o.id = 'gPreOv'; $('msgOv').parentNode.appendChild(o); }
  const rows = GROW.map(sl => { const it = e && e[sl]; return `<div class="gpr"><img src="${gSlotSrc(sl)}" alt=""><span${it ? ` style="color:${gearRar(it.r).color}"` : ''}>${it ? GEAR[it.id].name : '-'}</span></div>`; }).join('');
  o.innerHTML = `<div class="box win dlg"><div class="wh"><h3>Gear Preset ${n + 1}</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">${e ? rows : '<p>Nothing saved here yet.</p>'}<p id="gpNote"></p></div><div class="wf"><button class="cbtn" id="gpSave">Save current gear here</button>${e ? '<button class="cbtn" id="gpEq">Equip</button><button class="cbtn" id="gpClr">Clear</button>' : ''}</div></div>`;
  const shut = () => { o.classList.remove('on'); SFX('close_001'); };
  o.querySelector('.wx').onclick = shut; o.onclick = ev => { if (ev.target === o) shut(); };
  $('gpSave').onclick = () => { const w = {}, eq = S.gear.eq[h.id] || {}; for (const sl of GROW) if (eq[sl]) w[sl] = JSON.parse(JSON.stringify(eq[sl])); gPres(h)[n] = w; save(); presetDraw(h); SFX('click_001'); presetOpen(n); };
  if (e) {
    $('gpClr').onclick = () => { gPres(h)[n] = null; save(); presetDraw(h); SFX('click_001'); shut(); };
    $('gpEq').onclick = () => { const m = presetEquip(h, e); if (m) { $('gpNote').textContent = m; SFX('back_001'); return; } shut(); renderGear(); showStats(); save(); gMsg('Preset ' + (n + 1) + ' equipped.'); SFX('click_001'); };
  }
  o.classList.add('on'); SFX('open_001');
}
function presetEquip(h, e) {          // put the preset's copies on the hero; what the bag lacks stays as it is and is named
  if (run) return GEAR_LOCK;
  const eq = S.gear.eq[h.id] = S.gear.eq[h.id] || {}, miss = []; let note = '';
  for (const sl of GROW) {
    const want = e[sl];
    if (!want) { if (eq[sl]) { const m = gearUnequip(h, sl); if (m) { note = m; break; } } continue; }
    if (gSig(eq[sl]) === gSig(want)) continue;
    let hit = null; S.gear.bag.forEach((s, i) => { if (hit || s.id !== want.id) return; for (let j = 0; j < s.n; j++) if (gSig(gearCopy(s, j)) === gSig(want)) { hit = [i, j]; break; } });
    if (!hit) { miss.push(GEAR[want.id].name); continue; }
    const m = gearEquip(h, hit[0], hit[1]); if (m) { note = m; break; }
  }
  renderGear(); presetDraw(h);
  return note || (miss.length ? 'Not in the bag: ' + miss.join(', ') + '.' : '');
}
document.addEventListener('click', e => { const b = e.target.closest('#gPre button'); if (b) presetOpen(+b.dataset.n); });
