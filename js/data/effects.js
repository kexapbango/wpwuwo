// Data: buffs and debuffs, rarity, hero base stats. (Part of the old js/data.js; the files load in the order set in index.html.)
// Effect registry (Step 4d-8b): one entry per buff / debuff / status. ic = 20x20 icon path, col = colour, b = corner badge (up / dn), t = what it does.
const EFF_IC = { sword: 'M15 2h3v3L8 15l-3-3zM3 13l4 4-2 1-3-3z', shield: 'M10 1l8 3v5c0 5-3.5 8.5-8 10C5.5 17.5 2 14 2 9V4z', heart: 'M10 18S2 12.5 2 7a4 4 0 018-1.5A4 4 0 0118 7c0 5.5-8 11-8 11z',
  flame: 'M10 1c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 0-6 1-9z', drop: 'M10 1c3 4.5 6 7.5 6 11a6 6 0 01-12 0c0-3.5 3-6.5 6-11z',
  star: 'M10 1l2.6 5.6 6 .7-4.5 4.1 1.3 6L10 14.4 4.6 17.4l1.3-6L1.4 7.3l6-.7z', snow: 'M9 1h2v6.2l4.4-4.4 1.4 1.4L12.6 8.6H19v2h-6.4l4.2 4.4-1.4 1.4L11 12v7H9v-7l-4.4 3.8-1.4-1.4 4.2-4.4H1v-2h6.4L3.2 4.2l1.4-1.4L9 7.2z',
  chev: 'M3 2l7 6 7-6v4l-7 6-7-6zM3 10l7 6 7-6v4l-7 4-7-4z', ban: 'M10 1a9 9 0 100 18 9 9 0 000-18zm0 2.5a6.5 6.5 0 015.2 10.3L6.2 4.8A6.5 6.5 0 0110 3.5zM4.8 6.2l9 9A6.5 6.5 0 014.8 6.2z', leaf: 'M17 2C8 2 3 6 3 12c0 2 1 4 2 5 0-5 4-9 9-10-4 2-7 5-8 10 1 1 3 2 5 2 6 0 9-6 9-17z',
  swords: 'M2 2h4l9 9-4 4-9-9zM18 2h-4l-9 9 4 4 9-9zM3 14l3 3-2 2-3-3zM17 14l-3 3 2 2 3-3z',
  shout: 'M2 7h4l7-5v16l-7-5H2zM15 6l1.4-1.400c3 3 3 7.800 0 10.800L15 14c2.200-2.200 2.200-5.800 0-8z',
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
  parried: { n: 'Parried', ic: 'swords', col: '#f6e7c1', t: 'Stands open and takes more damage.' },
  taunted: { n: 'Taunted', ic: 'shout',  col: '#ff8f8f', t: 'Goes after the one who taunted him.' },
  blind: { n: 'Blinded',   ic: 'eye',    col: '#e8e8f0', t: 'Each turn, 40% chance it cannot attack.' }
};

// Rarity names, colours and draw weights (gear and the old Adventure cards).
const RARITY = {
  common:    { name:'Common',    color:'#8a97a6', w:55 },
  rare:      { name:'Rare',      color:'#3f8ff0', w:28 },
  epic:      { name:'Epic',      color:'#a55df0', w:12 },
  legendary: { name:'Legendary', color:'#f0a020', w:5 },
  mythic:    { name:'Mythic',    color:'#e8434f', w:0 },   // never rolled in level-up offers: Mythics come only from the black altar (encounters.js, mythPlan)
};

// A hero's base stats before role, level, upgrades and gear.
const HERO_BASE = { spd:100, aspd:1, threat:1.5, guard:0, maxhp:120, atk:15, def:.0769, mdef:.0769, atype:'phys', crit:.05, critDmg:2.0, chpen:0, combo:0, comboMax:1, ppen:0, mpen:0, acc:0, mp:0, vamp:0, rgn:0, ahl:0, skdmg:0, smdmg:0, smvamp:0, resil:0, dr:0, ddmg:0, dres:0, steal:0, killHeal:0, dodge:0, thorns:0, triple:0,
  berserk:0, opening:0, block:0, lastStand:0, swChance:0, swHeal:.5, hits:1, dmgTaken:1, coinMul:1, junkMul:1, chain:0, deadEye:0, parryCtr:0, counterBoost:0, isk1:0, isk2:0, hungerMul:1, scout:false,
  fresh:0, counterStance:0, momentum:0, execute:0, parry:0, overdrive:0, drain:0,
  xpMul:1, feast:0, bounty:0, dawn:0, wayfarer:0, fruitluck:0,
  dealMul:1, comboPlus:0, stepDrain:0, starHalf:0, overclock:0, hourglass:0 };      // Mythic hooks: damage dealt x, extra combo hit, HP lost per step, Starfall's halved rounds, Overclock HP cost, Hourglass   // Step 4 prep: unique-card hooks (0 = off)
