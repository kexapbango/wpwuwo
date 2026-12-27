// Gear expedition: send one hero out alone; after T.EXP_SEC he comes back with gear for the equipment bag (works while the app is closed: it runs on a timestamp).
// Classic script, loaded after js/menus/bags.js: shares its globals (S, T, run, $, HEROES, GEAR, rollGear, gearAdd, ...). The window is #expOv, opened from the menu entry #mExp.
// S.exp = null | { hero: id, end: ms timestamp, found: null | [{ id, r, d?, m? }], mats: null | { ore, timber } }. One trip at a time. found and mats are rolled when he is first seen back; gear that does not fit in the bag waits in found.
if (S.exp === undefined) S.exp = null;
const expLeft = () => S.exp ? Math.max(0, S.exp.end - Date.now()) : 0;
const expBack = () => !!S.exp && expLeft() === 0;
const heroAway = (h = hero()) => !!S.exp && S.exp.hero === h.id && expLeft() > 0;      // an away hero cannot start a run or a Boss Challenge
const EXP_MATN = { ore: 'Ore', timber: 'Timber' };
function expFound() {              // the finds of a finished trip (rolled once, gear and materials)
  if (!S.exp.found) {
    S.exp.found = []; for (let i = 0; i < T.EXP_ROLLS; i++) if (Math.random() < T.EXP_P) S.exp.found.push(rollGear());
    S.exp.mats = {}; for (const [k, [lo, hi]] of Object.entries(T.EXP_MATS)) S.exp.mats[k] = lo + Math.floor(Math.random() * (hi - lo + 1));
    save();
  }
  return S.exp.found;
}
function expSend(hid) {
  if (S.exp || (run && hid === S.hero)) return;      // one trip at a time; the hero on the road cannot leave
  S.exp = { hero: hid, end: Date.now() + T.EXP_SEC * 1000, found: null }; save();
}
function expCollect() {            // finds go into the equipment bag; what does not fit stays for later. Returns the note ('' = all taken)
  const f = expFound(); for (const k in S.exp.mats || {}) S[k] = (S[k] || 0) + S.exp.mats[k]; S.exp.mats = null;      // materials have no limit
  S.exp.found = f.filter(g => !gearAdd(g.id, g.r, 1, g.r, g.d, g)); const left = S.exp.found.length;
  if (!left) S.exp = null; save(); if (typeof renderGear === 'function') renderGear();
  return left ? left + ' gear is still waiting: your equipment bag is full.' : '';
}
const expName = g => GEAR[g.id].name + ' (' + gearRar(g.r).name + ')';
const expPct = v => Math.round(v * 10) / 10 + '%';
function expPoolHtml() {          // what a trip can bring, from the same numbers it rolls with
  const pool = gearDropPool(), each = expPct(100 / pool.length), sum = GEAR_DROP.reduce((a, b) => a + b, 0);
  const mats = Object.entries(T.EXP_MATS).map(([k, [lo, hi]]) => `<span><img src="assets/items/${k}.svg?v=${VER}" alt="">${EXP_MATN[k]} ${lo}-${hi}</span>`).join('');
  const rar = GEAR_DROP.map((w, r) => `<span style="color:${gearRar(r).color}">${gearRar(r).name} ${expPct(100 * w / sum)}</span>`).join('');
  const items = GSLOTS.map(sl => { const ids = pool.filter(id => GEAR[id].slot === sl);
    return `<h4>${GSLOT_NAME[sl]}</h4><div class="xpg">${ids.map(id => `<figure><img src="${gearIcon(id, 0)}?v=${VER}" alt=""><figcaption>${GEAR[id].name}<b>${each}</b></figcaption></figure>`).join('')}</div>`; }).join('');
  return `<div id="expPool"><h4>Materials, every trip</h4><div class="xpr">${mats}</div>
    <h4>Gear: ${T.EXP_ROLLS} tries, ${expPct(100 * T.EXP_P)} each</h4><div class="xpr">${rar}</div>
    <p>The rate under an item is its share of the gear found. A weapon or shield gets one of ${GDESIGNS} designs, equally likely. A Legendary weapon or off-hand is a named one.</p>${items}</div>`;
}
let expTimer = 0, expNote = '', expShowPool = false;
function drawExp() {
  $('expPoolBtn').textContent = expShowPool ? 'Back' : 'Drop pool';
  if (expShowPool) { $('expInfo').innerHTML = expPoolHtml(); $('expBtns').innerHTML = ''; $('expGo').style.display = 'none'; return; }
  const hs = HEROES.filter(h => !h.legacy), away = S.exp && HEROES.find(h => h.id === S.exp.hero);
  let info = '', btns = '', go = false;
  if (!S.exp) {
    info = `Send one hero out alone for ${Math.round(T.EXP_SEC / 60)} minutes. He comes back with materials and sometimes gear, but cannot adventure while he is away.`;
    btns = hs.map(h => `<button class="cbtn yellow" data-h="${h.id}"${run && h.id === S.hero ? ' disabled' : ''}>Send ${h.name}${run && h.id === S.hero ? ' (on the road)' : ''}</button>`).join('');
  } else if (!expBack()) {
    const s = Math.ceil(expLeft() / 1000); info = `${away.name} is away. Back in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.`;
  } else {
    const f = expFound(); go = true;
    const got = Object.entries(S.exp.mats || {}).map(([k, n]) => n + ' ' + EXP_MATN[k]).concat(f.map(expName));
    info = `${away.name} is back` + (got.length ? ' with:<br>' + got.join('<br>') : ' with nothing this time.');
  }
  $('expInfo').innerHTML = info + (expNote ? `<br><b style="color:#ff8a80">${expNote}</b>` : ''); $('expBtns').innerHTML = btns; $('expGo').style.display = go ? '' : 'none';
  $('expBtns').querySelectorAll('button').forEach(b => b.onclick = () => { expSend(b.dataset.h); expNote = ''; SFX('click_001'); drawExp(); });
  $('expN').textContent = expBack() ? '!' : '';
}
function closeExp() { $('expOv').classList.remove('on'); clearInterval(expTimer); }
$('mExp').onclick = () => { menuClose(); expNote = ''; expShowPool = false; drawExp(); $('expOv').classList.add('on'); SFX('open_001'); clearInterval(expTimer); expTimer = setInterval(() => { if (!expShowPool && S.exp && (expLeft() > 0 || $('expGo').style.display === 'none')) drawExp(); }, 1000); };      // redraw only while he is away (the countdown) and once when he gets back, so the buttons are not rebuilt under a tap
$('expGo').onclick = () => { expNote = expCollect(); SFX('click_001'); drawExp(); };
$('expPoolBtn').onclick = () => { expShowPool = !expShowPool; SFX('click_001'); drawExp(); };
$('expClose').onclick = closeExp;
$('expOv').onclick = e => { if (e.target === $('expOv')) closeExp(); };
setInterval(() => { $('expN').textContent = expBack() ? '!' : ''; }, 5000); $('expN').textContent = expBack() ? '!' : '';
