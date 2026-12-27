// Free Roam targeting (FREEROAM 4): whether an attack has an enemy ahead, and where a button skill goes. Loaded before js/freeroam/fr_skills.js.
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
