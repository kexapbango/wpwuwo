// Gear tab modes: Compare (two items side by side, Replace) and Select Gear (dismantle many). Classic script, loaded after js/menus/gearpage.js; it wraps gearDraw and takes the taps while a mode is on.
let gMode = '', gPk = [], gModeH = '';          // '' | 'cmp' | 'sel'. Picks: { sl } = worn, { it } = the bag entry itself. Compare keeps two places [1, 2]
const gAt = p => p.sl ? (S.gear.eq[gModeH] || {})[p.sl] : p.it;
const gSame = (a, b) => !!a && a.sl === b.sl && a.it === b.it;
const gmStats = it => gearStats(gearCopy(it));
const gmEl = (c) => c.dataset.slot ? { sl: c.dataset.slot } : { it: S.gear.bag[+c.dataset.i] };
function gModeSet(m) { gMode = m; gPk = []; gModeH = gH().id; gTap = null; gMsg(''); SFX('click_001'); gearDraw(gH()); }
function gModeDraw(h) {
  if (gMode && gModeH !== h.id) { gMode = ''; gPk = []; }
  const box = $('hGear'); box.classList.toggle('m-cmp', gMode === 'cmp'); box.classList.toggle('m-sel', gMode === 'sel');
  $('gCmpB').textContent = gMode === 'cmp' ? '\u2715 End Comparison' : 'Compare';
  const cells = [...document.querySelectorAll('#gGrid .gi[data-i], #gFit .gs')];
  if (gMode === 'sel') gPk = gPk.filter(p => !p.it.l && cells.some(c => c.dataset.i != null && S.gear.bag[+c.dataset.i] === p.it));     // never keep a pick you cannot see
  for (const c of cells) {
    if (!gMode) continue;
    const p = gmEl(c), it = gAt(p), n = gPk.findIndex(x => gSame(x, p));
    if (gMode === 'sel' && (p.sl || !it || it.l)) c.classList.add('no');
    if (n >= 0) { c.classList.add('pk', 'pk' + (n + 1)); c.insertAdjacentHTML('beforeend', `<span class="mk">${gMode === 'cmp' ? n + 1 : '\u2713'}</span>`); }
  }
  $('gSelN').textContent = gPk.length + '/' + S.gear.bag.length;
  gCmpDraw(h);
}
function gmHalf(n, p, other) {          // one half of the panel; the second is marked against the first
  const it = gAt(p), slot = GEAR[it.id].slot, rar = gearRar(it.r), mine = gmStats(it), base = other ? gmStats(gAt(other)) : null;
  const of = (l, g) => l.filter((x, i) => (i && !x.m2 ? 1 : 0) === g);          // 0 = main stats, 1 = options
  const row = (x, group) => {
    let tag = '';
    if (base) {
      const o = of(base, group).find(y => y.stat === x.stat) || base.find(y => y.stat === x.stat);
      tag = !o ? ' <em class="nw">New</em>' : x.v > o.v + 1e-9 ? ' <em class="up">\u25b2</em>' : x.v < o.v - 1e-9 ? ' <em class="dn">\u25bc</em>' : '';
    }
    return `<p>${gearLine(x)}${tag}</p>`;
  };
  const lost = group => base ? of(base, group).filter(y => !mine.some(x => x.stat === y.stat)).map(y => `<p class="ex">${gearLine(y)} <em class="dn">Exclude</em></p>`).join('') : '';
  return `<div class="gcs"><div class="gcl"><span class="gs pk${n}" style="border-color:${rar.color}">${gTile(it, slot)}<span class="mk">${n}</span></span>${n === 2 ? `<button class="cbtn" id="gRep"${p.sl ? ' disabled' : ''}>Replace</button>` : ''}</div>`
    + `<div class="gcr"><h4>${gearName(it)} <em style="color:${rar.color}">${rar.name}</em></h4><div class="gcc"><div><small>Basic Attributes</small>${of(mine, 0).map(x => row(x, 0)).join('')}${lost(0)}</div><div><small>Option</small>${of(mine, 1).map(x => row(x, 1)).join('')}${lost(1)}</div></div></div></div>`;
}
function gCmpDraw(h) {
  const o = $('gCmp'), on = gMode === 'cmp' && gPk[0] && gPk[1] && gAt(gPk[0]) && gAt(gPk[1]);
  o.classList.toggle('on', !!on);
  o.innerHTML = on ? gmHalf(1, gPk[0]) + gmHalf(2, gPk[1], gPk[0]) + '<button class="wx" id="gCmpX" aria-label="Close">&#10005;</button>' : '';
}
function gmPick(p) {
  if (!gAt(p)) return;
  const n = gPk.findIndex(x => gSame(x, p));
  if (gMode === 'sel') {
    if (p.sl) return gMsg('Worn gear cannot be dismantled.');
    if (p.it.l) return gMsg('This item is locked.');
    if (n < 0) gPk.push(p); else gPk.splice(n, 1);
  } else if (n >= 0) gPk[n] = null;
  else gPk[!gPk[0] ? 0 : 1] = p;
  SFX('click_001'); gearDraw(gH());
}
function gmReplace() {
  const p = gPk[1], h = gH(), m = run ? GEAR_LOCK : gearEquip(h, S.gear.bag.indexOf(p.it), 0);
  if (!m) gPk = [];
  SFX(m ? 'back_001' : 'click_001'); renderGear(); showStats(); save(); gMsg(m);
}
function gmRarity() {          // "...": pick a rarity, every shown item of it that can go is selected
  const o = presetBox();
  o.innerHTML = `<div class="box win dlg"><div class="wh"><h3>Select by rarity</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wf">${GRAR.map((_, r) => `<button class="cbtn" data-r="${r}" style="box-shadow:inset 0 -.25em ${gearRar(r).color}">${gearRar(r).name}</button>`).join('')}</div></div>`;
  o.querySelector('.wf').onclick = e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    for (const c of document.querySelectorAll('#gGrid .gi[data-i]')) { const it = S.gear.bag[+c.dataset.i]; if (it.r === +b.dataset.r && !it.l && !gPk.some(p => p.it === it)) gPk.push({ it }); }
    o.classList.remove('on'); SFX('click_001'); gearDraw(gH());
  };
  o.classList.add('on'); SFX('open_001');
}
async function gmDismantle() {
  if (run) return gMsg(GEAR_LOCK);
  if (!gPk.length) return gMsg('Select gear first.');
  const items = gPk.map(p => p.it), got = {}; let up = false;
  for (const it of items) { if (gearU(it)) up = true; for (const k in GDIS[it.r]) got[k] = (got[k] || 0) + GDIS[it.r][k]; }
  const txt = Object.entries(got).map(([k, n]) => n + ' ' + (GSTONE[k] || (n > 1 ? 'Reforge fragments' : 'Reforge fragment'))).join(', ');
  if (!(await ask('Dismantle ' + items.length + ' item' + (items.length > 1 ? 's' : '') + '?', 'They are gone for good. You get ' + txt + '.' + (up ? ' Stones spent on upgrades are not returned.' : ''), 'Dismantle'))) return;
  let m = '';
  for (const it of items) { const i = S.gear.bag.indexOf(it); if (i >= 0) m = gearDismantle(i, 0) || m; }
  gMode = ''; gPk = []; renderGear(); showStats(); save(); SFX(m ? 'back_001' : 'click_001'); gMsg(m || 'You got ' + txt + '.');
}
$('gInf').insertAdjacentHTML('afterend', '<button class="cbtn" id="gCmpB">Compare</button>');
$('gBag').insertAdjacentHTML('beforeend', '<div id="gSelBar"><span>Select the gear to dismantle<b id="gSelN"></b></span><button class="gro" data-m="more" aria-label="Select by rarity">\u2026</button><button class="gro" data-m="x" aria-label="Cancel">\u2715</button><button class="gro" data-m="ok" aria-label="Dismantle selected">\u2713</button></div>');
$('hGear').insertAdjacentHTML('afterend', '<div id="gCmp"></div>');
{ const draw = gearDraw; gearDraw = h => { draw(h); gModeDraw(h); }; }
window.addEventListener('click', e => {          // capture: runs before the Gear tab's own tap handlers
  const t = e.target;
  if (gMode && t.closest('#hTabs, #hList, #title')) { gMode = ''; gPk = []; return gCmpDraw(); }
  const c = gMode && t.closest('#gGrid .gi[data-i], #gFit .gs');
  if (c) { e.stopPropagation(); return gmPick(gmEl(c)); }
  if (t.closest('#gCmpB')) return gModeSet(gMode === 'cmp' ? '' : 'cmp');
  if (t.closest('#gSel')) return gModeSet('sel');
  if (t.closest('#gRep')) return gmReplace();
  if (t.closest('#gCmpX')) { gPk = []; SFX('close_001'); return gearDraw(gH()); }
  const m = t.closest('#gSelBar [data-m]');
  if (m) return m.dataset.m === 'more' ? gmRarity() : m.dataset.m === 'x' ? gModeSet('') : gmDismantle();
}, true);
