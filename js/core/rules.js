// Damage rules shared by Free Roam and the adventure: DEF reduction, Penetration, damage colours. Loaded before js/adventure/combat.js.
const reduce = (atk, def, pen) => atk * (1 - Math.min(statMax('def'), Math.max(0, def)) * (1 - pen));      // def = the share it blocks
// damage type: 'phys' is cut by Physical DEF, 'mag' by Magical DEF, 'hyb' (hybrid) is half and half
const penOf = (p, type) => type === 'mag' ? p.mpen : type === 'hyb' ? (p.ppen + p.mpen) / 2 : p.ppen;      // Physical / Magic Penetration
const reduceT = (atk, pd, md, type, pen) => type === 'mag' ? reduce(atk, md, pen) : type === 'hyb' ? (reduce(atk, pd, pen) + reduce(atk, md, pen)) / 2 : reduce(atk, pd, pen);
const DMG_COL = { phys: '#ff6b6b', mag: '#b57bff', hyb: '#e58bd8' };
