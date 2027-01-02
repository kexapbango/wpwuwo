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
  // the stick while attacking: walking pace whatever the drag
  function stroll(x, y) {
    const m = Math.hypot(x, y), f = m < .1 ? 0 : WALK / m;
    return { x: x * f, y: y * f };
  }
  // a big area skill keeps its full size: its width and art are divided by size(), which the world's drawing multiplies back
  const full = v => v / size();
  // world px of depth as a share of the screen height (y): blast areas keep one size on every screen
  const lane = px => px * size() / window.innerHeight;
  // one step of walking: v = the stick's share of full speed, speed = full speed (px/s), k = Movement Speed x haste x seconds
  // x is in px, y a share of the screen height
  const step = (v, speed, k, height) => ({ x: v.x * speed * k, y: v.y * speed * depth() * k / height });
  // kept on the road: len = its length, top / bot = the lanes
  const clampX = (x, len) => Math.max(60, Math.min(len - 60, x));
  const clampY = (y, top, bot) => Math.max(top, Math.min(bot, y));
  window.FRMove = { WALK, size, depth, gait, stroll, full, lane, step, clampX, clampY };
})();
