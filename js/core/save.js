// Tuning T, small helpers, the save (S), upgrade levels. Loaded before js/core/stats.js.
const T = {
  SPEED_ON: true,   // false = the Speed stat is hidden
  EQUIP_SLOTS: 50, EQUIP_STEP: 50, EQUIP_MAX: 200, EQUIP_STACK: 9,   // equipment bag: first slots, slots per extension, most slots, items per stack (the same item and rarity stack); extension prices: GBAG_PRICE in js/heroes/gear.js
  EXP_SEC: 3600, EXP_ROLLS: 3, EXP_P: .4,               // gear expedition: seconds a hero is away, tries per trip, chance of gear per try
  EXP_MATS: { ore: [4, 8], timber: [4, 8] },            // materials a trip always brings, lowest and highest [placeholders]
};
const rnd = (a, b) => a + Math.random() * (b - a);
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
const GSFX = n => { try { const a = new Audio('assets/sfx/sfx_' + n + '.ogg?v=' + VER); a.volume = .35; a.play().catch(() => {}); } catch (e) {} };

// ---------- save ----------
const SAVE_KEY = 'wanderblade_v3';
let S = null; try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
S = S || { coins: 0, junk: 2000, t: Date.now() };
S.loot = S.loot || [];      // items [{id,n}] (keepsakes), see LOOT in data/loot.js
S.gear = S.gear || { bag: [], eq: {} };      // equipment bag and what each hero wears, see js/heroes/gear.js
gearNorm();
S.up = S.up || {};
S.shop = S.shop || {};      // shop purchases { id: { n: bought, p: period key } } (js/menus/shop.js)
S.mush = Object.assign({ y: 0, b: 0, r: 0 }, S.mush);      // mushrooms owned (EXP items, MUSH in data/upgrades.js)
const hero = () => HEROES.find(h => h.id === S.hero) || HEROES[0];       // the selected hero (Equip tab)
const abMin = hid => { const h = HEROES.find(x => x.id === hid); return h && h.abStart != null ? h.abStart : 0; };      // the rank a hero starts with: 0 for every hero (rank 0 does nothing; rank 1 is bought)
const upOf = (hid, key) => {                    // b = levels bought, u = levels switched on (key 'lv': levels above 1)
  const o = ((S.up[hid] || {})[key]) || (key === 'ab' ? { b: abMin(hid), u: abMin(hid) } : { b: 0, u: 0 });
  return key === 'lv' ? { b: o.b, u: o.b, x: o.x || 0 } : o;      // the level is EXP now: no switching levels off, x = EXP toward the next level
};
let resetting = false;
function save() { if (resetting) return; collScan(); S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

const r1 = x => Math.round(x * 10) / 10;
