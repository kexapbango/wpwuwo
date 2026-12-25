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
  skillDmg:    { name: 'Skill Damage',      max: 10, f: (p, l) => { p.skdmg = (p.skdmg || 0) + .01 * l; p.smdmg = (p.smdmg || 0) + .02 * l; },     // two layers: Smite damage sits on top of skill damage
                 d: l => `${uv('+' + 2 * l + '%')} Smite damage, ${uv('+' + l + '%')} damage from all your skills` },
};

// hero abilities (Character special): passive triggers, ranks 0 to 5 (rank 0 does nothing). f(p, r) writes the rank's numbers into the stats
const abilPic = (ab, rank) => `assets/ui/abil_${ab}${rank >= 5 ? '_5' : ''}.png?v=${VER}`;      // a hero ability's icon; rank 5 (the top) has its own art
const UP_ABILITY = {
  // r5 = the extra the top rank adds, shown on every hero's ability row (Step 4d-4a). Rank 0 does nothing.
  eagleEye: { name: 'Eagle Eye', max: 5, f: (p, r) => p.eagle = { n: r >= 5 ? 2 : 3, mul: .10 * r },
    d: r => `Every ${uv(r >= 5 ? '2nd' : '3rd')} attack is a charged arrow that always crits, ${uv('+' + 10 * r + '%')} damage. RUSH button: ${uv('+30%')} attack and movement speed for ${uv('4')} s (cooldown ${uv('7')} s)`,
    r5: 'every 2nd shot is a charged arrow instead of every 3rd' },
  shadowStep: { name: 'Shadow Step', max: 5, f: (p, r) => { p.shadow = { lo: r >= 5 ? 2 : 1, hi: r >= 5 ? 4 : 2, mul: .45 + .10 * (r - 1) }; },
    d: r => `After every dodge, counter with ${uv((r >= 5 ? '2-4' : '1-2'))} knives at ${uv(45 + 10 * (r - 1) + '%')} ATK each. SHADOW button: hide for up to ${uv('3')} s; attacking throws those knives, being hit is evaded and countered (cooldown ${uv('3')} s after, ${uv('1')} s less per counter)`,
    r5: '2-4 knives per counter instead of 1-2' },
  // Iron Resolve (C1): each hit taken or dodged adds rank% hybrid DEF this fight, up to 10 stacks (50% at rank 5). Thorns 10% per rank (50% at rank 5, adds to Thorns cards). Rank 5: heal 50% of the damage Thorns deals. No DEF-to-ATK conversion any more.
  ironResolve: { name: 'Iron Resolve', max: 5, f: (p, r) => { p.resolve = { def: .01 * r, max: 10, heal: r >= 5 ? .5 : 0 }; p.thorns += .1 * r; },
    d: r => `Each hit taken or dodged adds ${uv(r + '%')} hybrid DEF this fight, up to 10 stacks. Reflects ${uv(10 * r + '%')} of the damage you take. TAUNT button: hit every enemy on screen ${uv('3')} times for ${uv('100%')} ATK and draw their attacks for ${uv('4')} s (cooldown ${uv('12')} s)`,
    r5: 'you heal for half of the damage your Thorns deal' },
  smite: { name: 'Smite', max: 5,
    f: (p, r) => { p.smite = { mul: 1.5 + .25 * (r - 1), guar: r >= 5 }; },
    d: r => `SMITE button (cooldown ${uv('8')} s): a strike on the nearest enemy’s spot for ${uv(150 + 25 * (r - 1) + '%')} Magic Power that stuns; enemies around it take half. ${uv('30%')} are a Judgement Smite: twice the damage, wider, and it Paralyzes, Blinds and Exposes`,
    r5: 'after a strike that is not a Judgement Smite, the next one always is' },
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
    ['Attack Speed', 'How often your basic attack can be used in Free Roam. 100% is one attack every 0.6 s.', 'r'],
    ['Movement Speed', 'How fast you walk (100 is normal). In the old Adventure it is also the turn order: each round the faster side gains its speed divided by the other side\'s, and acts once for every whole point, keeping the rest for later rounds (1.5 gives 1, 2, 1, 2 actions). Never more than 2 actions a round. An action is a full turn of hits and combos; skills and every-Nth-round effects count rounds, not actions.', 'r'],
    ['Round', 'One round is your turn (your hits, combos and allies) followed by the enemy turn. Skills that trigger every few rounds count these.', 'r'],
  ]],
  ['Smite', 'm', [
    ['Smite', 'His strike from the sky, every 3 rounds, before his normal attack. It counts as a skill, so skill damage, Spellvamp and Penetration apply to it. The main enemy takes the full hit and is stunned for a turn; every other enemy takes 75% of it, or 50% when three stand. If the enemy dies first, the next strike waits for the next fight.', 'm'],
    ['Judgement Smite', '30% of Smites, at every rank, with no extra damage of its own. Before the hit lands, the main enemy becomes Exposed, Paralyzed and Blinded for 2 of its turns, so Exposed raises the Smite itself. The stunned turn counts as the first of the two. At rank 5, a Smite that is not a Judgement Smite makes the next one certain, and the count carries through the whole run; and a Judgement Smite also Paralyzes, Blinds and Exposes the other enemies for 1 turn, with no stun.', 'y'],
    ['Smite bonuses', 'Skill dmg is added to every skill. Smite dmg includes it and adds a bonus for the Smite; Judgement dmg includes both and adds a bonus for the Judgement Smite. The stat sheet shows these totals. Smite vamp works the same way with Spellvamp.', 'r'],
  ]],
  ['Growth and skills', 'y', [
    ['Mastery and Character special', 'Mastery holds a hero\'s own stats: three arms of 5 nodes, bought with coins. The Character special is a hero ability with ranks 0 to 5.', 'y'],
    ['Arc skill', 'A permanent skill won by clearing an arc. You can use one at a time, and pick its variant in the Skills tab between adventures.', 'g'],
    ['Mythic cards', 'A Mythic is a rule-breaker with a hard cost. Every adventure has a black altar on one hidden day: pay its price and choose one of three. Each further Mythic comes from another altar the next day with a chance that halves every time (50%, then 25%, then 12.5%); a failed roll ends it. Mythics take no card slot and there is no limit. The next price is higher for each Mythic you hold. Leaving the altar does not lose it: it waits further down the road.', 'y'],
  ]],
  ['Gear and Expedition', 'g', [
    ['Gear', 'Six slots: weapon, off-hand, head, armor, boots, accessory. Each item adds a small bonus to your stats. Change it on the hero\'s Gear tab between runs.', 'y'],
    ['Upgrade', 'Raises an item\'s main stat, up to +5. Common and Rare use Normal Stones, Epic and Legendary use Superior Stones. +1 to +5 cost 1, 2, 3, 4 and 5 stones; +5 is three times the +0 value. A Legendary also needs 1 Aether Shard for +5. Small stats are not upgraded.', 'g'],
    ['Dismantle', 'Removes an item from the bag. Common gives 1 Normal Stone, Rare 2, Epic 1 Superior Stone, Legendary 2 Superior Stones and 1 Reforge fragment. 10 fragments make 1 Reforge Stone. Upgrade stones are not returned.', 'g'],
    ['Expedition', 'Send one hero out alone for an hour (also while the app is closed). He comes back with gear for your equipment, but cannot adventure while he is away.', 'g'],
  ]],
];
// Keyword colours (Step 4d-6b): words in descriptions get their colour from the TEXT: damage / ATK red, DEF and blocking blue, healing green, crit and combo gold, magic purple.
const KW = [[/Physical DEF|Magical DEF|hybrid DEF|damage blocked|halve a hit|DEF|MDEF|block|Block/g, 'b'], [/crit damage|crit chance|crit|combo|Combo|Crit/g, 'y'], [/Magic Power|magic|Magic/g, 'm'], [/[Hh]eals?|healing|lifesteal|Lifesteal|Spellvamp|shield|Shield|max HP|HP/g, 'g'], [/lose \d+% max HP|Costs? \d+% (?:of current |max )HP|[Dd]amage|ATK|attack/g, 'r']];
const KW_RE = new RegExp('\\b(?:' + KW.map(k => k[0].source).join('|') + ')\\b', 'g'), kwCat = w => (KW.find(k => new RegExp('^(?:' + k[0].source + ')$').test(w)) || [])[1];
const kw = html => String(html).replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag ? tag : txt.replace(KW_RE, w => `<span class="kw ${kwCat(w)}">${w}</span>`));
const ROLES = {
  tank:     { n: 'Tank', compHp: 1.25,     shield: true, off: 'stone',  d: 'High HP and DEF, low ATK. Draws hits and steps in for allies.',   base: { spd: 90, aspd: .9, maxhp: 145, atk: 9, block: .1, def: 15, mdef: 15, crit: 0, threat: 2.5, guard: .3 } },
  fighter:  { n: 'Fighter', compHp: 1.5,  shield: true, off: 'bracer',  d: 'Balanced HP, ATK and DEF. Can fight and can hold a shield.',        base: { maxhp: 125, atk: 14, def: 11, mdef: 11, crit: .05, block: .05, threat: 2, guard: .15 } },
  ranger:   { n: 'Ranger',   shield: false, off: 'quiver', d: 'Glass cannon: high ATK, low HP and DEF.',                          base: { maxhp: 90, atk: 21, def: 3.2, mdef: 3.2, crit: .10 } },
  assassin: { n: 'Assassin', shield: false, off: 'emblem', d: 'Flexible stats with evasion and combos instead of raw power.',     base: { spd: 110, aspd: 1.1, maxhp: 105, atk: 11, def: 3.2, mdef: 3.2, crit: .15, combo: .2, comboMax: 1, dodge: .15 } },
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
  { k: 'spd',      n: 'Movement Speed', f: 'n', basic: true, d: 'How fast you walk (100 is normal). In the old Adventure, being faster than the enemy also gives extra actions.' },
  { k: 'aspd',     n: 'Attack Speed',   f: 'p', basic: true, d: 'How often your basic attack can be used in Free Roam (100% is every 0.6 s).' },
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
  { k: 'smvamp',   n: 'Smite vamp',  f: 'p', spk: 'spellDrain', add: ['vamp'],           d: 'Spellvamp on your Smite.' },
];

const HEROES = [
  { id:'ranger1',  role:'ranger',   name:'Forest Archer', spr:'ranger1', dom:['mech'], camp:'ranger', ranged:true,  proj:'arrow', info:'Ranged · bow',            fams:['bow'], base:{ maxhp:75.6, atk:40.7, def:3.2, mdef:3.2, crit:.10 }, sp:['critDmg', 'pierce', 'opening'], ab:'eagleEye', cards:['deadeye'] },
  { id:'ranger2',  role:'assassin', name:'Knife Scout',   spr:'ranger2', dom:['space'], camp:'ranger', atkAnim:'throw',  ranged:true,  proj:'knife', info:'Throw · dagger',            fams:['dagger'], base:{ critDmg:1.75, maxhp:133.2, atk:20, def:3.2, mdef:3.2, crit:.15, combo:.2, comboMax:1, dodge:.15 }, sp:['combo', 'crit', 'dodge'], ab:'shadowStep', cards:['shadowdancer'], counters:true },
  { id:'ranger3',  role:'tank',     name:'Blade Warden',  spr:'ranger3', dom:['matter'], camp:'ranger', ranged:false, shield:false,   info:'Melee · spear',           fams:['spear'], base:{ critDmg:1.5, maxhp:294, atk:9.9, def:15, mdef:15, block:.1, threat:2.5, guard:.3 }, sp:['block', 'lastStand', 'secondWind'], ab:'ironResolve', cards:['unbreakable'] },
  {
    id: 'dark_oracle3', role: 'mage', name: '3rd Oracle', spr: 'dark_oracle3', dom: ['em'], camp: 'ranger',
    atkAnim: 'attack', ranged: true, proj: 'default_orb', lance: true, info: 'Ranged · staff', fams: ['staff'],
    base: { mp:32, critDmg: 1.75, maxhp:88.17 }, sp: ['magicPierce', 'spellDrain', 'skillDmg'], ab: 'smite', cards: ['verdict'],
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
