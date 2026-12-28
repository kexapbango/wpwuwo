// Free Roam stage (FREEROAM 2): a road with three unaware groups and the boss at its end; "Cleared!" once all have fallen. The patrol itself is in fr_enemy.js.
// freeroam.js creates it, calls step() in the stage setting and reset() on setup. Loaded before js/freeroam/freeroam.js.
(function () {
  const START = 200;      // where your hero begins
  // [x, lane, variant, facing (1 = away from you), patrol length px]      [DRAFT]
  const GROUPS = [
    [1050, .64, '', -1], [1200, .76, '', 1, 220],
    [2050, .68, 'bow', -1], [2150, .80, 'fast', -1, 240], [2300, .62, '', 1],
    [3150, .72, '', -1, 200], [3250, .62, 'hard', 1], [3350, .80, 'heavy', -1], [3450, .68, 'caster', -1],
    [3700, .72, 'boss', -1],      // waits at the end of the road
  ];

  // env = { targets, say(text) }
  function create(env) {
    let done = false;
    return {
      reset() { done = false; },
      step() { if (!done && env.targets.length && env.targets.every(t => t.dead)) { done = true; env.say('Cleared!'); } },
    };
  }

  window.FRStage = { create, START, GROUPS };
})();
