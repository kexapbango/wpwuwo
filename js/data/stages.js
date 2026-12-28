// Data: enemy roles, enemies, stages, loot, food, road events, old cards. (Part of the old js/data.js; the files load in the order set in index.html.)
// ===== EDIT ME: add stages, enemies, events and cards here =====
// fx = id of a live Spriter rig in js/scene/rigs_creatures.js (add more with tools/pack_rigs.py)
// intro = line shown when you meet it
// def = Physical DEF, mdef = Magical DEF (optional, defaults to def): damage reduction = DEF / (DEF + 60). dtype = what its attacks are: 'phys' (default), 'mag' or 'hyb' (hybrid: half the hit is cut by each DEF). combo = chance to attack again in the same turn. resil = Resilience (chance to resist a stun), eres = Effect Resistance (chance to resist each other debuff: burn, poison, slow, Exposed, Paralyzed, Blinded); both 0 to .8, default 0 [DRAFT values]
// Enemy roles: every normal enemy rolls one of those with on:true. hp / atk / def / spd multiply its own stats. A role with its own attacks gets them in js/adventure/combat.js before it is switched on.
const FOE_ROLES = {
  tank:     { name: 'Tank',     on: true,  hp: 1.3,  atk: .8,   def: 1.5, spd: .9 },
  fighter:  { name: 'Fighter',  on: true,  hp: 1,    atk: 1,    def: 1,   spd: 1 },
  assassin: { name: 'Assassin', on: true,  hp: .75,  atk: 1.2,  def: .7,  spd: 1.2 },
  ranger:   { name: 'Ranger',   on: false, hp: .85,  atk: 1.1,  def: .8,  spd: 1.05 },
  mage:     { name: 'Mage',     on: false, hp: .8,   atk: 1.15, def: .8,  spd: 1 },
  support:  { name: 'Support',  on: false, hp: .95,  atk: .8,   def: 1,   spd: 1 },
};
// HP and ATK of enemies and bosses come from the day curve (T.ENEMY in js/adventure/adventure.js), not from these entries
const ENEMIES = {
  goblin:  { dom:[], spd:120, fx:'goblin', name:'Goblin Thief',   def:.0323,  combo:.25, xp:8,  coin:3, intro:['A goblin darts out of the bushes.','A sneaky goblin eyes your coin purse.'] },
  satyr:   { dom:['bio'], fx:'satyr1', name:'Satyr Scout',    def:.0476,  combo:.15, eres:.1, xp:10, coin:4, intro:['A satyr scout steps out of the bushes.','A horned satyr grins and raises his club.'] },
  satyr2:  { dom:[], fx:'satyr2', name:'Satyr Raider',   def:.0625,  combo:.2, resil:.1, eres:.1,  xp:12, coin:5, intro:['A satyr raider charges down the road.','A satyr raider blocks your way.'] },
  satyr3:  { dom:['mech'], fx:'satyr3', name:'Satyr Brute',   def:.0769,  combo:.15, resil:.2, eres:.2, xp:13, coin:5, intro:['A hulking satyr stomps onto the road.'] },
  orc:     { dom:['thermal'], spd:90, fx:'orc',    name:'Orc Warrior',   def:.0909,  combo:.1, resil:.2, eres:.1,  xp:14, coin:6, intro:['An orc roars and swings his blade.','An orc warrior bars the road.'] },
  golem:   { dom:['matter'], spd:70, fx:'golem1', name:'Stone Golem',   def:.1667, combo:0, resil:.5, eres:.4,   xp:15, coin:7, intro:['The ground shakes. A stone golem!','A mossy golem lumbers into the road.'] },
  golem2:  { dom:['matter'], spd:70, fx:'golem2', name:'Rock Golem',    def:.1781, combo:0, resil:.5, eres:.4,   xp:16, coin:7, intro:['A rock golem rumbles out of the hills.'] },
  golem3:  { dom:['matter'], spd:70, fx:'golem3', name:'Ancient Golem', def:.1892, combo:0, resil:.6, eres:.5,   xp:17, coin:8, intro:['An ancient golem wakes up and glares at you.'] },
  ogre:    { dom:['mech'], spd:80, fx:'ogre',   name:'Ogre',          def:.1176,  combo:.1, resil:.3, eres:.3,  xp:18, coin:8, intro:['An ogre looms over the road.','The ogre sniffs the air and grunts.'] },
};
// scenes = number of encounters in the stage (the last one is always the boss)
// theme = placeholder colours until the arc has its own art in assets/scene/arcN/ (tint recolours arc 1's art)
const STAGES = [
  { name:'Meadow Road', scenes:7, sky:['#8fd3ff','#e4f7ff'], theme:{}, pool:['goblin','satyr','satyr2','satyr3','orc','golem'],
    story:'The Boar King and his raiders are burning the farms along Meadow Road. Someone has to stop them.',     // Day 1 line (Step 3.10d-3)
    boss:{ name:'Boar King', dom:['mech'], fx:'boar', def:.4, mdef:.4, combo:.1, resil:.5, eres:.5, xp:120, coin:60,
      abil:{ heavy:{ every:4, mul:2 }, enrage:{ at:.5, atk:.2, spd:20, steal:.05 },
        minions:{ at:[.66,.33], atk:.5, units:[{ key:'goblin', fx:'goblin', sc:.9, hp:.2 }, { key:'ogre', fx:'ogre', sc:1, hp:.3, ally:true, shout:'Bring out the big one!' }] } } } },     // abil (Step 3.10b/c): heavy = every Nth round a warning, then a first hit x mul; enrage = +atk share under a HP share; minions = one is called at each HP share in `at` (hp/atk = share of the boss's max HP / ATK at that moment, def = share of its DEF; your ally hits them first). Arcs 2/3 get theirs later (data only)
  { name:'Bug Trail',   scenes:8, sky:['#ffc98f','#fff1dd'],
    theme:{ sky:['#ff9f6b','#ffd9a6'], cloud:'#ffe6cc', hills:['#f0bf96','#d9967a'], backTrees:'rgba(150,70,40,.55)', tint:'#ffb47a' }, pool:['goblin','orc','ogre','satyr3'],   // placeholder creatures until arc 2 gets its own
    boss:{ name:'Ogre Chief',      dom:['bio'], fx:'ogre', sc:1.35, def:.2, combo:.1, resil:.5, eres:.5, xp:200, coin:100 } },
  { name:'Ember Path',  scenes:9, sky:['#c9a0ff','#f1e6ff'],
    theme:{ sky:['#3b1735','#b0405a'], cloud:'#c76078', hills:['#7a2f4c','#55203a'], backTrees:'rgba(80,10,40,.65)', tint:'#d9737f' }, pool:['golem2','golem3','orc','ogre'],   // placeholder creatures until arc 3 gets its own
    boss:{ name:'Stone Colossus',  dom:['matter'], fx:'golem3', sc:1.45, def:.25, combo:.15, resil:.5, eres:.5, xp:300, coin:150 } },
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
  { n:'Iron Will',      d:'+3 defense',             r:'c', f:p=>p.def+=.0476 },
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
  { n:'Fortress',       d:'+80 max HP, +5 defense', r:'e', f:p=>{p.maxhp+=80;p.hp+=80;p.def+=.0769} },
  { n:'Perfect Form',   d:'Perfect-block window +0.15s, counter x2', r:'e', f:p=>{p.perf+=.15;p.counter+=2} },
  { n:'Storm Skill',    d:'Skill hits 2x and recharges 35% faster', r:'e', f:p=>{p.skM*=2;p.skCd*=.65} },
];
const RAR = { c:['Common','#9aa7b5'], u:['Rare','#4da3ff'], e:['Epic','#c06bff'] };
