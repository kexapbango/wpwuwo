// Data: upgrade costs, hero level, shop goods, specials, abilities, arc skills. (Part of the old js/data.js; the files load in the order set in index.html.)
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
// Shop goods [DRAFT placeholder prices and limits]. kind says how the item is shown and given (ITEM in js/menus/shop.js; add a kind there for each new sort of good). price is for ONE item. cap = how many can be bought per period (null = no limit); per = 'day' | 'week' | 'month' | 'never' (the real calendar of the device; 'never' = the cap is for good).
const SHOP = [{ id: 'mush_y', kind: 'mush', k: 'y', price: 20, per: 'day', cap: 50 }, { id: 'mush_b', kind: 'mush', k: 'b', price: 100, per: 'week', cap: 20 }, { id: 'mush_r', kind: 'mush', k: 'r', price: 500, per: 'month', cap: 5 },
  { id: 'ore', kind: 'res', k: 'ore', price: 20 },
  { id: 'timber', kind: 'res', k: 'timber', price: 20 },
  { id: 'stoneN', kind: 'res', k: 'stoneN', price: 50 },
  { id: 'stoneS', kind: 'res', k: 'stoneS', price: 200 },
  { id: 'frags', kind: 'res', k: 'frags', price: 50 },
  { id: 'reforge', kind: 'res', k: 'reforge', price: 500 },
  { id: 'shards', kind: 'res', k: 'shards', price: 1000 },
  { id: 'junk', kind: 'res', k: 'junk', price: 200, n: 200 },
  { id: 'cookie', kind: 'res', k: 'cookie', price: 300 },
  { id: 'soul', kind: 'res', k: 'soul', price: 1000 },
  { id: 'etok', kind: 'res', k: 'etok', price: 20 }];      // res = a currency or material saved in S[k]; no cap = no limit; prices are placeholders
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
  searVoid:    { name: 'Searing Void', max: 10, f: (p, l) => p.sear = .05 * l,   d: l => `${uv('+' + 5 * l + '%')} burn damage, bursts included` },
  devour:      { name: 'Devour',       max: 10, f: (p, l) => p.devour = .05 * l, d: l => `each burst takes ${uv(l * 5 / 100 + ' s')} off the Void Pillar cooldown` },
  prey:        { name: 'Prey',         max: 10, f: (p, l) => p.prey = .01 * l,   d: l => `${uv('+' + l + '%')} damage to burning enemies` },
};

// hero abilities (Character special): a button skill plus passives (d: button first, then `Passive:` lines), ranks 0 to 5 (rank 0 does nothing). f(p, r) writes the rank's numbers into the stats
const abilPic = (ab, rank) => `assets/ui/abil_${ab}${rank >= 5 ? '_5' : ''}.png?v=${VER}`;      // a hero ability's icon; rank 5 (the top) has its own art
const UP_ABILITY = {
  // r5 = the extra the top rank adds, shown on every hero's ability row (Step 4d-4a). Rank 0 does nothing.
  eagleEye: { name: 'Eagle Eye', max: 5, f: (p, r) => p.eagle = { n: r >= 5 ? 2 : 3, mul: .10 * r },
    d: r => `RUSH (cooldown ${uv('7')} s): ${uv('+30%')} attack and movement speed for ${uv('4')} s.<br>Passive: every ${uv(r >= 5 ? '2nd' : '3rd')} attack is a charged arrow that always crits and deals ${uv('+' + 10 * r + '%')} damage.`,
    r5: 'Passive: the charged arrow comes every 2nd attack.' },
  shadowStep: { name: 'Shadow Step', max: 5, f: (p, r) => { p.shadow = { lo: r >= 5 ? 2 : 1, hi: r >= 5 ? 4 : 2, mul: .45 + .10 * (r - 1), back: .5, stab: .1 * r, stun: r >= 5 }; },      // lo, hi, mul: the old Adventure's counter knives
    d: r => `SHADOW (cooldown ${uv('5')} s): hide for ${uv('3')} s. Your next attack blinks behind the nearest enemy, stabs for ${uv(10 * r + '%')} more and hops back. A kill with that stab resets the cooldown.<br>Passive: ${uv('50%')} more damage from behind.<br>Passive: each dodge takes ${uv('2')} s off the cooldown.`,
    r5: 'Passive: the stab stuns for 3 s. If it kills, enemies close by are stunned for 1.5 s.' },
  // Iron Resolve (C1): each hit taken or dodged adds rank% hybrid DEF this fight, up to 10 stacks (50% at rank 5). Thorns 10% per rank (50% at rank 5, adds to Thorns cards). Rank 5: heal 50% of the damage Thorns deals. No DEF-to-ATK conversion any more.
  ironResolve: { name: 'Iron Resolve', max: 5, f: (p, r) => { p.resolve = { def: .006 * r, max: 10, heal: r >= 5 ? .5 : 0 }; p.thorns += .1 * r; },
    d: r => `TAUNT (cooldown ${uv('12')} s): hits every enemy on screen ${uv('3')} times for ${uv('100%')} ATK and draws their attacks for ${uv('4')} s.<br>Passive: each hit you take or dodge adds ${uv(Math.round(6 * r) / 10 + '%')} DEF and Magical DEF until the fight ends, up to ${uv('10')} stacks.<br>Passive: reflects ${uv(10 * r + '%')} of the damage you take.`,
    r5: 'Passive: you heal for half of the reflected damage.' },
  smite: { name: 'Smite', max: 5,
    f: (p, r) => { p.smite = { mul: 1.5 + .25 * (r - 1), guar: r >= 5 }; },
    d: r => `SMITE (cooldown ${uv('8')} s): strikes where the nearest enemy stands for ${uv(150 + 25 * (r - 1) + '%')} Magic Power and stuns for ${uv('1.5')} s. Enemies at the edge take half damage and stun.<br>Passive: ${uv('30%')} of casts are a Judgement Smite: twice the damage, a wider area, and for ${uv('4.5')} s the enemies move and recover ${uv('20%')} slower and deal ${uv('20%')} less damage (Paralyzed), lose track of you, wandering and attacking where they guess you are, and miss ${uv('40%')} of hits that reach you (Blinded) and take ${uv('20%')} more skill damage (Exposed).`,
    r5: 'Passive: the cast after a normal Smite is always a Judgement Smite.' },
  voidPillar: { name: 'Void Pillar', max: 5, f: (p, r) => (p.pillar = [.18, .23, .3, .34, .38][r - 1], p.servant = r >= 5),      // share of ATK per pillar hit
    d: r => `PILLAR (cooldown ${uv('12')} s): a void pillar drags enemies in, hits them ${uv('10')} times for ${uv([18, 23, 30, 34, 38][r - 1] + '%')} ATK each. Your sword turns void for ${uv('5')} s.<br>Passive: each pillar hit slows by ${uv('5%')} and each void slash by ${uv('10%')}, stacking up to ${uv('50%')} for ${uv('2')} s. It slows movement and attack recovery.<br>Passive: pillar hits and void slashes add a burn stack: ${uv('6%')} ATK a second for ${uv('4')} s each.<br>Passive: hitting an enemy that has ${uv('5')} stacks bursts them: deals the full ${uv('4')} s of burn from all ${uv('5')} stacks at once. Enemies close by take ${uv('20%')} of it.`,
    r5: 'Passive: a slain enemy has a 50% chance to rise as a crow with 15% of your HP, ATK and DEF for 8 s, up to 3. Its pecks add a burn stack. When it falls or its time ends it bursts for a full burn and adds a stack.' },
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
