// Gear: the item list, rarity, the stat maths and the equipment bag operations (add, equip, unequip, merge, move from the loot bag).
// The Equip tab's gear screen (slots, bag grid, the item window) is in js/gearpage.js.
// Classic script, loaded after js/statmods.js and BEFORE js/adventure.js: heroBase() calls gearApply while the page loads, so this file must exist by then.
// Only the data below runs at load; everything that reads S, T, run or hero() runs later, from handlers and the run. Numbers are placeholders (rules in GAME_DESIGN 12).

const GSLOTS = ['weapon', 'off', 'head', 'armor', 'boots', 'acc'];
const GSLOT_NAME = { weapon: 'Weapon', off: 'Off-hand', head: 'Head', armor: 'Armor', boots: 'Boots', acc: 'Accessory' };
const GSLOT_IC = { weapon: 'sword', off: 'shield', head: 'head', armor: 'armor', boots: 'boots', acc: 'acc' };      // the faint icon of an empty slot
const GRAR = ['common', 'rare', 'epic', 'legendary'];          // rarity r = 0..3, the names and colors are the card rarities (RARITY in cards.js); Mythic gear is hand-made and not built
const GMERGE = [3, 4, 5];                                      // copies of the SAME item at rarity r that merge into rarity r + 1; Legendary does not merge. An UPGRADED item (made by merging) merges as many copies as its ORIGIN's rarity needs [DRAFT]
const GSCALE = [[1], [.9, 1], [.8, .9, 1], [.7, .8, .9, 1], [.7, .8, .9, 1, 1]];   // stat scale [current rarity][origin rarity]: natural = 1, a lower start = weaker, no floor [DRAFT numbers, one table]
const gearIcon = (id, r, o = r) => 'assets/items/gear/' + (GEAR[id].pic ? GEAR[id].pic + '_' + o + '.png' : GEAR[id].ic + '.svg');   // an item with `pic` shows its kind's picture of the rarity it STARTED at (assets/items/gear/<pic>_<tier>.png, tools/gear_sheets.py)
// Magical (rarity 4, above Legendary): never drops; only made from Legendaries plus the currency. Name, cost and copies are here.
const GMAGIC = { r: 4, name: 'Magical', color: '#12a9bd', currency: 'Aether Shards', cost: 1, copies: 3 };
const gearLook = it => it.r === GMAGIC.r ? GMAGIC.r : gearOrigin(it);      // picture: the starting rarity, a Magical item the fifth
const gearNeed = it => it.r === GMAGIC.r - 1 ? GMAGIC.copies : it.r < GMAGIC.r - 1 ? GMERGE[gearOrigin(it)] : 0;      // copies for the next rarity; 0 = cannot merge
const shards = () => S.shards || 0;
const gearOrigin = it => it.o == null ? it.r : it.o;           // the rarity an item started at (old saves and found items: the same as its rarity)
const gearUp = it => gearOrigin(it) < it.r;                    // upgraded = made by merging
// Stat values: Common Arc 1 value (the item's main, GMINI for a small stat) x rarity x arc tier x origin scale [DRAFT numbers]. A Common main is ONE upgrade level of that stat, so a natural Legendary (10 x) matches a full Arc 1 upgrade.
// One curve for every stat: Common x1, Rare x1.5, Epic x2.2; a natural Legendary is 10 x the Common value, or Epic x1.67 when that is more (late arcs). Magical = 2 x a natural Legendary.
const GMUL = [1, 1.5, 2.2], GLEG = 10, GEPIC_LEG = 1.67, GMAG_X = 2;
const GARC_MUL = [1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3];          // the gear tier of an arc (Arc 1..8); an item of a later arc than the last entry uses the last one (frozen)
function gearMul(r, t) {          // rarity and arc tier -> times a stat's Common Arc 1 value
  if (r === GMAGIC.r) return GMAG_X * gearMul(GMAGIC.r - 1, t);
  return r < 3 ? GMUL[r] * t : Math.max(GLEG, GMUL[2] * t * GEPIC_LEG);
}
// Arc drops: an item carries a = the arc it dropped in (0 = Arc 1) and, a weapon or shield, d = its design. Both are written only when not the default (a 0, d 1), so old saves load as Arc 1, design 1.
const GDESIGNS = 8;          // designs per weapon family; arc n drops designs 1 to n, so arcs past this one count as this one
const GNEW_W = 3;            // the arc's new design drops this many times as often as each older one [DRAFT]
const gearD = it => it.d || 1, gearA = it => it.a || 0;
const gearHasD = id => GEAR[id].slot === 'weapon' || GEAR[id].fam === 'shield';
const gearArcTxt = it => 'Arc ' + (gearA(it) + 1) + (gearHasD(it.id) ? ' · design ' + gearD(it) : '');
// One item out of a bag stack (copy j of it) or out of a slot (without the count): { id, r, o?, d?, a?, m?, s? }, s = its three small stats.
function gearCopy(s, j = 0) {
  const it = { id: s.id, r: s.r }, ms = s.c ? s.c[j] : s.s;
  if (gearUp(s)) it.o = s.o; if (s.d > 1) it.d = s.d; if (s.a) it.a = s.a; if (s.m) it.m = s.m; if (ms) it.s = ms.slice();
  return it;
}

// How each stat is given. pct = a share of the hero's BASE stat (before upgrades), added into the total as a flat amount (ATK and ATK points go to the higher of ATK and Magic Power);
// flat = plain points (Speed); pts = percentage points added to the stat; blk / blkP / blkM = a blocked share (both / Physical / Magical DEF), combined with the upgrades by diminishing returns.
// Thorns is card only, never on gear. rgn = Regen (a share of max HP healed at the start of each of your turns), ahl = Ally heal (a share of each ally's max HP, the same).
const GSTAT = {
  atk: { n: 'ATK', k: 'pct' }, atkf: { n: 'ATK points', k: 'pct' }, maxhp: { n: 'HP', k: 'pct' }, hpf: { n: 'HP points', k: 'pct' }, spd: { n: 'Speed', k: 'flat' },
  def: { n: 'DEF', k: 'blk' }, pdef: { n: 'Phys DEF', k: 'blkP' }, mdef: { n: 'Magic DEF', k: 'blkM' }, dr: { n: 'Dmg Red.', k: 'pts' }, block: { n: 'Block', k: 'pts' },
  crit: { n: 'Crit', k: 'pts' }, critDmg: { n: 'Crit dmg', k: 'pts' }, ppen: { n: 'Phys Pen', k: 'pts' }, mpen: { n: 'Magic Pen', k: 'pts' }, combo: { n: 'Combo', k: 'pts' },
  dodge: { n: 'Evasion', k: 'pts' }, acc: { n: 'Accuracy', k: 'pts' }, resil: { n: 'Resilience', k: 'pts' }, steal: { n: 'Lifesteal', k: 'pts' }, vamp: { n: 'Spellvamp', k: 'pts' },
  rgn: { n: 'Regen', k: 'pts' }, ahl: { n: 'Ally heal', k: 'pts' },
};
// The stat categories: a drop rolls a category of its item's pool with equal odds, then a stat of it [DRAFT].
const GCAT = { atk: ['atk', 'atkf'], hp: ['maxhp', 'hpf'], def: ['def', 'pdef', 'mdef'], defx: ['dr', 'block'], agi: ['spd', 'combo'], crit: ['crit', 'critDmg'], pen: ['ppen', 'mpen'],
  fin: ['dodge', 'resil', 'acc'], leech: ['steal', 'vamp'], heal: ['rgn', 'ahl'] };
const GCAT_ALL = Object.keys(GCAT);
// Pools by slot; an item row's `pool` (off-hands) overrides it. Speed rolls only on boots and accessories. [DRAFT]
const GPOOL = { weapon: ['atk', 'crit', 'pen', 'agi', 'fin', 'leech'], head: ['hp', 'def', 'defx', 'fin', 'heal'], armor: ['hp', 'def', 'defx', 'fin', 'heal'],
  boots: GCAT_ALL.filter(c => c !== 'heal'), acc: GCAT_ALL };
const GPOOL_OFFENSE = ['atk', 'crit', 'pen', 'fin'], GPOOL_DEFENSE = ['hp', 'def', 'defx', 'fin'];
// The one standard value of every small stat (Common, Arc 1) [DRAFT]. Any of these can be put on any item by swapping (Speed only on boots and accessories).
const GMINI = { atk: .012, atkf: .006, maxhp: .01, hpf: .005, spd: .2, def: .0025, pdef: .005, mdef: .005, dr: .0005, block: .001, crit: .002, critDmg: .008, ppen: .002, mpen: .003, combo: .003,
  dodge: .0005, acc: .0005, resil: .003, steal: .0005, vamp: .0005, rgn: .0005, ahl: .0005 };
const GSMALL = 3;                                                // small stats an item can have; gearOpen() of them are on
const GSWAP = { currency: 'Reforge Stones', cost: 1 };          // swapping a small stat; only from the debug menu for now
const reforge = () => S.reforge || 0;

// slot, fam (weapons and off-hands: the family a hero must be allowed to use; head / armor / boots / accessories fit every hero), ic = icon file in assets/items/gear/, pool = the categories its small stats roll from (default: the slot's),
// arc = its gear tier, main = [stat, Common Arc 1 amount], mini = the small stats of an item with none rolled (saves from before the rolls). Values of small stats: GMINI.
const GEAR = {
  short_bow:       { name: 'Bow',              slot: 'weapon', fam: 'bow',    ic: 'bow',     arc: 0, main: ['atk', .12],   mini: ['atkf', 'critDmg', 'crit'] },
  throwing_knives: { name: 'Dagger',           slot: 'weapon', fam: 'dagger', ic: 'dagger',  arc: 0, main: ['atk', .12],   mini: ['atkf', 'combo', 'crit'] },
  iron_sword:      { name: 'Spear',            slot: 'weapon', fam: 'spear',  ic: 'spear',   arc: 0, main: ['atk', .12],   mini: ['atkf', 'ppen', 'crit'] },       // a spear for the Blade Warden; the id stays so saves keep working
  spear:           { name: 'Spear',            slot: 'weapon', fam: 'spear',  ic: 'spear',   arc: 0, main: ['atk', .12],   mini: ['atkf', 'acc', 'crit'] },
  hand_axe:        { name: 'Axe',              slot: 'weapon', fam: 'axe',    ic: 'axe',     arc: 0, main: ['atk', .12],   mini: ['atkf', 'crit', 'ppen'] },
  cudgel:          { name: 'Cudgel',           slot: 'weapon', fam: 'cudgel', ic: 'cudgel',  arc: 0, main: ['atk', .12],   mini: ['atkf', 'ppen', 'crit'] },
  saber:           { name: 'Saber',            slot: 'weapon', fam: 'saber',  ic: 'saber',   arc: 0, main: ['atk', .12],   mini: ['atkf', 'crit', 'combo'] },
  staff:           { name: 'Staff',            slot: 'weapon', fam: 'staff',  ic: 'staff',   arc: 0, main: ['atk', .12],   mini: ['atkf', 'mpen', 'crit'] },
  sword:           { name: 'Sword',            slot: 'weapon', fam: 'sword',  ic: 'sword',   arc: 0, main: ['atk', .12],   mini: ['atkf', 'crit', 'ppen'] },
  wood_shield:     { name: 'Wooden Shield',    slot: 'off',    fam: 'shield', ic: 'shield',  arc: 0, main: ['def', .025],  mini: ['block', 'dodge', 'maxhp'], pool: GPOOL_DEFENSE },
  leather_quiver:  { name: 'Leather Quiver',   slot: 'off',    fam: 'quiver', ic: 'quiver', pic: 'quiver',  arc: 0, main: ['critDmg', .08], mini: ['crit', 'ppen', 'atk'], pool: GPOOL_OFFENSE },
  stone:           { name: 'Stone',            slot: 'off',    fam: 'stone',  pic: 'stone',                 arc: 0, main: ['def', .025], mini: ['mdef', 'resil', 'maxhp'], pool: GPOOL.head },
  combat_bracer:   { name: 'Combat Bracer',    slot: 'off',    fam: 'bracer', pic: 'bracer',                arc: 0, main: ['def', .025],  mini: ['atkf', 'combo', 'maxhp'], pool: ['atk', 'hp', 'def', 'defx', 'crit', 'pen', 'agi', 'fin', 'leech'] },
  emblem:          { name: 'Badge',            slot: 'off',    fam: 'emblem', pic: 'emblem',                arc: 0, main: ['combo', .03], mini: ['critDmg', 'dodge', 'atk'], pool: GPOOL_OFFENSE.concat('agi') },
  tome:            { name: 'Tome',             slot: 'off',    fam: 'tome',   pic: 'tome',                  arc: 0, main: ['mpen', .03],   mini: ['atk', 'crit', 'steal'], pool: ['atk', 'pen', 'fin', 'leech'] },
  orb:             { name: 'Orb',              slot: 'off',    fam: 'orb',    pic: 'orb',                   arc: 0, main: ['resil', .03],  mini: ['maxhp', 'block', 'rgn'], pool: ['hp', 'def', 'fin', 'heal'] },
  lucky_charm:     { name: 'Lucky Charm',      slot: 'off',    fam: 'charm',  ic: 'charm', pic: 'charm',   arc: 0, main: ['crit', .016], mini: ['critDmg', 'ppen', 'atk'] },   // every role's off-hand; its main is rolled (GCHARM), this row is the Crit one
  leather_cap:     { name: 'Leather Cap',      slot: 'head',   ic: 'head', pic: 'head',   arc: 0, main: ['maxhp', .1], mini: ['hpf', 'dodge', 'block'] },
  iron_helm:       { name: 'Iron Helm',        slot: 'head',   ic: 'head', pic: 'head',   arc: 0, main: ['maxhp', .1], mini: ['hpf', 'block', 'dodge'] },
  leather_vest:    { name: 'Leather Vest',     slot: 'armor',  ic: 'armor', pic: 'armor',  arc: 0, main: ['def', .025],  mini: ['pdef', 'dodge', 'hpf'] },
  chain_shirt:     { name: 'Chain Shirt',      slot: 'armor',  ic: 'armor', pic: 'armor',  arc: 0, main: ['def', .025],  mini: ['mdef', 'block', 'hpf'] },
  worn_boots:      { name: 'Worn Boots',       slot: 'boots',  ic: 'boots', pic: 'boots',  arc: 0, main: ['spd', 2],   mini: ['dodge', 'acc', 'combo'] },
  sturdy_boots:    { name: 'Sturdy Boots',     slot: 'boots',  ic: 'boots', pic: 'boots',  arc: 0, main: ['spd', 2],  mini: ['hpf', 'def', 'block'] },
  copper_ring:     { name: 'Copper Ring',      slot: 'acc',    ic: 'acc', pic: 'acc',    arc: 0, main: ['crit', .02],  mini: ['critDmg', 'combo', 'atk'] },
  bone_amulet:     { name: 'Bone Amulet',      slot: 'acc',    ic: 'acc', pic: 'acc',    arc: 0, main: ['steal', .005], mini: ['resil', 'maxhp', 'rgn'] },
};

// The Lucky Charm rolls its main stat when it drops: m = the group (none = crit). Its main is 0.8 x the normal main of that stat, its small stats too (GCHARM_X); they roll from the pool of that group.
const GCHARM_X = .8;
const GCHARM = { crit: { main: ['crit', .016], mini: ['critDmg', 'ppen', 'atk'], pool: GPOOL_OFFENSE }, hp: { main: ['maxhp', .08], mini: ['hpf', 'dodge', 'block'], pool: GPOOL_DEFENSE },
  atk: { main: ['atk', .096], mini: ['atkf', 'combo', 'crit'], pool: GPOOL_OFFENSE }, def: { main: ['def', .02], mini: ['pdef', 'resil', 'block'], pool: GPOOL_DEFENSE } };
const gearBase = (id, m) => id === 'lucky_charm' ? GCHARM[m || 'crit'] : GEAR[id];
const gearOpen = r => Math.min(r + 1, GSMALL);                                                                  // how many small stats are on: Common 1, Rare 2, Epic and above 3
const gearMinis = (id, it) => { const base = gearBase(id, it && it.m).mini; return base.map((x, i) => (it && it.s && it.s[i]) || x); };      // it.s = the rolled (or swapped) small stats
const gearCanSpd = id => GEAR[id].slot === 'boots' || GEAR[id].slot === 'acc';
const gearPool = (id, m) => id === 'lucky_charm' ? GCHARM[m || 'crit'].pool : GEAR[id].pool || GPOOL[GEAR[id].slot];
function gearRoll(id, m) {          // the three small stats of a new item: a category of its pool with equal odds, then a stat of it; never the main, never twice
  const main = gearBase(id, m).main[0], cats = gearPool(id, m).map(c => GCAT[c].filter(k => k !== main && (k !== 'spd' || gearCanSpd(id)))), out = [];
  while (out.length < GSMALL) {
    const open = cats.map(c => c.filter(k => !out.includes(k))).filter(c => c.length); if (!open.length) break;
    const c = open[Math.floor(Math.random() * open.length)]; out.push(c[Math.floor(Math.random() * c.length)]);
  }
  return out;
}
// the stats an item gives at rarity r: [{ stat, v }]; a = its arc (none = the item's own tier), it = the item (Charm main, its small stats)
function gearStats(id, r, o, a, it) {
  const d = GEAR[id], b = gearBase(id, it && it.m), t = GARC_MUL[Math.min(Math.max(d.arc, a || 0), GARC_MUL.length - 1)], sc = GSCALE[r][o == null ? r : o], x = d.fam === 'charm' ? GCHARM_X : 1;
  const out = [{ stat: b.main[0], v: b.main[1] * gearMul(r, t) * sc }], mini = gearMinis(id, it);
  for (let i = 0; i < gearOpen(r); i++) out.push({ stat: mini[i], v: GMINI[mini[i]] * gearMul(r, t) * sc * x });
  return out;
}
const gearAm = it => GARC_MUL[Math.min(Math.max(GEAR[it.id].arc, gearA(it)), GARC_MUL.length - 1)];      // the arc tier of an item
const gearPct = v => Math.round(v * 10000) / 100;
const gearLine = s => GSTAT[s.stat].k === 'flat' ? '+' + Math.round(s.v * 10) / 10 + ' ' + GSTAT[s.stat].n : '+' + gearPct(s.v) + '% ' + GSTAT[s.stat].n + (GSTAT[s.stat].k.startsWith('blk') ? ' blocked' : s.stat === 'rgn' || s.stat === 'ahl' ? ' per turn' : '');
const gearLines = (id, r, o, a, it) => gearStats(id, r, o, a, it).map(gearLine);
const gearRar = r => r === GMAGIC.r ? GMAGIC : RARITY[GRAR[r]];                          // { name, color, ... }
const gearLootId = (id, r, d = 1, a = 0, m) => 'g_' + id + '_' + r + (d > 1 || a ? '_' + d + '_' + a : '') + (m ? '_' + m : '');
const gearFams = h => {                  // the families a hero may use: his weapon families (h.fams), one role off-hand (the Shield when he holds one, else ROLES.off) and the Charm
  const r = ROLES[h.role] || {}, sh = h.shield != null ? h.shield : r.shield;      // a hero's own `shield` overrides the role
  return (h.fams || []).concat(sh ? 'shield' : r.off || [], 'charm');
};
const gearUse = (h, id) => !GEAR[id].fam || gearFams(h).includes(GEAR[id].fam);

// In the loot bag gear is an entry of kind 'gear' (one per item and rarity), so it stacks and shows like any loot but has no sell / scrap / discard.
for (const id in GEAR) for (let r = 0; r < GRAR.length; r++) for (let a = 0; a < GDESIGNS; a++) for (let d = 1; d <= (gearHasD(id) ? a + 1 : 1); d++) for (const m of id === 'lucky_charm' ? ['', 'hp', 'atk', 'def'] : ['']) {
  LOOT[gearLootId(id, r, d, a, m)] = { name: GEAR[id].name + ' (' + gearRar(r).name + (a ? ', Arc ' + (a + 1) : '') + ')', icon: gearIcon(id, r), kind: 'gear', gear: Object.assign({ id, r, d, a }, m && { m }), v: d > 1 || a > 0 || !!m,      // v = a variant (the debug loot list skips these)
    info: GSLOT_NAME[GEAR[id].slot] + (GEAR[id].fam ? ' · ' + GEAR[id].fam : '') + ' · ' + gearArcTxt({ id, d, a }) + '. Moves to your equipment when the run ends.<br>' + gearLine(gearStats(id, r, r, a, { m })[0]) + '<br>Its small stats are rolled when it moves to your equipment.' };
}

// Adds the equipped gear of hero h to p (his stats after upgrades); b0 = his base stats before upgrades. Called at the end of heroBase().
function gearApply(p, h, b0) {
  const eq = (S.gear && S.gear.eq[h.id]) || {}, blk = [], blkP = [], blkM = [], mk = b0.mp > b0.atk ? 'mp' : 'atk';      // ATK goes to the higher of ATK and Magic Power, never both
  for (const sl of GSLOTS) {
    const it = eq[sl]; if (!it || !GEAR[it.id]) continue;
    for (const { stat, v } of gearStats(it.id, it.r, it.o, it.a, it)) {
      const k = GSTAT[stat].k;
      if (k === 'pct') { if (stat === 'atk' || stat === 'atkf') p[mk] += b0[mk] * v; else p.maxhp += b0.maxhp * v; }
      else if (k === 'flat') p.spd += v;
      else if (stat === 'dr') p.dr = 1 - (1 - (p.dr || 0)) * (1 - v);
      else if (k === 'pts') p[stat] = (p[stat] || 0) + v;
      else (k === 'blk' ? blk : k === 'blkP' ? blkP : blkM).push(v);
    }
  }
  const K = kNow();
  for (const [k, extra] of [['def', blkP], ['mdef', blkM]]) {          // blocked share: 1 - (1 - upgrades) x (1 - gear), turned back into DEF points of this arc's K
    const all = blk.concat(extra); if (!all.length) continue;
    const g = 1 - all.reduce((a, v) => a * (1 - v), 1), s = p[k] / (p[k] + K), s2 = 1 - (1 - s) * (1 - g); p[k] = s2 / (1 - s2) * K;
  }
}

// ---------- the equipment bag: S.gear = { bag: [{ id, r, n, c, o?, d?, a?, m? }], eq: { heroId: { weapon: { id, r, o?, d?, a?, m?, s? }, ... } } } ----------
// A bag stack holds n copies of one item; c = the small stats of each copy ([stat, stat, stat], or null for a copy from before the rolls). A worn item keeps its own s.
// m = the Charm's rolled group. o = the origin rarity, written only on an upgraded item (made by merging); without it the item started at its rarity.
// Stacks are split by item, rarity, origin, arc, design and Charm main (not by small stats). equipSlots() stacks (T.EQUIP_SLOTS at first, bigger with gearGrow), T.EQUIP_STACK per stack. Gear can only be changed between runs (no run active).
const GEAR_LOCK = 'Gear can only be changed between runs.', GEAR_FULL = 'Your equipment bag is full.';
// Bag size: T.EQUIP_SLOTS at first, +T.EQUIP_STEP slots for each extension bought with coins (S.eqBuy = how many), at most T.EQUIP_MAX. Any time, also in a run. [DRAFT prices]
const GBAG_PRICE = [1000, 5000, 10000];
const equipSlots = () => Math.min(T.EQUIP_MAX, T.EQUIP_SLOTS + T.EQUIP_STEP * (S.eqBuy || 0));
const equipNext = () => (S.eqBuy || 0) < GBAG_PRICE.length && equipSlots() < T.EQUIP_MAX ? GBAG_PRICE[S.eqBuy || 0] : 0;      // the price of the next extension, 0 = as big as it gets
function gearGrow() {
  const c = equipNext(); if (!c) return 'Your equipment bag is as big as it gets.';
  if (S.coins < c) return 'You need ' + c + ' coins.';
  S.coins -= c; S.eqBuy = (S.eqBuy || 0) + 1; return '';
}
function gearNorm() {          // old saves: a stack carried one swapped list for all its copies; now every copy has its own
  for (const s of S.gear.bag) { if (!s.c || s.c.length !== s.n) s.c = Array.from({ length: s.n }, (_, i) => (s.c && s.c[i]) || (s.s ? s.s.slice() : null)); delete s.s; }
}
function gearAdd(id, r, n, o = r, d = 1, a = 0, x = {}) {      // returns how many fit; x = an item whose m and s the copies take (without s every copy rolls its own small stats)
  gearNorm();
  let put = 0;
  while (put < n) {
    let s = S.gear.bag.find(s => s.id === id && s.r === r && gearOrigin(s) === o && gearD(s) === d && gearA(s) === a && (s.m || '') === (x.m || '') && s.n < T.EQUIP_STACK);
    if (!s) { if (S.gear.bag.length >= equipSlots()) break; s = { id, r, n: 0, c: [] }; if (o < r) s.o = o; if (d > 1) s.d = d; if (a) s.a = a; if (x.m) s.m = x.m; S.gear.bag.push(s); }
    s.c.push(x.s ? x.s.slice() : gearRoll(id, x.m)); s.n++; put++;
  }
  return put;
}
const gearPut = it => gearAdd(it.id, it.r, 1, gearOrigin(it), gearD(it), gearA(it), Object.assign({}, it, { s: gearMinis(it.id, it) }));      // an old item keeps the small stats it had
function gearTake(i, j = 0) { const s = S.gear.bag[i]; s.c.splice(j, 1); s.n--; if (s.n <= 0) S.gear.bag.splice(i, 1); }
// the three actions return '' when they worked, else the text to show
function gearEquip(h, i, j = 0) {                      // copy j of bag stack i onto hero h; what was in that slot goes back to the bag
  gearNorm();
  if (run) return GEAR_LOCK;
  const s = S.gear.bag[i]; if (!s) return '';
  if (!gearUse(h, s.id)) return h.name + ' cannot use this.';
  const it = gearCopy(s, j), eq = S.gear.eq[h.id] = S.gear.eq[h.id] || {}, sl = GEAR[s.id].slot, old = eq[sl];
  gearTake(i, j);
  if (old && !gearPut(old)) { gearPut(it); return GEAR_FULL; }
  eq[sl] = it; return '';
}
function gearUnequip(h, sl) {
  if (run) return GEAR_LOCK;
  const eq = S.gear.eq[h.id] || {}, it = eq[sl]; if (!it) return '';
  if (!gearPut(it)) return GEAR_FULL;
  delete eq[sl]; return '';
}
// copies that merge together: the same item, rarity, origin and arc; the designs may differ [DRAFT: the arc must match]
const gearTwin = (s, t) => t.id === s.id && t.r === s.r && gearOrigin(t) === gearOrigin(s) && gearA(t) === gearA(s);
const gearMergeCount = s => S.gear.bag.reduce((n, t) => n + (gearTwin(s, t) ? t.n : 0), 0);
function gearMerge(i, j = 0) {                 // gearNeed() copies become one of the next rarity; copy j of the tapped stack is the base (its look, small stats, Charm main), then the rest of that stack. Legendary -> Magical also costs the currency
  gearNorm();
  if (run) return GEAR_LOCK;
  const s = S.gear.bag[i]; if (!s || !gearNeed(s) || gearMergeCount(s) < gearNeed(s)) return '';
  const cost = s.r === GMAGIC.r - 1 ? GMAGIC.cost : 0;
  if (shards() < cost) return 'You need ' + cost + ' ' + GMAGIC.currency + '.';
  const before = JSON.stringify(S.gear.bag), base = gearCopy(s, j);
  let need = gearNeed(s);
  const take = (t, k) => { t.c.splice(k, 1); t.n--; need--; };
  take(s, j);
  for (const t of [s, ...S.gear.bag.filter(t => t !== s && gearTwin(s, t))]) while (need > 0 && t.n > 0) take(t, 0);
  S.gear.bag = S.gear.bag.filter(t => t.n > 0);
  if (!gearAdd(s.id, s.r + 1, 1, gearOrigin(s), gearD(s), gearA(s), { m: s.m, s: gearMinis(s.id, base) })) { S.gear.bag = JSON.parse(before); return GEAR_FULL; }
  if (cost) S.shards = shards() - cost;
  return '';
}
// ---------- swapping a small stat for any other gear stat (the main never changes, no stat twice; Speed only on boots and accessories) ----------
function gearSwapList(it, i) {          // what small stat i can become
  const mini = gearMinis(it.id, it), main = gearBase(it.id, it.m).main[0];
  return Object.keys(GMINI).filter(k => k !== main && !mini.slice(0, gearOpen(it.r)).includes(k) && (k !== 'spd' || gearCanSpd(it.id)));
}
// sel = { slot } (worn) or { i, j } (copy j of a bag stack). Returns { err } or { sel }.
function gearSwap(h, sel, i, stat) {
  gearNorm();
  if (run) return { err: GEAR_LOCK };
  const st = sel.slot ? null : S.gear.bag[sel.i], src = sel.slot ? (S.gear.eq[h.id] || {})[sel.slot] : st && gearCopy(st, sel.j || 0);
  if (!src || i >= gearOpen(src.r) || !gearSwapList(src, i).includes(stat)) return { err: '' };
  if (reforge() < GSWAP.cost) return { err: 'You need ' + GSWAP.cost + ' ' + GSWAP.currency + '.' };
  const mini = gearMinis(src.id, src), j = mini.indexOf(stat);
  if (j >= 0) mini[j] = mini[i];          // it was the still locked stat: the two trade places
  mini[i] = stat;
  if (sel.slot) S.gear.eq[h.id][sel.slot] = Object.assign(gearCopy(src), { s: mini }); else st.c[sel.j || 0] = mini;
  S.reforge = reforge() - GSWAP.cost;
  return { sel };
}

// When a run ends (win, defeat, abandon) the gear of the loot bag moves to the equipment bag. What does not fit stays in the loot bag. Returns a note (html) for the end window, '' when everything moved.
// A Boss Challenge moves nothing.
function gearHome() {
  if (chal || !S.loot.some(s => LOOT[s.id] && LOOT[s.id].kind === 'gear')) return '';
  let left = 0;
  for (const s of S.loot) { const f = LOOT[s.id]; if (!f || f.kind !== 'gear') continue; s.n -= gearAdd(f.gear.id, f.gear.r, s.n, f.gear.r, f.gear.d, f.gear.a, f.gear); left += s.n; }
  S.loot = S.loot.filter(s => s.n > 0); renderLoot(); if (typeof renderGear === 'function') renderGear(); save();
  return left ? '<br>' + left + ' gear stays in your loot bag: your equipment bag is full.' : '';
}

// ---------- drops (the adventure) ----------
// Rarity weights (Common, Rare, Epic, Legendary) by arc; an arc past the last row uses the last row. The item is picked evenly from the items of the newest gear tier that exists (GEAR_TOP).
const GEAR_DROP = [[95, 5, 0, 0], [89, 10, 1, 0], [75, 20, 5, 0], [59, 30, 10, 1], [43, 40, 15, 2], [27, 50, 20, 3], [16, 60, 20, 4], [0, 75, 20, 5]];      // Arc 1..8; Arc 9 and later repeat Arc 8 for now (to be decided)
const GEAR_TOP = Math.max(...Object.values(GEAR).map(d => d.arc));
function rollDesign(a) {          // one of designs 1 to a + 1, the newest GNEW_W times as often
  const n = Math.min(a + 1, GDESIGNS), x = Math.random() * (n - 1 + GNEW_W);
  return x < n - 1 ? 1 + Math.floor(x) : n;
}
function rollGear(arc) {          // one random piece of gear for an arc: { id, r, d?, a? }
  const w = GEAR_DROP[Math.min(arc, GEAR_DROP.length - 1)], pool = Object.keys(GEAR).filter(id => GEAR[id].arc === Math.min(arc, GEAR_TOP));       // every item drops, even one no hero can use (GAME_DESIGN 12)
  let x = Math.random() * w.reduce((a, b) => a + b, 0), r = 0; for (; r < w.length - 1; r++) if ((x -= w[r]) < 0) break;
  const g = { id: pool[Math.floor(Math.random() * pool.length)], r }, a = Math.min(arc, GDESIGNS - 1), d = gearHasD(g.id) ? rollDesign(a) : 1;
  if (d > 1) g.d = d; if (a) g.a = a;
  if (g.id === 'lucky_charm') { const m = Object.keys(GCHARM)[Math.floor(Math.random() * 4)]; if (m !== 'crit') g.m = m; }
  return g;
}
function findGear(p) {            // a piece of gear with chance p into the loot bag; returns the log text, '' when nothing dropped (a Boss Challenge drops nothing)
  if (chal || Math.random() >= p) return '';
  const g = rollGear(S.arc), put = addLoot(gearLootId(g.id, g.r, g.d, g.a, g.m), 1);
  if (put) Scene.float('+gear', gearRar(g.r).color, 'hero');
  return put ? 'You found ' + GEAR[g.id].name + ' (' + gearRar(g.r).name + (g.a ? ', Arc ' + (g.a + 1) : '') + ').' : 'You found gear, but your loot bag is full.';
}
