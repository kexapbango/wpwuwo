// Gear tab of the hero screen (page p-hero, tab Gear): the small hero, Combat Power, Remove All / Auto Equip, a row of six slots, his stat rows, and the equipment bag with a slot filter. Tapping a slot or a bag item opens the item window (#gearOv).
// Classic script, loaded after js/menus/herosel.js. It works on the VIEWED hero (viewedHero()), so no swap is needed. Rules and numbers are in js/heroes/gear.js; the bag size is bought here.
const gH = () => (window.viewedHero ? viewedHero() : hero());
const GSIDE = { l: ['weapon', 'off', 'acc'], r: ['head', 'armor', 'boots'] };
const gScore = it => it.r * 100 + gearU(it) * 10 + gearA(it);          // what Auto Equip ranks by: rarity, then upgrade level, then arc
const gMsg = t => { const m = $('gMsg'); if (m) m.textContent = t || ''; };
const GROW = ['weapon', 'armor', 'head', 'acc', 'boots', 'off'];   // slot order of the row and the filter
let gInfOn = false;              // See information: a tap on an item opens its window instead of picking it
let gDetOn = false;              // See Details: the bag and the hero's Gear tab show each item as a card (name and stat rows), same switch in both
const GSI = { atkf: 'atk', hpf: 'maxhp', pdef: 'def', dr: 'def', block: 'def', resil: 'def', ppen: 'pen', mpen: 'pen', combo: 'spd', acc: 'crit', steal: 'maxhp', vamp: 'mp', rgn: 'maxhp', ahl: 'maxhp' };      // gear stats that borrow another stat's icon
function gCell(s, i, sel, tint) {          // one bag square (or, with See Details, a card: picture, name, one row per stat)
  const rc = gearRar(s.r).color, slot = GEAR[s.id].slot, n = s.n > 1 ? `<b>\u00d7${s.n}</b>` : '';
  const st = `border-color:${rc}` + (tint ? `;background:linear-gradient(155deg,${rc}55,#2c3342 72%)` : '');
  if (!gDetOn) return `<div class="gi${sel ? ' sel' : ''}" data-i="${i}" style="${st}">${gTile(s, slot)}${n}</div>`;
  const rows = gearStats(gearCopy(s)).map(x => `<p title="${GSTAT[x.stat].n}">${window.statIcon ? statIcon(GSI[x.stat] || x.stat) : ''}<b>${gearNum(x)}</b></p>`).join('');
  return `<div class="gi gd${sel ? ' sel' : ''}" data-i="${i}" style="${st}"><div class="gp">${gTile(s, slot)}${n}</div><span class="nm">${gearName(s)}</span><div class="gr">${rows}</div></div>`;
}
const gDetSync = () => { document.querySelectorAll('#bDetC,#gDetC').forEach(c => { c.checked = gDetOn; }); document.querySelectorAll('#gGrid,#bGrid').forEach(g => g.classList.toggle('gdet', gDetOn)); };
let gTap = null;                // a bag item picked by one tap: { i, h }. Its slot shows Equip and the stats preview what it would change (BD2); See Information opens the item window. A worn item is picked the same way ({ sl, h }) and shows Unequip
let gFil = '';                    // bag filter: one slot, '' = all
const gearName = it => GEAR[it.id].name + (it.u ? ' +' + it.u : '');
const gSlotSrc = sl => `assets/items/gear/${GSLOT_IC[sl]}.svg?v=${VER}`;
const GLOCK = '<svg class="glk" viewBox="0 0 24 24" aria-label="Locked"><path d="M6 11h12v10H6z"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none"/></svg>';
const gIcons = it => window.statIcon ? gearStats(it.c ? gearCopy(it) : it).map(x => statIcon(GSI[x.stat] || x.stat)).join('') : '';
const gTile = (it, slot) => `${it.l ? GLOCK : ''}<span class="sis">${gIcons(it)}</span><img class="pic" style="filter:${gearTint(it.id)}" src="${gearIcon(it.id, it.r, gearLook(it))}?v=${VER}" alt=""><img class="sl" src="${gSlotSrc(slot)}" alt=""><em style="color:${gearRar(it.r).color}">${gearRar(it.r).name[0]}</em>${it.u ? `<i class="up">+${it.u}</i>` : ''}${gearA(it) ? `<i class="arc">A${gearA(it) + 1}</i>` : ''}`;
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
  if (gTap && (gTap.h !== h.id || !(gTap.sl ? eq[gTap.sl] : bag[gTap.i]))) gTap = null;
  const tapSl = gTap && !gTap.sl ? GEAR[bag[gTap.i].id].slot : '';
  $('gInfC').checked = gInfOn;
  $('gFit').innerHTML = GROW.map(sl => { const it = eq[sl];
    if (sl === tapSl) return `<button class="gs eqn" data-slot="${sl}" data-eq="1" aria-label="Equip">Equip</button>`;
    if (gTap && gTap.sl === sl) return `<button class="gs eqn" data-slot="${sl}" data-un="1" aria-label="Unequip">Unequip</button>`;
    return `<button class="gs" data-slot="${sl}" aria-label="${GSLOT_NAME[sl]}" style="border-color:${it ? gearRar(it.r).color : ''}">${it ? gTile(it, sl) : `<img class="gh" src="${gSlotSrc(sl)}" alt="">`}</button>`; }).join('');
  $('gFilt').innerHTML = GROW.map(sl => `<button data-f="${sl}" class="${gFil === sl ? 'on' : ''}" aria-label="${GSLOT_NAME[sl]}"><img src="${gSlotSrc(sl)}" alt=""></button>`).join('');
  gearStatRows(h); presetDraw(h);
  const mine = gSorted(h, bag.map((s, i) => i).filter(i => gearUse(h, bag[i].id) && (!gFil || GEAR[bag[i].id].slot === gFil) && gPass(bag[i])));
  const oth = gOthers(h); $('gFiltB').classList.toggle('set', gFiltOn());      // only what this hero can use
  $('gGrid').innerHTML = mine.length ? mine.map(i => gCell(bag[i], i, gTap && gTap.i === i, false)).join('')
    : oth ? '' : '<p class="dim">Nothing in the bag for this hero.</p>'; $('gGrid').insertAdjacentHTML('beforeend', oth); gDetSync();
  $('gBagN').textContent = 'Equipment ' + bag.length + '/' + equipSlots();
  const nx = equipNext(); $('gBuy').style.display = nx ? '' : 'none'; $('gBuy').textContent = '+' + T.EQUIP_STEP + ' · ' + nx.toLocaleString('en-US'); $('gBuy').disabled = S.coins < nx;
}
function renderGear() {          // redraw wherever gear shows: the Gear tab, when it is the one on screen
  gearNorm(); if ($('p-bag').classList.contains('on')) bagDraw(); if (window.heroRender && $('p-hero').classList.contains('on')) heroRender();
}
let gSel = null, gNote = '', gHelp = false;       // gSel = { slot } (a worn item) or { i } (a bag stack)
function openGear(sel) { gSel = sel.slot ? sel : { i: sel.i, j: 0 }; gNote = ''; gHelp = false; drawGear(); $('gearOv').classList.add('on'); SFX('open_001'); }
function closeGear() { $('gearOv').classList.remove('on'); gSel = null; if (gTap) { gTap = null; renderGear(); } }
function drawGearPic(it, c = $('gPic'), again = () => { if (gSel) drawGear(); }) {          // a weapon or shield shows its own design and look in the item window
  const fam = it && gearHasD(it.id) && GEAR[it.id].fam;
  c.style.display = fam ? '' : 'none'; if (!fam) return;
  const cell = weaponCell(fam, gearD(it), gearLook(it)), paint = () => { c.width = cell.sw; c.height = cell.sh; c.getContext('2d').drawImage(cell.img, cell.sx, cell.sy, cell.sw, cell.sh, 0, 0, cell.sw, cell.sh); };
  c.width = cell.sw; c.height = cell.sh;          // cleared while the sheet loads
  if (cell.img.complete) paint(); else cell.img.addEventListener('load', again, { once: true });
}
function drawGear() {
  const h = gH(); let it = null;
  if (gSel.slot) it = (S.gear.eq[h.id] || {})[gSel.slot];
  else { const s = S.gear.bag[gSel.i]; if (s) { gSel.j = Math.min(gSel.j || 0, s.n - 1); it = gearCopy(s, gSel.j); } }
  if (!it) return closeGear();
  const worn = !!gSel.slot, can = !run, cost = gearCost(it), slot = GEAR[it.id].slot, rar = gearRar(it.r);
  drawGearPic(it); $('gPic').style.filter = $('gImg').style.filter = gearTint(it.id); $('gImg').style.display = $('gPic').style.display === 'none' ? '' : 'none'; $('gImg').src = gearIcon(it.id, it.r, gearLook(it)) + '?v=' + VER;
  $('gPick').innerHTML = ''; $('gSlotIc').src = gSlotSrc(slot); $('gArt').classList.toggle('leg', it.r === 3);
  $('gTitle').innerHTML = `${GEAR[it.id].name} <em style="color:${rar.color}">${rar.name}</em>`;
  $('gSub').textContent = [GSLOT_NAME[slot], GEAR[it.id].fam, gearArcTxt(it)].filter(x => x).join(' · ');
  $('gSub').insertAdjacentHTML('beforeend', ` <button class="gsw glock${it.l ? ' on' : ''}" data-lock="1" aria-pressed="${!!it.l}">${GLOCK} ${it.l ? 'Locked' : 'Lock'}</button>`);
  const all = gearStats(it), main = all[0], base = gearMain(it.id, it, 0), gain = main.v - base.v;
  const mainTxt = `${GSTAT[main.stat].n}${GSTAT[main.stat].k.startsWith('blk') ? ' blocked' : ''} ${gearNum(base)}` + (it.u ? ` <em>+${gearNum({ stat: main.stat, v: gain })}</em>` : '');
  const sec = all.find(s => s.m2), secTxt = sec ? `<p class="gmain">${GSTAT[sec.stat].n} ${gearNum(sec)}${can ? ' <button class="gsw" data-i="-1" aria-label="Swap the second main stat">⇄</button>' : ''}</p>` : '';
  $('gInfo').innerHTML = `<h4>Basic Attributes${it.u ? ` <b>+${it.u}</b>` : ''}</h4><p class="gmain">${mainTxt}</p>${secTxt}<h4>Option <button class="gsw ghelp" data-help="1" aria-label="Help">?</button></h4>` +
    (gHelp ? '<small>Options are the item’s small stats. Rarity sets how many are open. ⇄ swaps a stat for another of this item’s pool.</small>' : '') +
    all.slice(sec ? 2 : 1).map((s, i) => `<p>${gearLine(s)}${can ? ` <button class="gsw" data-i="${i}" aria-label="Swap this stat">⇄</button>` : ''}</p>`).join('');
  $('gErr').textContent = gNote || (can ? '' : GEAR_LOCK);
  $('gDis').style.display = worn ? 'none' : ''; $('gDis').disabled = !can || !!it.l; $('gDisT').textContent = worn ? '' : it.l ? 'Locked: cannot be dismantled.' : 'Dismantle gives ' + gearGain(it.r);
  $('gUp').style.display = cost ? '' : 'none'; $('gCost').textContent = '';
  if (cost) { $('gUp').disabled = !can || stones(cost.k) < cost.n || shards() < cost.sh; $('gUp').textContent = `Upgrade to +${cost.n}`;
    $('gCost').textContent = `Next: ${gearNum(gearMain(it.id, it, cost.n))}. Costs ${cost.n} ${cost.n > 1 ? GSTONE[cost.k] : GSTONE[cost.k].slice(0, -1)} (you have ${stones(cost.k)})${cost.sh ? `, ${cost.sh} Aether Shard (you have ${shards()})` : ''}`; }
}
const gearGain = r => Object.entries(GDIS[r]).map(([k, n]) => n + ' ' + (GSTONE[k] || (n > 1 ? 'Reforge fragments' : 'Reforge fragment'))).join(', ');
function drawSwap(i) {          // the list of stats small stat i can become, with the value each would have
  const h = gH(), it = gSel.slot ? (S.gear.eq[h.id] || {})[gSel.slot] : gearCopy(S.gear.bag[gSel.i], gSel.j || 0);
  const cost = i < 0 ? GSWAP.main : GSWAP.cost, st = gearStats(it), now = i < 0 ? st.find(s => s.m2) : st.filter((s, n) => n && !s.m2)[i];
  $('gPick').innerHTML = `<small>Swap ${gearLine(now)} for another stat.<br>${GSWAP.currency} needed: ${cost} (you have ${reforge()}).</small> <button class="gsw" data-x="1">Cancel</button><div>` +
    gearSwapList(it, i).map(k => `<button class="gsw" data-k="${k}" data-i="${i}"${reforge() < cost ? ' disabled' : ''}>${gearLine({ stat: k, v: i < 0 ? gearMainV(it.id, it, k, gearU(it)).v : gearSmall(it.id, k, it.r) })}</button>`).join('') + '</div>';
}
$('gearOv').querySelector('.box').addEventListener('click', e => {
  const b = e.target.closest('.gsw'); if (!b) return;
  if (b.dataset.lock) { const o = gSel.slot ? S.gear.eq[gH().id][gSel.slot] : S.gear.bag[gSel.i]; if (o.l) delete o.l; else o.l = 1; gNote = ''; drawGear(); renderGear(); save(); SFX('click_001'); return; }
  if (b.dataset.x) { drawGear(); return; }
  if (b.dataset.help) { gHelp = !gHelp; drawGear(); SFX('click_001'); return; }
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
$('gUp').onclick = () => {
  const res = gearUpgrade(gH(), gSel);
  if (res.err != null) { gNote = res.err; drawGear(); SFX('back_001'); return; }
  gTap = null; gSel = res.sel; gNote = ''; drawGear(); renderGear(); showStats(); save(); SFX('click_001');
};
$('gDis').onclick = async () => {          // asks first for an Epic or better, or an upgraded item
  const it = gearCopy(S.gear.bag[gSel.i], gSel.j || 0);
  if ((it.r >= 2 || it.u) && !(await ask('Dismantle?', gearName(it) + ' (' + gearRar(it.r).name + ') is gone for good. You get ' + gearGain(it.r) + '.' + (it.u ? ' Stones spent on upgrades are not returned.' : ''), 'Dismantle'))) return;
  gTap = null; gearDone(gearDismantle(gSel.i, gSel.j));
};
$('gClose').onclick = closeGear;
$('gearOv').onclick = e => { if (e.target === $('gearOv')) closeGear(); };

function gearTapEquip() {          // the Equip tile on the slot: wear the picked item
  const h = gH(), m = gearEquip(h, gTap.i, 0); gTap = null; SFX(m ? 'back_001' : 'click_001');
  renderGear(); showStats(); save(); gMsg(m);
}
function gearTapUnequip() {          // the Unequip tile on the slot
  const m = gearUnequip(gH(), gTap.sl); gTap = null; SFX(m ? 'back_001' : 'click_001');
  renderGear(); showStats(); save(); gMsg(m);
}
document.addEventListener('click', e => {
  const f = e.target.closest('#gFilt button'); if (f) { gFil = gFil === f.dataset.f ? '' : f.dataset.f; gTap = null; SFX('click_001'); return gearDraw(gH()); }
  const sl = e.target.closest('#gFit .gs');
  if (sl) {
    if (sl.dataset.eq) return gearTapEquip();
    if (sl.dataset.un) return gearTapUnequip();
    const k = sl.dataset.slot, worn = (S.gear.eq[gH().id] || {})[k];
    if (worn && gInfOn) return openGear({ slot: k });
    gTap = worn ? { sl: k, h: gH().id } : null; SFX('click_001'); gMsg(worn ? '' : 'Nothing equipped.'); return gearDraw(gH());
  }
  const c = e.target.closest('#gGrid .gi[data-i]'); if (c) { if (gInfOn) return openGear({ i: +c.dataset.i }); gTap = { i: +c.dataset.i, h: gH().id }; SFX('click_001'); gMsg(''); gearDraw(gH()); }
});
document.addEventListener('change', e => { if (e.target.id === 'gInfC') { gInfOn = e.target.checked; gTap = null; SFX('click_001'); gearDraw(gH()); } });
document.addEventListener('click', e => {
  const b = e.target.closest('#gRec, #gCraft, #gPreB'); if (!b) return;
  SFX('click_001'); if (b.id === 'gPreB') return presetList();
  if (b.id === 'gCraft') return openCraft();
  gMsg('Recommended Gear comes later.');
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
const gSig = it => it ? JSON.stringify([it.id, it.r, it.o == null ? null : it.o, it.d || 1, it.a || 0, it.m || '', it.s || null, gearP(it)]) : '';
const gPres = h => { const p = S.gear.pre = S.gear.pre || {}; return p[h.id] = p[h.id] || []; };
const gWorn = h => GROW.map(sl => gSig((S.gear.eq[h.id] || {})[sl])).join();
function presetDraw(h) {
  const p = gPres(h), cur = gWorn(h);
  $('gPre').innerHTML = '<span>Gear Presets</span>' + Array.from({ length: PRE_N }, (_, i) => { const e = p[i], same = e && GROW.map(sl => gSig(e[sl])).join() === cur;
    return `<button data-n="${i}" class="${e ? 'set' : ''}${same ? ' on' : ''}" aria-label="Preset ${i + 1}">${FLAG}<small>${i + 1}</small></button>`; }).join('');
}
let gPn = 0;
function presetBox() {
  let o = $('gPreOv'); if (!o) { o = document.createElement('div'); o.className = 'ov'; o.id = 'gPreOv'; $('msgOv').parentNode.appendChild(o); }
  o.onclick = ev => { if (ev.target === o || ev.target.closest('.wx')) { o.classList.remove('on'); SFX('close_001'); } };
  return o;
}
function presetList(note = '') {          // the Preset button: all five with Use and Save
  const h = gH(), o = presetBox();
  o.innerHTML = `<div class="box win wide"><div class="wh"><h3>Gear Presets</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb"><p>${note}</p>` + Array.from({ length: PRE_N }, (_, n) => { const e = gPres(h)[n];
    return `<div class="gpl"><b>Preset ${n + 1}</b><div>${GROW.map(sl => { const it = e && e[sl]; return `<span class="gs">${it ? gTile(it, sl) : `<img class="gh" src="${gSlotSrc(sl)}" alt="">`}</span>`; }).join('')}<button class="cbtn" data-use="${n}"${e ? '' : ' disabled'}>Use</button><button class="cbtn" data-sv="${n}">Save</button></div></div>`; }).join('') + '</div></div>';
  o.querySelector('.wb').onclick = ev => {
    const u = ev.target.closest('[data-use]'), s = ev.target.closest('[data-sv]');
    if (s) { presetSave(h, +s.dataset.sv); SFX('click_001'); presetList('Saved.'); }
    else if (u) { const m = presetEquip(h, gPres(h)[+u.dataset.use]); renderGear(); showStats(); save(); SFX(m ? 'back_001' : 'click_001'); presetList(m || 'Preset equipped.'); }
  };
  if (!o.classList.contains('on')) { o.classList.add('on'); SFX('open_001'); }
}
function presetSave(h, n) { const w = {}, eq = S.gear.eq[h.id] || {}; for (const sl of GROW) if (eq[sl]) w[sl] = JSON.parse(JSON.stringify(eq[sl])); gPres(h)[n] = w; save(); presetDraw(h); }
function presetOpen(n) {
  const h = gH(), e = gPres(h)[n]; gPn = n;
  const o = presetBox();
  const rows = GROW.map(sl => { const it = e && e[sl]; return `<div class="gpr"><img src="${gSlotSrc(sl)}" alt=""><span${it ? ` style="color:${gearRar(it.r).color}"` : ''}>${it ? GEAR[it.id].name : '-'}</span></div>`; }).join('');
  o.innerHTML = `<div class="box win dlg"><div class="wh"><h3>Gear Preset ${n + 1}</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">${e ? rows : '<p>Nothing saved here yet.</p>'}<p id="gpNote"></p></div><div class="wf"><button class="cbtn" id="gpSave">Save current gear here</button>${e ? '<button class="cbtn" id="gpEq">Equip</button><button class="cbtn" id="gpClr">Clear</button>' : ''}</div></div>`;
  const shut = () => { o.classList.remove('on'); SFX('close_001'); };
  o.querySelector('.wx').onclick = shut; o.onclick = ev => { if (ev.target === o) shut(); };
  $('gpSave').onclick = () => { presetSave(h, n); SFX('click_001'); presetOpen(n); };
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
    let hit = null, top = -1; S.gear.bag.forEach((s, i) => { if (s.id !== want.id || gearU(s) <= top) return; for (let j = 0; j < s.n; j++) if (gSig(gearCopy(s, j)) === gSig(want)) { hit = [i, j]; top = gearU(s); break; } });      // the most upgraded match
    if (!hit) { miss.push(GEAR[want.id].name); continue; }
    const m = gearEquip(h, hit[0], hit[1]); if (m) { note = m; break; }
  }
  renderGear(); presetDraw(h);
  return note || (miss.length ? 'Not in the bag: ' + miss.join(', ') + '.' : '');
}
document.addEventListener('click', e => { const b = e.target.closest('#gPre button'); if (b) presetOpen(+b.dataset.n); });

// ---------- sort, filter, bulk upgrade (Gear tab) [DRAFT] ----------
const GSORT = { grade: 'By Grade', acq: 'By Order of Acquisition', upg: 'By Upgrade Level', atk: 'By ATK', hp: 'By HP', def: 'By DEF' };
let gSort = { k: 'grade', asc: false };
function gVal(s, k, base) {          // what an item is sorted by; percentages count against the viewed hero's base
  if (k === 'grade') return s.r * 10 + gearU(s);
  if (k === 'acq') return s.q || 0;
  if (k === 'upg') return gearU(s) * 10 + s.r;
  return gearStats(s.c ? gearCopy(s) : s).reduce((t, x) => t + (k === 'atk' ? x.stat === 'atk' ? x.v * base.atk : x.stat === 'atkf' ? x.v : 0
    : k === 'hp' ? x.stat === 'maxhp' ? x.v * base.maxhp : x.stat === 'hpf' ? x.v : 0 : x.stat === 'def' ? x.v : x.stat === 'pdef' || x.stat === 'mdef' ? x.v / 2 : 0), 0);
}
const gSorted = (h, idx) => { const b = heroBase(h); return idx.map(i => [i, gVal(S.gear.bag[i], gSort.k, b)]).sort((x, y) => (gSort.asc ? x[1] - y[1] : y[1] - x[1]) || y[0] - x[0]).map(x => x[0]); };
const gNoFilt = () => ({ slot: [], r: [], u: [], main: [], opt: [], others: true, locked: false });
let gF = null, gDraft = null;
const gFilt = () => gF || (gF = Object.assign(gNoFilt(), JSON.parse(JSON.stringify(S.gear.filt || {})), { opt: ((S.gear.filt || {}).opt || []).filter(k => GSMALLV[k]) }));
const gFiltOn = () => { const f = gFilt(); return f.locked || !f.others || ['slot', 'r', 'u', 'main', 'opt'].some(k => f[k].length); };
function gPass(s) {          // one item against the filter window: any pick within a group, every group
  const f = gFilt(), st = gearStats(s.c ? gearCopy(s) : s), has = (a, v) => !a.length || a.includes(v);
  return has(f.slot, GEAR[s.id].slot) && has(f.r, String(s.r)) && (!f.u.length || f.u.some(u => gearU(s) >= +u)) && (!f.main.length || st.some((x, n) => (!n || x.m2) && f.main.includes(x.stat))) && (!f.opt.length || st.some((x, n) => n && !x.m2 && f.opt.includes(x.stat))) && (!f.locked || !!s.l);
}
function gOthers(h) {          // usable gear other heroes wear: dimmed, with their face, view only
  if (!gFilt().others) return '';
  return Object.entries(S.gear.eq).flatMap(([id, e]) => { const o = allHeroes().find(x => x.id === id); if (!o || id === h.id) return [];
    return Object.entries(e).filter(([sl, it]) => gearUse(h, it.id) && (!gFil || sl === gFil) && gPass(it))
      .map(([sl, it]) => `<div class="gi oth" data-who="${o.n || o.name}" style="border-color:${gearRar(it.r).color}">${gTile(it, sl)}<img class="who" src="${portrait(o.spr)}" alt=""></div>`); }).join('');
}
function sortMenu() {
  const m = $('gSortM'), open = !m.classList.contains('on');
  m.innerHTML = Object.entries(GSORT).map(([k, n]) => `<button data-k="${k}" class="${k === gSort.k ? 'on' : ''}">${n}${k === gSort.k ? gSort.asc ? ' ↑' : ' ↓' : ''}</button>`).join('');
  m.classList.toggle('on', open);
}
function filtOpen() {
  let o = $('gFiltOv'); if (!o) { o = document.createElement('div'); o.className = 'ov'; o.id = 'gFiltOv'; $('msgOv').parentNode.appendChild(o); }
  gDraft = JSON.parse(JSON.stringify(gFilt()));
  const grp = (title, k, list) => `<h4>${title}</h4><div class="gfg">${list.map(([v, n]) => `<button data-g="${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const stat = k => [k, GSTAT[k].n + (GSTAT[k].k === 'flat' ? '' : ' %')];
  o.innerHTML = `<div class="box win wide"><div class="wh"><h3>Gear filter</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb gfb"><div>` +
    grp('Parts', 'slot', GROW.map(s => [s, GSLOT_NAME[s]])) + grp('Rank', 'r', GRAR.map((_, r) => [r, gearRar(r).name])) + grp('Upgrade Level', 'u', [[1, '+1▲'], [3, '+3▲'], [5, '+5']]) +
    `<label><input type="checkbox" data-c="others"> See gear equipped on other characters</label><label><input type="checkbox" data-c="locked"> Show Locked Gear Only</label></div><div>` +
    grp('Basic Attribute', 'main', ['atk', 'atkf', 'maxhp', 'hpf', 'def', 'mdef', 'crit', 'critDmg', 'spd', 'aspd'].map(stat)) + grp('Option', 'opt', Object.keys(GSMALLV).map(stat)) +
    `</div></div><div class="wf"><button class="cbtn" data-a="reset">Reset</button><button class="cbtn" data-a="save">Save</button><button class="cbtn" data-a="ok">Confirm</button></div></div>`;
  const paint = () => { o.querySelectorAll('[data-g]').forEach(b => b.classList.toggle('on', gDraft[b.dataset.g].includes(b.dataset.v))); o.querySelectorAll('[data-c]').forEach(c => { c.checked = gDraft[c.dataset.c]; }); };
  o.onchange = e => { gDraft[e.target.dataset.c] = e.target.checked; };
  o.onclick = e => {
    const g = e.target.closest('[data-g]'), a = e.target.closest('[data-a]');
    if (g) { const l = gDraft[g.dataset.g], i = l.indexOf(g.dataset.v); if (i < 0) l.push(g.dataset.v); else l.splice(i, 1); SFX('click_001'); return paint(); }
    if (a && a.dataset.a === 'reset') { gDraft = gNoFilt(); SFX('click_001'); return paint(); }
    if (a) { gF = gDraft; if (a.dataset.a === 'save') { S.gear.filt = JSON.parse(JSON.stringify(gF)); save(); } gTap = null; o.classList.remove('on'); SFX('click_001'); return gearDraw(gH()); }
    if (e.target === o || e.target.closest('.wx')) { o.classList.remove('on'); SFX('close_001'); }
  };
  paint(); o.classList.add('on'); SFX('open_001');
}
function gearUpMany(h, sels) {          // raise the lowest item first, one level at a time, until the stones run out; never spends Aether Shards
  const at = x => x.slot ? S.gear.eq[h.id][x.slot] : S.gear.bag[x.i];
  let done = 0;
  for (;;) {
    const next = sels.map(x => [x, at(x), gearCost(at(x))]).filter(([, , c]) => c && !c.sh && stones(c.k) >= c.n).sort((a, b) => gearU(a[1]) - gearU(b[1]) || b[1].r - a[1].r)[0];
    if (!next || gearUpgrade(h, next[0]).err != null) return done;
    done++;
  }
}
async function upMany(worn) {
  const h = gH(), sels = worn ? Object.keys(S.gear.eq[h.id] || {}).map(slot => ({ slot })) : [...$('gGrid').querySelectorAll('.gi[data-i]')].map(c => ({ i: +c.dataset.i }));
  if (run) return gMsg(GEAR_LOCK);
  if (!sels.length) return gMsg('Nothing to upgrade.');
  if (!(await ask(worn ? 'Upgrade equipped gear?' : 'Upgrade all?', `Spends stones on ${sels.length} ${worn ? 'worn' : 'shown'} items, lowest level first, until they run out. Aether Shards are not used.`, 'Upgrade'))) return;
  const n = gearUpMany(h, sels); gTap = null; renderGear(); showStats(); save(); SFX(n ? 'click_001' : 'back_001'); gMsg(n ? n + ' upgrades done.' : 'Not enough stones, or all at the limit.');
}
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#gSortB')) { SFX('click_001'); return sortMenu(); }
  const s = t.closest('#gSortM button');
  if (s) { gSort = { k: s.dataset.k, asc: s.dataset.k === gSort.k && !gSort.asc }; $('gSortM').classList.remove('on'); SFX('click_001'); return gearDraw(gH()); }
  if ($('gSortM')) $('gSortM').classList.remove('on');
  if (t.closest('#gFiltB')) return filtOpen();
  if (t.closest('#gUpEq')) return upMany(true);
  if (t.closest('#gUpAll')) return upMany(false);
  const o = t.closest('#gGrid .oth'); if (o) gMsg('Worn by ' + o.dataset.who + '.');
});
