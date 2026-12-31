// Free Roam basic attacks (FREEROAM 4): the one table of reach, area and timing, read by you, the companion, targeting and the shots.
// A hero changes only the values he needs with `atkTune` in his HEROES entry, e.g. atkTune: { reach: 165 }. Loaded before js/freeroam/fr_skills.js.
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

  // a rig with a slash of its own gets no drawn arc on top
  const ownSlash = def => !!RIGS[def.spr]?.anims.attack?.tn.includes('SlashFX');

  // who's melee swing lands: every enemy inside it, or only the one a counter is aimed at. fight = who's FRFight
  function swingAt(targets, who, row, dir, shot, fight, homing) {
    for (const tg of targets) if (homing ? tg === homing : inBox(row, (tg.x - who.x) * dir, tg.y - who.y)) fight.land(shot, tg, dir);
  }

  // The basic attack of you and the companion. o = { who, def, fight, shot, dir, fx (who's FRShots), ranged, shoot() (let a shot fly),
  // hit(row) (the melee damage), slashes (drawn arcs), sc() (draw scale), rate (swing animation speed), delay (s before the weapon moves) }
  function strike(o) {
    const { who, def, fight, shot, dir, fx } = o, row = of(def), on = fight.live(), hit = () => on() && o.hit(row);
    const fam = () => typeof heroHeld === 'function' ? heroHeld(def).fam : '';
    // a sword slash starts with the swing, so it follows the blade (the flipbook is his sword's)
    if (!o.ranged && def.slashFx && fam() === 'sword') { fx.slash(who, dir, o.sc(), fight.enhT > 0 ? def.slashFx + '_enh' : def.slashFx, hit, o.rate, row.hit); return; }
    fx.later(o.delay, () => {
      if (fight.down || !on()) return;
      if (o.ranged) o.shoot();
      else if (fam() === 'spear') fx.thrust(who, dir, o.sc(), row.reach, shot.crit, hit, row.hit);
      else fx.later(row.hit, () => {
        if (!on()) return;
        if (!ownSlash(def)) o.slashes.push({ who, x: who.x + dir * 32, y: who.y, dir, radius: row.reach, skill: shot.charged, t: 0, dur: 0.18 });
        hit();
      });
    });
  }

  // a shot or a counter leaves who's hand after `wait` seconds
  function shoot(o, wait, homing) {
    const { who, def, fight, shot, dir, fx } = o, on = fight.live();
    if (def.lance) fx.charge(who, dir, o.sc(), wait);
    fx.later(wait, () => on() && !fight.down && fx.fire({
      kind: def.lance ? 'lance' : def.proj, row: of(def), shot, homing, dir, x: who.x, y: who.y, sc: o.sc(),
      th: def.proj === 'knife' && typeof heroThrown === 'function' ? heroThrown(def) : null,
    }));
  }

  // Shadow Step: the nearest enemy within range of who, and the spot behind him. len = the road's length
  function behind(targets, who, range, len) {
    const far = t => Math.abs(t.x - who.x) + 600 * Math.abs(t.y - who.y);
    const tg = targets.filter(t => !t.dead && far(t) <= range).sort((a, b) => far(a) - far(b))[0];
    return tg ? { tg, at: { x: FRMove.clampX(tg.x - tg.facing * 60, len), y: tg.y, facing: tg.facing } } : null;
  }

  window.FRAttacks = { MELEE, SHOT, of, inBox, swingAt, strike, shoot, behind };
})();

// Free Roam targeting (FREEROAM 4): whether an attack has an enemy ahead, and where a button skill goes.
(function () {
  // an enemy the hero's basic attack could hit if he faced `dir`: in his lane, within reach and inside `view` { l, r }
  function ahead(targets, def, x, y, dir, view) {
    const row = FRAttacks.of(def);
    const range = def.ranged ? row.range : row.reach, lane = row.lane, back = def.ranged ? 0 : row.back;
    return targets.some(t => { const d = (t.x - x) * dir; return !t.dead && d > -back && d <= range && Math.abs(t.y - y) <= lane && t.x >= view.l && t.x <= view.r; });
  }

  // enemies a skill at `at` would cover: half width r along the road, half depth ry
  const covered = (all, at, r, ry) => all.filter(t => !t.dead && Math.abs(t.x - at.x) <= r && Math.abs(t.y - at.y) <= ry).length;
  // the best of c.targets within `range` of the caster: highest first by each score, then the nearest. null = none
  function pick(c, range, ...scores) {
    const rank = t => [...scores.map(f => f(t)), -Math.abs(t.x - c.x)];
    return c.targets.filter(t => !t.dead && Math.abs(t.x - c.x) < range)
      .map(t => ({ t, k: rank(t) }))
      .sort((a, b) => { for (let i = 0; i < a.k.length; i++) if (a.k[i] !== b.k[i]) return b.k[i] - a.k[i]; return 0; })
      .map(o => o.t)[0] || null;
  }

  window.FRTarget = { ahead, covered, pick };
})();
