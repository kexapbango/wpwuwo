// Data: roles, stat registry, heroes. (Part of the old js/data.js; the files load in the order set in index.html.)
const ROLES = {
  tank:     { n: 'Tank', shield: true, off: 'stone',  d: 'High HP and DEF, low ATK. Draws hits and steps in for allies.',   base: { spd: 90, aspd: .9, maxhp: 145, atk: 9, block: .1, def: .2, mdef: .2, crit: 0, threat: 2.5, guard: .3 } },
  fighter:  { n: 'Fighter', shield: true, off: 'bracer',  d: 'Balanced HP, ATK and DEF. Can fight and can hold a shield.',        base: { maxhp: 125, atk: 14, def: .1549, mdef: .1549, crit: .05, block: .05, threat: 2, guard: .15 } },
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
  { k: 'spd',      n: 'Movement Speed', f: 'm', basic: true, min: 10, d: 'How fast you walk (100% is normal).' },
  { k: 'aspd',     n: 'Attack Speed',   f: 'p', basic: true, min: .2, d: 'How often your basic attack can be used in Free Roam (at 100%: every 0.6 s with a sword; each weapon has its own time).' },
  { k: 'dodge',    n: 'Evasion',     f: 'p', basic: true, d: 'Chance to avoid a hit.' },
  { k: 'acc',      n: 'Accuracy',    f: 'p', basic: true, extra: true, d: 'Cuts the enemy evasion against your attacks.' },
  { k: 'ddmg',     n: 'Domain DMG',  f: 'p', extra: true, d: 'More damage dealt while your hero has a domain, on top of the domain matchup.' },
  { k: 'dres',     n: 'Domain Res.', f: 'p', extra: true, d: 'Less damage taken from enemies that have a domain, on top of the domain matchup. Capped at 90%.' },
  { k: 'dr',       n: 'Dmg Red.',    f: 'p', basic: true, max: .9, d: 'Less damage taken from every hit.' },
  { k: 'block',    n: 'Block',       f: 'p', basic: true, d: 'Chance to halve a hit.' },
  { k: 'combo',    n: 'Combo',       f: 'p', basic: true, d: 'Chance to attack again.' },
  { k: 'steal',    n: 'Lifesteal',   f: 'p', basic: true, max: .2, extra: true, d: 'Heals you for this share of your basic attack damage.' },
  { k: 'vamp',     n: 'Spellvamp',   f: 'p', basic: true, max: .2, extra: true, d: 'Heals you for this share of your skill damage.' },
  { k: 'rgn',      n: 'Regen',       f: 'p', basic: true, extra: true, d: 'Heals you for this share of your max HP every 1.5 seconds while you are fighting.' },
  { k: 'resil',    n: 'Resilience',  f: 'p', basic: true, extra: true, d: 'Chance to resist being stunned.' },
  { k: 'eres',     n: 'Effect Res.', f: 'p', extra: true, d: 'Chance to resist each debuff put on it.' },
  { k: 'thorns',   n: 'Thorns',      f: 'p', extra: true, d: 'Reflects this share of the damage you take back at the enemy.' },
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

// ---------- Every hero, one template each. HEROES (below) = the playable ones; ROSTER = all of them.
// playable: false = shown with blank, locked Skill, Mastery, Attunement and Upgrade. To make one playable: add its rig, fill `base`, `sp`, `fams`, `info`, `held`, `atkIcon`, `fxColor`, `ab`, then set playable: true.
// A costume after the first is not playable until it has its own rig and skill (then: playable: true on the costume).
const ROSTER = [
  { id:'ranger1',  role:'ranger',   atkIcon: 'atk_archer', fxColor: '#f2bd6b', name:'Forest Archer', spr:'ranger1', dom:['mech'], ranged:true,  proj:'arrow', info:'Ranged · bow',            fams:['bow'], base:{ maxhp:57.5, atk:22.8, def:0, mdef:0, crit:.10 }, sp:['critDmg', 'pierce', 'opening'], ab:'eagleEye', companion: true,
    attune: [['atk', 3, 5], ['crit', 1.5, 2], ['critDmg', 1.5, 3]],      // Attuned Stat [DRAFT] (heroes/potential.js)
    playable: true, hn: 'Rowan', ttl: 'Edge of the Meadow', stars: 3, region: 'village', body: [9, 99, .40], held: { fam: 'bow', own: true } },
  { id:'ranger2',  role:'assassin', atkIcon: 'atk_scout', fxColor: '#f2bd6b', name:'Knife Scout',   spr:'ranger2', dom:['space'], atkAnim:'throw',  ranged:true,  proj:'knife', info:'Throw · dagger',            fams:['dagger'], base:{ critDmg:1.75, maxhp:101.2, atk:20.5, def:0, mdef:0, crit:.15, combo:.2, comboMax:1, dodge:.15 }, sp:['combo', 'crit', 'dodge'], ab:'shadowStep', companion: true,
    attune: [['atk', 3, 5], ['critDmg', 2, 3], ['ddmg', 1, 2]],      // Attuned Stat [DRAFT] (heroes/potential.js)
    playable: true, hn: 'Kestrel', ttl: 'Quiet Knife', stars: 3, region: 'village', body: [10, 99.5, .58], held: { fam: 'dagger' } },
  { id:'ranger3',  role:'tank',     atkIcon: 'atk_warden', fxColor: '#f2bd6b', name:'Blade Warden',  spr:'ranger3', dom:['matter'], ranged:false, shield:false,   info:'Melee · spear',           fams:['spear'], base:{ critDmg:1.5, maxhp:223.4, atk:7.5, def:.2, mdef:.2, block:.1, threat:2.5, guard:.3 }, sp:['block', 'lastStand', 'secondWind'], ab:'ironResolve', companion: true,
    attune: [['maxhp', 4, 7], ['def', 2, 3]],      // Attuned Stat [DRAFT] (heroes/potential.js)
    playable: true, hn: 'Bram', ttl: 'Warden of the Gate', stars: 3, region: 'village', body: [5, 99, .49], held: { fam: 'spear', pic: 'assets/weapons/original/ranger3.png' } },
  {
    id: 'dark_oracle3', role: 'mage', atkIcon: 'atk_oracle', fxColor: '#ffe3a3', name: '3rd Oracle', spr: 'dark_oracle3', dom: ['em'],
    atkAnim: 'attack', ranged: true, proj: 'default_orb', lance: true, info: 'Ranged · staff', fams: ['staff'],
    base: { mp:32, critDmg: 1.75, maxhp:88.17, def:0, mdef:0 }, sp: ['magicPierce', 'spellDrain', 'skillDmg'], ab: 'smite', companion: true,
    attune: [['atk', 4, 7], ['ddmg', 2, 3]],      // Attuned Stat [DRAFT] (heroes/potential.js)
    playable: true, hn: 'Mirel', ttl: 'Third of the Oracles', stars: 5, region: 'academy', body: [2, 99.5, .55], held: { fam: 'staff', own: true },
  },
  {      // Corvin (GAME_DESIGN 2): the first costume is owned from the start, `draw` costumes come from the Draw; `art` = the portrait of a costume
    id: 'ph_raven', role: 'assassin', atkIcon: 'atk_corvin', enhAtkIcon: 'atk_corvin_enh', fxColor: '#a98bff', enhFxColor: '#ff5f82', name: 'Carrion Cloak', spr: 'ph_raven', dom: ['bio'],
    ranged: false, info: 'Melee · sword', fams: ['sword'], slashFx: 'void', ab: 'voidPillar', enhSword: 'assets/fx/sword_void_enhanced.png',
    costumes: [{ id: 'raven', n: 'Carrion Cloak', art: 'ph_raven', stars: 5, attune: [['atk', 3, 5], ['ddmg', 2, 3], ['crit', 1, 2]] }, { id: 'raven2', n: 'Night Auditor', art: 'ph_raven2', draw: true, stars: 3, body: [2, 98, .555] }],
    base: { atk: 23, critDmg: 1.75, def:0, mdef:0 }, sp: ['searVoid', 'devour', 'prey'], companion: true,
    playable: true, hn: 'Corvin', ttl: 'Lord of the Dark Castle', region: 'castle', body: [2, 99, .555], held: { fam: 'sword', own: true },
  },
  {      // skill, Mastery and Potential are not made yet
    id: 'mimic', role: 'fighter', atkIcon: 'atk_warden', fxColor: '#d9b8a8', name: 'Swamp Mimic', spr: 'mimic', dom: ['bio'],
    ranged: false, shield: false, info: 'Melee · sword', fams: ['sword'], base: { critDmg: 1.5 }, sp: [],
    playable: true, companion: true,
    hn: 'Mimic', ttl: 'Born of the Swamp', stars: 4, region: 'marsh',      // hero name, title, stars of costume 1, home region
    body: [5, 98.5, .48],                                                  // height chart (js/menus/stature.js)
    held: { fam: 'sword', own: true },                                     // original weapon (js/heroes/weapons.js): his own spiked bat
  },
  { id: 'ph_gmd', playable: false, hn: 'Zahira', ttl: 'Dancer of Mirages', name: 'Golden Mirage Dancer', role: 'support', dom: ['em','space'], mag: false, region: 'desert',
    spr: 'ph_gmd', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'gmd', n: 'Golden Mirage Dancer', art: 'ph_gmd', draw: true, stars: 5, body: [8, 98.5, 0.5] },
      { id: 'gmd2', n: 'Tired Worker', art: 'ph_gmd2', draw: true, stars: 5, body: [7, 92, 0.4] },
    ] },
  { id: 'ph_astro', playable: false, hn: 'Selene', ttl: 'Star Reader', name: 'Astromancer', role: 'mage', dom: ['space'], mag: true, region: 'academy',
    spr: 'ph_astro', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'astro', n: 'Astromancer', art: 'ph_astro', draw: true, stars: 3, body: [6.5, 96.5, 0.61] },
    ] },
  { id: 'ph_blood', playable: false, hn: 'Ruby', ttl: 'Red Weaver', name: 'Blood Weaver', role: 'mage', dom: ['bio'], mag: true, region: 'academy',
    spr: 'ph_blood', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'blood', n: 'Blood Weaver', art: 'ph_blood', draw: true, stars: 3, body: [12, 96.5, 0.55] },
      { id: 'blood2', n: 'Sleepy Sleepy', art: 'ph_blood2', draw: true, stars: 5 },
    ] },
  { id: 'ph_carni', playable: false, hn: 'Thorn', ttl: 'The Hungry Bloom', name: 'Carni', role: 'tank', dom: ['bio'], mag: false, region: 'grove',
    spr: 'ph_carni', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'carni', n: 'Carni', art: 'ph_carni', draw: true, stars: 3, body: [27, 94, 0.51] },
    ] },
  { id: 'ph_debala', playable: false, hn: 'Aquila', ttl: 'Wing Captain', name: 'Debala', role: 'fighter', dom: ['mech'], mag: false, region: 'highcliff',
    spr: 'ph_debala', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'debala', n: 'Debala', art: 'ph_debala', draw: true, stars: 3, body: [16, 97, 0.5] },
    ] },
  { id: 'ph_marug', playable: false, hn: 'Skitter', ttl: 'Whisper in the Dark', name: 'Marug', role: 'assassin', dom: ['matter'], mag: false, region: 'cave',
    spr: 'ph_marug', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'marug', n: 'Marug', art: 'ph_marug', draw: true, stars: 3, body: [25, 95, 0.45] },
    ] },
  { id: 'ph_ronin', playable: false, hn: 'Raiko', ttl: 'Thunder Ronin', name: 'Thunder Ronin', role: 'fighter', dom: ['mech'], mag: false, region: 'thunder',
    spr: 'ph_ronin', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'ronin', n: 'Thunder Ronin', art: 'ph_ronin', draw: true, stars: 5, body: [11.5, 98, 0.48] },
      { id: 'ronin2', n: 'Shy Bikini', art: 'ph_ronin2', draw: true, stars: 5, body: [-4, 93, 0.42] },
    ] },
  { id: 'ph_fox', playable: false, hn: 'Yuki', ttl: 'White Fox of the Shrine', name: 'White Fox', role: 'fighter', dom: ['thermal'], mag: false, region: 'shrine',
    spr: 'ph_fox', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'fox', n: 'White Fox', art: 'ph_fox', draw: true, stars: 3, body: [11.5, 97.5, 0.5] },
      { id: 'fox2', n: 'Foxnip War', art: 'ph_fox2', draw: true, stars: 5, body: [12, 96, 0.45] },
      { id: 'fox3', n: 'Elegante Fox', art: 'ph_fox3', draw: true, stars: 3, body: [10.5, 97.5, 0.5] },
    ] },
  { id: 'ph_hollow', playable: false, hn: 'Grimm', ttl: 'The Hollow Guardian', name: 'Hollow Mask', role: 'tank', dom: ['bio','space'], mag: false, region: 'castle',
    spr: 'ph_hollow', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'hollow', n: 'Hollow Mask', art: 'ph_hollow', draw: true, stars: 3, body: [6, 99.5, 0.475] },
      { id: 'hollow2', n: 'Crow Mantle', art: 'ph_hollow2', draw: true, stars: 5, body: [9, 98, 0.5] },
      { id: 'hollow3', n: 'Black Suit', art: 'ph_hollow3', draw: true, stars: 5, body: [8, 98, 0.5] },
    ] },
  { id: 'ph_scholar', playable: false, hn: 'Odile', ttl: 'Keeper of Quiet Bones', name: 'Grave Scholar', role: 'support', dom: ['bio'], mag: true, region: 'academy',
    spr: 'ph_scholar', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'scholar', n: 'Grave Scholar', art: 'ph_scholar', draw: true, stars: 3, body: [6.5, 97, 0.5] },
    ] },
  { id: 'ph_rain', playable: false, hn: 'Nima', ttl: 'Where the Rain Stops', name: 'Rainveil', role: 'support', dom: ['em'], mag: true, region: 'grove',
    spr: 'ph_rain', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'rain', n: 'Rainveil', art: 'ph_rain', draw: true, stars: 3, body: [9, 97, 0.5] },
      { id: 'rain2', n: 'Quiet Shelter', art: 'ph_rain2', draw: true, stars: 5, body: [-10, 96, 0.43] },
    ] },
  { id: 'ph_alch', playable: false, hn: 'Juniper', ttl: 'Always Hungry', name: 'Truant Alchemist', role: 'support', dom: ['matter'], mag: true, region: 'academy',
    spr: 'ph_alch', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'alch', n: 'Truant Alchemist', art: 'ph_alch', draw: true, stars: 3, body: [4, 97.5, 0.41] },
      { id: 'alch2', n: 'Starbloom', art: 'ph_alch2', draw: true, stars: 4, body: [35.5, 97.5, 0.51] },
    ] },
  { id: 'ph_nun', playable: false, hn: 'Maren', ttl: 'The Steel Mask', name: 'Iron Vigil', role: 'fighter', dom: ['matter'], mag: false, region: 'village',
    spr: 'ph_nun', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'nun', n: 'Iron Vigil', art: 'ph_nun', draw: true, stars: 3, body: [5.5, 97, 0.55] },
    ] },
  { id: 'ph_sister', playable: false, hn: 'Elsie', ttl: 'The Little Sister', name: 'Bell Novice', role: 'tank', dom: ['bio'], mag: false, region: 'village',
    spr: 'ph_sister', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'sister', n: 'Bell Novice', art: 'ph_sister', draw: true, stars: 3, body: [13.5, 97, 0.43] },
    ] },
  { id: 'ph_robot', playable: false, hn: 'Cassian', ttl: 'Alone on the Cold Side', name: 'Cold Shell', role: 'fighter', dom: ['em'], mag: false, region: 'highcliff',
    spr: 'ph_robot', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'robot', n: 'Cold Shell', art: 'ph_robot', draw: true, stars: 3, body: [3.5, 97.5, 0.5] },
      { id: 'robot2', n: 'Android King', art: 'ph_robot2', draw: true, stars: 5, body: [2, 97, 0.52] },
    ] },
  { id: 'ph_hare', playable: false, hn: 'Clover', ttl: 'First to Brag', name: 'Ember Hare', role: 'ranger', dom: ['thermal','mech'], mag: false, region: 'village',
    spr: 'ph_hare', info: '', fams: [], base: {}, sp: [], ab: null,
    costumes: [
      { id: 'hare', n: 'Ember Hare', art: 'ph_hare', draw: true, stars: 3, body: [16, 97.5, 0.47] },
    ] },
  { id:'wanderer', name:'Old Wanderer',  legacy:true,                    ranged:false,                info:'Melee · legacy hero',     base:{} },
];
ROSTER.forEach(h => { if (!h.legacy) h.ph = !h.playable; });      // ph = placeholder (not playable yet)
const HEROES = ROSTER.filter(h => h.playable || h.legacy);

