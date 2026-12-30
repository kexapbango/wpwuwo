// Data: roles, stat registry, heroes, allies. (Part of the old js/data.js; the files load in the order set in index.html.)
const ROLES = {
  tank:     { n: 'Tank', compHp: 1.25,     shield: true, off: 'stone',  d: 'High HP and DEF, low ATK. Draws hits and steps in for allies.',   base: { spd: 90, aspd: .9, maxhp: 145, atk: 9, block: .1, def: .2, mdef: .2, crit: 0, threat: 2.5, guard: .3 } },
  fighter:  { n: 'Fighter', compHp: 1.5,  shield: true, off: 'bracer',  d: 'Balanced HP, ATK and DEF. Can fight and can hold a shield.',        base: { maxhp: 125, atk: 14, def: .1549, mdef: .1549, crit: .05, block: .05, threat: 2, guard: .15 } },
  ranger:   { n: 'Ranger',   shield: false, off: 'quiver', d: 'Glass cannon: high ATK, low HP and DEF.',                          base: { maxhp: 90, atk: 21, def: .0506, mdef: .0506, crit: .10 } },
  assassin: { n: 'Assassin', shield: false, off: 'emblem', d: 'Flexible stats with evasion and combos instead of raw power.',     base: { spd: 110, aspd: 1.1, maxhp: 105, atk: 11, def: .0506, mdef: .0506, crit: .15, combo: .2, comboMax: 1, dodge: .15 } },
  mage:     { n: 'Mage',     shield: false, off: 'tome', d: 'Fights with Magic Power: skills, magic penetration, spellvamp.',    base: { maxhp: 80, atk: 0, mp: 20, def: .0625, mdef: .1304, crit: .05, atype: 'mag' } },
  support:  { n: 'Support',  shield: false, off: 'orb', d: 'Keeps allies and itself up: shields, healing, resilience.',        base: { maxhp: 110, atk: 8, def: .1176, mdef: .1176, resil: .1, threat: 1.2 } },
};

// ---------- Stat registry (Step 4d-1): one list for every stat shown on the Equip / Upgrade tabs. basic = shown for EVERY hero even at 0 (so new stats can be prepared);
// gn = the name outside stat sheets (gear, Debug) where it differs from n; min / max = the limits (limitStats, js/core/statfmt.js); spk = a hero-specific stat, shown only when the hero has that special in his `sp` list. f: n = number, p = percent, r = 1 decimal. d = what it does (the tap-bubble text in step 4d-2).
const STATS = [
  { k: 'maxhp',    n: 'HP',          f: 'n', basic: true, d: 'How much damage you can take.' },
  { k: 'atk',      n: 'Phys ATK',    f: 'r', basic: true, gn: 'ATK', d: 'Damage of your physical attacks.' },
  { k: 'mp',       n: 'Magic Pwr',   f: 'r', basic: true, gn: 'Magic Power', d: 'Damage of your magical attacks.' },
  { k: 'def',      n: 'DEF',         f: 'd', basic: true, max: .9, d: 'Blocks part of the damage you take.', t: b => `Blocks ${Math.round(100 * b.def)}% of physical damage.` },
  { k: 'mdef',     n: 'MDEF',        f: 'd', basic: true, gn: 'Magic DEF', max: .9, d: 'Blocks part of the damage you take.', t: b => `Blocks ${Math.round(100 * b.mdef)}% of magical damage.` },
  { k: 'crit',     n: 'Crit',        f: 'p', basic: true, d: 'Chance to land a critical hit.' },
  { k: 'critDmg',  n: 'Crit dmg',    f: 'x', basic: true, d: 'Extra damage of a critical hit, on top of a normal hit.' },
  { k: 'ppen',     n: 'Phys Pen',    f: 'p', basic: true, d: 'Share of enemy Physical DEF your attacks ignore.' },
  { k: 'mpen',     n: 'Magic Pen',   f: 'p', basic: true, d: 'Share of enemy Magical DEF your magic ignores.' },
  { k: 'spd',      n: 'Movement Speed', f: 'm', basic: true, min: 10, d: 'How fast you walk (100% is normal). In the old Adventure, being faster than the enemy also gives extra actions.' },
  { k: 'aspd',     n: 'Attack Speed',   f: 'p', basic: true, min: .2, d: 'How often your basic attack can be used in Free Roam (at 100%: every 0.6 s with a sword; each weapon has its own time).' },
  { k: 'dodge',    n: 'Evasion',     f: 'p', basic: true, d: 'Chance to avoid a hit.' },
  { k: 'acc',      n: 'Accuracy',    f: 'p', basic: true, cardOnly: true, d: 'Cuts the enemy evasion against your attacks.' },
  { k: 'ddmg',     n: 'Domain DMG',  f: 'p', cardOnly: true, d: 'More damage dealt while your hero has a domain, on top of the domain matchup.' },
  { k: 'dres',     n: 'Domain Res.', f: 'p', cardOnly: true, d: 'Less damage taken from enemies that have a domain, on top of the domain matchup. Capped at 90%.' },
  { k: 'dr',       n: 'Dmg Red.',    f: 'p', basic: true, max: .9, d: 'Less damage taken from every hit.' },
  { k: 'block',    n: 'Block',       f: 'p', basic: true, d: 'Chance to halve a hit.' },
  { k: 'combo',    n: 'Combo',       f: 'p', basic: true, d: 'Chance to attack again.' },
  { k: 'steal',    n: 'Lifesteal',   f: 'p', basic: true, max: .2, cardOnly: true, d: 'Heals you for this share of your basic attack damage.' },
  { k: 'vamp',     n: 'Spellvamp',   f: 'p', basic: true, max: .2, cardOnly: true, d: 'Heals you for this share of your skill damage.' },
  { k: 'rgn',      n: 'Regen',       f: 'p', basic: true, cardOnly: true, d: 'Heals you for this share of your max HP at the start of each of your turns.' },
  { k: 'resil',    n: 'Resilience',  f: 'p', basic: true, cardOnly: true, d: 'Chance to resist being stunned.' },
  { k: 'eres',     n: 'Effect Res.', f: 'p', cardOnly: true, d: 'Chance to resist each debuff put on it.' },
  { k: 'thorns',   n: 'Thorns',      f: 'p', cardOnly: true, d: 'Reflects this share of the damage you take back at the enemy.' },
  { k: 'opening',  n: 'Opening',     f: 'p', spk: 'opening',    d: 'Bonus damage on the first shot of a fight.' },
  { k: 'lastStand', n: 'Last Stand', f: 'p', spk: 'lastStand',  d: 'Less damage taken below half HP.' },
  { k: 'swChance', n: '2nd Wind',    f: 'p', spk: 'secondWind', d: 'Chance, when hit, to heal part of the hit.' },
  { k: 'sear',     n: 'Burn dmg',    f: 'p', spk: 'searVoid',   d: 'More damage from your burn and its bursts.' },
  { k: 'devour',   n: 'Devour',      f: 'r', spk: 'devour',     d: 'Seconds each burst takes off your skill cooldown.' },
  { k: 'prey',     n: 'Prey',        f: 'p', spk: 'prey',       d: 'More damage to burning enemies.' },
  { k: 'skdmg',    n: 'Skill dmg',   f: 'p', spk: 'skillDmg',   d: 'More damage from every skill you use.' },
  { k: 'smdmg',    n: 'Smite dmg',   f: 'p', spk: 'skillDmg',   add: ['skdmg'],          d: 'Damage bonus on your Smite.' },          // `add`: the sheet shows this stat plus those (the totals)
  { k: 'smvamp',   n: 'Smite vamp',  f: 'p', spk: 'spellDrain', add: ['vamp'],           d: 'Spellvamp on your Smite.' },
];

const HEROES = [
  { id:'ranger1',  role:'ranger',   atkIcon: 'atk_archer', fxColor: '#f2bd6b', name:'Forest Archer', spr:'ranger1', dom:['mech'], camp:'ranger', ranged:true,  proj:'arrow', info:'Ranged · bow',            fams:['bow'], base:{ maxhp:57.5, atk:22.8, def:0, mdef:0, crit:.10 }, sp:['critDmg', 'pierce', 'opening'], ab:'eagleEye', cards:['deadeye'] },
  { id:'ranger2',  role:'assassin', atkIcon: 'atk_scout', fxColor: '#f2bd6b', name:'Knife Scout',   spr:'ranger2', dom:['space'], camp:'ranger', atkAnim:'throw',  ranged:true,  proj:'knife', info:'Throw · dagger',            fams:['dagger'], base:{ critDmg:1.75, maxhp:101.2, atk:20.5, def:0, mdef:0, crit:.15, combo:.2, comboMax:1, dodge:.15 }, sp:['combo', 'crit', 'dodge'], ab:'shadowStep', cards:['shadowdancer'], counters:true },
  { id:'ranger3',  role:'tank',     atkIcon: 'atk_warden', fxColor: '#f2bd6b', name:'Blade Warden',  spr:'ranger3', dom:['matter'], camp:'ranger', ranged:false, shield:false,   info:'Melee · spear',           fams:['spear'], base:{ critDmg:1.5, maxhp:223.4, atk:7.5, def:.2, mdef:.2, block:.1, threat:2.5, guard:.3 }, sp:['block', 'lastStand', 'secondWind'], ab:'ironResolve', cards:['unbreakable'] },
  {
    id: 'dark_oracle3', role: 'mage', atkIcon: 'atk_oracle', fxColor: '#ffe3a3', name: '3rd Oracle', spr: 'dark_oracle3', dom: ['em'], camp: 'ranger',
    atkAnim: 'attack', ranged: true, proj: 'default_orb', lance: true, info: 'Ranged · staff', fams: ['staff'],
    base: { mp:32, critDmg: 1.75, maxhp:88.17, def:0, mdef:0 }, sp: ['magicPierce', 'spellDrain', 'skillDmg'], ab: 'smite', cards: ['verdict'],
  },
  {      // Corvin (GAME_DESIGN 2): the first costume is owned from the start, `draw` costumes come from the Draw; `art` = the portrait of a costume
    id: 'ph_raven', role: 'assassin', atkIcon: 'atk_corvin', enhAtkIcon: 'atk_corvin_enh', fxColor: '#a98bff', enhFxColor: '#ff5f82', name: 'Carrion Cloak', spr: 'ph_raven', dom: ['bio'], camp: 'ranger',
    ranged: false, info: 'Melee · sword', fams: ['sword'], slashFx: 'void', ab: 'voidPillar', enhSword: 'assets/fx/sword_void_enhanced.png',
    costumes: [{ id: 'raven', n: 'Carrion Cloak', art: 'ph_raven' }, { id: 'raven2', n: 'Night Auditor', art: 'ph_raven2', draw: true }],
    base: { atk: 23, critDmg: 1.75, def:0, mdef:0 }, sp: ['searVoid', 'devour', 'prey'], cards: [],
  },
  {      // skill, Mastery and Potential are not made yet
    id: 'mimic', role: 'fighter', atkIcon: 'atk_warden', fxColor: '#d9b8a8', name: 'Swamp Mimic', spr: 'mimic', dom: ['bio'], camp: 'ranger',
    ranged: false, shield: false, info: 'Melee · sword', fams: ['sword'], base: { critDmg: 1.5 }, sp: [], cards: [],
  },
  { id:'wanderer', name:'Old Wanderer',  legacy:true,                    ranged:false,                info:'Melee · legacy hero',     base:{} },
];

// Allies (Step 3.10a): a creature that stands behind the hero and attacks once per round. They are scaled from the HERO'S stats at the start of the fight.
// kind: 'story' (slot 0: joins at a set moment, e.g. the Valkyrie at the Arc 1 boss) or 'summon' (slot 1: a skill/card creature, one fight; Step 4 Meadow Companion). hp / atk = fraction of the hero's max HP / ATK.
// threat = weight when an enemy picks who to hit (heroes have `threat` in HERO_BASE; the Warden also has `guard`: chance to step in when an ally is hit). off = units behind the hero, sc = size.
const ALLIES = {
  stray:  { fx:'goblin',  name:'Stray',        kind:'card', slot:1, hp:.25, atk:.25, all:.25, threat:.5, sc:.8, off:300 },     // card allies (Stage C): shares of YOUR stats, summon slot 1 (one at a time)
  clone:  { fx:'ranger1', name:'Shadow Clone', kind:'card', slot:1, hp:.75, atk:.75, all:.75, threat:1,  sc:1,  off:300 },     // fx is set to your hero's rig when the fight starts
  meadow: { fx:'goblin', name:'Companion', kind:'arc', slot:1, hp:0, atk:0, def:0, mdef:0, threat:5, sc:.95, off:300 },     // Meadow Companion (arc skill): HP = ROLES[role].compHp x your max HP, DEF / MDEF = yours, no ATK of its own; state lives in run.comp
  valkyrie: { fx:'valkyrie1', name:'Valkyrie', kind:'story', slot:0, of:'enemy', hp:.5, atk:.75, def:.5, mdef:.5, threat:.6, sc:1, off:160 },     // of:'enemy': hp / atk / def / mdef are shares of the enemy's BASE stats (e.base, taken at the fight start: Enrage etc. never raise them), not of the hero
};
