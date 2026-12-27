// Free Roam basic attacks (FREEROAM 4): the one table of reach, area and timing, read by you, the companion, targeting and the shots.
// A hero changes only the values he needs with `atkTune` in his HEROES entry, e.g. atkTune: { reach: 165 }. Loaded before js/freeroam/fr_target.js.
(function () {
  // time = seconds per attack at 100% Attack Speed; dmg = damage multiplier of one attack; lane = how far up and down it hits (share of the screen height); anim = seconds the swing animation lasts, for a slow weapon (its middle is where a slash lands, so 2 x hit); 0 = its own length, sped up if the attack is shorter
  const BASE = { time: .6, dmg: 1, anim: 0 };
  // melee, by the held weapon's family: reach = px in front, back = px behind, hit = seconds from the press to the damage
  const swing = o => Object.assign({ reach: 145, back: 36, lane: .095, hit: .1 }, BASE, o);
  const MELEE = {
    sword: swing(),
    saber: swing({ time: .5, hit: .08, dmg: .83 }),                                        // a fast sword
    spear: swing({ reach: 185, lane: .06, time: .66 }),                                    // the longest and thinnest
    axe: swing({ reach: 125, lane: .13, time: .81, hit: .25, dmg: 1.5, anim: .5 }),        // deep
    cudgel: swing({ reach: 125, time: .9, hit: .3, dmg: 1.65, anim: .6 }),                 // the biggest single hit
    dagger: swing({ reach: 110, lane: .07, back: 25, time: .45, hit: .07, dmg: .8 }),      // the fastest, a small area
  };
  // ranged, by what flies: range = px, speed = px a second
  const shot = o => Object.assign({ lane: .085 }, BASE, o);
  const SHOT = { arrow: shot({ range: 600, speed: 900 }), knife: shot({ range: 380, speed: 900 }), default_orb: shot({ range: 500, speed: 650 }), lance: shot({ range: 500, speed: 650 }) };

  // the numbers of this hero's basic attack
  function of(def) {
    const row = def.ranged ? SHOT[def.lance ? 'lance' : def.proj] || SHOT.arrow
      : MELEE[typeof heroHeld === 'function' ? heroHeld(def).fam : 'sword'] || MELEE.sword;
    return Object.assign({}, row, def.atkTune);
  }
  // melee: is an enemy d px ahead (negative = behind) and dy off the lane inside the swing
  const inBox = (row, d, dy) => d > -row.back && d <= row.reach && Math.abs(dy) <= row.lane;

  window.FRAttacks = { MELEE, SHOT, of, inBox };
})();
