// Gear: the item list, rarity, the stat maths and the equipment bag operations (add, equip, unequip, upgrade, dismantle, move from the loot bag).
// The Equip tab's gear screen (slots, bag grid, the item window) is in js/menus/gearpage.js.
// Classic script, loaded after js/heroes/statmods.js and BEFORE js/adventure/adventure.js: heroBase() calls gearApply while the page loads, so this file must exist by then.
// Only the data below runs at load; everything that reads S, T, run or hero() runs later, from handlers and the run. Numbers are placeholders (rules in GAME_DESIGN 5).

const GSLOTS = ['weapon', 'off', 'head', 'armor', 'boots', 'acc'];
const GSLOT_NAME = { weapon: 'Weapon', off: 'Off-hand', head: 'Head', armor: 'Armor', boots: 'Boots', acc: 'Accessory' };
const GSLOT_IC = { weapon: 'sword', off: 'shield', head: 'head', armor: 'armor', boots: 'boots', acc: 'acc' };      // the faint icon of an empty slot
const GRAR = ['common', 'rare', 'epic', 'legendary'];          // rarity r = 0..3, the names and colors are the card rarities (RARITY in cards.js); Mythic gear is hand-made and not built
const gearIcon = (id, r, o = r) => 'assets/items/gear/' + (GEAR[id].pic ? GEAR[id].pic + '_' + o + '.png' : GEAR[id].ic + '.svg');   // an item with `pic` shows its kind's picture of the rarity it STARTED at (assets/items/gear/<pic>_<tier>.png, tools/gear_sheets.py)
// Upgrades +0 to +5 (it.u, written only above 0). +1 to +5 cost 1 to 5 stones: Normal for Common and Rare, Superior for Epic and Legendary. A Legendary's +5 also costs Aether Shards and gives the fifth picture.
const GUP = [1, 1.4, 1.8, 2.2, 2.6, 3], GUP_MAX = 5, GSHARD_COST = 1;          // GUP = times the +0 main stat [DRAFT]
const gearU = it => it.u || 0;
const GSTONE = { stoneN: 'Normal Stones', stoneS: 'Superior Stones' }, gearStone = r => r < 2 ? 'stoneN' : 'stoneS';
const shards = () => S.shards || 0, stones = k => S[k] || 0, frags = () => S.frags || 0;
const GFRAG = 10;                                                               // Reforge fragments that make 1 Reforge Stone
const GDIS = [{ stoneN: 1 }, { stoneN: 2 }, { stoneS: 1 }, { stoneS: 2, frags: 1 }];      // what dismantling gives, by rarity
// `o` = the rarity a once merged item started at. Merging is gone: it only picks the picture now.
const gearOrigin = it => it.o == null ? it.r : it.o;
const gearLook = it => it.r === 3 && gearU(it) === GUP_MAX ? 4 : gearOrigin(it);
// Stat values [DRAFT]. Main: the Legendary +0 value x the rarity's share x the upgrade step. Small stats: fixed by rarity, not upgraded. No scaling by arc.
const GMAIN = { atk: .125, atkf: 18, maxhp: .15, hpf: 135, def: .045, mdef: .045, crit: .125 / 3, critDmg: .25, spd: 20, aspd: .2 };
const GUPSPD = [1, 1.1, 1.2, 1.3, 1.4, 1.5];          // both speeds' own upgrade steps: Legendary 20 to 30
const GSHARE = [.4, .4, .7, 1], GSHARE_DEF = [1 / 3, 1 / 3, .58, 1];
const GSMALLV = { atkf: [1, 2, 4, 6], atk: [.0135, .018, .0315, .045], hpf: [12, 16, 28, 48], maxhp: [.0135, .018, .0315, .054],
  def: [.0054, .0072, .0126, .0216], mdef: [.0054, .0072, .0126, .0216], crit: [.0045, .006, .0105, .015], critDmg: [.027, .036, .063, .09], spd: [3, 4, 6, 8], aspd: [.03, .04, .06, .08] };          // these are all the stats gear has
// Older small stats outside the list count as these (read through gearMinis, saves are not rewritten). Movement Speed exists on boots only, Attack Speed on accessories only.
const GCONV = { ppen: 'atk', mpen: 'atk', combo: 'atk', acc: 'atk', pdef: 'def', dr: 'def', block: 'def', dodge: 'def', resil: 'def', rgn: 'maxhp', ahl: 'maxhp', steal: 'maxhp', vamp: 'maxhp' };
const gConv = (id, k) => k === 'spd' && GEAR[id].slot !== 'boots' ? 'atk' : GCONV[k] || k;
const GDESIGNS = 8;          // designs per weapon family; arc n drops designs 1 to n, so arcs past this one count as this one
const GNEW_W = 3;            // the arc's new design drops this many times as often as each older one [DRAFT]
// Arc drops: an item carries a = the arc it dropped in (0 = Arc 1) and, a weapon or shield, d = its design. Both are written only when not the default (a 0, d 1), so old saves load as Arc 1, design 1.
const gearD = it => it.d || 1, gearA = it => it.a || 0;
const gearHasD = id => GEAR[id].slot === 'weapon' || GEAR[id].fam === 'shield';
const gearArcTxt = it => 'Arc ' + (gearA(it) + 1) + (gearHasD(it.id) ? ' · design ' + gearD(it) : '');
// One item out of a bag stack (copy j of it) or out of a slot (without the count): { id, r, u?, o?, d?, a?, m?, s? }, s = its three small stats.
function gearCopy(s, j = 0) {
  const it = { id: s.id, r: s.r }, ms = s.c ? s.c[j] : s.s;
  if (s.p) it.p = s.p; if (s.q) it.q = s.q; if (s.l) it.l = 1; if (s.u) it.u = s.u; if (gearOrigin(s) !== s.r) it.o = s.o; if (s.d > 1) it.d = s.d; if (s.a) it.a = s.a; if (s.m) it.m = s.m; if (ms) it.s = ms.slice();
  return it;
}

// How each stat is given. pct = a percentage of ATK or HP (level value + flat points); ATK goes to the higher of ATK and Magic Power;
// flat = plain points (ATK points, HP points, Movement Speed); pts = percentage points added to the stat; blk / blkP / blkM = a blocked share (both / Physical / Magical DEF), combined with the upgrades by diminishing returns.
// Thorns is card only, never on gear. rgn = Regen (a share of max HP healed at the start of each of your turns), ahl = Ally heal (a share of each ally's max HP, the same).
const GSTAT = {
  atk: { n: 'ATK', k: 'pct' }, atkf: { n: 'ATK', k: 'flat' }, maxhp: { n: 'HP', k: 'pct' }, hpf: { n: 'HP', k: 'flat' }, spd: { n: 'Movement Speed', k: 'flat' }, aspd: { n: 'Attack Speed', k: 'pts' },
  def: { n: 'DEF', k: 'blk' }, pdef: { n: 'Phys DEF', k: 'blkP' }, mdef: { n: 'Magic DEF', k: 'blkM' }, dr: { n: 'Dmg Red.', k: 'pts' }, block: { n: 'Block', k: 'pts' },
  crit: { n: 'Crit', k: 'pts' }, critDmg: { n: 'Crit dmg', k: 'pts' }, ppen: { n: 'Phys Pen', k: 'pts' }, mpen: { n: 'Magic Pen', k: 'pts' }, combo: { n: 'Combo', k: 'pts' },
  dodge: { n: 'Evasion', k: 'pts' }, acc: { n: 'Accuracy', k: 'pts' }, resil: { n: 'Resilience', k: 'pts' }, steal: { n: 'Lifesteal', k: 'pts' }, vamp: { n: 'Spellvamp', k: 'pts' },
  rgn: { n: 'Regen', k: 'pts' }, ahl: { n: 'Ally heal', k: 'pts' },
};
const GSMALL = 3;                                                // small stats an item can have; gearOpen() of them are on
const GSWAP = { currency: 'Reforge Stones', cost: 1, main: 3 };          // swapping a small stat (cost) or a Legendary's second main (main); only from the debug menu for now
const reforge = () => S.reforge || 0;

// slot, fam (weapons and off-hands: the family a hero must be allowed to use; head / armor / boots / accessories fit every hero), ic = icon file in assets/items/gear/, 
// arc = the arc it first drops in, main = its main stat (value: GMAIN), mini = the small stats of an item with none rolled (saves from before the rolls). Values of small stats: GSMALLV.
const GEAR = {
  short_bow:       { name: 'Bow',              slot: 'weapon', fam: 'bow',    ic: 'bow',     arc: 0, main: 'atk',   mini: ['atkf', 'critDmg', 'crit'] },
  throwing_knives: { name: 'Dagger',           slot: 'weapon', fam: 'dagger', ic: 'dagger',  arc: 0, main: 'atk',   mini: ['atkf', 'combo', 'crit'] },
  iron_sword:      { name: 'Spear',            slot: 'weapon', fam: 'spear',  ic: 'spear',   arc: 0, main: 'atk',   mini: ['atkf', 'ppen', 'crit'] },       // a spear for the Blade Warden; the id stays so saves keep working
  spear:           { name: 'Spear',            slot: 'weapon', fam: 'spear',  ic: 'spear',   arc: 0, main: 'atk',   mini: ['atkf', 'acc', 'crit'] },
  hand_axe:        { name: 'Axe',              slot: 'weapon', fam: 'axe',    ic: 'axe',     arc: 0, main: 'atk',   mini: ['atkf', 'crit', 'ppen'] },
  cudgel:          { name: 'Cudgel',           slot: 'weapon', fam: 'cudgel', ic: 'cudgel',  arc: 0, main: 'atk',   mini: ['atkf', 'ppen', 'crit'] },
  saber:           { name: 'Saber',            slot: 'weapon', fam: 'saber',  ic: 'saber',   arc: 0, main: 'atk',   mini: ['atkf', 'crit', 'combo'] },
  staff:           { name: 'Staff',            slot: 'weapon', fam: 'staff',  ic: 'staff',   arc: 0, main: 'atk',   mini: ['atkf', 'mpen', 'crit'] },
  sword:           { name: 'Sword',            slot: 'weapon', fam: 'sword',  ic: 'sword',   arc: 0, main: 'atk',   mini: ['atkf', 'crit', 'ppen'] },
  wood_shield:     { name: 'Wooden Shield',    slot: 'off',    fam: 'shield', ic: 'shield',  arc: 0, main: 'def',  mini: ['block', 'dodge', 'maxhp'] },
  leather_quiver:  { name: 'Leather Quiver',   slot: 'off',    fam: 'quiver', ic: 'quiver', pic: 'quiver',  arc: 0, main: 'atk', mini: ['crit', 'ppen', 'atk'] },
  stone:           { name: 'Stone',            slot: 'off',    fam: 'stone',  pic: 'stone',                 arc: 0, main: 'maxhp', mini: ['mdef', 'resil', 'maxhp'] },
  combat_bracer:   { name: 'Combat Bracer',    slot: 'off',    fam: 'bracer', pic: 'bracer',                arc: 0, main: 'atk',  mini: ['atkf', 'combo', 'maxhp'] },
  emblem:          { name: 'Badge',            slot: 'off',    fam: 'emblem', pic: 'emblem',                arc: 0, main: 'atk', mini: ['critDmg', 'dodge', 'atk'] },
  tome:            { name: 'Tome',             slot: 'off',    fam: 'tome',   pic: 'tome',                  arc: 0, main: 'atk',   mini: ['atk', 'crit', 'steal'] },
  orb:             { name: 'Orb',              slot: 'off',    fam: 'orb',    pic: 'orb',                   arc: 0, main: 'maxhp',  mini: ['maxhp', 'block', 'rgn'] },
  lucky_charm:     { name: 'Lucky Charm',      slot: 'off',    fam: 'charm',  ic: 'charm', pic: 'charm',   arc: 0, main: 'crit', mini: ['critDmg', 'ppen', 'atk'] },   // every role's off-hand; its main is rolled (GCHARM), this row is the Crit one
  leather_cap:     { name: 'Leather Cap',      slot: 'head',   ic: 'head', pic: 'head',   arc: 0, main: 'maxhp', mini: ['hpf', 'dodge', 'block'] },
  iron_helm:       { name: 'Iron Helm',        slot: 'head',   ic: 'head', pic: 'head',   arc: 0, main: 'maxhp', mini: ['hpf', 'block', 'dodge'] },
  leather_vest:    { name: 'Leather Vest',     slot: 'armor',  ic: 'armor', pic: 'armor',  arc: 0, main: 'def',  mini: ['pdef', 'dodge', 'hpf'] },
  chain_shirt:     { name: 'Chain Shirt',      slot: 'armor',  ic: 'armor', pic: 'armor',  arc: 0, main: 'def',  mini: ['mdef', 'block', 'hpf'] },
  worn_boots:      { name: 'Worn Boots',       slot: 'boots',  ic: 'boots', pic: 'boots',  arc: 0, main: 'spd',   mini: ['dodge', 'acc', 'combo'] },
  sturdy_boots:    { name: 'Sturdy Boots',     slot: 'boots',  ic: 'boots', pic: 'boots',  arc: 0, main: 'spd',  mini: ['hpf', 'def', 'block'] },
  copper_ring:     { name: 'Copper Ring',      slot: 'acc',    ic: 'acc', pic: 'acc',    arc: 0, main: 'crit',  mini: ['critDmg', 'combo', 'atk'] },
  bone_amulet:     { name: 'Bone Amulet',      slot: 'acc',    ic: 'acc', pic: 'acc',    arc: 0, main: 'critDmg', mini: ['resil', 'maxhp', 'rgn'] },
};

// The Lucky Charm rolls its main stat when it drops: m = the group (none = crit). Its main is 0.8 x the normal main of that stat, its small stats too (GCHARM_X); they roll from the pool of that group.
const GCHARM_X = .8;
const GCHARM = { crit: { main: 'crit', mini: ['critDmg', 'ppen', 'atk'] }, hp: { main: 'maxhp', mini: ['hpf', 'dodge', 'block'] },
  atk: { main: 'atk', mini: ['atkf', 'combo', 'crit'] }, def: { main: 'def', mini: ['pdef', 'resil', 'block'] } };
// Named Legendaries [DRAFT names]: two per weapon and off-hand, items of their own (id <base>_n1 / _n2). base = the plain item whose art and stats they use,
// p = the starting second main, tint = placeholder look until each has its own art. The Charm versions have a fixed main instead of a rolled one.
const GNAMED = {
  short_bow: [['Thornsong', 'atk'], ['Palewind', 'critDmg']],          throwing_knives: [['Nightneedle', 'critDmg'], ['Red Whisper', 'atk']],
  spear: [['Oathkeeper', 'atk'], ['Longwatch', 'atkf']],               hand_axe: [['Gravebiter', 'atkf'], ['Emberfall', 'critDmg']],
  cudgel: [['Bonebreaker', 'atk'], ['Old Judge', 'atkf']],             saber: [['Moonreave', 'critDmg'], ['Salt Fang', 'atk']],
  staff: [['Hollow Star', 'atk'], ['Dusk Lantern', 'critDmg']],        sword: [['Kingsorrow', 'atkf'], ['Dawnedge', 'atk']],
  wood_shield: [['Wardwall', 'maxhp'], ['Mirror Oak', 'mdef']],        leather_quiver: [['Hawk Quiver', 'crit'], ['Ashfletch', 'critDmg']],
  stone: [['Heartstone', 'hpf'], ['Tidestone', 'critDmg']],            combat_bracer: [['Ironknuckle', 'atkf'], ['Viper Coil', 'crit']],
  emblem: [['Black Badge', 'critDmg'], ['Silver Badge', 'atk']],       tome: [['Ninth Psalm', 'atk'], ['Drowned Ledger', 'crit']],
  orb: [['Deep Eye', 'maxhp'], ['Storm Glass', 'crit']],               lucky_charm: [['Gambler\'s Knot', 'critDmg'], ['Widow\'s Token', 'hpf', 'hp']],
};
const GTINT = ['sepia(1) saturate(4) hue-rotate(-40deg)', 'sepia(1) saturate(3) hue-rotate(170deg)'];
for (const base in GNAMED) GNAMED[base].forEach(([name, p, m], i) => {
  GEAR[base + '_n' + (i + 1)] = Object.assign({}, GEAR[base], m && { main: GCHARM[m].main, mini: GCHARM[m].mini }, { name, p, base, tint: GTINT[i] });
});
const gearBaseIds = () => Object.keys(GEAR).filter(id => !GEAR[id].base);          // the plain items, without the named ones
const gearTint = id => GEAR[id].tint || '';
const gearBase = (id, m) => id === 'lucky_charm' ? GCHARM[m || 'crit'] : GEAR[id];
const gearOpen = r => Math.min(r + 1, GSMALL);                                                                  // how many small stats are on: Common 1, Rare 2, Epic and above 3
const gearMinis = (id, it) => { const base = gearBase(id, it && it.m).mini; return base.map((x, i) => gConv(id, (it && it.s && it.s[i]) || x)); };      // it.s = the rolled (or swapped) small stats
// An item's stat pool: what a Legendary's second main can be and what small stats roll from and swap to. The first entry is the second main of an item without one.
function gearPool(id, m) {
  const slot = GEAR[id].slot, main = gearBase(id, m).main;
  if (slot === 'weapon') return ['atk', 'atkf', 'critDmg'];
  if (slot === 'boots') return ['maxhp', 'def', 'mdef', 'spd'];
  if (slot === 'acc') return ['atk', 'maxhp', 'crit', 'critDmg', 'aspd'];
  if (slot === 'off' && (main === 'atk' || main === 'crit')) return ['atk', 'atkf', 'crit', 'critDmg'];
  if (slot === 'off' && main === 'maxhp') return ['maxhp', 'hpf', 'crit', 'critDmg'];
  return ['maxhp', 'hpf', 'def', 'mdef'];
}
const gearPick = a => a[Math.floor(Math.random() * a.length)];
const gearRoll = (id, m) => Array.from({ length: GSMALL }, () => gearPick(gearPool(id, m)));      // the three small stats of a new item; they can repeat and can match a main
const gearP = it => { if (it.r !== 3) return null; const p = gearPool(it.id, it.m); return p.includes(it.p) ? it.p : GEAR[it.id].p || p[0]; };      // it.p = a Legendary's second main
const gearMainV = (id, it, k, u) => ({ stat: k, v: GMAIN[k] * (k === 'def' || k === 'mdef' ? GSHARE_DEF : GSHARE)[it.r] * (k === 'spd' || k === 'aspd' ? GUPSPD : GUP)[u] * (GEAR[id].fam === 'charm' ? GCHARM_X : 1) });
const gearMain = (id, it, u = gearU(it)) => gearMainV(id, it, gearBase(id, it.m).main, u);
const gearSmall = (id, k, r) => GSMALLV[k][r] * (GEAR[id].fam === 'charm' ? GCHARM_X : 1);
// the stats of one item (a copy or a worn item): [{ stat, v }], the main first, a Legendary's second main (m2), then its open small stats
function gearStats(it) {
  const mini = gearMinis(it.id, it), out = [gearMain(it.id, it)], p = gearP(it);
  if (p) out.push(Object.assign(gearMainV(it.id, it, p, gearU(it)), { m2: 1 }));
  for (let i = 0; i < gearOpen(it.r); i++) out.push({ stat: mini[i], v: gearSmall(it.id, mini[i], it.r) });
  return out;
}
const gearPct = v => Math.round(v * 10000) / 100;
const gearNum = s => GSTAT[s.stat].k === 'flat' ? String(Math.round(s.v * 10) / 10) : gearPct(s.v) + '%';
const gearLine = s => GSTAT[s.stat].k === 'flat' ? '+' + gearNum(s) + ' ' + GSTAT[s.stat].n : '+' + gearPct(s.v) + '% ' + GSTAT[s.stat].n + (GSTAT[s.stat].k.startsWith('blk') ? ' blocked' : s.stat === 'rgn' || s.stat === 'ahl' ? ' per turn' : '');
const gearLines = it => gearStats(it).map(gearLine);
const gearRar = r => RARITY[GRAR[r]];                                                     // { name, color, ... }
const gearLootId = (id, r, d = 1, a = 0, m) => 'g_' + id + '_' + r + (d > 1 || a ? '_' + d + '_' + a : '') + (m ? '_' + m : '');
const gearFams = h => {                  // the families a hero may use: his weapon families (h.fams), one role off-hand (the Shield when he holds one, else ROLES.off) and the Charm
  const r = ROLES[h.role] || {}, sh = h.shield != null ? h.shield : r.shield;      // a hero's own `shield` overrides the role
  return (h.fams || []).concat(sh ? 'shield' : r.off || [], 'charm');
};
const gearUse = (h, id) => !GEAR[id].fam || gearFams(h).includes(GEAR[id].fam);

// In the loot bag gear is an entry of kind 'gear' (one per item and rarity), so it stacks and shows like any loot but has no sell / scrap / discard.
for (const id in GEAR) for (let r = 0; r < GRAR.length; r++) for (let a = 0; a < GDESIGNS; a++) for (let d = 1; d <= (GEAR[id].base && r < 3 ? 0 : gearHasD(id) ? a + 1 : 1); d++) for (const m of id === 'lucky_charm' ? ['', 'hp', 'atk', 'def'] : ['']) {
  LOOT[gearLootId(id, r, d, a, m)] = { name: GEAR[id].name + ' (' + gearRar(r).name + (a ? ', Arc ' + (a + 1) : '') + ')', icon: gearIcon(id, r), kind: 'gear', gear: Object.assign({ id, r, d, a }, m && { m }), v: d > 1 || a > 0 || !!m,      // v = a variant (the debug loot list skips these)
    info: GSLOT_NAME[GEAR[id].slot] + (GEAR[id].fam ? ' · ' + GEAR[id].fam : '') + ' · ' + gearArcTxt({ id, d, a }) + '. Moves to your equipment when the run ends.<br>' + gearLine(gearStats({ id, r, m })[0]) + '<br>Its small stats are rolled when it moves to your equipment.' };
}

// Adds gear and the other permanent bonuses of hero h to p (his stats after level and upgrades); b0 = his level 1 stats. Called at the end of heroBase().
// ATK, Magic Power and HP: (level value + flat) x (1 + gear % + collection %). The point stats (atkf, hpf) are flat, a share of b0.
function gearApply(p, h, b0) {
  const eq = (S.gear && S.gear.eq[h.id]) || {}, blk = [], blkP = [], blkM = [], mk = b0.mp > b0.atk ? 'mp' : 'atk';      // ATK goes to the higher of ATK and Magic Power, never both
  let atkFlat = 0, atkPct = 0, hpFlat = 0, hpPct = 0;
  for (const sl of GSLOTS) {
    const it = eq[sl]; if (!it || !GEAR[it.id]) continue;
    for (const { stat, v } of gearStats(it)) {
      const k = GSTAT[stat].k;
      if (k === 'pct') { if (stat === 'atk') atkPct += v; else hpPct += v; }
      else if (k === 'flat') { if (stat === 'atkf') atkFlat += v; else if (stat === 'hpf') hpFlat += v; else p.spd += v; }
      else if (stat === 'dr') p.dr = 1 - (1 - (p.dr || 0)) * (1 - v);
      else if (k === 'pts') p[stat] = (p[stat] || 0) + v;
      else (k === 'blk' ? blk : k === 'blkP' ? blkP : blkM).push(v);
    }
  }
  const pot = potStats(h);          // potential nodes (js/heroes/potential.js): the % stats add to gear and the collection buff
  atkPct += pot.atk || 0; hpPct += pot.maxhp || 0; if (pot.def) blk.push(pot.def);
  for (const k of ['crit', 'critDmg', 'ddmg']) if (pot[k]) p[k] = (p[k] || 0) + pot[k];
  const aw = awkStats(h);           // Awakening (js/heroes/awakening.js): engraved points are flat, the center is %
  atkFlat += aw.atkf || 0; hpFlat += aw.hpf || 0; atkPct += aw.atk || 0; hpPct += aw.maxhp || 0; if (aw.ddmg) p.ddmg = (p.ddmg || 0) + aw.ddmg;
  for (const v of [aw.nodeDef, aw.def]) if (v) (mk === 'mp' ? blkM : blkP).push(v);
  const c = collBuff();
  p[mk] += atkFlat; p.atk *= 1 + c.atk + (mk === 'atk' ? atkPct : 0); p.mp *= 1 + c.mp + (mk === 'mp' ? atkPct : 0);
  p.maxhp = (p.maxhp + hpFlat) * (1 + hpPct + c.hp);
  const K = kNow();
  for (const [k, extra] of [['def', blkP], ['mdef', blkM]]) {          // blocked share: 1 - (1 - upgrades) x (1 - gear), turned back into DEF points of this arc's K
    const all = blk.concat(extra); if (!all.length) continue;
    const g = 1 - all.reduce((a, v) => a * (1 - v), 1), s = p[k] / (p[k] + K), s2 = 1 - (1 - s) * (1 - g); p[k] = s2 / (1 - s2) * K;
  }
}

// ---------- the equipment bag: S.gear = { bag: [{ id, r, n, c, u?, o?, d?, a?, m? }], eq: { heroId: { weapon: { id, r, u?, o?, d?, a?, m?, s? }, ... } } } ----------
// A bag stack holds n copies of one item; c = the small stats of each copy ([stat, stat, stat], or null for a copy from before the rolls). A worn item keeps its own s.
// m = the Charm's rolled group, u = upgrade level, o = see gearOrigin.
// One item per bag square (entries keep the old stack shape with n = 1; gearNorm splits old stacks). equipSlots() squares (T.EQUIP_SLOTS at first, bigger with gearGrow). it.l = 1: locked, cannot be dismantled.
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
const gearSeq = () => (S.gearSeq = (S.gearSeq || 0) + 1);
function gearNorm() {          // one item per bag square: older stacks split, each item keeps its own small stats
  const stamp = () => { const all = S.gear.bag.concat(...Object.values(S.gear.eq).map(e => Object.values(e)), ...Object.values(S.gear.pre || {}).flatMap(p => p.filter(x => x).map(e => Object.values(e))));
    for (const it of all) if (it.r === 3 && !it.p && GEAR[it.id]) it.p = gearP(it);
    for (const s of S.gear.bag) if (!s.q) s.q = gearSeq(); for (const e of Object.values(S.gear.eq)) for (const it of Object.values(e)) if (!it.q) it.q = gearSeq(); };
  if (S.gear.bag.every(s => s.n === 1 && s.c && s.c.length === 1 && !s.s)) return stamp();
  S.gear.bag = S.gear.bag.flatMap(s => Array.from({ length: s.n }, (_, i) => { const c = (s.c && s.c[i]) || s.s, o = Object.assign({}, s, { n: 1, c: [c ? c.slice() : null] }); delete o.s; if (i) delete o.q; return o; }));
  stamp();
}
function gearAdd(id, r, n, o = r, d = 1, a = 0, x = {}) {      // returns how many fit; x = an item whose m and s the copies take (without s every copy rolls its own small stats)
  gearNorm();
  let put = 0;
  while (put < n) {
    if (!x.swap && S.gear.bag.length >= equipSlots()) break;          // a swap trades one for one, so it also works over the bag size
    const s = { id, r, n: 0, c: [] }; if (x.u) s.u = x.u; if (x.l) s.l = 1; s.q = x.q || gearSeq(); if (o !== r) s.o = o; if (d > 1) s.d = d; if (a) s.a = a; if (x.m) s.m = x.m; if (r === 3) s.p = x.p || GEAR[id].p || gearPick(gearPool(id, x.m)); S.gear.bag.push(s);
    s.c.push(x.s ? x.s.slice() : gearRoll(id, x.m)); s.n++; put++;
  }
  return put;
}
const gearPut = (it, swap) => gearAdd(it.id, it.r, 1, gearOrigin(it), gearD(it), gearA(it), Object.assign({}, it, { s: gearMinis(it.id, it), swap }));      // an old item keeps the small stats it had
function gearTake(i, j = 0) { const s = S.gear.bag[i]; s.c.splice(j, 1); s.n--; if (s.n <= 0) S.gear.bag.splice(i, 1); }
// the three actions return '' when they worked, else the text to show
function gearEquip(h, i, j = 0) {                      // copy j of bag stack i onto hero h; what was in that slot goes back to the bag
  gearNorm();
  if (run) return GEAR_LOCK;
  const s = S.gear.bag[i]; if (!s) return '';
  if (!gearUse(h, s.id)) return h.name + ' cannot use this.';
  const it = gearCopy(s, j), eq = S.gear.eq[h.id] = S.gear.eq[h.id] || {}, sl = GEAR[s.id].slot, old = eq[sl];
  gearTake(i, j);
  if (old) gearPut(old, true);
  eq[sl] = it; return '';
}
function gearUnequip(h, sl) {
  if (run) return GEAR_LOCK;
  const eq = S.gear.eq[h.id] || {}, it = eq[sl]; if (!it) return '';
  if (!gearPut(it)) return GEAR_FULL;
  delete eq[sl]; return '';
}
// ---------- upgrade and dismantle. sel = { slot } (worn) or { i, j } (copy j of a bag stack) ----------
const gearCost = it => gearU(it) >= GUP_MAX ? null : { k: gearStone(it.r), n: gearU(it) + 1, sh: it.r === 3 && gearU(it) === GUP_MAX - 1 ? GSHARD_COST : 0 };
function gearUpgrade(h, sel) {          // returns { err } or { sel } (where the item is now)
  gearNorm();
  if (run) return { err: GEAR_LOCK };
  const st = sel.slot ? null : S.gear.bag[sel.i], src = sel.slot ? (S.gear.eq[h.id] || {})[sel.slot] : st && gearCopy(st, sel.j || 0);
  const c = src && gearCost(src); if (!c) return { err: '' };
  if (stones(c.k) < c.n) return { err: 'You need ' + c.n + ' ' + GSTONE[c.k] + '.' };
  if (shards() < c.sh) return { err: 'You need ' + c.sh + ' Aether Shards.' };
  const next = Object.assign({}, src, { u: gearU(src) + 1, s: gearMinis(src.id, src) });
  if (sel.slot) S.gear.eq[h.id][sel.slot] = next;
  else if (st.n === 1) { st.u = next.u; sel = { i: sel.i, j: 0 }; }
  else {          // one copy leaves its stack
    const same = s => s.id === st.id && s.r === st.r && gearU(s) === next.u && gearOrigin(s) === gearOrigin(st) && gearD(s) === gearD(st) && gearA(s) === gearA(st) && (s.m || '') === (st.m || '') && s.n < T.EQUIP_STACK;
    const before = JSON.stringify(S.gear.bag); gearTake(sel.i, sel.j || 0);
    let i = S.gear.bag.findIndex(same); if (i < 0) i = S.gear.bag.length;
    if (!gearPut(next)) { S.gear.bag = JSON.parse(before); return { err: GEAR_FULL }; }
    sel = { i, j: S.gear.bag[i].n - 1 };
  }
  S[c.k] = stones(c.k) - c.n; if (c.sh) S.shards = shards() - c.sh;
  return { sel };
}
function gearDismantle(i, j = 0) {          // a bag copy only; returns '' when it worked
  gearNorm();
  if (run) return GEAR_LOCK;
  const s = S.gear.bag[i]; if (!s) return '';
  if (s.l) return 'This item is locked.';
  const got = GDIS[s.r]; collScan(); gearTake(i, j);
  for (const k in got) S[k] = (S[k] || 0) + got[k];
  while (frags() >= GFRAG) { S.frags -= GFRAG; S.reforge = reforge() + 1; }
  return '';
}
function gearMigrate() {          // old saves: a Magical item (rarity 4) is a Legendary +5 now; called once the save is loaded
  gearNorm();
  const fix = it => { if (!it || it.r !== 4) return; it.r = 3; it.u = GUP_MAX; if (it.o === 3) delete it.o; };
  S.gear.bag.forEach(fix); Object.values(S.gear.eq).forEach(e => Object.values(e).forEach(fix));
  Object.values(S.gear.pre || {}).forEach(p => p.forEach(e => e && Object.values(e).forEach(fix)));
  gearNorm();
}
// ---------- swapping: a small stat, or (i = -1) a Legendary's second main, for another stat of the item's pool ----------
function gearSwapList(it, i) {          // what stat i can become
  const now = i < 0 ? gearP(it) : gearMinis(it.id, it)[i];
  return gearPool(it.id, it.m).filter(k => k !== now);
}
// sel = { slot } (worn) or { i, j } (copy j of a bag stack). Returns { err } or { sel }.
function gearSwap(h, sel, i, stat) {
  gearNorm();
  if (run) return { err: GEAR_LOCK };
  const st = sel.slot ? null : S.gear.bag[sel.i], src = sel.slot ? (S.gear.eq[h.id] || {})[sel.slot] : st && gearCopy(st, sel.j || 0);
  if (!src || i >= gearOpen(src.r) || !gearSwapList(src, i).includes(stat)) return { err: '' };
  const cost = i < 0 ? GSWAP.main : GSWAP.cost;
  if (reforge() < cost) return { err: 'You need ' + cost + ' ' + GSWAP.currency + '.' };
  const set = i < 0 ? { p: stat } : { s: gearMinis(src.id, src).map((k, n) => n === i ? stat : k) };
  if (sel.slot) S.gear.eq[h.id][sel.slot] = Object.assign(gearCopy(src), set); else if (i < 0) st.p = stat; else st.c[sel.j || 0] = set.s;
  S.reforge = reforge() - cost;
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
  const w = GEAR_DROP[Math.min(arc, GEAR_DROP.length - 1)], pool = gearBaseIds().filter(id => GEAR[id].arc === Math.min(arc, GEAR_TOP));       // every item drops, even one no hero can use (GAME_DESIGN 5)
  let x = Math.random() * w.reduce((a, b) => a + b, 0), r = 0; for (; r < w.length - 1; r++) if ((x -= w[r]) < 0) break;
  const id = pool[Math.floor(Math.random() * pool.length)];      // a Legendary weapon or off-hand is always a named one
  const g = { id: r === 3 && GNAMED[id] ? id + '_n' + (1 + Math.floor(Math.random() * GNAMED[id].length)) : id, r }, a = Math.min(arc, GDESIGNS - 1), d = gearHasD(g.id) ? rollDesign(a) : 1;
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
