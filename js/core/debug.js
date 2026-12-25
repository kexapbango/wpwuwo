// Debug menu: 5 quick taps on the top bar.
// Classic script, loaded after js/adventure/adventure.js: shares its globals (S, T, run, $, Scene, ...). Everything here runs after the core file has loaded.
// ---------- debug menu: tap the top bar 5 times quickly ----------
let taps = [], dbgWasPaused = false;
const dbgOpen = new Set();                                  // which groups stay open while the game runs
$('top').addEventListener('click', e => {
  if (e.target.closest('button')) return;
  const now = Date.now(); taps = taps.filter(t => now - t < 2000); taps.push(now);
  if (taps.length >= 5) { taps = []; openDebug(); }
});
const DEBUG = [
  // --- Money and materials
  ['All money and materials at once', false, () => { S.coins += 1000000; S.junk += 100000; S.cookie = (S.cookie || 0) + 500; S.ore = (S.ore || 0) + 10000; S.timber = (S.timber || 0) + 10000; S.shards = shards() + 1000; S.reforge = reforge() + 1000; for (const k in GSTONE) S[k] = stones(k) + 5000; for (const k of MK) S.mush[k] += 5000; S.soul = (S.soul || 0) + 500; S.etok = (S.etok || 0) + 10000; log('[debug] Money and materials added.', 'muted'); }, '', 'Money and materials'],
  ['Coins +1,000,000', false, () => { S.coins += 1000000; }, '', 'Money and materials'],
  ['Scrap +100,000', false, () => { S.junk += 100000; }, '', 'Money and materials'],
  ['Fortune Cookies +500', false, () => { S.cookie = (S.cookie || 0) + 500; }, '', 'Money and materials'],
  ['Golden Souls +500', false, () => { S.soul = (S.soul || 0) + 500; }, '', 'Money and materials'],
  ['Event Tokens +10,000', false, () => { S.etok = (S.etok || 0) + 10000; }, '', 'Money and materials'],
  ['Ore and Timber +10,000', false, () => { S.ore = (S.ore || 0) + 10000; S.timber = (S.timber || 0) + 10000; log('[debug] Ore: ' + S.ore + ', Timber: ' + S.timber + '.', 'muted'); }, '', 'Money and materials'],
  ['Aether Shards +1,000', false, () => { S.shards = shards() + 1000; log('[debug] Aether Shards: ' + shards() + '.', 'muted'); }, '', 'Money and materials'],
  [GSWAP.currency + ' +1,000', false, () => { S.reforge = reforge() + 1000; log('[debug] ' + GSWAP.currency + ': ' + reforge() + '.', 'muted'); }, '', 'Money and materials'],
  ['Upgrade stones +5,000', false, () => { for (const k in GSTONE) S[k] = stones(k) + 5000; renderGear(); log('[debug] Stones: ' + Object.keys(GSTONE).map(k => stones(k) + ' ' + GSTONE[k]).join(', ') + '.', 'muted'); }, '', 'Money and materials'],
  ['Mushrooms +5,000 each', false, () => { for (const k of MK) S.mush[k] += 5000; if (window.renderUp) renderUp(); log('[debug] Mushrooms: ' + MK.map(k => S.mush[k] + ' ' + MUSH[k].name).join(', ') + '.', 'muted'); }, '', 'Money and materials'],
  ['Set coins to 0', false, () => { S.coins = 0; }, '', 'Money and materials'],
  // --- Heroes
  ['Max all heroes', false, () => { S.up = {}; for (const h of HEROES) { const c = LV_MAX - 1, u = S.up[h.id] = { lv: { b: c, u: c } }; for (const k of h.sp || []) u[k] = { b: UP_SPECIAL[k].max, u: UP_SPECIAL[k].max }; if (h.ab) u.ab = { b: UP_ABILITY[h.ab].max, u: UP_ABILITY[h.ab].max }; } renderUp(); log('[debug] Every hero is maxed (level 100).', 'muted'); }, '', 'Heroes'],
  ['All heroes back to level 1', false, () => { S.up = {}; renderUp(); log('[debug] Every hero is back to level 1.', 'muted'); }, '', 'Heroes'],
  ['Own every hero and costume', false, () => { S.own = PLACEHOLDERS.flatMap(h => h.costumes.map(c => h.id + ':' + c.id)); }, '', 'Heroes'],
  ['Keep only the starter four', false, () => { S.own = []; S.lobby = null; S.hs = null; window.COS = {}; }, '', 'Heroes'],
  ['Preview all constellations', false, () => { potPreviewOpen(); }, '', 'Heroes'],
  ['Reset Potential and Attunement', false, () => { delete S.pot; delete S.bond; save(); renderUp(); log('[debug] Potential reset.', 'muted'); }, '', 'Heroes'],
  [() => 'Collection buff 80%: ' + (S.collMax ? 'turn off' : 'turn on'), false, () => {
    S.collMax = !S.collMax; renderUp();
    log('[debug] Collection buff ' + (S.collMax ? 'is 80%.' : 'comes from the collection only.'), 'muted');
  }, '', 'Heroes'],
  // --- Gear
  ['Common gear, 3 of each', false, () => { for (const id of gearBaseIds()) gearAdd(id, 0, 3); renderGear(); }, '', 'Gear'],
  ['Rare gear, 1 of each', false, () => { for (const id of gearBaseIds()) gearAdd(id, 1, 1); renderGear(); }, '', 'Gear'],
  ['Legendary gear for this hero, 3 each', false, () => { for (const id of gearBaseIds()) if (gearUse(hero(), id)) gearAdd(id, 3, 3); renderGear(); }, '', 'Gear'],
  ['Named Legendaries for this hero', false, () => { for (const id in GEAR) if (GEAR[id].base && gearUse(hero(), id)) gearAdd(id, 3, 1); renderGear(); }, '', 'Gear'],
  ['Every weapon design for this hero', false, () => { const a = Math.min(S.arc, GDESIGNS - 1); for (const id of gearBaseIds()) if (GEAR[id].slot === 'weapon' && gearUse(hero(), id)) for (let d = 1; d <= a + 1; d++) gearAdd(id, 0, 1, 0, d, a); renderGear(); }, '', 'Gear'],
  ['Gear into the loot bag, 1 of each', false, () => { for (const id of gearBaseIds()) addLoot(gearLootId(id, 0), 1); }, '', 'Gear'],
  ['One random gear drop', false, () => { log(findGear(1) || 'No gear (Boss Challenge).', 'good'); }, '', 'Gear'],
  ['Delete all gear', false, () => { S.gear = { bag: [], eq: {} }; S.loot = S.loot.filter(s => !(LOOT[s.id] && LOOT[s.id].kind === 'gear')); renderLoot(); renderGear(); }, '', 'Gear'],
  // --- Food, loot and Expedition
  ['Full hunger', false, () => { S.hunger = 100; }, '', 'Food, loot and Expedition'],
  ['Empty hunger', false, () => { S.hunger = 0; }, '', 'Food, loot and Expedition'],
  ['Full HP', true, () => { S.hp = stats().maxhp; }, '', 'Food, loot and Expedition'],
  ['Fill the fruit bag', false, () => { log('[debug] ' + findFood(99), 'muted'); }, '', 'Food, loot and Expedition'],
  ['Loot, 1 of each', false, () => { Object.keys(LOOT).filter(k => !LOOT[k].v).forEach(k => addLoot(k, 1)); }, '', 'Food, loot and Expedition'],
  ['Junk item x99', false, () => { addLoot('rust_nail', 99); }, '', 'Food, loot and Expedition'],
  ['Finish the Expedition now', false, () => { if (S.exp) S.exp.end = Date.now() - 1; }, '', 'Food, loot and Expedition'],
  // --- Draw, shop and mail
  ['Next draw is a 5-star', false, () => { S.pity = 49; }, '', 'Draw, shop and mail'],
  ['Reset shop limits', false, () => { S.shop = {}; save(); log('[debug] Shop limits are back to full.', 'muted'); }, '', 'Draw, shop and mail'],
  ['Send 3 test mails', false, () => { sendMail({ t: 'Test reward', b: 'Coins and scrap sent from Debug.', r: { coins: 100, junk: 12, cookie: 2 } }); sendMail({ t: 'Test coins', b: 'A smaller test reward.', r: { coins: 50 }, days: 1 }); sendMail({ t: 'Test message', from: 'Debug', b: 'A mail without a reward.\n\nIt has a few lines, so the opened page can be checked.\n\nThird paragraph.\nFourth line.\nFifth line.\nSixth line.\nSeventh line.' }); }, '', 'Draw, shop and mail'],
  // --- Events, missions and music
  ['Login Event: reset', false, () => { evDebug.reset(); log('[debug] Login Event reset.', 'muted'); }, '', 'Events, missions and music'],
  ['Login Event: next day', false, () => { evDebug.nextDay(); log('[debug] Login Event: a day passed.', 'muted'); }, '', 'Events, missions and music'],
  ['Event Missions: reset', false, () => { evDebug.resetMissions(); log('[debug] Event Missions reset.', 'muted'); }, '', 'Events, missions and music'],
  ['Event Missions: complete', false, () => { evDebug.doneMissions(); log('[debug] Event Missions completed (claim them on the Event page).', 'muted'); }, '', 'Events, missions and music'],
  ['Daily and Weekly: reset', false, () => { missionDebug.reset(); log('[debug] Daily and Weekly Missions reset.', 'muted'); }, '', 'Events, missions and music'],
  ['Daily and Weekly: complete', false, () => { missionDebug.done(); log('[debug] Daily and Weekly Missions completed (claim them on the Mission page).', 'muted'); }, '', 'Events, missions and music'],
  ['Exchange: reset', false, () => { evDebug.resetExchange(); log('[debug] Exchange Event reset.', 'muted'); }, '', 'Events, missions and music'],
  ['Exchange: win the key items', false, () => { evDebug.exchangeKeys(); log('[debug] Key items won (Renew Now is open).', 'muted'); }, '', 'Events, missions and music'],
  ['Music: unlock all tracks', false, () => { bgmDebug.unlockAll(); log('[debug] All BGM tracks unlocked.', 'muted'); }, '', 'Events, missions and music'],
  ['Music: lock tracks again', false, () => { bgmDebug.lockAll(); log('[debug] BGM tracks locked again.', 'muted'); }, '', 'Events, missions and music'],
  // --- Tools and save
  ['Weapon fit screen', false, () => { openFit(); return 'stay'; }, '', 'Tools and save'],
  ['Delete the save (start over)', false, async () => { if (await ask('Reset save?', 'Deletes all progress (coins, scrap, arcs, current run).', 'Reset')) { resetting = true; localStorage.removeItem(SAVE_KEY); location.reload(); } }, 'danger', 'Tools and save'],
];
function openDebug() {
  dbgWasPaused = paused; paused = true; syncPause();
  const groups = {};                                       // DEBUG entries are [label, needs a run, action, class, group]
  DEBUG.forEach(([l, needRun, , cls, group], i) => (groups[group] = groups[group] || []).push(`<button data-i="${i}" class="${cls || ''}" ${needRun && !run ? 'disabled' : ''}>${typeof l === 'function' ? l() : l}</button>`));
  $('dbgBtns').innerHTML = Object.entries(groups).map(([g, b]) => `<details data-g="${g}" ${dbgOpen.has(g) ? 'open' : ''}><summary>${g}</summary><div class="dg">${b.join('')}</div></details>`).join('');
  $('dbgBtns').querySelectorAll('details').forEach(d => d.ontoggle = () => dbgOpen[d.open ? 'add' : 'delete'](d.dataset.g));
  $('dbgCards').classList.remove('on'); $('dbgOv').classList.add('on');
  $('dbgBtns').querySelectorAll('button[data-i]').forEach(b => b.onclick = async () => {
    const [, , fn] = DEBUG[+b.dataset.i];
    if (!b.textContent.endsWith('…')) closeDebug();
    const r = await fn(); if (r !== 'stay' && !resetting) { showStats(); if (typeof drawTrack === 'function') drawTrack(); save(); }
  });
}
function closeDebug() { $('dbgOv').classList.remove('on'); paused = dbgWasPaused; syncPause(); }
$('dbgClose').onclick = closeDebug;
