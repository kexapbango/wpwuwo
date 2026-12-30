// Data: enemy statuses, rarity, hero base stats. (Part of the old js/data.js; the files load in the order set in index.html.)
// Effect registry: one entry per enemy status (fr_status.js). ic = 20x20 icon (EFF_IC), col = colour.
const EFF_IC = {
  flame: 'M10 1c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 0-6 1-9z',
  star: 'M10 1l2.6 5.6 6 .7-4.5 4.1 1.3 6L10 14.4 4.6 17.4l1.3-6L1.4 7.3l6-.7z',
  chev: 'M3 2l7 6 7-6v4l-7 6-7-6zM3 10l7 6 7-6v4l-7 4-7-4z',
  swords: 'M2 2h4l9 9-4 4-9-9zM18 2h-4l-9 9 4 4 9-9zM3 14l3 3-2 2-3-3zM17 14l-3 3 2 2 3-3z',
  shout: 'M2 7h4l7-5v16l-7-5H2zM15 6l1.4-1.400c3 3 3 7.800 0 10.800L15 14c2.200-2.200 2.200-5.800 0-8z',
  target: 'M10 1.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zm0 2a6.5 6.5 0 110 13 6.5 6.5 0 010-13zm0 3.2a3.3 3.3 0 100 6.6 3.3 3.3 0 000-6.6z',
  bolt: 'M11.5 1L4 11h5l-1.5 8L16 8.5h-5z',
  eye: 'M10 4C5.5 4 2.5 7.5 1 10c1.5 2.5 4.5 6 9 6s7.5-3.5 9-6c-1.5-2.5-4.5-6-9-6zm0 2.2a3.8 3.8 0 110 7.6 3.8 3.8 0 010-7.6zM10 8.3a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM3 16.5L15.8 3.7l1.2 1.2L4.2 17.7z',
};
const EFFECTS = {
  burn:    { n: 'Burning',       ic: 'flame',  col: '#ff8a3d' },
  slow:    { n: 'Slowed',        ic: 'chev',   col: '#9fd0ff' },
  foeStun: { n: 'Stunned',       ic: 'star',   col: '#ffd23f' },
  vuln:  { n: 'Exposed',   ic: 'target', col: '#ff7a59' },
  para:  { n: 'Paralyzed', ic: 'bolt',   col: '#ffe14d' },
  parried: { n: 'Parried', ic: 'swords', col: '#f6e7c1' },
  taunted: { n: 'Taunted', ic: 'shout',  col: '#ff8f8f' },
  blind: { n: 'Blinded',   ic: 'eye',    col: '#e8e8f0' }
};

// Rarity names, colours and draw weights (gear).
const RARITY = {
  common:    { name:'Common',    color:'#8a97a6', w:55 },
  rare:      { name:'Rare',      color:'#3f8ff0', w:28 },
  epic:      { name:'Epic',      color:'#a55df0', w:12 },
  legendary: { name:'Legendary', color:'#f0a020', w:5 },
  mythic:    { name:'Mythic',    color:'#e8434f', w:0 },
};

// A hero's base stats before role, level, upgrades and gear.
const HERO_BASE = { spd:100, aspd:1, threat:1.5, guard:0, maxhp:120, atk:15, def:.0769, mdef:.0769, atype:'phys', crit:.05, critDmg:2.0, chpen:0, combo:0, comboMax:1, ppen:0, mpen:0, acc:0, mp:0, vamp:0, rgn:0, ahl:0, skdmg:0, smdmg:0, smvamp:0, resil:0, dr:0, ddmg:0, dres:0, steal:0, dodge:0, thorns:0, 
  opening:0, block:0, lastStand:0, swChance:0, swHeal:.5, hits:1, dmgTaken:1, deadEye:0, 
  fresh:0, parry:0, 
  dealMul:1 };
