// Collection buff (GAME_DESIGN 6): permanent % on ATK, Magic Power and HP from what the player has owned, 80% cap each. The debug menu sets all three to the cap (S.collMax).
// Data and maths only; the pages are js/menus/collpage.js. Classic script, loaded BEFORE js/heroes/gear.js: gearApply reads collBuff() while the page loads.
// S.coll also holds hero: { id }, cos: { 'hero:costume:rank' }. Only playable heroes count, never the placeholders.
// S.coll = { gear: { 'id:rarity:upgrade': 1 }, keep: { id: 1 }, rec: { id: 1 } }: an entry stays once owned.
const COLL_MAX = .8;
const COLL_GSTEP = [.0004, .0005, .0006, .0007, .0008, .001];      // gear: Common value of +0 to +5, x (rarity + 1); a piece's sum is BD2's 0 to 3 stars
const COLL_KEEP = .0025, COLL_RECIPE = .0075;             // HP per collectible / recipe
// gear pieces (by base item) whose lines give Magic Power; the others give ATK
const COLL_MAGIC = ['staff', 'tome', 'orb', 'lucky_charm', 'stone', 'saber', 'cudgel', 'wood_shield', 'iron_helm', 'chain_shirt', 'sturdy_boots', 'bone_amulet'];
// One entry per recipe. stars = 1 to 5 (healing value). known = unlocked from the start. needs = ingredients { name, q }. Picture: `icon` (none = a drawn bowl).
const RECIPES = [
  { id: 'placeholder', name: 'Placeholder Dish', stars: 1, type: 'Food', known: true,
    info: 'A stand-in recipe. The real dish, its story and its ingredients come later.',
    needs: [{ name: 'Ingredient A', q: 3 }, { name: 'Ingredient B', q: 2 }, { name: 'Ingredient C', q: 1 }] },
];
const COLL_CHAR = .0024;
const COLL_COS = { 0: .0012, 1: .0024, 3: .0036, 5: .0048 };      // by skill rank; 0 = owning the costume
const COLL_GROUP = n => n > 2 ? .0072 : .0048;                    // by members
const COLL_GROUPS = [                                             // lore groups
  { name: 'Meadow Road', ids: ['ranger1', 'ranger2', 'ranger3'], stat: 'atk' },
  { name: 'The Missing Ledgers', ids: ['ranger2', 'dark_oracle3'], stat: 'mp' },
];
const collHeroes = () => HEROES.filter(h => !h.legacy);
const collCos = h => typeof costumesOf === 'function' ? costumesOf(h).filter(c => usable(h, c)) : [{ id: h.spr, n: h.name }];      // js/data/roster.js loads later
const collHeroStat = h => h.base.mp ? 'mp' : 'atk';
const collGearStat = id => COLL_MAGIC.includes(GEAR[id].base || id) ? 'mp' : 'atk';
const collGearVal = (r, u) => COLL_GSTEP[u] * (r + 1);
// which pieces exist at a rarity: named items are Legendary only, and their plain base never is
const collGearIds = r => Object.keys(GEAR).filter(id => GEAR[id].base ? r === 3 : r < 3 || (id !== 'iron_sword' && id !== 'lucky_charm'));

function collScan() {          // records everything owned now
  if (typeof S === 'undefined' || !S) return null;
  const c = S.coll = S.coll || {}; c.gear = c.gear || {}; c.keep = c.keep || {}; c.rec = c.rec || {};
  const add = it => { if (!it || !GEAR[it.id]) return; const r = Math.min(it.r, 3); for (let u = Math.min(it.u || 0, GUP_MAX); u >= 0; u--) c.gear[it.id + ':' + r + ':' + u] = 1; };
  c.hero = c.hero || {}; c.cos = c.cos || {};
  for (const h of collHeroes()) {
    c.hero[h.id] = 1;
    const rank = (((S.up || {})[h.id] || {}).ab || {}).b || 0;
    for (const x of collCos(h)) for (const l in COLL_COS) if (rank >= +l && (x === collCos(h)[0] || !x.draw || owns(h, costumesOf(h).indexOf(x)))) c.cos[h.id + ':' + x.id + ':' + l] = 1;
  }
  if (S.gear) { (S.gear.bag || []).forEach(add); Object.values(S.gear.eq || {}).forEach(e => Object.values(e).forEach(add)); }
  for (const s of S.loot || []) { const f = LOOT[s.id]; if (f?.kind === 'keep') c.keep[s.id] = 1; }
  for (const x of RECIPES) if (x.known) c.rec[x.id] = 1;
  return c;
}
function collSum() {          // what the collection alone gives, before the cap
  const t = { atk: 0, mp: 0, hp: 0 }, c = collScan(); if (!c) return t;
  for (const key in c.gear) { const [id, r, u] = key.split(':'); if (GEAR[id]) t[collGearStat(id)] += collGearVal(+r, +u); }
  for (const h of collHeroes()) if (c.hero[h.id]) t[collHeroStat(h)] += COLL_CHAR;
  for (const g of COLL_GROUPS) if (g.ids.every(id => c.hero[id])) t[g.stat] += COLL_GROUP(g.ids.length);
  for (const key in c.cos) { const [id, cid, l] = key.split(':'), h = collHeroes().find(x => x.id === id); if (h && collCos(h).some(x => x.id === cid)) t[collHeroStat(h)] += COLL_COS[l]; }
  t.hp = Object.keys(c.keep).length * COLL_KEEP + RECIPES.filter(x => c.rec[x.id]).length * COLL_RECIPE;
  return t;
}
function collBuff() {          // { atk, mp, hp } as applied; debug and collection share the cap, so they never stack
  const t = collSum();
  for (const k in t) t[k] = S.collMax ? COLL_MAX : Math.min(COLL_MAX, t[k]);
  return t;
}
