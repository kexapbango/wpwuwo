// Gear: the item list, rarity, the stat maths and the equipment bag operations (add, equip, unequip, upgrade, dismantle).
// The Equip tab's gear screen (slots, bag grid, the item window) is in js/menus/gearpage.js.
// Classic script, loaded after js/heroes/domains.js and before js/core/stats.js: heroBase() calls gearApply while the page loads, so this file must exist by then.
// Only the data below runs at load; everything that reads S, T or hero() runs later, from handlers. Numbers are placeholders (rules in GAME_DESIGN 5).

const GSLOTS = ['weapon', 'off', 'head', 'armor', 'boots', 'acc'];
const GSLOT_NAME = { weapon: 'Weapon', off: 'Off-hand', head: 'Head', armor: 'Armor', boots: 'Boots', acc: 'Accessory' };
const GSLOT_IC = { weapon: 'sword', off: 'shield', head: 'head', armor: 'armor', boots: 'boots', acc: 'acc' };      // the faint icon of an empty slot
const GRAR = ['common', 'rare', 'epic', 'legendary'];          // rarity r = 0..3, the names and colors are the card rarities (RARITY in cards.js); Mythic gear is hand-made and not built
// an item with `pic` shows its kind's picture of the rarity it STARTED at (assets/items/gear/<pic>_<tier>.png, tools/gear_sheets.py); a weapon or shield shows design d of that look (held/, tools/gear_icons.py)
const gearIcon = (id, r, o = r, d = 1) => 'assets/items/gear/' + (GEAR[id].pic ? GEAR[id].pic + '_' + o + '.png' : gearHasD(id) ? 'held/' + GEAR[id].fam + '_' + d + '_' + o + '.png' : GEAR[id].ic + '.svg');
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
const GMAIN = { atk: .125, atkf: 18, maxhp: .15, hpf: 135, def: .045, mdef: .045, crit: .125 / 3, critDmg: .25, spd: 4.2, aspd: .2,
  ppen: .07, mpen: .07, combo: .07, block: .05, dodge: .025, steal: .006, vamp: .006, rgn: .004 };
const GUPSPD = [1, 1.1, 1.2, 1.3, 1.4, 1.5];          // both speeds' own upgrade steps: Legendary 20 to 30
const GSUP = [1, 1.2, 1.4, 1.6, 1.8, 2];            // times the small stat's value per upgrade; both speeds use GUPSPD
const GSHARE = [.4, .4, .7, 1], GSHARE_DEF = [1 / 3, 1 / 3, .58, 1];
const GSMALLV = { atkf: [1, 2, 4, 6], atk: [.0135, .018, .0315, .045], hpf: [12, 16, 28, 48], maxhp: [.0135, .018, .0315, .054],
  def: [.0054, .0072, .0126, .0216], mdef: [.0054, .0072, .0126, .0216], crit: [.0045, .006, .0105, .015], critDmg: [.027, .036, .063, .09], spd: [.5, .6, 1.1, 1.5], aspd: [.03, .04, .06, .08],
  ppen: [.012, .016, .028, .04], mpen: [.012, .016, .028, .04], combo: [.009, .012, .021, .03], block: [.0075, .01, .0175, .025], dodge: [.0036, .0048, .0084, .012],
  steal: [.00075, .001, .00175, .0025], vamp: [.00075, .001, .00175, .0025], rgn: [.0006, .0008, .0014, .002] };          // these are all the stats gear has
// Older small stats outside the list count as these (read through gearMinis, saves are not rewritten). Movement Speed exists on boots only, Attack Speed on accessories only.
const GCONV = { acc: 'atk', pdef: 'def', dr: 'def', resil: 'def', ahl: 'maxhp' };      // ahl: a removed stat that old saved items may still hold
const gConv = (id, k) => k === 'spd' && GEAR[id].slot !== 'boots' ? 'atk' : GCONV[k] || k;
const GDESIGNS = 8;          // designs per weapon family and shield
// An item carries d = its design (a weapon or shield), written only above 1.
const gearD = it => it.d || 1;
const gearHasD = id => GEAR[id].slot === 'weapon' || GEAR[id].fam === 'shield';
const gearDesignTxt = it => gearHasD(it.id) ? 'design ' + gearD(it) : '';
// One item out of a bag stack (copy j of it) or out of a slot (without the count): { id, r, u?, o?, d?, m?, s? }, s = its three small stats.
function gearCopy(s, j = 0) {
  const it = { id: s.id, r: s.r }, ms = s.c ? s.c[j] : s.s;
  if (s.p) it.p = s.p; if (s.q) it.q = s.q; if (s.l) it.l = 1; if (s.u) it.u = s.u; if (gearOrigin(s) !== s.r) it.o = s.o; if (s.d > 1) it.d = s.d; if (s.m) it.m = s.m; if (ms) it.s = ms.slice();
  return it;
}

// How each stat is given. pct = a percentage of ATK or HP (level value + flat points); ATK goes to the higher of ATK and Magic Power;
// flat = plain points (ATK points, HP points, Movement Speed); pts = percentage points added to the stat; blkP / blkM = a blocked share (Physical / Magical DEF), added to the upgrades, at most 90%.
// Thorns is card only, never on gear. rgn = Regen (a share of max HP healed at the start of each of your turns).
const GSTAT = {
  atk: { k: 'pct' }, atkf: { k: 'flat' }, maxhp: { k: 'pct' }, hpf: { k: 'flat' }, spd: { k: 'flat' }, aspd: { k: 'pts' },
  def: { k: 'blkP' }, mdef: { k: 'blkM' }, dr: { k: 'pts' }, block: { k: 'pts' },
  crit: { k: 'pts' }, critDmg: { k: 'pts' }, ppen: { k: 'pts' }, mpen: { k: 'pts' }, combo: { k: 'pts' },
  dodge: { k: 'pts' }, acc: { k: 'pts' }, resil: { k: 'pts' }, steal: { k: 'pts' }, vamp: { k: 'pts' },
  rgn: { k: 'pts' },
};
for (const k in GSTAT) GSTAT[k].n = GSTAT[k].n || statName({ atkf: 'atk', hpf: 'maxhp' }[k] || k);      // names come from STATS; only Phys DEF is gear's own
const GSMALL = 3;                                                // small stats an item can have; gearOpen() of them are on
const GSWAP = { currency: 'Reforge Stones', cost: 1, main: 3 };          // swapping a small stat (cost) or a Legendary's second main (main); only from the debug menu for now
const reforge = () => S.reforge || 0;

// slot, fam (weapons and off-hands: the family a hero must be allowed to use; head / armor / boots / accessories fit every hero), ic = icon file in assets/items/gear/, 
// main = its main stat (value: GMAIN), pool = what its small stats, swaps and second main can be, mini = the small stats of an item with none rolled (saves from before the rolls). Values of small stats: GSMALLV.
const GTINT2 = 'sepia(.8) saturate(2.2) hue-rotate(170deg)';      // recolor for the second item that shares a picture, until it has its own art
const GEAR = {
  short_bow:       { name: 'Bow',              slot: 'weapon', fam: 'bow',    ic: 'bow',     main: 'atk',   mini: ['atkf', 'critDmg', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  throwing_knives: { name: 'Dagger',           slot: 'weapon', fam: 'dagger', ic: 'dagger',  main: 'atk',   mini: ['atkf', 'atk', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  iron_sword:      { name: 'Pike',            slot: 'weapon', fam: 'spear',  ic: 'spear',   tint: GTINT2, main: 'atk',   mini: ['atkf', 'ppen', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },       // a pike (spear family) for the Blade Warden; the id stays so saves keep working
  spear:           { name: 'Spear',            slot: 'weapon', fam: 'spear',  ic: 'spear',   main: 'atk',   mini: ['atkf', 'atk', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  hand_axe:        { name: 'Axe',              slot: 'weapon', fam: 'axe',    ic: 'axe',     main: 'atk',   mini: ['atkf', 'crit', 'ppen'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  cudgel:          { name: 'Cudgel',           slot: 'weapon', fam: 'cudgel', ic: 'cudgel',  main: 'atk',   mini: ['atkf', 'ppen', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  saber:           { name: 'Saber',            slot: 'weapon', fam: 'saber',  ic: 'saber',   main: 'atk',   mini: ['atkf', 'crit', 'atk'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  staff:           { name: 'Staff',            slot: 'weapon', fam: 'staff',  ic: 'staff',   main: 'atk',   mini: ['atkf', 'mpen', 'crit'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'mpen'] },
  sword:           { name: 'Sword',            slot: 'weapon', fam: 'sword',  ic: 'sword',   main: 'atk',   mini: ['atkf', 'crit', 'ppen'], pool: ['atk', 'atkf', 'critDmg', 'crit', 'ppen'] },
  wood_shield:     { name: 'Wooden Shield',    slot: 'off',    fam: 'shield', ic: 'shield',  main: 'def',  mini: ['block', 'def', 'maxhp'], pool: ['maxhp', 'def', 'mdef', 'block'] },
  leather_quiver:  { name: 'Leather Quiver',   slot: 'off',    fam: 'quiver', ic: 'quiver', pic: 'quiver',  main: 'atk', mini: ['crit', 'ppen', 'atk'], pool: ['atk', 'crit', 'critDmg', 'ppen'] },
  stone:           { name: 'Stone',            slot: 'off',    fam: 'stone',  pic: 'stone',                 main: 'maxhp', mini: ['mdef', 'maxhp', 'maxhp'], pool: ['maxhp', 'hpf', 'mdef', 'rgn'] },
  combat_bracer:   { name: 'Combat Bracer',    slot: 'off',    fam: 'bracer', pic: 'bracer',                main: 'atk',  mini: ['atkf', 'combo', 'maxhp'], pool: ['atk', 'atkf', 'maxhp', 'combo'] },
  emblem:          { name: 'Badge',            slot: 'off',    fam: 'emblem', pic: 'emblem',                main: 'atk', mini: ['critDmg', 'dodge', 'atk'], pool: ['atk', 'crit', 'critDmg', 'dodge'] },
  tome:            { name: 'Tome',             slot: 'off',    fam: 'tome',   pic: 'tome',                  main: 'atk',   mini: ['atk', 'crit', 'maxhp'], pool: ['atk', 'crit', 'mpen', 'maxhp', 'vamp'] },
  orb:             { name: 'Orb',              slot: 'off',    fam: 'orb',    pic: 'orb',                   main: 'maxhp',  mini: ['maxhp', 'maxhp', 'rgn'], pool: ['maxhp', 'hpf', 'mdef', 'rgn', 'vamp'] },
  lucky_charm:     { name: 'Lucky Charm',      slot: 'off',    fam: 'charm',  ic: 'charm', pic: 'charm',   main: 'crit', mini: ['critDmg', 'atk', 'atk'] },   // every role's off-hand; its main is rolled (GCHARM), this row is the Crit one
  leather_cap:     { name: 'Leather Cap',      slot: 'head',   ic: 'head', pic: 'head',   main: 'mdef', mini: ['hpf', 'def', 'def'], pool: ['maxhp', 'hpf', 'def', 'mdef'] },
  iron_helm:       { name: 'Iron Helm',        slot: 'head',   ic: 'head', pic: 'head',   tint: GTINT2, main: 'def', mini: ['hpf', 'def', 'def'], pool: ['maxhp', 'hpf', 'def', 'mdef'] },
  leather_vest:    { name: 'Leather Vest',     slot: 'armor',  ic: 'armor', pic: 'armor',  main: 'mdef',  mini: ['def', 'def', 'hpf'], pool: ['maxhp', 'hpf', 'def', 'mdef'] },
  chain_shirt:     { name: 'Chain Shirt',      slot: 'armor',  ic: 'armor', pic: 'armor',  tint: GTINT2, main: 'def',  mini: ['mdef', 'def', 'hpf'], pool: ['maxhp', 'hpf', 'def', 'mdef'] },
  worn_boots:      { name: 'Worn Boots',       slot: 'boots',  ic: 'boots', pic: 'boots',  main: 'spd',   mini: ['dodge', 'atk', 'combo'], pool: ['spd', 'dodge', 'combo', 'atk'] },
  sturdy_boots:    { name: 'Sturdy Boots',     slot: 'boots',  ic: 'boots', pic: 'boots',  tint: GTINT2, main: 'spd', lmain: 'def',  mini: ['maxhp', 'def', 'def'], pool: ['maxhp', 'def', 'mdef', 'spd'] },
  copper_ring:     { name: 'Copper Ring',      slot: 'acc',    ic: 'acc', pic: 'acc',    main: 'crit',  mini: ['critDmg', 'combo', 'atk'], pool: ['atk', 'crit', 'critDmg', 'combo', 'ppen', 'mpen'] },
  bone_amulet:     { name: 'Bone Amulet',      slot: 'acc',    ic: 'acc', pic: 'acc',    tint: GTINT2, main: 'aspd', mini: ['maxhp', 'maxhp', 'maxhp'], pool: ['maxhp', 'aspd', 'steal', 'mdef', 'vamp'] },
};

// The Lucky Charm rolls its main stat when it drops: m = the group (none = crit). Its main is 0.8 x the normal main of that stat, its small stats too (GCHARM_X); they roll from the pool of that group.
const GCHARM_X = .8;
const GCHARM = { crit: { main: 'crit', mini: ['critDmg', 'atk', 'atk'] }, hp: { main: 'maxhp', mini: ['hpf', 'maxhp', 'maxhp'] },
  atk: { main: 'atk', mini: ['atkf', 'atk', 'crit'] }, def: { main: 'def', mini: ['def', 'def', 'def'] } };
// Legendary versions [DRAFT names]: one item per first main. The plain item is one version, GVARS adds the others as items of their own (<base>_n1, _n2, _n3).
// base = the plain item whose art and stat list they use; [name, main]; the place in the list picks the placeholder tint (red, blue, green).
const GVARS = {
  short_bow: [['Thornsong', 'atkf'], ['Palewind', 'critDmg'], ['Bow (Crit)', 'crit']],
  throwing_knives: [['Nightneedle', 'critDmg'], ['Red Whisper', 'atkf'], ['Dagger (Crit)', 'crit']],
  spear: [['Oathkeeper', 'crit'], ['Longwatch', 'atkf'], ['Spear (Crit dmg)', 'critDmg']],
  hand_axe: [['Gravebiter', 'atkf'], ['Emberfall', 'critDmg'], ['Axe (Crit)', 'crit']],
  cudgel: [['Bonebreaker', 'crit'], ['Old Judge', 'atkf'], ['Cudgel (Crit dmg)', 'critDmg']],
  saber: [['Moonreave', 'critDmg'], ['Salt Fang', 'atkf'], ['Saber (Crit)', 'crit']],
  staff: [['Hollow Star', 'atkf'], ['Dusk Lantern', 'critDmg'], ['Staff (Crit)', 'crit']],
  sword: [['Kingsorrow', 'atkf'], ['Dawnedge', 'crit'], ['Sword (Crit dmg)', 'critDmg']],
  wood_shield: [['Wardwall', 'maxhp'], ['Mirror Oak', 'mdef']],
  leather_quiver: [['Hawk Quiver', 'crit'], ['Ashfletch', 'critDmg']],
  stone: [['Heartstone', 'hpf'], ['Tidestone', 'mdef']],
  combat_bracer: [['Ironknuckle', 'crit'], ['Viper Coil', 'critDmg']],
  emblem: [['Black Badge', 'critDmg'], ['Silver Badge', 'crit']],
  tome: [['Ninth Psalm', 'crit'], ['Drowned Ledger', 'critDmg']],
  orb: [['Deep Eye', 'hpf'], ['Storm Glass', 'mdef']],
  leather_cap: [['Leather Cap (HP %)', 'maxhp']],          iron_helm: [null, null, ['Iron Helm (HP points)', 'hpf']],
  leather_vest: [['Leather Vest (HP %)', 'maxhp']],        chain_shirt: [null, null, ['Chain Shirt (HP points)', 'hpf']],
  worn_boots: [['Worn Boots (HP %)', 'maxhp']],            sturdy_boots: [null, null, ['Sturdy Boots (Evasion)', 'dodge']],
  copper_ring: [null, null, ['Copper Ring (HP %)', 'maxhp']], bone_amulet: [['Bone Amulet (Crit dmg)', 'critDmg']],
  lucky_charm: [['Gambler\'s Knot', null, 'crit'], ['Widow\'s Token', null, 'hp']],          // the Charm keeps its two: the third value is its rolled group, fixed here
};
const GTINT = ['sepia(1) saturate(4) hue-rotate(-40deg)', 'sepia(1) saturate(3) hue-rotate(170deg)', 'sepia(1) saturate(3) hue-rotate(60deg)'];
for (const base in GVARS) GVARS[base].forEach((v, i) => {
  if (!v) return;
  const [name, main, m] = v, id = base + '_n' + (i + 1);
  GEAR[id] = Object.assign({}, GEAR[base], main && { main }, m && { main: GCHARM[m].main, mini: GCHARM[m].mini }, { name, base, tint: GTINT[i] });
  delete GEAR[id].lmain;
});
// the Legendary versions of a plain item (none for the Pike: at Legendary it is a Spear; the Charm has only its two)
const gearVersions = base => base === 'iron_sword' ? [] : (base === 'lucky_charm' ? [] : [base]).concat(Object.keys(GEAR).filter(id => GEAR[id].base === base));
const gearMainK = (id, m, r) => (r === 3 && GEAR[id].lmain) || gearBase(id, m).main;          // lmain = a Legendary main that differs from the lower rarities'
const gearBaseIds = () => Object.keys(GEAR).filter(id => !GEAR[id].base);          // the plain items, without the named ones
const gearTint = id => GEAR[id].tint || '';
const gearBase = (id, m) => id === 'lucky_charm' ? GCHARM[m || 'crit'] : GEAR[id];
const gearOpen = r => Math.min(r + 1, GSMALL);                                                                  // how many small stats are on: Common 1, Rare 2, Epic and above 3
const gearMinis = (id, it) => { const base = gearBase(id, it && it.m).mini; return base.map((x, i) => gConv(id, (it && it.s && it.s[i]) || x)); };      // it.s = the rolled (or swapped) small stats
// An item's stat pool: what a Legendary's second main can be and what small stats roll from and swap to. The first entry is the second main of an item without one.
function gearPool(id, m) {
  if (GEAR[id].fam !== 'charm') return GEAR[id].pool;
  const main = gearBase(id, m).main;          // the Lucky Charm: by the group it rolled
  if (main === 'atk' || main === 'crit') return ['atk', 'atkf', 'crit', 'critDmg'];
  if (main === 'maxhp') return ['maxhp', 'hpf', 'crit', 'critDmg'];
  return ['maxhp', 'hpf', 'def', 'mdef'];
}
const gearPick = a => a[Math.floor(Math.random() * a.length)];
const gearRoll = (id, m) => Array.from({ length: GSMALL }, () => gearPick(gearPool(id, m)));      // the three small stats of a new item; they can repeat and can match a main
const gearRolledP = it => { const p = gearPool(it.id, it.m); return p.includes(it.p) ? it.p : p[0]; };      // it.p = a Legendary's second main, rolled with the item
const gearP = it => it.r === 3 && gearU(it) ? gearRolledP(it) : null;                                         // it counts from +1
const gearMainV = (id, it, k, u) => ({ stat: k, v: GMAIN[k] * (k === 'def' || k === 'mdef' ? GSHARE_DEF : GSHARE)[it.r] * (k === 'spd' || k === 'aspd' ? GUPSPD : GUP)[u] * (GEAR[id].fam === 'charm' ? GCHARM_X : 1) });
const gearMain = (id, it, u = gearU(it)) => gearMainV(id, it, gearMainK(id, it.m, it.r), u);
const gearSmall = (id, k, r, u = 0) => GSMALLV[k][r] * (k === 'spd' || k === 'aspd' ? GUPSPD : GSUP)[u] * (GEAR[id].fam === 'charm' ? GCHARM_X : 1);
// the stats of one item (a copy or a worn item): [{ stat, v }], the main first, a Legendary's second main (m2), then its open small stats
function gearStats(it) {
  const mini = gearMinis(it.id, it), out = [gearMain(it.id, it)], p = gearP(it);
  if (p) out.push(Object.assign(gearMainV(it.id, it, p, gearU(it)), { m2: 1 }));
  for (let i = 0; i < gearOpen(it.r); i++) out.push({ stat: mini[i], v: gearSmall(it.id, mini[i], it.r, gearU(it)) });
  return out;
}
const gearPct = v => Math.round(v * 10000) / 100;
const gearNum = s => GSTAT[s.stat].k === 'flat' ? String(s.stat === 'spd' ? statText('spd', s.v) : round1(s.v)) : gearPct(s.v) + '%';
const gearLine = s => GSTAT[s.stat].k === 'flat' ? '+' + gearNum(s) + ' ' + GSTAT[s.stat].n : '+' + gearPct(s.v) + '% ' + GSTAT[s.stat].n + (GSTAT[s.stat].k.startsWith('blk') ? ' blocked' : s.stat === 'rgn' ? ' every 1.5 s' : '');
const gearRar = r => RARITY[GRAR[r]];                                                     // { name, color, ... }
const gearFams = h => {                  // the families a hero may use: his weapon families (h.fams), one role off-hand (the Shield when he holds one, else ROLES.off) and the Charm
  const r = ROLES[h.role] || {}, sh = h.shield != null ? h.shield : r.shield;      // a hero's own `shield` overrides the role
  return (h.fams || []).concat(sh ? 'shield' : r.off || [], 'charm');
};
const gearUse = (h, id) => !GEAR[id].fam || gearFams(h).includes(GEAR[id].fam);

// Adds gear and the other permanent bonuses of hero h to p (his stats after level and upgrades); b0 = his level 1 stats. Called at the end of heroBase().
// ATK, Magic Power and HP: (level value + flat) x (1 + gear % + collection %). The point stats (atkf, hpf) are flat, a share of b0.
function gearApply(p, h, b0) {
  const eq = (S.gear && S.gear.eq[h.id]) || {}, blkP = [], blkM = [], mk = b0.mp > b0.atk ? 'mp' : 'atk';      // ATK goes to the higher of ATK and Magic Power, never both
  let atkFlat = 0, atkPct = 0, hpFlat = 0, hpPct = 0;
  for (const sl of GSLOTS) {
    const it = eq[sl]; if (!it || !GEAR[it.id]) continue;
    for (const { stat, v } of gearStats(it)) {
      const k = GSTAT[stat].k;
      if (k === 'pct') { if (stat === 'atk') atkPct += v; else hpPct += v; }
      else if (k === 'flat') { if (stat === 'atkf') atkFlat += v; else if (stat === 'hpf') hpFlat += v; else p.spd += v; }
      else if (stat === 'dr') p.dr = Math.min(statMax('dr'), (p.dr || 0) + v);
      else if (k === 'pts') p[stat] = (p[stat] || 0) + v;
      else (k === 'blkP' ? blkP : blkM).push(v);
    }
  }
  const pot = potStats(h);          // potential nodes (js/heroes/potential.js): the % stats add to gear and the collection buff
  atkPct += pot.atk || 0; hpPct += pot.maxhp || 0; if (pot.def) blkP.push(pot.def);
  for (const k of ['crit', 'critDmg', 'ddmg']) if (pot[k]) p[k] = (p[k] || 0) + pot[k];
  const aw = awkStats(h);           // Awakening (js/heroes/awakening.js): engraved points are flat, the center is %
  atkFlat += aw.atkf || 0; hpFlat += aw.hpf || 0; atkPct += aw.atk || 0; hpPct += aw.maxhp || 0; if (aw.ddmg) p.ddmg = (p.ddmg || 0) + aw.ddmg;
  for (const v of [aw.nodeDef, aw.def]) if (v) (mk === 'mp' ? blkM : blkP).push(v);
  const c = collBuff();
  p[mk] += atkFlat; p.atk *= 1 + c.atk + (mk === 'atk' ? atkPct : 0); p.mp *= 1 + c.mp + (mk === 'mp' ? atkPct : 0);
  p.maxhp = (p.maxhp + hpFlat) * (1 + hpPct + c.hp);
  for (const [k, all] of [['def', blkP], ['mdef', blkM]]) {          // blocked share: base + upgrades + gear, added up, at most 90%
    if (!all.length) continue;
    p[k] = Math.max(p[k], Math.min(statMax(k), p[k] + all.reduce((a, v) => a + v, 0)));
  }
}

// ---------- the equipment bag: S.gear = { bag: [{ id, r, n, c, u?, o?, d?, m? }], eq: { heroId: { weapon: { id, r, u?, o?, d?, m?, s? }, ... } } } ----------
// A bag stack holds n copies of one item; c = the small stats of each copy ([stat, stat, stat], or null for a copy from before the rolls). A worn item keeps its own s.
// m = the Charm's rolled group, u = upgrade level, o = see gearOrigin.
// One item per bag square (entries keep the old stack shape with n = 1; gearNorm splits old stacks). equipSlots() squares (T.EQUIP_SLOTS at first, bigger with gearGrow). it.l = 1: locked, cannot be dismantled.
const GEAR_FULL = 'Your equipment bag is full.';
// Bag size: T.EQUIP_SLOTS at first, +T.EQUIP_STEP slots for each extension bought with coins (S.eqBuy = how many), at most T.EQUIP_MAX. Any time. [DRAFT prices]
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
    for (const it of all) if (it.r === 3 && it.id === 'iron_sword') it.id = 'spear';          // there is no Legendary Pike
    for (const it of all) if (it.r === 3 && !it.p && GEAR[it.id]) it.p = gearRolledP(it);
    for (const s of S.gear.bag) if (!s.q) s.q = gearSeq(); for (const e of Object.values(S.gear.eq)) for (const it of Object.values(e)) if (!it.q) it.q = gearSeq(); };
  if (S.gear.bag.every(s => s.n === 1 && s.c && s.c.length === 1 && !s.s)) return stamp();
  S.gear.bag = S.gear.bag.flatMap(s => Array.from({ length: s.n }, (_, i) => { const c = (s.c && s.c[i]) || s.s, o = Object.assign({}, s, { n: 1, c: [c ? c.slice() : null] }); delete o.s; if (i) delete o.q; return o; }));
  stamp();
}
function gearAdd(id, r, n, o = r, d = 1, x = {}) {      // returns how many fit; x = an item whose m and s the copies take (without s every copy rolls its own small stats)
  gearNorm();
  let put = 0;
  while (put < n) {
    if (!x.swap && S.gear.bag.length >= equipSlots()) break;          // a swap trades one for one, so it also works over the bag size
    const s = { id, r, n: 0, c: [] }; if (x.u) s.u = x.u; if (x.l) s.l = 1; s.q = x.q || gearSeq(); if (o !== r) s.o = o; if (d > 1) s.d = d; if (x.m) s.m = x.m; if (r === 3) s.p = x.p || gearPick(gearPool(id, x.m)); S.gear.bag.push(s);
    s.c.push(x.s ? x.s.slice() : gearRoll(id, x.m)); s.n++; put++;
  }
  return put;
}
const gearPut = (it, swap) => gearAdd(it.id, it.r, 1, gearOrigin(it), gearD(it), Object.assign({}, it, { s: gearMinis(it.id, it), swap }));      // an old item keeps the small stats it had
function gearTake(i, j = 0) { const s = S.gear.bag[i]; s.c.splice(j, 1); s.n--; if (s.n <= 0) S.gear.bag.splice(i, 1); }
// the three actions return '' when they worked, else the text to show
function gearEquip(h, i, j = 0) {                      // copy j of bag stack i onto hero h; what was in that slot goes back to the bag
  gearNorm();
  const s = S.gear.bag[i]; if (!s) return '';
  if (!gearUse(h, s.id)) return h.name + ' cannot use this.';
  const it = gearCopy(s, j), eq = S.gear.eq[h.id] = S.gear.eq[h.id] || {}, sl = GEAR[s.id].slot, old = eq[sl];
  gearTake(i, j);
  if (old) gearPut(old, true);
  eq[sl] = it; return '';
}
function gearUnequip(h, sl) {
  const eq = S.gear.eq[h.id] || {}, it = eq[sl]; if (!it) return '';
  if (!gearPut(it)) return GEAR_FULL;
  delete eq[sl]; return '';
}
// ---------- upgrade and dismantle. sel = { slot } (worn) or { i, j } (copy j of a bag stack) ----------
const gearCost = it => gearU(it) >= GUP_MAX ? null : { k: gearStone(it.r), n: gearU(it) + 1, sh: it.r === 3 && gearU(it) === GUP_MAX - 1 ? GSHARD_COST : 0 };
function gearUpgrade(h, sel) {          // returns { err } or { sel } (where the item is now)
  gearNorm();
  const st = sel.slot ? null : S.gear.bag[sel.i], src = sel.slot ? (S.gear.eq[h.id] || {})[sel.slot] : st && gearCopy(st, sel.j || 0);
  const c = src && gearCost(src); if (!c) return { err: '' };
  if (stones(c.k) < c.n) return { err: 'You need ' + c.n + ' ' + GSTONE[c.k] + '.' };
  if (shards() < c.sh) return { err: 'You need ' + c.sh + ' Aether Shards.' };
  const next = Object.assign({}, src, { u: gearU(src) + 1, s: gearMinis(src.id, src) });
  if (sel.slot) S.gear.eq[h.id][sel.slot] = next;
  else if (st.n === 1) { st.u = next.u; sel = { i: sel.i, j: 0 }; }
  else {          // one copy leaves its stack
    const same = s => s.id === st.id && s.r === st.r && gearU(s) === next.u && gearOrigin(s) === gearOrigin(st) && gearD(s) === gearD(st) && (s.m || '') === (st.m || '') && s.n < T.EQUIP_STACK;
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
  const s = S.gear.bag[i]; if (!s) return '';
  if (s.l) return 'This item is locked.';
  const got = GDIS[s.r]; collScan(); gearTake(i, j);
  for (const k in got) S[k] = (S[k] || 0) + got[k];
  while (frags() >= GFRAG) { S.frags -= GFRAG; S.reforge = reforge() + 1; }
  return '';
}
// ---------- swapping: a small stat, or (i = -1) a Legendary's second main, for another stat of the item's pool ----------
function gearSwapList(it, i) {          // what stat i can become
  const now = i < 0 ? gearP(it) : gearMinis(it.id, it)[i];
  return gearPool(it.id, it.m).filter(k => k !== now);
}
// sel = { slot } (worn) or { i, j } (copy j of a bag stack). Returns { err } or { sel }.
function gearSwap(h, sel, i, stat) {
  gearNorm();
  const st = sel.slot ? null : S.gear.bag[sel.i], src = sel.slot ? (S.gear.eq[h.id] || {})[sel.slot] : st && gearCopy(st, sel.j || 0);
  if (!src || i >= gearOpen(src.r) || !gearSwapList(src, i).includes(stat)) return { err: '' };
  if (gearU(src) < GUP_MAX) return { err: 'Stats can be swapped at +' + GUP_MAX + '.' };
  const cost = i < 0 ? GSWAP.main : GSWAP.cost;
  if (reforge() < cost) return { err: 'You need ' + cost + ' ' + GSWAP.currency + '.' };
  const set = i < 0 ? { p: stat } : { s: gearMinis(src.id, src).map((k, n) => n === i ? stat : k) };
  if (sel.slot) S.gear.eq[h.id][sel.slot] = Object.assign(gearCopy(src), set); else if (i < 0) st.p = stat; else st.c[sel.j || 0] = set.s;
  S.reforge = reforge() - cost;
  return { sel };
}

// ---------- drops (the Expedition) ----------
const GEAR_DROP = [70, 22, 7, 1];          // Common, Rare, Epic, Legendary in % [placeholders]
const gearDropPool = () => gearBaseIds();          // every item drops, even one no hero can use; each is equally likely (GAME_DESIGN 5)
function rollGear() {          // one random piece of gear: { id, r, d?, m? }
  let x = Math.random() * GEAR_DROP.reduce((a, b) => a + b, 0), r = 0; for (; r < GEAR_DROP.length - 1; r++) if ((x -= GEAR_DROP[r]) < 0) break;
  let id = gearPick(gearDropPool());
  if (r === 3) id = gearPick(gearVersions(id === 'iron_sword' ? 'spear' : id));      // a Legendary is one of its item's versions
  const g = { id, r }, d = gearHasD(g.id) ? 1 + Math.floor(Math.random() * GDESIGNS) : 1;
  if (d > 1) g.d = d;
  if (g.id === 'lucky_charm') { const m = Object.keys(GCHARM)[Math.floor(Math.random() * 4)]; if (m !== 'crit') g.m = m; }
  return g;
}
