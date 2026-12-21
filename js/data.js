// ===== EDIT ME: add stages, enemies, events and cards here =====
// fx = id of a live Spriter rig in js/rigs_creatures.js (add more with tools/pack_rigs.py)
// intro = line shown when you meet it
// def = Physical DEF, mdef = Magical DEF (optional, defaults to def): damage reduction = DEF / (DEF + 60). dtype = what its attacks are: 'phys' (default), 'mag' or 'hyb' (hybrid: half the hit is cut by each DEF). combo = chance to attack again in the same turn. resil = Resilience (chance to resist a stun), eres = Effect Resistance (chance to resist each other debuff: burn, poison, slow, Exposed, Paralyzed, Blinded); both 0 to .8, default 0 [DRAFT values]
// Enemy roles: every normal enemy rolls one of those with on:true. hp / atk / def / spd multiply its own stats. A role with its own attacks gets them in js/combat.js before it is switched on.
const FOE_ROLES = {
  tank:     { name: 'Tank',     on: true,  hp: 1.3,  atk: .8,   def: 1.5, spd: .9 },
  fighter:  { name: 'Fighter',  on: true,  hp: 1,    atk: 1,    def: 1,   spd: 1 },
  assassin: { name: 'Assassin', on: true,  hp: .75,  atk: 1.2,  def: .7,  spd: 1.2 },
  ranger:   { name: 'Ranger',   on: false, hp: .85,  atk: 1.1,  def: .8,  spd: 1.05 },
  mage:     { name: 'Mage',     on: false, hp: .8,   atk: 1.15, def: .8,  spd: 1 },
  support:  { name: 'Support',  on: false, hp: .95,  atk: .8,   def: 1,   spd: 1 },
};
// HP and ATK of enemies and bosses come from the day curve (T.ENEMY in js/adventure.js), not from these entries
const ENEMIES = {
  goblin:  { dom:[], spd:120, fx:'goblin', name:'Goblin Thief',   def:2,  combo:.25, xp:8,  coin:3, intro:['A goblin darts out of the bushes.','A sneaky goblin eyes your coin purse.'] },
  satyr:   { dom:['bio'], fx:'satyr1', name:'Satyr Scout',    def:3,  combo:.15, eres:.1, xp:10, coin:4, intro:['A satyr scout steps out of the bushes.','A horned satyr grins and raises his club.'] },
  satyr2:  { dom:[], fx:'satyr2', name:'Satyr Raider',   def:4,  combo:.2, resil:.1, eres:.1,  xp:12, coin:5, intro:['A satyr raider charges down the road.','A satyr raider blocks your way.'] },
  satyr3:  { dom:['mech'], fx:'satyr3', name:'Satyr Brute',   def:5,  combo:.15, resil:.2, eres:.2, xp:13, coin:5, intro:['A hulking satyr stomps onto the road.'] },
  orc:     { dom:['thermal'], spd:90, fx:'orc',    name:'Orc Warrior',   def:6,  combo:.1, resil:.2, eres:.1,  xp:14, coin:6, intro:['An orc roars and swings his blade.','An orc warrior bars the road.'] },
  golem:   { dom:['matter'], spd:70, fx:'golem1', name:'Stone Golem',   def:12, combo:0, resil:.5, eres:.4,   xp:15, coin:7, intro:['The ground shakes. A stone golem!','A mossy golem lumbers into the road.'] },
  golem2:  { dom:['matter'], spd:70, fx:'golem2', name:'Rock Golem',    def:13, combo:0, resil:.5, eres:.4,   xp:16, coin:7, intro:['A rock golem rumbles out of the hills.'] },
  golem3:  { dom:['matter'], spd:70, fx:'golem3', name:'Ancient Golem', def:14, combo:0, resil:.6, eres:.5,   xp:17, coin:8, intro:['An ancient golem wakes up and glares at you.'] },
  ogre:    { dom:['mech'], spd:80, fx:'ogre',   name:'Ogre',          def:8,  combo:.1, resil:.3, eres:.3,  xp:18, coin:8, intro:['An ogre looms over the road.','The ogre sniffs the air and grunts.'] },
};
// scenes = number of encounters in the stage (the last one is always the boss)
// theme = placeholder colours until the arc has its own art in assets/scene/arcN/ (tint recolours arc 1's art)
const STAGES = [
  { name:'Meadow Road', scenes:7, sky:['#8fd3ff','#e4f7ff'], theme:{}, pool:['goblin','satyr','satyr2','satyr3','orc','golem'],
    story:'The Boar King and his raiders are burning the farms along Meadow Road. Someone has to stop them.',     // Day 1 line (Step 3.10d-3)
    boss:{ name:'Boar King', dom:['mech'], fx:'boar', def:40, mdef:40, combo:.1, resil:.5, eres:.5, xp:120, coin:60,
      abil:{ heavy:{ every:4, mul:2 }, enrage:{ at:.5, atk:.2, spd:20, steal:.05 },
        minions:{ at:[.66,.33], atk:.5, units:[{ key:'goblin', fx:'goblin', sc:.9, hp:.2 }, { key:'ogre', fx:'ogre', sc:1, hp:.3, ally:true, shout:'Bring out the big one!' }] } } } },     // abil (Step 3.10b/c): heavy = every Nth round a warning, then a first hit x mul; enrage = +atk share under a HP share; minions = one is called at each HP share in `at` (hp/atk = share of the boss's max HP / ATK at that moment, def = share of its DEF; your ally hits them first). Arcs 2/3 get theirs later (data only)
  { name:'Bug Trail',   scenes:8, sky:['#ffc98f','#fff1dd'],
    theme:{ sky:['#ff9f6b','#ffd9a6'], cloud:'#ffe6cc', hills:['#f0bf96','#d9967a'], backTrees:'rgba(150,70,40,.55)', tint:'#ffb47a' }, pool:['goblin','orc','ogre','satyr3'],   // placeholder creatures until arc 2 gets its own
    boss:{ name:'Ogre Chief',      dom:['bio'], fx:'ogre', sc:1.35, def:15, combo:.1, resil:.5, eres:.5, xp:200, coin:100 } },
  { name:'Ember Path',  scenes:9, sky:['#c9a0ff','#f1e6ff'],
    theme:{ sky:['#3b1735','#b0405a'], cloud:'#c76078', hills:['#7a2f4c','#55203a'], backTrees:'rgba(80,10,40,.65)', tint:'#d9737f' }, pool:['golem2','golem3','orc','ogre'],   // placeholder creatures until arc 3 gets its own
    boss:{ name:'Stone Colossus',  dom:['matter'], fx:'golem3', sc:1.45, def:20, combo:.15, resil:.5, eres:.5, xp:300, coin:150 } },
]; // after the last stage the list loops with tougher enemies (endless)

// Non-fight encounters: text shown when you reach them
// Loot (Step 5a): the loot bag. kind 'junk' = sold for coins or turned into scrap; 'keep' = keepsakes / adventure-only items, kept or discarded. Icons are placeholders.
const LOOT = {
  rust_nail:  { name: 'Rusty Nail',     icon: 'assets/items/genericItem_color_141.png', kind: 'junk', coins: 2, scrap: 1, w: 50 },
  torn_cloth: { name: 'Torn Cloth',     icon: 'assets/items/genericItem_color_144.png', kind: 'junk', coins: 3, scrap: 1, w: 35 },
  cracked_pot:{ name: 'Cracked Pot',    icon: 'assets/items/genericItem_color_159.png', kind: 'junk', coins: 6, scrap: 2, w: 15 },
  feather:    { name: 'Strange Feather',icon: 'assets/items/strange_feather.svg',        kind: 'keep', info: 'A white feather found on the road. Someone strong passed this way.' },
};
// Food (Step 3.6): goes into the backpack, eaten by hand to refill hunger. w = how often it is found.
const FOODS = {
  blueberry:    { name: 'Blueberries',  icon: 'assets/items/food/blueberry.png',    hunger: 8,  w: 25 },
  strawberry:   { name: 'Strawberry',   icon: 'assets/items/food/strawberry.png',   hunger: 10, w: 22 },
  apple:        { name: 'Apple',        icon: 'assets/items/food/apple.png',        hunger: 15, w: 20 },
  orange:       { name: 'Orange',       icon: 'assets/items/food/orange.png',       hunger: 18, w: 14 },
  banana:       { name: 'Banana',       icon: 'assets/items/food/banana.png',       hunger: 22, w: 10 },
  avocado:      { name: 'Avocado',      icon: 'assets/items/food/avocado.png',      hunger: 28, w: 7 },
  golden_apple: { name: 'Golden Apple', icon: 'assets/items/food/golden_apple.png', hunger: 50, w: 2 },
};
const EVENTS = {
  treasure: ['You found a shiny pile of coins by the road.','Something glitters in the grass. Treasure!'],
  berries:  ['A bush heavy with fruit. You fill your pockets.','Fruit trees by the road! You pick some.','Something sweet grows in the ditch.'],
  trap:     ['A rope snaps overhead. Rocks are falling!','You trip a hidden wire. Ouch!'],
  nothing:  ['Just a squirrel. It stares at you, then runs off.','A quiet stretch of road. Birds sing.','The wind moves through the grass. Nothing else.','You pass an old, empty cart by the road.',
             'Footprints cross the road... then just stop.','A butterfly follows you for a while.','You hear a song far away. It fades.','A crooked signpost points nowhere useful.',
             'A feather drifts down from a clear sky.','Someone has stacked small stones by the road. You leave them be.','Your shadow looks longer than it should. Strange.','A distant bell rings once, then never again.','You pass a bench with no village in sight.'],
};

// Cards: r = c(common) / u(rare) / e(epic, boss rewards only). f modifies the run's stats p.
const CARDS = [
  { n:'Sharpened Edge', d:'+20% attack',            r:'c', f:p=>p.atk*=1.2 },
  { n:'Quick Hands',    d:'+15% attack speed',      r:'c', f:p=>p.as*=1.15 },
  { n:'Thick Skin',     d:'+30 max HP and heal 30', r:'c', f:p=>{p.maxhp+=30;p.hp+=30} },
  { n:'Iron Will',      d:'+3 defense',             r:'c', f:p=>p.def+=3 },
  { n:'Lucky Coin',     d:'+25% coins',             r:'c', f:p=>p.coin*=1.25 },
  { n:'Keen Eye',       d:'+8% crit chance',        r:'c', f:p=>p.crit+=.08 },
  { n:'Leech',          d:'Heal 4% of damage dealt',r:'c', f:p=>p.steal+=.04 },
  { n:'Steady Guard',   d:'Perfect-block window +0.08s', r:'u', f:p=>p.perf+=.08 },
  { n:'Spiked Shield',  d:'Block counter +100% dmg',r:'u', f:p=>p.counter+=1 },
  { n:'Second Wind',    d:'Perfect block heals 6 HP', r:'u', f:p=>p.blockHeal+=6 },
  { n:'Skill Mastery',  d:'Skill cooldown -20%',    r:'u', f:p=>p.skCd*=.8 },
  { n:'Big Bang',       d:'Skill damage +50%',      r:'u', f:p=>p.skM*=1.5 },
  { n:'Regeneration',   d:'Regain 1.5 HP per second',r:'u', f:p=>p.regen+=1.5 },
  { n:'Titan Blow',     d:'+60% attack',            r:'e', f:p=>p.atk*=1.6 },
  { n:'Berserker',      d:'+40% attack speed, +15% crit', r:'e', f:p=>{p.as*=1.4;p.crit+=.15} },
  { n:'Fortress',       d:'+80 max HP, +5 defense', r:'e', f:p=>{p.maxhp+=80;p.hp+=80;p.def+=5} },
  { n:'Perfect Form',   d:'Perfect-block window +0.15s, counter x2', r:'e', f:p=>{p.perf+=.15;p.counter+=2} },
  { n:'Storm Skill',    d:'Skill hits 2x and recharges 35% faster', r:'e', f:p=>{p.skM*=2;p.skCd*=.65} },
];
const RAR = { c:['Common','#9aa7b5'], u:['Rare','#4da3ff'], e:['Epic','#c06bff'] };

// Playable heroes (swap them on the Equip tab). base = overrides on HERO_BASE. ranged heroes shoot, the others dash in and strike.
// camp = which camp pose set (CAMP_POSES in scene.js) the hero uses when sitting by the fire (no camp = he stays in idle; fire:false = no campfire when he rests), cards = ids of the hero-only cards (cards.js) that only this hero is offered, counters:true = his ability counterattacks (Counter Stance can be offered), shield = true / false overrides whether the hero may use a shield (default: his role), atkAnim = the hero's OWN attack animation, played whatever he holds (only the Knife Scout: throw); without it the attack follows the weapon he holds (attackAnim in weapons.js), proj = projectile look. legacy = the old Kenney hero (no further updates).
// ---------- Upgrade tab (Step 3.7): bought per hero with coins; each level can be switched off/on freely up to what was bought ----------
// cost of the next level = round(base * grow ^ levelsBought)
const uv = (x, c) => `<span class="uv${c ? ' ' + c : ''}">${x}</span>`, uvR = x => uv(x, 'r'), uvM = x => uv(x, 'm'), uvB = x => uv(x, 'b'), uvG = x => uv(x, 'g'), uvY = x => uv(x, 'y');      // categories: r = attack/damage, m = magic, b = defense, g = health/healing, y = crit/luck      // marks the number a level upgrades (bold + colour on the Upgrade tab)
const UP_COST = { core: { base: 15, grow: 1.10 }, special: { base: 30, grow: 1.12 }, ab: { base: 100, grow: 2, off: 1 } };   // ab: rank 1 is free, rank 2 costs 100, then 200, 400, 800 (Step 3.8c: cheaper curves, income x3)
// hero level, the same curve for every hero; stored as levels ABOVE 1. HP = base x (level + 5) / 6; ATK and Magic Power = base x (level + 10) / 11
const LV_MAX = 100;
// Hero level is EXP (6q): S.up[id].lv = { b: levels above 1, u: the same, x: EXP toward the next level }. Mushrooms (S.mush) are the only EXP source; xp = EXP each, price = coins in the Shop [DRAFT placeholders]
const MUSH = { y: { name: 'Yellow Mushroom', icon: 'assets/items/mush_y.webp', xp: 20 }, b: { name: 'Blue Mushroom', icon: 'assets/items/mush_b.webp', xp: 100 }, r: { name: 'King Mushroom', icon: 'assets/items/mush_r.webp', xp: 500 } };
// Shop goods [DRAFT placeholder prices and limits]. kind says how the item is shown and given (ITEM in js/shop.js; add a kind there for each new sort of good). price is for ONE item. cap = how many can be bought per period (null = no limit); per = 'day' | 'week' | 'month' | 'never' (the real calendar of the device; 'never' = the cap is for good).
const SHOP = [{ id: 'mush_y', kind: 'mush', k: 'y', price: 20, per: 'day', cap: 50 }, { id: 'mush_b', kind: 'mush', k: 'b', price: 100, per: 'week', cap: 20 }, { id: 'mush_r', kind: 'mush', k: 'r', price: 500, per: 'month', cap: 5 }];
const lvNeed = n => Math.round(UP_COST.core.base * Math.pow(UP_COST.core.grow, n));      // EXP from level n + 1 to n + 2 (the old coin cost of that level)
// specials: each hero has 3 (HEROES[].sp). f(p, lv) adds lv levels to the stats; d(lv) describes the total
const UP_SPECIAL = {
  critDmg:    { name: 'Crit Damage',  max: 10, f: (p, l) => p.critDmg += .05 * l,  d: l => `${uv('+' + 5 * l + '%')} crit damage` },
  pierce:     { name: 'Penetration',  max: 10, f: (p, l) => { p.ppen += .02 * l; p.chpen += .03 * l; }, d: l => `ignores ${uv(2 * l + '%')} of enemy Physical DEF (${uv(5 * l + '%')} on charged arrows)` },      // (internal key stays 'pierce' so saves keep working)
  opening:    { name: 'Opening Shot', max: 10, f: (p, l) => p.opening += .10 * l,  d: l => `${uv('+' + 10 * l + '%')} damage on the first shot of a fight` },
  combo:      { name: 'Combo',        max: 10, f: (p, l) => p.combo += .03 * l,    d: l => `${uv('+' + 3 * l + '%')} combo chance` },
  crit:       { name: 'Crit',         max: 10, f: (p, l) => p.crit += .015 * l,    d: l => `${uv('+' + 1.5 * l + '%')} crit chance` },
  dodge:      { name: 'Evasion',      max: 10, f: (p, l) => p.dodge += .025 * l,   d: l => `${uv('+' + 2.5 * l + '%')} evasion chance` },      // (internal key stays 'dodge'; the floating text in a fight is still 'Dodge!')
  block:      { name: 'Block',        max: 10, f: (p, l) => p.block += .03 * l,    d: l => `${uv('+' + 3 * l + '%')} chance to halve a hit` },
  lastStand:  { name: 'Last Stand',   max: 10, f: (p, l) => p.lastStand += .02 * l, d: l => `${uv('-' + 2 * l + '%')} damage taken below 50% HP` },
  secondWind: { name: 'Second Wind',  max: 10, f: (p, l) => { if (l) p.swChance = .10 + .03 * l; }, d: l => l ? `${uv(10 + 3 * l + '%')} chance when hit or dodging to heal 50% of the hit` : 'Chance when hit or dodging to heal 50% of the hit' },
  magicPierce: { name: 'Magic Penetration', max: 10, f: (p, l) => p.mpen += .03 * l, d: l => `ignores ${uv(3 * l + '%')} of enemy Magical DEF` },
  spellDrain:  { name: 'Spellvamp',         max: 10, f: (p, l) => { p.vamp += l * 3 / 1000; p.smvamp = (p.smvamp || 0) + l * 3 / 1000; },      // 3% on every skill + 3% more on the Smite (stat smvamp)
                 d: l => `heals ${uv(l * 3 / 10 + '%')} of your skill damage, ${uv(l * 7 / 10 + '%')} more of your Smite damage` },
  skillDmg:    { name: 'Skill Damage',      max: 10, f: (p, l) => { p.skdmg = (p.skdmg || 0) + .01 * l; p.smdmg = (p.smdmg || 0) + .02 * l; p.jgdmg = (p.jgdmg || 0) + .03 * l; },     // three layers, each on top of the one below
                 d: l => `${uv('+' + 2 * l + '%')} Smite damage, ${uv('+' + 3 * l + '%')} Judgement Smite damage, ${uv('+' + l + '%')} damage from all your skills` },
};

// hero abilities (Character special): passive triggers, ranks 0 to 5 (rank 0 does nothing). f(p, r) writes the rank's numbers into the stats
const abilPic = (ab, rank) => `assets/ui/abil_${ab}${rank >= 5 ? '_5' : ''}.png?v=${VER}`;      // a hero ability's icon; rank 5 (the top) has its own art
const UP_ABILITY = {
  // r5 = the extra the top rank adds, shown on every hero's ability row (Step 4d-4a). Rank 0 does nothing.
  eagleEye: { name: 'Eagle Eye', max: 5, f: (p, r) => p.eagle = { n: r >= 5 ? 2 : 3, mul: .10 * r },
    d: r => `Every ${uv(r >= 5 ? '2nd' : '3rd')} shot is a charged arrow that always crits, ${uv('+' + 10 * r + '%')} damage`,
    r5: 'every 2nd shot is a charged arrow instead of every 3rd' },
  shadowStep: { name: 'Shadow Step', max: 5, f: (p, r) => { p.shadow = { lo: r >= 5 ? 2 : 1, hi: r >= 5 ? 4 : 2, mul: .45 + .10 * (r - 1) }; },
    d: r => `After every dodge, counter with ${uv((r >= 5 ? '2-4' : '1-2'))} knives at ${uv(45 + 10 * (r - 1) + '%')} ATK each`,
    r5: '2-4 knives per counter instead of 1-2' },
  // Iron Resolve (C1): each hit taken or dodged adds rank% hybrid DEF this fight, up to 10 stacks (50% at rank 5). Thorns 10% per rank (50% at rank 5, adds to Thorns cards). Rank 5: heal 50% of the damage Thorns deals. No DEF-to-ATK conversion any more.
  ironResolve: { name: 'Iron Resolve', max: 5, f: (p, r) => { p.resolve = { def: .01 * r, max: 10, heal: r >= 5 ? .5 : 0 }; p.thorns += .1 * r; },
    d: r => `Each hit taken or dodged adds ${uv(r + '%')} hybrid DEF this fight, up to 10 stacks. Reflects ${uv(10 * r + '%')} of the damage you take`,
    r5: 'you heal for half of the damage your Thorns deal' },
  smite: { name: 'Smite', max: 5,
    f: (p, r) => { p.smite = { mul: 1.5 + .25 * (r - 1), guar: r >= 5 }; },
    d: r => `Every ${uv('3')} rounds, strikes the main enemy from the sky for ${uv(150 + 25 * (r - 1) + '%')} Magic Power and stuns it, splashing the others for less. ${uv('30%')} of the strikes are a Judgement Smite, which also Paralyzes, Blinds and Exposes the main enemy`,
    r5: 'after a strike that is not a Judgement Smite, the next one always is, and a Judgement Smite also Paralyzes, Blinds and Exposes the other enemies for 1 turn' },
};


// ---------- Roles (Step 4d-1): the AVERAGE stats of a kind of hero. HERO base = HERO_BASE (cards.js) < ROLES[role].base < HEROES[].base, so a hero only lists where it differs from its role.
// shield = holds a shield; off = the role's off-hand family, used when no shield is held (gearFams). Fighter / Mage / Support have no hero yet: placeholder templates, NOT balanced.
// Arc skills (Step 4c-5): permanent picks, one equipped at a time, each with variants chosen in the Skills tab (locked during an adventure). built:false = data only, effect comes later.
const ARCSK = {
  meadow: { n: 'Meadow Companion', arc: 1, d: 'A companion travels with you for the whole adventure, a decoy with lots of HP and high threat. If he falls, he is gone. Costs <b>10% more hunger</b> while he lives.',
    vars: [{ n: 'Healer', d: 'He heals himself 1% of his max HP every 2nd round, and heals you 5% of your max HP after a fight.' }, { n: 'Caster', d: 'Each round he casts one of your card skills at 50% power (a 20% basic hit if you have none).' }] },
  ward:   { n: 'Verdant Ward', arc: 1, d: 'Nature shields you in every fight.',
    vars: [{ n: 'Renew', d: '10% max HP shield at the start of every fight, and 1% more each round, up to 10%.' }, { n: 'Bastion', d: '20% max HP shield at the start of every fight.' }] },
  mark:   { n: "Raider's Mark", arc: 1, d: 'Every 4th round you land a heavy mark strike.',
    vars: [{ n: 'Steady', d: '200% ATK, can crit.' }, { n: 'Brutal', d: '300% ATK, cannot crit.' }] },
};
// In-game changelog (newest first): { v: version label, lines: short plain player words }
// Portrait art. A name in ALT_ART has an alternate at assets/portraits/alt/<name>.webp, shown when Settings > Alternate art (18+) is on; every other name shows its original.
const CG_ART = ['ph_blood2'];      // full scenes with their own background: fill the screen
const ALT_ART = ['ph_fox', 'ph_ronin2'];
const portrait = n => `assets/portraits/${typeof S !== 'undefined' && S && S.altArt && ALT_ART.includes(n) ? 'alt/' : ''}${n}.webp?v=${VER}`;
const artSync = () => ['bKeep', 'sKeep'].forEach(id => { const el = document.getElementById(id); if (el) el.src = portrait('shopkeeper'); });      // the two shopkeeper images are in the markup

const CHANGELOG = [
  { v: '8o', lines: ['Hero screen: every hero now stands at their own height. Weapons and beasts no longer shrink them.'] },
  { v: '8n', lines: ['Five new heroes: Juniper, Maren, Elsie, Cassian and Clover.', 'New costumes: Starbloom and Android King.', 'Elsie has tap art.'] },
  { v: '8m', lines: ['World Map hero popup redrawn: no box, the hero\u2019s own region as the background, the portrait standing on it, our dark palette.'] },
  { v: '8l', lines: [
    'World Map: tap a hero to open a popup with their line, story and who they know. Tap a portrait to jump to that hero.',
    'Fixed: Card Book, Settings, Fruit bag, Loot bag and similar popups now open on top of any page, not hidden under it.',
  ] },
  { v: '8k', lines: ['New World Map in Collection: tap a region to zoom in, with its Information and Heroes.'] },
  { v: '8j', lines: [
    'Character menu: one tap opens the hero screen at once. Use Set Active there to change your hero (double tap is gone).',
    'Wallpaper: the Costume tab lists every costume you own, not only your active hero’s.',
  ] },
  { v: '8i', lines: [
    'A loading screen at start; the other pictures load quietly afterwards.',
    'Less lag: the Adventure scene is no longer drawn behind the main menu.',
    'Touch effect: tapping or dragging on the screen bursts dark fire and black feathers. Turn it off in Settings.',
    'New painted backdrops for Meadow Road, Glass Spire, Sun Road, Highcliff, Overgrown Grove, Thunder Country, Foxnip Shrine and Dark Castle.',
  ] },
  { v: '8h', lines: ['Every alternate costume has its own profile, rumors and eight lines.', 'Grimm remembers who put the mask on him.', 'The ? beside World describes that universe.'] },
  { v: '8g', lines: ['Original costumes have their own profiles, rumors and eight lines each.', 'Corvin has a new title.'] },
  { v: '8f', lines: ['New look for the Profile and Line tabs.', 'Each costume has its own profile, with its World and two rumors.', 'Profile text no longer covers the tabs.'] },
  { v: '8e', lines: ['The Character menu shows the Hall; each hero\'s screen shows their region.'] },
  { v: '8d', lines: ['Sleepy Sleepy fills the whole screen and no longer hides behind the text.', 'Corvin keeps his size when tapped and in the Night Auditor suit.'] },
  { v: '8c', lines: ['Two new heroes: Odile and Nima.', 'New costumes for Nima, Corvin and Grimm.', 'Tap art now fades between pictures.'] },
  { v: '8b', lines: ['Tap art: tap Corvin or Grimm to switch their picture (Settings > Tap art).', 'New art for Zahira, Ruby, Carni, Marug and the shopkeeper.', 'Marug has a new cave backdrop.', 'Shopkeeper stickers for the ID card; she now greets you in the ETC menu.'] },
  { v: '8a', lines: [
    'The Achievement page is built, as Brown Dust 2\'s Achv: open it from the ETC page. Three tabs on the left: the Achievement list (categories, Favorites n / 10, sort and search, a round claim button, Obtain all), the Achievement level track and Title.',
    'Claiming an achievement gives Achievement EXP (an "Obtained N Achievement EXP." strip shows it). Each Achievement level gives a reward. Combat goals are dimmed while Adventure is off.',
    'Title missions give titles. Tap the title on your Profile to pick which one you wear; it shows on the ID Card too. Newcomer is the first.',
    'A pink banner tells you when an achievement is completed; the ETC row and the Menu icon show a red "!" while something can be claimed.',
  ] },
  { v: '7z', lines: [
    'The Mission page is built, as Brown Dust 2\'s: Daily Mission and Weekly Mission tabs, a Section Reward bar (rewards at 1, 3 and 5 claimed missions), mission rows with a round claim button, the time left and Obtain all.',
    'Daily: Log in, Visit the Shop, Try a Draw, Feed a Hero, Battle in Adventure (dimmed while Adventure is off) and Complete Daily Missions. Weekly (resets on Monday): Log in on 5 days, Draw 10 Times, Feed 10 Times, Claim 15 Daily Missions, Win Battles in Adventure and Complete Weekly Missions.',
    'A pink banner at the top tells you when a mission is completed. The Mission button on the main menu shows a red "!" while something can be claimed.',
  ] },
  { v: '7y', lines: [
    'New mini music player on the main menu, above the bottom-left icon: tap its handle to slide it out to the right (cover, title, previous, play / pause, next) and tap the arrow to tuck it back to the left. Tapping the cover or title opens the BGM page, and back returns to the main menu.',
    'The music now keeps playing on the main menu and the BGM page, and pauses when you go to another page.',
  ] },
  { v: '7x', lines: [
    'New BGM page, opened from ETC: categories (Favorites, All, Menu, Battle, Soundtrack), a cover carousel with shuffle, previous, play / pause, next and repeat one, a track list with favorites and locked tracks, Unlocked Only and sort. The tracks are placeholders and play silently until the music is added.',
    'ETC has a new BGM row.',
    'Debug: Unlock all BGM tracks, Lock BGM tracks again.',
  ] },
  { v: '7w', lines: [
    'New Exchange Event on the Event page: spend Event Tokens (2 each, Exchange x 1 or x 100) on random prizes from a set. When every prize is won the next round begins; win the key items to Renew Now early. The Help button explains it.',
    'Your Event Token count shows at the top right of the Exchange Event.',
    'Debug: Reset Exchange Event, Exchange: win the key items.',
  ] },
  { v: '7v', lines: [
    'The Event Mission is built on a shared template, so later mission events can reuse its look and claim rules. Nothing changes on screen.',
  ] },
  { v: '7u', lines: [
    'New Event Mission on the Event page: four daily missions (Daily Log in, Visit the Shop, Try a Draw, Defeat Enemies) pay 30 Event Tokens each. Claim one by one or with Receive all. They reset every day.',
    'Event Tokens show in the Bag under Goods.',
    'Debug: Event Tokens +100, Reset Event Missions, Complete Event Missions.',
  ] },
  { v: '7t', lines: [
    'The Reward screen is alive now: chevrons slide in from both edges of the screen and meet in the centre in a burst of light, then it calms down and repeats.',
    'Debug: "Reset Login Event" and "Login Event: next day" to test the event.',
  ] },
  { v: '7s', lines: [
    'The Event page is open: a list of events on the left and the picked event on the right.',
    'Login Event "Growth Support 30-Day": claim one gift a day for 30 days. A day you miss is not lost, the next gift waits. The event lasts 40 days. The Event tab shows a red "!" when a gift is ready.',
    'A new Reward screen shows what you just received.',
  ] },
  { v: '7r', lines: [
    'The Glossary has Crowd control, Damage over time and Debuffs as entries of their own, each listing its effects one by one with what they do. Slowed is new in it.',
  ] },
  { v: '7q', lines: [
    'The Menu icon on the main menu opens the ETC page: your hero on the left and long buttons on the right for Guide, Gift Code, Stats, Card Book, Boss Challenge, Setting and Credits.',
    'Gift Code: type a code and the reward arrives in your Mailbox. Each code works once.',
    'The Glossary now groups related terms into one entry each. Status effects holds crowd control, damage over time, debuffs and how to resist them; Defense, Damage types, Healing and shields and the others work the same way.',
  ] },
  { v: '7p', lines: [
    'ID Card Settings is now a card editor: pick a backdrop (a region, the hall or a colour) and a chip, then place hero art and head badges as stickers. Drag to move, use the corners to resize and the top handle to turn; Undo, Redo, Preset, layers, pin, Reset and Save.',
    'The Profile has ID Card, Info and Avatar; the Avatar tab has no picker and just shows your selected hero, which is also your avatar elsewhere.',
    'The home icon now opens a Standing Illustration screen: fill slots with your selected hero\'s costumes, give each a backdrop, and the main menu changes between them (Play Settings: how often, in order or random). Preview, Revert and Confirm.',
  ] },
  { v: '7o', lines: [
    'The Profile window is rebuilt with three tabs: ID Card, Info and Avatar.',
    'ID Card: a card with your name, title, ID and showcase heroes; Flip shows your records, Save makes a picture, ID Card Settings picks one of four card looks.',
    'Info: change your name and a one-line message with the pencils, your ID (with Copy), Power, five records, and two Showcase hero slots.',
    'Avatar: the picker moved here.',
    'Main menu, top left: your ID and Power under your name. Power is a rough score of your heroes and has no effect in fights.',
  ] },
  { v: '7n', lines: [
    'Domains now matter in fights. The domain a hit comes from against the domain it hits: the domain that beats the target does 50% more damage, and the target\'s domain that beats the attacker cuts it by half. A ▲ or ▼ next to a damage number shows it.',
    'Enemies have domains: Satyr Scout Biology, Satyr Brute and Ogre Mechanics, Orc Energy & Thermodynamics, Golems Matter, the Boar King Mechanics. Goblins and Satyr Raiders have none. Burn, poison and Thorns ignore domains.',
    'New stats Domain DMG and Domain Res. They show on the stat sheet once above 0 (no item gives them yet).',
    'The Stats window shows each fighter\'s domain.',
    'The Glossary explains domains, the matchups and the two new stats.',
  ] },
  { v: '7m', lines: [
    'New domain icons: small emblems with a gradient and a glow (a crystal cluster, helix and leaf, bolt in field lines, arrow and shock rings, fire and ice, hourglass in an orbit). Still placeholder art.',
    'Character menu: a hero with two domains has a card that blends both colours; a hero with none is grey.',
  ] },
  { v: '7l', lines: [
    'The five elements are replaced by six domains: Matter, Biology, Electromagnetism, Mechanics, Energy & Thermodynamics and Spacetime. They still have no effect in fights.',
    'Domain icons are coloured glyphs (placeholder art). A hero can have a second domain, shown as a small icon.',
    'Domains: Archer Mechanics, Warden Matter, Oracle Electromagnetism, Scout Spacetime; the placeholder heroes have one or two.',
    'Character menu: the filter row has the six domain icons; a two-domain hero shows under both.',
    'The Info panel, Stats page, Growth Preview and the draw reveal show the domain.',
  ] },
  { v: '7k', lines: [
    'Abilities at rank 5 (Eagle Eye, Iron Resolve, Smite, Shadow Step) get their own icon, on the Costume tab, in Growth Preview, on the growth ring and in the Bag.',
    'The Bag costume window shows the skill icon under the text (a numbered chip per skill for the drawn heroes).',
    'See Details now shows cards with the item name and its stat rows, in the Bag and on the hero Gear tab (same switch).',
    'Bag: the sort button and the grid sit higher, right under the title.',
  ] },
  { v: '7j', lines: [
    'The Bag follows Brown Dust 2: round icons for Goods, Gear, Costume and Collection, a count in the title, a sort button, rarity marks on goods, and a wide item window with the picture on the right.',
    'New Costume page (the costumes you own, with their skill text) and a Collection page for keepsakes such as the Strange Feather.',
    'Gear page: See Details switch, rarity-tinted cells and a round + button for more slots.',
  ] },
  { v: '7i', lines: [
    'Growth Preview now has three tabs: Characters (stats at any level, with a Specials switch to see them with and without your specials), Costume (his ability at any rank, and the costumes you own) and Special (each special at any level).',
    'The Growth Preview pill sits on the right of the hero\'s name and the stars right under it.',
  ] },
  { v: '7h', lines: [
    'Hero screen, Info tab: the stars sit under the hero\'s name, with a Growth Preview pill next to it. It shows his stats, Combat Power and art at any level from 1 to 100, with the gain over now.',
    'The Growth button on the Info tab is now a small pill.',
  ] },
  { v: '7g', lines: [
    'Character menu: cards are tinted by element and show stars, the attack type and the hero\'s skill upgrade as +N.',
    'Filter by attack type, sort by default, level, name or stars, and search by hero or costume name.',
  ] },
  { v: '7f', lines: [
    'Gear tab: tap a bag item and it shows where it goes. The slot says Equip, and the stats show what would change in green. Tap Equip to wear it; tap the item again for its details.',
  ] },
  { v: '7e', lines: [
    'Gear tab: the stat rows have icons, and the last row is no longer cut off.',
    'Gear Presets: five flags at the top of the bag side. Save what a hero wears, then put it back on with one tap; it tells you what the bag no longer has.',
  ] },
  { v: '7d', lines: [
    'Shop: the number on a card is how many you can still buy. It refills daily, weekly or monthly (each good has its own), and a sold-out card says so. A purchase is one item at the price shown.',
    'Tap the magnifier to see the item, how many you own and how many more you can buy. The Shop is a list now, so more goods can be added later.',
    'Debug: Reset shop limits.',
  ] },

  { v: '7b', lines: [
    'Draw: before every 5-star, Fortuna steps in with a line of her own. A bright burst opens behind her.',
    'Skip passes the 5-stars you already own, but never a new one.',
    '5-star and 4-star cards sparkle when they show.',
  ] },
  { v: '7a', lines: [
    'Draw: your draws now start face down. Tap to flip each card and see the costume, with a rainbow beam behind a 5-star and a purple one behind a 4-star.',
    'Auto flips the cards for you, Skip jumps to the summary (new 5-stars still stop you). The summary shows every card with NEW or a Golden Soul.',
    'The pull screens are full screen, with no top bar or currency. Fortuna is on the Draw banner.',
  ] },
  { v: '6y', lines: [
    'Draw: wish on a Fortune Cookie or Scrap to draw hero costumes (5% for a 5-star, a 5-star at least every 50 draws). A costume you already own turns into a Golden Soul.',
    'You start with the three rangers and the 3rd Oracle. The other heroes and costumes come from Draw.',
    'Fortune Cookies can arrive in mail and show in the Bag.',
  ] },
  { v: '6x', lines: [
    'Mail: tap a mail to open it (sender, date, full text, time left, rewards) and use Receive inside. Records show received mail for 30 days.',
    'Notifications: tap a build to read its full description on a bigger page. The page lists only updates.',
  ] },
  { v: '6w', lines: [
    'Notifications: a full page for update notices. The Changelog moved here; tap a notice to open it. The bell shows a red dot for new ones.',
    'Mail: a full page of messages with rewards (coins, scrap). Tap one or use Receive all; received mail goes to Records. The envelope shows a red dot for new mail.',
    'Kestrel and Mirel are now men in their profiles.',
  ] },
  { v: '6v', lines: [
    'Main menu: each hero now stands in front of the backdrop of their home region (village, academy, desert, cliffs, grove, storm coast, shrine, dark castle, cave).',
  ] },
  { v: '6u', lines: [
    'Main menu: a hall backdrop, and the hero is shown large, cropped at the hips.',
    'Main menu, top left: your own profile (a name and an avatar). Tap it to change them.',
    'Main menu: the new house icon at the top right picks which hero and costume the menu shows.',
  ] },
  { v: '6t', lines: [
    'Main menu: the bottom row has no bar. New buttons: Draw, Collection (the Card Book), Mission and Event. Their pages are empty for now.',
    'Main menu, top right: Notifications and Mail (empty for now), Settings and Menu icons, and icons on the currency pills.',
    'Main menu: Expedition moved to the right, Glossary is a round button on the left.',
  ] },
  { v: '6s2', lines: [
    'Stat sheets show one Penetration row. Physical Pen is red, Magic Pen is purple, and with both the number switches between them.',
    'Stat sheets show only the attack stat a hero uses: Phys ATK or Magic Pwr.',
    'The dark bar at the top of every page is gone. Back and the page title float over the page.',
    'The main menu has the same dark background as the hero screen.',
  ] },
  { v: '6r2', lines: [
    'Two new locked heroes in the Character menu: Corvin and Grimm.',
  ] },
  { v: '6r', lines: [
    'New portraits for Carni, Golden Mirage Dancer, Tired Worker, Blood Weaver and Sleepy Sleepy.',
    'Settings: Alternate art (18+) shows more revealing art where a hero has it. Off by default; turning it on asks first.',
  ] },
  { v: '6q', lines: [
    'Hero level now comes from EXP. Feed Yellow, Blue and King mushrooms on the Growth page. Slide to pick how many levels to gain (it uses Yellow first, then Blue, then King); the stats and Combat Power show what the feed adds.',
    'Growth page: your hero stands in the middle with the mushrooms below; levels are no longer bought with coins.',
    'Shop sells the three mushrooms for coins (placeholder prices); mushrooms show in the Bag and Debug can give them.',
  ] },
  { v: '6p', lines: [
    'Growth page: the stat list is dark thin rows like the Stats page, and the Level, special and ability cards are dark with off-white buttons.',
    'Special tab: the level badge has a lighter fill and a gold ring and is no longer cut off at the left edge.',
  ] },
  { v: '6o', lines: [
    'Hunger, coins and scrap no longer show on every screen: only the main menu has them, and the Shop shows your coins.',
    'DEF and MDEF show only the damage they block; the DEF points in brackets are gone.',
    'Costume tab: the Skill tab shows only the hero\'s ability, as plain text on the background. The specials moved to a new Special tab. The costume picker sits under the hero\'s feet, in the same place for every hero.',
  ] },
  { v: '6n', lines: [
    'The Stats page now follows the Brown Dust 2 screen: dark thin rows with an icon, the total, the gold extra over the hero\'s base stats and a ? that explains the stat. Combat Power sits on top.',
    'Costume tab: the skill icons are one row of round chips and the skill card scrolls above the Upgrade button instead of running under it.',
  ] },
  { v: '6m', lines: [
    'Fixed a harmless error that showed in the browser console when you opened the Character menu.',
  ] },
  { v: '6l', lines: [
    'Eight new heroes (13 costumes) appear in the roster as locked placeholders: tap one to look at it, double tap says it is unavailable.',
    'Heroes now have a hero name and a costume name. Roster cards are smaller, with the costume name above the hero name.',
    'The Costume screen has three tabs: Skill, Profile (an ID card) and Line.',
  ] },
  { v: '6k', lines: [
    'Debug window and the weapon fit screen redone for landscape: the weapon preview stays on the left while you scroll the controls on the right.',
  ] },
  { v: '6j', lines: [
    'The Stats window has the new dark look: tabs on top and the stats in two columns of thin rows.',
  ] },
  { v: '6i', lines: [
    'Changelog, Card Book, Expedition, Fruit bag, Loot bag and the confirm and message boxes have the new dark look, with a round close button.',
  ] },
  { v: '6h', lines: [
    'Skills screen redone: your arc skills as round buttons on the left, your hero in the middle, and the picked skill with its variants on the right.',
  ] },
  { v: '6g', lines: [
    'Settings and Glossary have a darker look. Settings uses switches; the Glossary lists terms on the left and explains the one you tap on the right.',
  ] },
  { v: '6f', lines: [
    'Shop screen redone: the shopkeeper with a speech box on the left, empty shelves on the right.',
  ] },
  { v: '6e', lines: [
    'New Bag button on the main menu: your currency, food, loot and gear in one place. Tap food to eat it.',
    'The gear window has a darker look.',
  ] },
  { v: '6d', lines: [
    'Gear tab redone: your hero and Combat Power on top, six slots in a row, stats with gear bonuses in gold, and a larger bag you can filter by slot.',
  ] },
  { v: '6c', lines: [
    'Hero screen, Gear tab: the hero with his six slots, his stats under them, and your equipment bag on the right. Tap a bag item or a slot to open it.',
    'New Remove All and Auto Equip buttons. Auto Equip wears the rarest item for each slot.',
    'You can dress any hero from here, no swapping needed. The old Equip page and the Equip gear button are gone.',
    'New hero art for all four heroes.',
    'Combat Power is on the hero screen (tap the ? beside it for the full Stats page).',
  ] },
  { v: '6b', lines: [
    'Every hero has an element: Archer Wind, Scout Dark, Warden Water, Oracle Light. Elements have no effect in fights yet.',
    'Character menu: filter heroes by element; each card shows its element.',
    'Hero screen, Info tab: a short panel (element, role, HP, ATK, DEF). Tap the ? at the bottom for the full Stats page.',
  ] },
  { v: '6a', lines: [
    'Hero screen: new Costume tab with the hero\'s ability and specials, and what each does.',
    'New Growth page: level, specials and ability, opened from the button at the bottom right of the hero screen.',
    'The Upgrade button on the main menu is gone.',
    'Ability icons for all four heroes.',
  ] },
  { v: '5z', lines: [
    'New hero screen: tap a hero card to see its level and stats, with the hero list on the left.',
    'Double tap a hero card to make that hero active.',
    'The left button column is gone; use the back arrow.',
  ] },
  { v: '5y', lines: [
    'Adventure and Boss Challenge are greyed out for now.',
    'New Character menu with a card for each hero.',
    'Debug opens from the main menu too, and can turn Adventure back on.',
  ] },
  { v: '5x', lines: [
    'The game now plays sideways.',
    'New main menu with your hero\'s portrait.',
    'New colors, font, buttons and windows.',
  ] },
  { v: '5w', lines: [
    'Enemies now have levels that rise day by day.',
    'Each normal enemy is a Tank, Fighter or Assassin, shown under it.',
  ] },
  { v: '5v', lines: [
    'Heroes now have one level, 1 to 100, raising HP and ATK together. DEF is no longer bought.',
    'Coins spent on the old HP, ATK and DEF upgrades were returned.',
    'Critical hits are weaker for the Knife Scout, Blade Warden and 3rd Oracle. Crit dmg now shows the extra damage only.',
  ] },
  { v: '5u', lines: [
    '3rd Oracle rank 5: a Judgement Smite also Paralyzes, Blinds and Exposes the other enemies for 1 turn.',
    'Exposed only raises skill damage now, and Blinded makes an enemy skip its attack 40% of the time (was 50%).',
  ] },
  { v: '5t', lines: [
    '3rd Oracle: less Magic Power and a weaker Smite. His stuns and debuffs are the same.',
    'Fight data now shows how many enemy attacks were stopped: evaded, stunned, blinded or immune.',
  ] },
  { v: '5s', lines: [
    'Fight data: damage now shows which attack and which skill did it.',
  ] },
  { v: '5r', lines: [
    'Fight data: tap a bar to see only that one. It now counts hits avoided, immune hits, resisted stuns and excess damage.',
  ] },
  { v: '5q', lines: [
    'Fight data now shows bars for damage, damage taken and healing. Tap a bar to see what is inside.',
  ] },
  { v: '5p', lines: [
    'New Fight data button: see damage, healing and damage taken for your last fight and the whole run.',
  ] },
  { v: '5o', lines: [
    'Groups of enemies show up more often, elites a bit less.',
  ] },
  { v: '5n', lines: [
    'Bosses have more HP.',
  ] },
  { v: '5m', lines: [
    'You level up much faster: about level 10 by the time you reach the boss.',
  ] },
  { v: '5l', lines: [
    'Enemies start weak on day 1 and grow stronger every day. Elites are twice as strong as a normal enemy.',
    'Groups are 2 or 3 enemies, sometimes with a stronger leader.',
    'Bosses have new strength. The Boar King has less HP and a bit more ATK.',
  ] },
  { v: '5k', lines: [
    'A day has fewer fights: usually 1 or 2, sometimes none, never more than 4.',
  ] },
  { v: '5j', lines: [
    'The 3rd Oracle\'s Smite comes every 3 rounds, no longer 2 or 3 at random. Spellvamp gives +0.3% (was +0.7%) more on the Smite per level.',
    'The Boar King blocks 40% of every hit and resists stuns and debuffs half of the time. Enraged, his ATK rises by 20% (was 25%), he gets +20 Speed and heals for 5% of the damage he deals.',
    'The Arc 2 and Arc 3 bosses resist stuns and debuffs half of the time (first guess).',
  ] },
  { v: '5i', lines: [
    'Enemies have Resilience (resists a stun) and Effect Resistance (resists Burning, Poisoned, Slowed, Exposed, Paralyzed and Blinded). Some have none, tougher ones have some, and bosses have a lot. Both show on the enemy tab of the Stats window. The numbers are first guesses.',
    'Suppress now makes you lose your next turn, like Frozen (Resilience does not help), with its own icon and colour.',
  ] },
  { v: '5h', lines: [
    'The equipment bag is bigger: 50 slots at first. A button on the My Equipment drawer adds 50 more for coins (1,000, then 5,000, then 10,000), up to 200.',
  ] },
  { v: '5g-c', lines: [
    'Gear main stats are bigger: a Common main equals one upgrade level of that stat, and a natural Legendary equals a full Arc 1 upgrade (ATK +120%, HP +100%, Crit +20%, Crit damage +80%, Speed +20).',
    'Every gear stat now grows with rarity the same way, and the small stats follow at a tenth of the main.',
  ] },
  { v: '5g-b', lines: [
    'Gear small stats are rolled now: a drop gets its stats from the stat categories of its slot. Common has 1 small stat, Rare 2, Epic and above 3.',
    'Tap a stack in My Equipment to pick which copy to wear or merge: each copy shows its own small stats.',
    'New stat categories: Leech (Lifesteal, Spellvamp), Heal (Regen, Ally heal), Agility (Speed, Combo) and Finesse (Evasion, Resilience, Accuracy).',
    'Gear stats were rebalanced: lower for Common to Epic, a natural Legendary stays strong. ATK on gear raises only the higher of ATK and Magic Power.',
    'Staff and Sword can drop. The Emblem is now the Badge.',
  ] },
  { v: '5g', lines: [
    'Gear has up to two small stats now. You can swap them for any other gear stat with Reforge Stones.',
    'Flat ATK, flat HP, separate Physical and Magical DEF and Damage Reduction can be on gear. Thorns is no longer on gear.',
    'Each Lucky Charm now rolls its own main stat: Crit, HP, ATK or DEF.',
  ] },
  { v: '5f-g', lines: [
    'Weapons are now simply named after their type: Spear, Bow, Dagger, Axe, Cudgel, Saber.',
    'New rarity: Magical. Merge 3 Legendary copies with 1 Aether Shard in the Equip tab. It is stronger and has its own picture.',
  ] },
  { v: '5f-f', lines: [
    'Gear now remembers the arc it dropped in. Gear from later arcs is stronger.',
    'Later arcs drop new weapon designs: Arc 2 adds the second design, Arc 3 the third, and so on.',
    'The item window shows the weapon and its arc. Copies with different designs can be merged; the one you tap keeps its look.',
    'An upgraded weapon on your hero now keeps the look of the rarity it started at.',
  ] },
  { v: '5f-e', lines: [
    'New off-hand items: Stone (Blade Warden), Emblem (Knife Scout), Tome (3rd Oracle), and the Combat Bracer and Orb (for later heroes).',
    'Every hero can wear the Lucky Charm now. Its stats are a little lower.',
  ] },
  { v: '5f-c', lines: [
    'New hero: the 3rd Oracle, a staff mage who calls the Smite down from the sky.',
    'His Smite hits the main enemy and splashes the others; some Smites are Judgement Smites that also Paralyze, Blind and Expose the main enemy.',
    'The enemy effect strip shows three new effects: Exposed, Paralyzed and Blinded.',
    'The stat sheet has new Smite rows for him: Skill dmg, Smite dmg, Judgement dmg and Smite vamp.',
    'New hero card: Final Verdict.',
    'New one-shot effects in fights: the Smite and the Judgement Smite come down from the sky.',
    'New orb attack for ranged heroes (the Default Orb).',
    'Settings: a new Screen shake option (on by default); it turns every shake off, the Valkyrie\'s arrival and big hits included.',
    'The Glossary explains the Smite, the Judgement Smite and the new effects.',
  ] },
  { v: '5f-b', lines: [
    'Gear has pictures now: helmets, armor, necklaces, boots, quivers and charms look different at each rarity (they keep the look of the rarity they started at).',
    'Gear is much stronger: a Common weapon gives +20% ATK and a Legendary one +100%. Helmets, vests and boots grew too.',
  ] },
  { v: '5f-a', lines: [
    'Merged gear now remembers where it started: a Rare made from Commons is Upgraded (a ▲ mark, stats a little lower than a found Rare). Upgraded gear merges with the number of copies its starting rarity needs, and stacks apart from other copies.',
  ] },
  { v: '5e-y', lines: [
    'The Knife Scout\'s thrown weapon is the dagger he holds: it flies up fast, hangs for a moment and falls on the enemy (0.4 s). Arrows are as fast as before.',
    'The Knife Scout\'s dagger sits behind his body, in front of his far arm.',
    'The hero on the Equip screen can be seen whole, a long spear is no longer cut off, and the gear slots are thinner.',
  ] },
  { v: '5e-x', lines: [
    'The hero on the Equip screen now holds his weapon, or his own weapon when the slot is empty.',
    'The Knife Scout carries his dagger reversed, the blade pointing behind him.',
  ] },
  { v: '5e-w', lines: [
    'Heroes now hold their own weapon when nothing is equipped: the Forest Archer his bow, the Knife Scout a dagger and the Blade Warden his long spear. The Equip screen shows it faded in the empty weapon slot.',
    'The Blade Warden is a spear fighter without a shield now. The Iron Sword is a spear, and there is a new Spear.',
    'The Knife Scout is listed as Throw · dagger.',
  ] },
  { v: '5e-v', lines: [
    'Heroes now show the weapon they have equipped, and their attack follows it: the Blade Warden slashes with an equipped sword and stabs with his own spear, the Forest Archer draws a bow with an arrow on it.',
    'Debug fit screen: the goblin, orc, ogre and Valkyrie can hold weapons too.',
  ] },
  { v: '5e-u', lines: [
    'Debug fit screen: numbered steps, a "? Help" button with a line under every control, and plainer names. The bow, sword and dagger fit numbers you made are saved in the game.',
  ] },
  { v: '5e-t', lines: [
    'Debug fit screen: a "Weapon motion" button under Pose plays the motion of the selected weapon family (sword slash, spear thrust, bow draw, staff cast) on any hero.',
  ] },
  { v: '5e-s', lines: [
    'Every humanoid rig now plays the same slash, spear thrust, bow draw, throw and the new staff cast (debug fit screen; the heroes\' attacks in the game look the same as before).',
  ] },
  { v: '5e-r', lines: [
    'Debug fit screen: a new default staff cast ("cast (default cast)" under Pose): the staff is raised slightly and held, no body lean.',
  ] },
  { v: '5e-q', lines: [
    'Debug fit screen: bow draw and throw "master copy" poses for the Warden and the creatures (under Pose).',
  ] },
  { v: '5e-p', lines: [
    'Debug fit screen: the goblin, orc, ogre and Valkyrie have the "master copy" slash and spear thrust under Pose too.',
  ] },
  { v: '5e-o', lines: [
    'Debug fit screen: the Archer and the Scout have a "master copy" of the Warden\'s slash and spear thrust under Pose, to compare with the current ones.',
  ] },
  { v: '5e-n', lines: [
    'Debug fit screen: a new "In-game attack" button under Pose plays the attack the hero uses in the game.',
    'The Knife Scout\'s dagger now has the standard dagger size (it was shorter).',
  ] },
  { v: '5e-m', lines: [
    'Every hero and creature with a normal body can now play slash, bow draw, spear thrust, staff cast and throw (debug fit screen only, under Pose).',
  ] },
  { v: '5e-l', lines: [
    'The Blade Warden now stabs with his spear instead of slashing.',
  ] },
  { v: '5e-k', lines: [
    'New spear thrust and staff cast attacks for every hero (debug fit screen only, under Pose).',
  ] },
  { v: '5e-j', lines: [
    'Axes are back to their own size: shorter than swords, as drawn (debug fit screen only).',
  ] },
  { v: '5e-i', lines: [
    'Spears are longer (debug fit screen only).',
  ] },
  { v: '5e-h', lines: [
    'Axes, cudgels, daggers and staves are now gripped by the grip like swords (debug fit screen only).',
  ] },
  { v: '5e-g', lines: [
    'Combat and card picks moved into their own files. The game plays the same.',
    'Project notes shortened.',
  ] },
  { v: '5e-f', lines: [
    'Weapons sit better in the hand: swords, sabers and daggers are gripped by the grip instead of the guard, spears are longer and held like the Warden\'s own spear, and three more swords were turned around (debug fit screen only).',
    'Project notes cleaned up.',
  ] },
  { v: '5e-e', lines: [
    'Curved weapons now face the right way: the cutting edge is down and the tip curls up (the crescent sword, two spears and a saber were upside down; debug fit screen only).',
  ] },
  { v: '5e-d', lines: [
    'Every axe look is now exactly as long as a sword, including the ones with ring or spiked handles (debug fit screen only).',
  ] },
  { v: '5e-c', lines: [
    'Weapon art now has four looks per weapon (Common to Legendary), axes are as long as swords, the slash follows the weapon\'s length and the shield has a place on the rear hand (debug fit screen only; weapon looks are not in the game yet).',
  ] },
  { v: '5e-b', lines: [
    'Weapon art is now in the rigs\' standard weapon boxes, so a weapon can replace a hero\'s own weapon part directly (debug fit screen only; weapon looks are not in the game yet).',
  ] },
  { v: '5e-a', lines: [
    'Debug menu: a new Weapon fit screen to place a weapon in a hero\'s hand (weapon looks are not in the game yet).',
  ] },
  { v: '5d-a', lines: [
    'Gear drop chances changed: Arc 1 is 95% Common and 5% Rare, and the odds climb arc by arc (Epic from Arc 2, Legendary from Arc 4) up to Arc 8 (75% Rare, 20% Epic, 5% Legendary). Later arcs repeat Arc 8 for now.',
  ] },
  { v: '5d', lines: [
    'Gear drops in the adventure: fights, elites, treasure and bosses can drop gear into the loot bag (a boss always does). It moves to your equipment when the run ends. Higher arcs give better rarities.',
    'New Expedition entry in the menu: send a hero out alone for an hour and he comes back with gear. He cannot adventure while he is away.',
    'Debug menu: new entries for a gear drop and to finish the expedition.',
  ] },
  { v: '5c', lines: [
    'Gear: the Equip tab has six gear slots around your hero (weapon, off-hand, accessory, head, armor, boots) and an equipment bag. Tap an item to equip it. Gear adds a small bonus to your stats and can be changed between runs.',
    'Merge copies of the same gear into the next rarity: 3 Common, 4 Rare or 5 Epic.',
    'Debug menu: new entries to give gear and to clear all gear.',
  ] },
  { v: '5b-M1g', lines: [
    'Debug menu: the coin entry now gives 10000 coins (it gave 500), and there is a new entry to empty your coins.',
  ] },
  { v: '5b-M1f', lines: [
    'Cards that say +X% ATK or +X% DEF (Might, Fortify, Glass Cannon, Endless Combo, Borrowed Power, Well Fed, Veteran, Heavy Pockets, Hoarder, Shield Bash) now add their percentages with each other and with the other buffs, instead of multiplying. Stacking several is weaker than before; Fortify at level 2 is +100% DEF, not x2.25.',
    'ATK cards now also raise a mage\'s Magic Power, and your allies take their ATK and DEF from your buffed stats again.',
  ] },
  { v: '5b-M1d', lines: [
    'Event and weather buffs (Hot meal, Polished armor, Shrine, Well, Weather, Traveler, Glutton, Campfire Tales) now add their percentages with your card buffs, so stacking them is weaker than before. ATK buffs from events now raise a mage\'s Magic Power too.',
    'Shield Bash now gives what its card says: 5% of each DEF at level 1 and 10% at level 2 (it gave about double before).',
  ] },
  { v: '5b-M1c', lines: [
    'Stat buffs now add their percentages: +50% ATK and +20% ATK give +70%, not x1.8. This covers Underdog, Coin Toss, Berserk, Fresh Legs and Iron Resolve, so stacking several of them is weaker than before.',
    'Shield Bash is added to your ATK first, so the +% ATK buffs scale it too.',
  ] },
  { v: '5b-M1b', lines: [
    'Berserk, Fresh Legs, Shield Bash and Iron Resolve now count in your ATK and DEF everywhere at once: the numbers under the scene, the Stats window and the damage you deal and take.',
    'Shield Bash adds a share of your DEF as it is right now, so Iron Resolve stacks make it grow. Echo and Archmage also affect it now.',
    'Fresh Legs also boosts counterattacks in the first 2 rounds.',
  ] },
  { v: '5b-M1a', lines: [
    'The Stats window now shows your ATK and DEF as the fight uses them (Underdog and Coin Toss included).',
  ] },
  { v: '5b-D2', lines: [
    'Fresh Legs now says what it does: +ATK in the first 2 rounds of a fight.',
    'The ATK number under the scene only counts effects that raise ATK (Underdog, Coin Toss, Berserk, Fresh Legs, Shield Bash); damage-only effects like Momentum and Echo are no longer counted.',
  ] },
  { v: '5b-D1', lines: [
    'DEF numbers no longer grow with every arc, so Shield Bash and other DEF-to-damage effects stay in line. The share of damage blocked is the same as before.',
    'During a fight the ATK, DEF and MDEF numbers under the scene now include your active buffs (Underdog, Coin Toss, Fresh Legs, Momentum, Shield Bash, Iron Resolve and more).',
    'Debug card picker: a - button takes a card off (one level at a time), and a card at its top level is greyed out right away.',
  ] },
  { v: '5b-S2', lines: [
    'Nothing changes in play: the game code is split into smaller files (bags, equipment drawer, effect icons, menus, debug menu).',
  ] },
  { v: '5b-H2', lines: [
    'Nothing changes in play: the three hero abilities now run on a shared set of triggers, which makes new heroes easier to add.',
  ] },
  { v: '5b-H1', lines: [
    'Hero-only cards now show the hero\'s full name in the Card Book ("Forest Archer only").',
  ] },
  { v: '5b-C5.3', lines: [
    'Loot now drops in the adventure. Fights sometimes leave a junk item (Elites more often, a boss always), and every treasure find holds one. Rarely a keepsake comes with it.',
    'Junk goes into the Loot bag, where you can sell it for coins or turn it into scrap. A full bag tells you so.',
  ] },
  { v: '5a-C5.3', lines: [
    'The My Equipment drawer is easier to move: tap its title bar to slide it up or down, or just drag it, no holding needed. The bar is taller and shows an arrow, and the stats behind the drawer no longer peek out at its sides.',
  ] },
  { v: '5a-C5.2', lines: [
    'The Changelog now lists only the versions. Tap one to read what it changed; opening another closes the first.',
    'The Loot bag now scrolls, so Sell, Scrap, Discard and Close always stay on screen.',
  ] },
  { v: '5a-C5.1', lines: [
    'New Freeze button at the top right of the scene: it stops the road and the fight (and the Hourglass sand) while every window and button still works. Continue is greyed out while frozen.',
    'Your effect icons and the enemy\'s now sit in a thin strip under the top bar, yours on the left and theirs on the right, so they no longer cover the menu and the text.',
    'Buffs of the same kind merge into one icon with a count and the real total. Tap it to see where every buff came from and how many fights it lasts.',
  ] },
  { v: '5a-C5', lines: [
    'Every adventure now has a black altar that gives a Mythic card. Each Mythic you take can lead to another; there is no limit on how many you can hold.',
    'Twin Blades: you take 30% more damage. Glass Cannon: +120% ATK, but -20% max HP and -10% physical and magical damage blocked.',
    'Bulwark: +50% hybrid damage blocked, but you deal 20% less damage. Endless Combo: every combo hit strikes once more for 50% damage, but -30% ATK.',
    'Vampire: the cost is now -30 Speed. Starfall: 600% ATK, but your other skills deal half damage in the first 3 rounds and you lose 10% Spellvamp.',
    'Time Stop: enemies lose their first 2 turns and have 0 Speed, but you lose 20% Accuracy. Echo: each skill casts twice the first time it goes off in a fight, but basic attacks deal half damage for 3 rounds.',
    'Overclock: a random skill goes off every turn for 2% of your current HP. Borrowed Power: +200% ATK, you lose 1% max HP every round and 0.2% every step, and it can kill you.',
    "Reaper's Mark: Elites and bosses under 25% HP take 50% more damage (normal enemies still die), enemies strike first.",
    'Hourglass is new: every fight a 3-second hourglass runs. If the sand falls you deal a big share of an enemy\'s HP; if it sticks you lose half your HP.',
  ] },
  { v: '5a-C4', lines: [
    'The shield now also shows as a grey layer on the red HP bar under the map.',
    'Three new Mythic cards: Double Trouble (fights happen twice as often), Brutal Expedition (half as many fights, but enemies are 1.5x stronger) and Final Destination (skip ahead to the final day).',
    'New Skill cards: Wisp, Rockfall, Siphon (Common) and Thunderclap, Ashen Wave, Last Spark (Rare).',
    'New Unique cards: Fresh Start, Quick Study, Second Helping (Common) and Bounty Hunter, Wayfarer\'s Rhythm, Forager\'s Luck (Rare).',
  ] },
  { v: '5a-C3', lines: [
    'Dead Eye, Shadow Dancer and Unbreakable now work (Archer, Scout and Warden cards).',
    'Blood Pact, Squire and Copycat are gone.',
    'Parry gives evasion, and every dodge counterattacks. Counter Stance now follows counterattacks and is only offered to the Scout or with Parry.',
    'Iron Skin, Fresh Legs, Finisher, Chain Combo, Shield Bash, Veteran, Hoarder, Heavy Pockets, Glutton, Scavenger, Stray Companion and Shadow Clone were reworked.',
    'Several cards changed type: Mending Light and Phoenix Rebirth are Unique, Third Strike is a Skill, and Divine Shield, Well Fed, Heavy Pockets, Coin Toss, Glutton and Hoarder are Stat cards.',
  ] },
  { v: '5a-L2', lines: [
    'Tapping a card in the Card Book or Your cards now shows its text in a strip at the bottom of the screen. Tap the strip to close it.',
    'The Upgrade and Replace card screens now look like Your cards: they scroll, and you tap a card to read it, then press the button.',
    'Boss Challenge is always in the menu. If you cannot open it, it tells you why.',
    'Cards from the end of a run are now saved to the Card Book.',
  ] },
  { v: '5a-L1', lines: [
    'New Changelog entry in the menu: shows what changed in each update.',
  ] },
];
// Glossary: longer explanations of game terms, grouped under umbrella entries.
const GLOSSARY = [      // [umbrella, colour, [[section, text, colour], ...]]: related terms share one entry; a text holds several <p>
  ['Domains', 'm', [
    ['Domain', 'What a hero\'s or enemy\'s power acts on. Matter: shaping substances (earth, water, air, metal, acid). Biology: living things and what happens to them (bodies, healing, disease, decay, death, undead, mind). Electromagnetism: charge, magnetism and light. Mechanics: motion and impact (projectiles, shockwaves, sound). Energy & Thermodynamics: heat and cold. Spacetime: space, time, gravity, the void and portals. A hero can have two domains; some have none. Magic is not a domain, it is a damage type.', 'm'],
    ['Domain matchup', 'Each domain beats one other: Energy & Thermodynamics beats Biology, Biology beats Matter, Matter beats Mechanics, Mechanics beats Electromagnetism, Electromagnetism beats Spacetime, Spacetime beats Energy & Thermodynamics. A hit on the domain it beats does 50% more damage; a hit from the domain that beats you does 50% less. Two domains multiply, so a weakness and a resist cancel. Nothing is immune. A ▲ next to a damage number means more than a neutral hit, a ▼ less. A fighter with no domain takes and deals normal damage.', 'm'],
    ['Domain DMG and Domain Resist', 'Domain DMG adds damage dealt while the attacker has a domain; Domain Resist cuts damage taken from an attacker that has one (up to 90%). Both work on top of the domain matchup, so a weakness is just a multiplier, never a negative stat. Burn, poison and Thorns ignore domains.', 'm'],
  ]],
  ['Damage types', 'r', [
    ['Physical and Magical', 'The two damage types. Physical damage is cut by Physical DEF, magical damage by Magical DEF.', 'r'],
    ['Hybrid', 'Uses both Physical and Magical at once: both attacks, both defenses or both penetrations.', 'r'],
    ['ATK and Magic Power', 'ATK is the attack of physical heroes, Magic Power the attack of magical heroes. Skills use whichever is higher.', 'r'],
    ['Penetration', 'Ignores part of the enemy DEF. Physical Penetration works on physical damage, Magic Penetration on magical.', 'r'],
  ]],
  ['Defense', 'b', [
    ['DEF', 'Cuts the damage you take by DEF / (DEF + K). K grows every arc, so the same DEF blocks less later; your core upgrades keep you up with it.', 'b'],
    ['Damage Reduction', 'Takes a percent off every hit after DEF. Sources stack with diminishing returns and never go above 80%.', 'b'],
    ['Block', 'A chance to halve a hit.', 'b'],
    ['Evasion', 'A chance to avoid a hit completely, up to 55%.', 'y'],
    ['Threat', 'The higher it is, the more enemy attacks are aimed at that unit instead of its teammates.', 'b'],
  ]],
  ['Crowd control', 'y', [
    ['Stunned', 'The unit loses its next turn. Resilience can resist it.', 'y'],
    ['Frozen', 'The unit loses its next turn. Resilience cannot stop it.', 'b'],
    ['Suppressed', 'The unit loses its next turn. Resilience cannot stop it.', 'm'],
    ['Resilience', 'A chance to resist being stunned. Sources stack with diminishing returns, never above 80%. Frozen and Suppressed ignore it. Enemies have it too, and bosses a lot.', 'b'],
  ]],
  ['Damage over time', 'm', [
    ['Burning', 'Takes a percent of its max HP every round. Up to 5 stacks, half on bosses.', 'r'],
    ['Poisoned', 'Takes a percent of its max HP every round. Up to 5 stacks, half on bosses.', 'g'],
    ['Damage rules', 'Magic DEF reduces it, Magic Penetration applies, it never crits.', 'm'],
  ]],
  ['Debuffs', 'r', [
    ['Slowed', 'The enemy\'s attacks do less damage for a few of its turns.', 'b'],
    ['Exposed', 'The enemy takes 20% more damage from your skills (not from basic attacks).', 'r'],
    ['Paralyzed', 'The enemy deals 20% less damage and has 20% less Speed.', 'y'],
    ['Blinded', 'At the start of each of its turns the enemy has a 40% chance to be unable to attack: no attack and no combo. Skills and abilities still work, and your Evasion still applies when it does attack.', 'y'],
    ['Effect Resistance', 'A chance for an enemy to resist each other debuff you put on it: Burning, Poisoned, Slowed, Exposed, Paralyzed and Blinded. Rolled for each effect on its own. Bosses have a lot.', 'b'],
  ]],
  ['Offense', 'y', [
    ['Crit and Crit damage', 'Crit is the chance to land a critical hit. Crit damage is how much damage that hit does (200% = double).', 'y'],
    ['Combo', 'A chance to attack again right after a hit, up to the hero combo limit.', 'y'],
  ]],
  ['Healing and shields', 'g', [
    ['Shield', 'Absorbs damage before your HP does. It lasts until the fight ends.', 'g'],
    ['Lifesteal and Spellvamp', 'Lifesteal heals you for a share of your basic attack damage, Spellvamp for a share of your skill damage. Both are capped at 20%.', 'g'],
  ]],
  ['Combat flow', 'r', [
    ['Speed', 'Every fighter has a speed (100 is normal). Each round the faster side gains its speed divided by the other side\'s, and acts once for every whole point, keeping the rest for later rounds (1.5 gives 1, 2, 1, 2 actions). Never more than 2 actions a round. An action is a full turn of hits and combos; skills and every-Nth-round effects count rounds, not actions.', 'r'],
    ['Round', 'One round is your turn (your hits, combos and allies) followed by the enemy turn. Skills that trigger every few rounds count these.', 'r'],
  ]],
  ['Smite', 'm', [
    ['Smite', 'His strike from the sky, every 3 rounds, before his normal attack. It counts as a skill, so skill damage, Spellvamp and Penetration apply to it. The main enemy takes the full hit and is stunned for a turn; every other enemy takes 75% of it, or 50% when three stand. If the enemy dies first, the next strike waits for the next fight.', 'm'],
    ['Judgement Smite', '30% of Smites, at every rank, with no extra damage of its own. Before the hit lands, the main enemy becomes Exposed, Paralyzed and Blinded for 2 of its turns, so Exposed raises the Smite itself. The stunned turn counts as the first of the two. At rank 5, a Smite that is not a Judgement Smite makes the next one certain, and the count carries through the whole run; and a Judgement Smite also Paralyzes, Blinds and Exposes the other enemies for 1 turn, with no stun.', 'y'],
    ['Smite bonuses', 'Skill dmg is added to every skill. Smite dmg includes it and adds a bonus for the Smite; Judgement dmg includes both and adds a bonus for the Judgement Smite. The stat sheet shows these totals. Smite vamp works the same way with Spellvamp.', 'r'],
  ]],
  ['Growth and skills', 'y', [
    ['Core, Specials, Character special', 'Core upgrades (HP, attack, DEF) grow every hero. Specials are a hero\'s own stats, up to 10 levels. The Character special is a hero ability with ranks 0 to 5.', 'y'],
    ['Arc skill', 'A permanent skill won by clearing an arc. You can use one at a time, and pick its variant in the Skills tab between adventures.', 'g'],
    ['Mythic cards', 'A Mythic is a rule-breaker with a hard cost. Every adventure has a black altar on one hidden day: pay its price and choose one of three. Each further Mythic comes from another altar the next day with a chance that halves every time (50%, then 25%, then 12.5%); a failed roll ends it. Mythics take no card slot and there is no limit. The next price is higher for each Mythic you hold. Leaving the altar does not lose it: it waits further down the road.', 'y'],
  ]],
  ['Gear and Expedition', 'g', [
    ['Gear', 'Six slots: weapon, off-hand, head, armor, boots, accessory. Each item adds a small bonus to your stats. Change it on the hero\'s Gear tab between runs.', 'y'],
    ['Merge', 'Turns copies of the same gear into one of the next rarity: 3 Common, 4 Rare or 5 Epic.', 'g'],
    ['Expedition', 'Send one hero out alone for an hour (also while the app is closed). He comes back with gear for your equipment, but cannot adventure while he is away.', 'g'],
  ]],
];
// Keyword colours (Step 4d-6b): words in descriptions get their colour from the TEXT: damage / ATK red, DEF and blocking blue, healing green, crit and combo gold, magic purple.
const KW = [[/Physical DEF|Magical DEF|hybrid DEF|damage blocked|halve a hit|DEF|MDEF|block|Block/g, 'b'], [/crit damage|crit chance|crit|combo|Combo|Crit/g, 'y'], [/Magic Power|magic|Magic/g, 'm'], [/[Hh]eals?|healing|lifesteal|Lifesteal|Spellvamp|shield|Shield|max HP|HP/g, 'g'], [/lose \d+% max HP|Costs? \d+% (?:of current |max )HP|[Dd]amage|ATK|attack/g, 'r']];
const KW_RE = new RegExp('\\b(?:' + KW.map(k => k[0].source).join('|') + ')\\b', 'g'), kwCat = w => (KW.find(k => new RegExp('^(?:' + k[0].source + ')$').test(w)) || [])[1];
const kw = html => String(html).replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag ? tag : txt.replace(KW_RE, w => `<span class="kw ${kwCat(w)}">${w}</span>`));
const ROLES = {
  tank:     { n: 'Tank', compHp: 1.25,     shield: true, off: 'stone',  d: 'High HP and DEF, low ATK. Draws hits and steps in for allies.',   base: { spd: 90, maxhp: 145, atk: 9, block: .1, def: 15, mdef: 15, crit: 0, threat: 2.5, guard: .3 } },
  fighter:  { n: 'Fighter', compHp: 1.5,  shield: true, off: 'bracer',  d: 'Balanced HP, ATK and DEF. Can fight and can hold a shield.',        base: { maxhp: 125, atk: 14, def: 11, mdef: 11, crit: .05, block: .05, threat: 2, guard: .15 } },
  ranger:   { n: 'Ranger',   shield: false, off: 'quiver', d: 'Glass cannon: high ATK, low HP and DEF.',                          base: { maxhp: 90, atk: 21, def: 3.2, mdef: 3.2, crit: .10 } },
  assassin: { n: 'Assassin', shield: false, off: 'emblem', d: 'Flexible stats with evasion and combos instead of raw power.',     base: { spd: 110, maxhp: 105, atk: 11, def: 3.2, mdef: 3.2, crit: .15, combo: .2, comboMax: 1, dodge: .15 } },
  mage:     { n: 'Mage',     shield: false, off: 'tome', d: 'Fights with Magic Power: skills, magic penetration, spellvamp.',    base: { maxhp: 80, atk: 0, mp: 20, def: 4, mdef: 9, crit: .05, atype: 'mag' } },
  support:  { n: 'Support',  shield: false, off: 'orb', d: 'Keeps allies and itself up: shields, healing, resilience.',        base: { maxhp: 110, atk: 8, def: 8, mdef: 8, resil: .1, threat: 1.2 } },
};

// ---------- Stat registry (Step 4d-1): one list for every stat shown on the Equip / Upgrade tabs. basic = shown for EVERY hero even at 0 (so new stats can be prepared);
// spk = a hero-specific stat, shown only when the hero has that special in his `sp` list. f: n = number, p = percent, r = 1 decimal. d = what it does (the tap-bubble text in step 4d-2).
const STATS = [
  { k: 'maxhp',    n: 'HP',          f: 'n', basic: true, d: 'How much damage you can take.' },
  { k: 'atk',      n: 'Phys ATK',    f: 'r', basic: true, d: 'Damage of your physical attacks.' },
  { k: 'mp',       n: 'Magic Pwr',   f: 'r', basic: true, d: 'Damage of your magical attacks.' },
  { k: 'def',      n: 'DEF',         f: 'd', basic: true, d: 'Blocks part of the damage you take.', t: b => `Blocks ${Math.round(100 * b.def / (b.def + kNow()))}% of physical damage.` },
  { k: 'mdef',     n: 'MDEF',        f: 'd', basic: true, d: 'Blocks part of the damage you take.', t: b => `Blocks ${Math.round(100 * b.mdef / (b.mdef + kNow()))}% of magical damage.` },
  { k: 'crit',     n: 'Crit',        f: 'p', basic: true, d: 'Chance to land a critical hit.' },
  { k: 'critDmg',  n: 'Crit dmg',    f: 'x', basic: true, d: 'Extra damage of a critical hit, on top of a normal hit.' },
  { k: 'ppen',     n: 'Phys Pen',    f: 'p', basic: true, d: 'Share of enemy Physical DEF your attacks ignore.' },
  { k: 'mpen',     n: 'Magic Pen',   f: 'p', basic: true, d: 'Share of enemy Magical DEF your magic ignores.' },
  { k: 'spd',      n: 'Speed',       f: 'n', basic: true, d: 'Faster than the enemy: you act more often. Slower: it does.' },
  { k: 'dodge',    n: 'Evasion',     f: 'p', basic: true, d: 'Chance to avoid a hit.' },
  { k: 'acc',      n: 'Accuracy',    f: 'p', basic: true, cardOnly: true, d: 'Cuts the enemy evasion against your attacks.' },
  { k: 'ddmg',     n: 'Domain DMG',  f: 'p', cardOnly: true, d: 'More damage dealt while your hero has a domain, on top of the domain matchup.' },
  { k: 'dres',     n: 'Domain Res.', f: 'p', cardOnly: true, d: 'Less damage taken from enemies that have a domain, on top of the domain matchup. Capped at 90%.' },
  { k: 'dr',       n: 'Dmg Red.',    f: 'p', basic: true, d: 'Less damage taken from every hit.' },
  { k: 'block',    n: 'Block',       f: 'p', basic: true, d: 'Chance to halve a hit.' },
  { k: 'combo',    n: 'Combo',       f: 'p', basic: true, d: 'Chance to attack again.' },
  { k: 'steal',    n: 'Lifesteal',   f: 'p', basic: true, cardOnly: true, d: 'Heals you for this share of your basic attack damage.' },
  { k: 'vamp',     n: 'Spellvamp',   f: 'p', basic: true, cardOnly: true, d: 'Heals you for this share of your skill damage.' },
  { k: 'rgn',      n: 'Regen',       f: 'p', basic: true, cardOnly: true, d: 'Heals you for this share of your max HP at the start of each of your turns.' },
  { k: 'ahl',      n: 'Ally heal',   f: 'p', basic: true, cardOnly: true, d: 'Heals each ally for this share of its max HP at the start of each of your turns.' },
  { k: 'resil',    n: 'Resilience',  f: 'p', basic: true, cardOnly: true, d: 'Chance to resist being stunned.' },
  { k: 'eres',     n: 'Effect Res.', f: 'p', cardOnly: true, d: 'Chance to resist each debuff put on it.' },
  { k: 'thorns',   n: 'Thorns',      f: 'p', cardOnly: true, d: 'Reflects this share of the damage you take back at the enemy.' },
  { k: 'opening',  n: 'Opening',     f: 'p', spk: 'opening',    d: 'Bonus damage on the first shot of a fight.' },
  { k: 'lastStand', n: 'Last Stand', f: 'p', spk: 'lastStand',  d: 'Less damage taken below half HP.' },
  { k: 'swChance', n: '2nd Wind',    f: 'p', spk: 'secondWind', d: 'Chance, when hit, to heal part of the hit.' },
  { k: 'skdmg',    n: 'Skill dmg',   f: 'p', spk: 'skillDmg',   d: 'More damage from every skill you use.' },
  { k: 'smdmg',    n: 'Smite dmg',   f: 'p', spk: 'skillDmg',   add: ['skdmg'],          d: 'Damage bonus on your Smite.' },          // `add`: the sheet shows this stat plus those (the totals)
  { k: 'jgdmg',    n: 'Judgement dmg', f: 'p', spk: 'skillDmg', add: ['smdmg', 'skdmg'], d: 'Damage bonus on your Judgement Smite.' },
  { k: 'smvamp',   n: 'Smite vamp',  f: 'p', spk: 'spellDrain', add: ['vamp'],           d: 'Spellvamp on your Smite.' },
];

const HEROES = [
  { id:'ranger1',  role:'ranger',   name:'Forest Archer', spr:'ranger1', dom:['mech'], camp:'ranger', ranged:true,  proj:'arrow', info:'Ranged · bow',            fams:['bow'], base:{ maxhp:90, atk:21, def:3.2, mdef:3.2, crit:.10 }, sp:['critDmg', 'pierce', 'opening'], ab:'eagleEye', cards:['deadeye'] },
  { id:'ranger2',  role:'assassin', name:'Knife Scout',   spr:'ranger2', dom:['space'], camp:'ranger', atkAnim:'throw',  ranged:true,  proj:'knife', info:'Throw · dagger',            fams:['dagger'], base:{ critDmg:1.75, maxhp:105, atk:11, def:3.2, mdef:3.2, crit:.15, combo:.2, comboMax:1, dodge:.15 }, sp:['combo', 'crit', 'dodge'], ab:'shadowStep', cards:['shadowdancer'], counters:true },
  { id:'ranger3',  role:'tank',     name:'Blade Warden',  spr:'ranger3', dom:['matter'], camp:'ranger', ranged:false, shield:false,   info:'Melee · spear',           fams:['spear'], base:{ critDmg:1.5, maxhp:145, atk:8, def:15, mdef:15, block:.1, threat:2.5, guard:.3 }, sp:['block', 'lastStand', 'secondWind'], ab:'ironResolve', cards:['unbreakable'] },
  {
    id: 'dark_oracle3', role: 'mage', name: '3rd Oracle', spr: 'dark_oracle3', dom: ['em'], camp: 'ranger',
    atkAnim: 'attack', ranged: true, proj: 'default_orb', info: 'Ranged · staff', fams: ['staff'],
    base: { mp: 18, critDmg: 1.75 }, sp: ['magicPierce', 'spellDrain', 'skillDmg'], ab: 'smite', cards: ['verdict'],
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
// Creatures you can meet on the road or at camp without fighting. Their LOOK says nothing about what they want (that is the point).
// fx = rig id (js/rigs_creatures.js); name = how the log calls them. ENEMIES creatures can show up here too, and any ENEMIES creature can turn out to be an ambusher.
const NPCS = [
  { fx:'seer1',     name:'seer' },     { fx:'alchemist2', name:'alchemist' }, { fx:'oracle1', name:'oracle' },
  { fx:'goblin',    name:'goblin' },   { fx:'orc',        name:'orc' },       { fx:'ogre',    name:'ogre' },    { fx:'satyr1',    name:'satyr' },
  { fx:'golem1',    name:'golem' },
];

// ===== Step 3.9: encounter text pools =====
// LINES[role][key] = an array; one is picked at random, never the same one twice in a row (pickNR in js/encounters.js).
// {a} / {A} in a 'meet' line = "a seer" / "A seer".
const LINES = {
  meet:  ['{A} is waiting by the road.', 'You meet {a} on the road.', '{A} steps out and waves.', '{A} sits on a stone by the path.', 'You notice {a} up ahead.', '{A} blocks the road, smiling.'],
  bye:   ['Safe travels!', 'Farewell, traveler.', 'Good luck out there.', 'See you on the road.', 'May the road be kind.'],
  merchant: { say: ['Fine wares, fair prices!', 'Best prices on the road!', 'Looking for something, traveler?'],
              ask: ['Hungry? Hurt? I sell what a traveler needs.', 'A long road makes a hungry traveler. Buy something?', 'Everything a wanderer needs, right here.'] },
  gift:     { say: ['I have a gift for you!', 'Wait, take this!', 'You there! A present!'],
              ask: ['You look like you could use a hand. Choose one.', 'No tricks, no price. Pick one.', 'Today is your lucky day. Choose.'] },
  healer:   { say: ['You look hurt. Let me help.', 'Easy now. Let me look at you.', 'Those wounds need care.'],
              ask: ['I know a bit about healing.', 'Sit a moment. I can mend you.', 'A healer never lets a hurt traveler pass.'] },
  gambler:  { say: ['Feeling lucky, traveler?', 'Care for a little wager?', 'Heads or tails, friend?'],
              ask: ['Double or nothing. A coin toss, fair and square.', 'One toss. Win and I pay double. Lose and I keep it.', 'The coin never lies. Want to try?'] },
  shrine:   { say: ['Power asks a price...', 'Strength is never free...', 'Give, and you shall receive...'],
              ask: ['I can lend you strength, for a price.', 'The old powers listen to those who give.', 'Offer something, and I will make you stronger.'] },
  ambush:   { say: ['Well met, traveler!', 'Hello, friend!', 'What a fine day!'],
              ask: ["Fine day for a walk, isn't it? Come, share the road with me.", 'Such good company is rare. Walk with me a while.', 'Friend! Come closer, let me look at you.'],
              turn: ['Hand over your coins!', 'Ha! Fooled you!', 'Too slow, traveler!'] },
  hungry:   { say: ["I'm so hungry...", 'Please... any food?', 'Got anything to eat?', 'My stomach is growling...'],
              ask: ["I haven't eaten in days. Could you spare some fruit?", 'Please, traveler. Just something to eat.', "I've been walking on an empty stomach. Do you have any food?"],
              thanks: ['Bless you, traveler!', 'You are kind. Thank you!', 'That saves me. Thank you!'],
              refuse: ['They nod sadly and shuffle off.', '"I understand," they whisper.', 'They look at the ground and walk on.'],
              meet: ['{A} sits by the road, holding a rumbling belly.', '{A} stumbles toward you, looking weak.'] },
  fedReturn:{ say: ["Hey! It's you!", 'I remember you!', 'There you are!'],
              ask: ['You fed me when I was starving. I never forgot. Please, take this.', 'Remember me? You shared your fruit. Now it is my turn.', 'I have been looking for you! You saved me once. Take this.'],
              meet: ['{A} runs up to you, waving. You have seen them before.', 'Someone calls your name. It is {a} you once fed.'] },
  faith:    { say: ['Hey you...', 'Psst. A question.', 'Stop. I must ask you something.'],
              ask: ['Do you believe in faith?', 'Tell me, traveler: do you have faith?', 'Faith. Do you believe in it, or not?', 'Quick question. Faith: real, or not?'],
              react: ['"Hm. Interesting."', '"I see."', '"Is that so?"', '"Thank you. That is all."', '"Hm."'],
              againYes: ['Last time you said you believed. Still?', 'You told me you had faith. Do you still?'],
              againNo: ["Last time you said you didn't believe. Still?", 'You told me you had no faith. Still so?'],
              same: ['"Steadfast."', '"Good. Good."', '"Hm. The same as before."'],
              changed: ['"People change."', '"Ah. Something happened on the road?"', '"Interesting. Very interesting."'],
              meet: ['{A} stands in the middle of the road, staring at nothing.', '{A} is waiting for you, as if it knew you would come.'] },
  storyteller: { say: ['Care for a story?', 'Sit, listen, traveler.', 'I have a tale or two.'],
              ask: ['Every road has a story. Want to hear one?', 'Shall I tell you something I heard on the road?', 'A story costs nothing. Listen?'],
              meet: ['{A} sits on a log, humming an old tune.'] },
  sleeper:  { say: ['Zzz...', 'Zzzz... mmm...', 'Snnrk...'],
              meet: ['{A} is fast asleep in the middle of the road.', '{A} is snoring loudly right on the path.'],
              ask: ['It sleeps deeply. Snoring shakes the grass.', 'Zzz... it mumbles something about breakfast.'],
              gift: ['It wakes with a yawn, and presses something into your hand.', 'It blinks awake, grateful you did not leave it in the rain.'],
              mad: ['It wakes up grumpy! It attacks!', 'It wakes up and does NOT like you!'],
              roll: ['It mumbles in its sleep and rolls over.', 'It opens one eye, shuts it again, and snores on.'],
              sneak: ['You tiptoe past. It never stirs.', 'You sneak by. It smacks its lips and sleeps on.'] },
  thief:    { say: ['Nice day, friend!', 'Well met! Walk with me?', 'Such a lovely road!'],
              ask: ['Stay and chat a while! I love hearing about travels.', 'You look interesting. Tell me about your journey?', 'A friend at last! Come, let us talk.'],
              clean: ['A pleasant chat. They wave goodbye. Nothing seems to be missing.'],
              empty: ['They pat your pockets, find nothing, and leave disappointed.'],
              meet: ['{A} greets you far too warmly.'] },
  swapper:  { say: ['Swaps! Best swaps!', 'Trade? Trade!', 'I swap, you smile!'],
              ask: ['I swap one thing for another. You never know what you get. Fruit for fruit?', 'Give me one fruit, I give you a different one. Fair?'],
              none: ['"Come back when you have something to swap."'] },
  fortune:  { say: ['I see... I see...', 'The cards whisper...', 'Ahh, yes...'],
              ask: ['Shall I look at what lies ahead on your road?', 'Your road is open to me. Want a peek at what comes next?'],
              none: ['"Tomorrow is a fog, even to me."'] },
  challenger:{ say: ['Fight me!', 'I challenge you!', 'Care for a duel?'],
              ask: ['A duel, friend! Win, and I pay you. Lose... well.', 'I have been waiting for a worthy opponent. Duel?', 'Show me what you can do. A friendly fight, winner takes the purse.'],
              decline: ['They shrug. "Another time."', '"Coward," they laugh, but kindly.'],
              meet: ['{A} blocks the road, flexing.'] },
  riddler:  { say: ['Riddle me this!', 'Think fast!', 'A puzzle for you!'],
              right: ['"Correct! Well done!"', '"Clever! Here you go."', '"You know your riddles!"'],
              wrong: ['"Wrong! Better luck next time."', '"Nope! Hehe."', '"Not quite!"'],
              meet: ['{A} grins at you, tapping its head.'] },
  lost:     { say: ['Excuse me?', 'Which way...?', 'Oh, hello!'],
              ask: ['I am lost! Is the next village to the left or to the right?', 'Oh, thank goodness! Which way is it, left or right?', 'I have been going in circles. Left or right?'],
              right: ['"Yes, this looks familiar! Thank you!"', '"That is the way! You are a lifesaver."'],
              wrong: ['They set off the wrong way and vanish into the grass. Oh dear.', 'They thank you, and walk straight into a bush. Oh well.'],
              unsure: ['"Oh. Well, thanks anyway."', 'They shrug and wander off.'],
              meet: ['{A} is turning in circles, holding a crumpled map.'] },
  stare:    { say: ['...', '.....', '...?'],
              act: ['It stares at you. You stare back.', 'It looks at you for a long time. Then it looks away.', 'It says nothing. Neither do you.', 'It tilts its head, as if it knows you. Then it turns and leaves.'],
              meet: ['{A} is standing perfectly still, looking right at you.'] },
  boar:     { boast: ['Burn it all! Leave not one barn standing!', 'Bring me the grain! Bring me the cattle!', 'Hahaha! The whole road is MINE!'],
              notice: ['Hm? A little traveler, all alone.', 'And who are you supposed to be?', 'Another fool on my road?'],
              heroReply: ['Step aside.', 'Your raids end here.', 'I am not afraid of you.'],
              mention: ['The last one who came hunting me is still lying in the dirt, I think.', 'A winged girl tried to stop me. I left her bleeding on the road.', 'Come to avenge the winged one? She is not getting up.'],
              generic: ['Nobody has stopped me yet. Why would you?', 'Run home, little one. I will not say it twice.', 'You are not the first to try. You will not be the last.'],
              call: ['Let us see how long you last!', 'Come, then! I am hungry!'],
              heroCut: ['Boar King, your raids end—', 'I came to stop—'],
              recognize: ['YOU?! You should be dead!', 'The winged girl?! I left you bleeding on that road!', 'Impossible... you were finished!'],
              valk: ['You left me alive. That was your mistake.', 'A stranger gave me what I needed. Now you bleed.', 'Stand with me, traveler. We end this together.'],
              callTwo: ['Fine! Then you can die TOGETHER!', 'Hah! Two for the price of one!'] },
  valkEnd:  { friendA: ['We did it. I could not have brought down the Boar King without you.', 'He is finished. I would never have beaten him alone. Thank you.'],     // Step 3.10d-3: what she says after the Boar King falls (she is standing)
              friendB: ['I won\'t forget this. If our roads cross again, I\'ll be glad of it.', 'I won\'t forget this. If our roads cross again, I will be glad of it.'],
              knockedA: ['I am sorry. I was too weak to stand beside you when it mattered.', 'Forgive me. I could not keep up. You carried the fight.'],           // she was knocked out
              knockedB: ['But we killed him together, and he would never have fallen without you.'],
              knockedC: ['Next time I\'ll stand beside you properly. Until then, thank you.'],
              feather: ['On a fence post by the road, a single white feather rests.'] },
  valk:     { meet: ['A woman in winged armor lies by the road, one hand pressed to her side.'],
              say: ['...Don\'t come closer. Please...', 'Raiders... they were waiting for me...', 'Ngh... not like this...'],
              ask: ['I came to hunt the Boar King. His raiders were waiting on the road, and now I cannot stand.', 'The Boar King\'s raiders ambushed me. I could not get up again. I do not know what to ask of you.'],
              thanks: ['Thank you, stranger. I can stand again.', 'That helped more than you know. Thank you.'],
              leave: ['You leave her lying by the road.', 'You walk on. Behind you, she does not call out.'],
              feather: ['A white feather lies on the road ahead, bright against the dust.', 'You find a white feather on the road. Someone strong passed this way.'] },
};
const NPC_NEW = ['hungry', 'faith', 'storyteller', 'sleeper', 'thief', 'swapper', 'fortune', 'challenger', 'riddler', 'lost', 'stare'];
const LORE = [
  'They say the Boar King was a gentle farmer once, before the crown found him.',
  'The old road loops forever. Walk far enough and you pass your own footprints.',
  'A winged warrior watches the road. She remembers every kindness, and every cruelty.',
  'Goblins do not hate travelers. They hate being asked for directions.',
  'The ogres built the milestones, long ago. They never finished counting.',
  'A merchant once sold a bottle of fog. Nobody has seen him since. Or the fog.',
  'The satyrs play their pipes backwards on purpose. Nobody knows why.',
  'Golems remember every footstep that ever crossed them. That is why they are so quiet.',
  'They say the road gets stranger the farther you go. Swamps, then wastelands. I never made it.',
];
const RIDDLES = [
  { q: 'What has hands but cannot clap?', a: 'A clock', w: ['A ghost', 'A tree'] },
  { q: 'What gets wetter the more it dries?', a: 'A towel', w: ['A river', 'A cloud'] },
  { q: 'What has a mouth but never eats?', a: 'A river', w: ['A bear', 'A boot'] },
  { q: 'What can you catch but never throw?', a: 'A cold', w: ['A ball', 'A stone'] },
  { q: 'The more you take, the more you leave behind. What am I?', a: 'Footsteps', w: ['Coins', 'Breath'] },
  { q: 'What has keys but opens no door?', a: 'A piano', w: ['A map', 'A lock'] },
  { q: 'What runs but never walks?', a: 'Water', w: ['A rabbit', 'A clock'] },
];
const FORTUNE = { fight: 'a fight waits for you.', pack: 'a group of creatures waits for you.', elite: 'something big and angry waits for you.', npc: 'a stranger waits, with something on their mind.', loot: 'there is treasure.', berries: 'there is sweet fruit by the road.',
  trap: 'danger! Watch your step.', nothing: 'nothing at all. A quiet moment.', place: 'a strange place, where you must choose.', boss: 'a great shadow.', boss0: 'a great shadow. The Boar King, and his raiders.' };
const HINTS = { fight: ['Deep claw marks cut across the road, still fresh.', 'The grass ahead is trampled flat. Something big stood here.'],
  pack: ['Many tracks cross the road here. A whole group passed by.'], elite: ['A tree is snapped in half beside the road. Something very big did that.'], npc: ['Fresh footprints, and a dropped hat. Someone is nearby.', 'A small fire still smokes by the road. Someone was just here.'],
  loot: ['A single coin glitters in the dust, as if dropped in a hurry.', 'Something shiny lies half-buried ahead.'], berries: ['Seeds and fruit peels are scattered along the road.'],
  trap: ['The dirt ahead looks oddly smooth. Too smooth.', 'A frayed rope hangs from a branch, swaying.'], nothing: ['The tracks go in circles, then simply stop.', 'Only wind, and the sound of your own steps.'],
  place: ['The road ahead looks... different. Hard to say how.'], boss: ['The ground trembles.'], boss0: ['The ground trembles. Burned fences line the road: the Boar King is close.', 'Smoke hangs over the road ahead, and somewhere a great voice laughs.'] };
const PLACE = {
  crossroads: { ask: ['The road splits in three. No signs, no hints. Which way?', 'A crossroads. Three paths, all look the same. Choose.', 'The road forks and forks again. Pick a path.'], paths: ['Left path', 'Middle path', 'Right path'],
    quiet: ['The path winds around and rejoins the road. Nothing happens.', 'A pleasant walk, and nothing more.'], fight: 'Something is waiting at the end of the path!' },
  bridge: [ { ask: 'The bridge is out. The river is wide and cold.', detour: 'You find a long way around. It costs time, and hunger.', push: 'You wade through the icy water. It hurts.' },
            { ask: 'A huge fallen tree blocks the road.', detour: 'You walk around the whole thicket. It costs time, and hunger.', push: 'You climb and scrape your way over. It hurts.' } ],
  camp: { ask: ['An abandoned camp. The fire is cold, but the tent still stands.', 'Someone left in a hurry. Bags and a pot lie in the grass.'], none: ['You find nothing but ashes and old bones.', 'Someone picked it clean long ago.'], fight: 'Its owners come back, and they are not happy!' },
  well: { ask: ['An old stone well. Something glimmers far below.', 'A mossy well stands by the road. Faint whispers rise from it.'],
    nothing: ['The coin sinks. Silence. Then a distant plop.', 'Nothing happens. The well keeps its secret.'], good: ['A warm light rises from the water. You feel blessed.', 'The well hums softly. You feel stronger.'], bad: ['The water turns cold and dark. You feel cursed.', 'A chill runs through you. That was a mistake.'] },
  weather: [ { t: 'The sun breaks through the clouds. You feel strong. +15% ATK for the next 2 fights.', stat: 'atk', mult: 1.15, fights: 2, good: 1 },
             { t: 'A cool breeze at your back. You walk lighter. +15% DEF for the next 2 fights.', stat: 'def', mult: 1.15, fights: 2, good: 1 },
             { t: 'Heavy rain soaks you to the bone. -10% ATK for the next 2 fights.', stat: 'atk', mult: .9, fights: 2 },
             { t: 'Thick fog rolls in. You can barely see. -10% DEF for the next 2 fights.', stat: 'def', mult: .9, fights: 2 } ],
  footprints: ['You notice footprints on the road.', 'Something marked the road ahead.', 'You stop and study the ground.'],
};

// Effect registry (Step 4d-8b): one entry per buff / debuff / status. ic = 20x20 icon path, col = colour, b = corner badge (up / dn), t = what it does.
const EFF_IC = { sword: 'M15 2h3v3L8 15l-3-3zM3 13l4 4-2 1-3-3z', shield: 'M10 1l8 3v5c0 5-3.5 8.5-8 10C5.5 17.5 2 14 2 9V4z', heart: 'M10 18S2 12.5 2 7a4 4 0 018-1.5A4 4 0 0118 7c0 5.5-8 11-8 11z',
  flame: 'M10 1c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 0-6 1-9z', drop: 'M10 1c3 4.5 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-6.5 6-11z',
  star: 'M10 1l2.6 5.6 6 .7-4.5 4.1 1.3 6L10 14.4 4.6 17.4l1.3-6L1.4 7.3l6-.7z', snow: 'M9 1h2v6.2l4.4-4.4 1.4 1.4L12.6 8.6H19v2h-6.4l4.2 4.4-1.4 1.4L11 12v7H9v-7l-4.4 3.8-1.4-1.4 4.2-4.4H1v-2h6.4L3.2 4.2l1.4-1.4L9 7.2z',
  chev: 'M3 2l7 6 7-6v4l-7 6-7-6zM3 10l7 6 7-6v4l-7 4-7-4z', ban: 'M10 1a9 9 0 100 18 9 9 0 000-18zm0 2.5a6.5 6.5 0 015.2 10.3L6.2 4.8A6.5 6.5 0 0110 3.5zM4.8 6.2l9 9A6.5 6.5 0 014.8 6.2z', leaf: 'M17 2C8 2 3 6 3 12c0 2 1 4 2 5 0-5 4-9 9-10-4 2-7 5-8 10 1 1 3 2 5 2 6 0 9-6 9-17z',
  target: 'M10 1.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zm0 2a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3.2a3.3 3.3 0 100 6.6 3.3 3.3 0 000-6.6z',
  bolt: 'M11.5 1L4 11h5l-1.5 8L16 8.5h-5z',
  eye: 'M10 4C5.5 4 2.5 7.5 1 10c1.5 2.5 4.5 6 9 6s7.5-3.5 9-6c-1.5-2.5-4.5-6-9-6zm0 2.2a3.8 3.8 0 110 7.6 3.8 3.8 0 010-7.6zM10 8.3a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM3 16.5L15.8 3.7l1.2 1.2L4.2 17.7z',
};
const EFFECTS = {
  atkUp:   { n: 'ATK up',        ic: 'sword',  col: '#ffb04a', b: 'up', t: 'Your ATK is raised for a few fights.' },
  atkDown: { n: 'ATK down',      ic: 'sword',  col: '#ff6b6b', b: 'dn', t: 'Your ATK is lowered for a few fights.' },
  defUp:   { n: 'DEF up',        ic: 'shield', col: '#6aa8ff', b: 'up', t: 'Your DEF and MDEF are raised for a few fights.' },
  defDown: { n: 'DEF down',      ic: 'shield', col: '#ff6b6b', b: 'dn', t: 'Your DEF and MDEF are lowered for a few fights.' },
  hpUp:    { n: 'Max HP up',     ic: 'heart',  col: '#7be07b', b: 'up', t: 'Your max HP is raised for a few fights.' },
  hpDown:  { n: 'Max HP down',   ic: 'heart',  col: '#ff6b6b', b: 'dn', t: 'Your max HP is lowered for a few fights.' },
  resolve: { n: 'Iron Resolve',  ic: 'shield', col: '#ffb27f', b: 'up', t: 'Each hit you take raises your DEF and MDEF until the fight ends.' },
  shield:  { n: 'Shield',        ic: 'shield', col: '#cfd8e3',            t: 'Absorbs damage before your HP.' },
  fward:   { n: 'First-Round Ward', ic: 'shield', col: '#cfe8ff', b: 'up', t: 'You take no damage this round.' },
  ward:    { n: 'Ward',          ic: 'leaf',   col: '#8fe08f',            t: 'Absorbs damage before your HP.' },
  stun:    { n: 'Stunned',       ic: 'star',   col: '#ffd23f',            t: 'You lose your next turn.' },
  frozen:  { n: 'Frozen',        ic: 'snow',   col: '#8fd8ff',            t: 'You lose your next turn. Resilience does not help.' },
  suppress:{ n: 'Suppressed',    ic: 'ban',    col: '#c9a8ff',            t: 'You lose your next turn. Resilience does not help.' },
  burn:    { n: 'Burning',       ic: 'flame',  col: '#ff8a3d',            t: 'Takes magic damage each round. Stacks.' },
  poison:  { n: 'Poisoned',      ic: 'drop',   col: '#7be07b',            t: 'Takes magic damage each round. Stacks.' },
  slow:    { n: 'Slowed',        ic: 'chev',   col: '#9fd0ff',            t: 'Hits weaker for a few rounds.' },
  foeStun: { n: 'Stunned',       ic: 'star',   col: '#ffd23f',            t: 'Loses its next turn.' },
  vuln:  { n: 'Exposed',   ic: 'target', col: '#ff7a59', t: 'Takes 20% more damage from your skills.' },
  para:  { n: 'Paralyzed', ic: 'bolt',   col: '#ffe14d', t: 'Deals 20% less damage and has 20% less Speed.' },
  blind: { n: 'Blinded',   ic: 'eye',    col: '#e8e8f0', t: 'Each turn, 40% chance it cannot attack.' }
};
