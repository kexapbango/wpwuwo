// Free Roam movement and size rules (FREEROAM 1), used by heroes, companions and enemies. Loaded after fr_debug.js.
(function () {
  const RUN_AT = .6, WALK = .45;      // stick drag that starts a run; walking speed as a share of running [DRAFT]
  const size = () => FRDebug.tune('size', 80) / 100;        // characters, their distances and effects
  const depth = () => FRDebug.tune('depth', 35) / 100;      // full speed into the screen, as a share of sideways
  // the stick as a share of full speed: nothing, a walk or a run
  function gait(x, y) {
    const m = Math.hypot(x, y);
    if (m < .1) return { x: 0, y: 0, walk: false };
    const walk = m < RUN_AT, f = (walk ? WALK : 1) / m;
    return { x: x * f, y: y * f, walk };
  }
  window.FRMove = { WALK, size, depth, gait };
})();
