// Shared by the menus: dialogs, the active hero, upgrade buying (renderUp). Loaded after js/core/stats.js, before the menu files.
// ---------- dialogs ----------
function ask(title, msg, yes) {
  return new Promise(res => {
    $('cTitle').textContent = title; $('cMsg').textContent = msg; $('cYes').textContent = yes || 'Yes';
    $('confirmOv').classList.add('on'); SFX('open_001');
    $('cYes').onclick = () => { $('confirmOv').classList.remove('on'); res(true); };
    $('cNo').onclick = () => { $('confirmOv').classList.remove('on'); SFX('back_001'); res(false); };
  });
}
function message(title, msg, ok) {
  return new Promise(res => {
    $('mTitle').textContent = title; $('mMsg').innerHTML = msg; $('mOk').textContent = ok || 'OK';
    $('msgOv').classList.add('on'); $('mOk').onclick = () => { $('msgOv').classList.remove('on'); SFX('click_001'); res(); };
  });
}
const cap = x => x[0].toUpperCase() + x.slice(1);
const spend = c => { S.coins = Math.max(0, S.coins - c); };
// ---------- the active hero (the hero screen's Gear tab shows any hero; heroes are made active in the Character menu) ----------
function applyHero() { showStats(); if (typeof renderGear === 'function') renderGear(); }
// ---------- Upgrade tab ----------
// Quick switch (Step 4d-4b): tapping the same - or + twice quickly shows x5 / x10 chips next to it for a few seconds (switching bought levels only; buying stays one by one)
let quick = null, qlast = null;
const qx = (k, f) => (quick && quick.id === k + (f || '') && Date.now() < quick.until) ? [5, 10].map(n => `<button class="ub qx" data-k="${k}"${f ? ` data-f="${f}"` : ''} data-a="${quick.dir * n}">${quick.dir < 0 ? '−' : '+'}${n}</button>`).join('') : '';
document.addEventListener('click', e => { if (quick && !(e.target.closest && e.target.closest('.ub'))) { quick = null; renderUp(); } });
let upHero = null;                               // the hero shown on the Upgrade tab (any hero, no need to swap)
const upCost = (kind, b) => Math.round(UP_COST[kind].base * Math.pow(UP_COST[kind].grow, b - (UP_COST[kind].off || 0)));
function abRow(h) {
  const def = UP_ABILITY[h.ab], o = upOf(h.id, 'ab'), cost = upCost('ab', o.b), atMax = o.b >= def.max;
  return `<div class="uprow" data-row="ab"><div class="un${o.u >= def.max ? ' max' : ''}"><b>${def.name}</b><small>${o.u ? kw(def.d(o.u)) : 'Not learned yet.'}${o.u >= def.max ? ' <span class="maxtag">MAX</span>' : ''}</small>` +
    `<small>Rank 5: ${kw(o.u >= def.max ? uv(def.r5) : def.r5)}</small><small>Rank ${o.u} / ${o.b} bought · max ${def.max}</small></div>
    ${qx('ab')}<button class="ub" data-k="ab" data-a="-1" ${o.u <= abMin(h.id) ? 'disabled' : ''}>−</button><button class="ub" data-k="ab" data-a="1" ${o.u >= o.b ? 'disabled' : ''}>+</button>
    <button class="cbtn ${atMax ? 'grey' : 'yellow'} ubuy" data-k="ab" data-kind="ab" ${atMax || S.coins < cost ? 'disabled' : ''}>${atMax ? 'MAX' : 'Buy ' + cost}</button></div>`;
}
function renderUp() {
  const h = upHero || hero(); upHero = h;
  $('upName').textContent = h.name;
  $('upStats').innerHTML = statSheet(heroBase(h), h);
  $('upAb').innerHTML = h.ab ? abRow(h) : '<p class="upnote">This hero has no ability.</p>';
  $('p-upgrade').querySelectorAll('.ub').forEach(b => b.onclick = () => {
    const k = b.dataset.k, f = b.dataset.f || 'u', o = upOf(h.id, k), a = +b.dataset.a, id = k + (b.dataset.f || ''), now = Date.now();
    if (b.classList.contains('qx')) quick.until = now + 3500;
    else if (qlast && qlast.id === id && qlast.dir === a && now - qlast.t < 700) { quick = { id, dir: a, until: now + 3500 }; setTimeout(() => { if (quick && Date.now() >= quick.until) { quick = null; renderUp(); } }, 3600); }
    else quick = null;
    qlast = { id, dir: Math.sign(a), t: now };
    const v = Math.max(k === 'ab' ? abMin(h.id) : 0, Math.min(o.b, o[f] + a)); if (v === o[f]) { if (quick) renderUp(); return; }
    S.up[h.id] = S.up[h.id] || {}; S.up[h.id][k] = Object.assign({}, o, { [f]: v }); SFX('click_001'); save(); showStats(); renderUp();
  });
  $('p-upgrade').querySelectorAll('.ubuy').forEach(b => b.onclick = () => {
    const k = b.dataset.k, o = upOf(h.id, k), def = UP_ABILITY[h.ab], cost = upCost(b.dataset.kind, o.b);
    if (o.b >= def.max || S.coins < cost) return;
    const on = x => x + (x === o.b ? 1 : 0);          // a new level is switched on if all were on
    spend(cost); S.up[h.id] = S.up[h.id] || {}; S.up[h.id][k] = { b: o.b + 1, u: on(o.u) };
    GSFX('coin'); save(); showStats(); renderUp();
  });
  if (window.growthDraw) growthDraw(h);          // js/menus/growth.js: the Growth page's level header, nodes and visible row
}
document.querySelector('.tab[data-p="upgrade"]').addEventListener('click', () => { upHero = hero(); renderUp(); });

// ---------- top bar ----------
function showStats() {
  $('coins').textContent = S.coins; $('junk').textContent = S.junk;
}

// ---------- settings ----------
$('shakeOn').checked = !S.noShake; $('shakeOn').onchange = e => { S.noShake = !e.target.checked; save(); };
S.altArt = false;      // forced off while its switch is hidden (index.html): delete this line to bring it back
$('altArt').checked = !!S.altArt;      // Alternate art (18+): off by default, asks before turning on
$('altArt').onchange = async e => {
  const on = e.target.checked;
  if (on && !(await ask('Alternate art (18+)', 'This shows more revealing art. Turn it on only if you are 18 or older.', 'I am 18 or older'))) { e.target.checked = false; return; }
  S.altArt = on; save(); artSync();
};
artSync();
$('gfxMode').onchange = e => FRGfx.set(e.target.value);
$('gfxMode').value = localStorage.getItem('wb_gfx') || '';
$('dmgMode').value = S.dmgMode || ''; $('dmgMode').onchange = e => { S.dmgMode = e.target.value; save(); };
$('tapMode').value = S.tapMode || ''; $('tapMode').onchange = e => { S.tapMode = e.target.value; save(); };      // Screen shake (3rd Oracle pack): on by default
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
