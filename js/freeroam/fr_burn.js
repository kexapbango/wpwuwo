// Free Roam, Corvin's burn (FREEROAM 4): stacks on an enemy (tg.burn), their ticks, the burst, and both flipbooks.
// fr_combat.js calls ignite() and step() and deals the damage; Free Roam draws. Loaded before js/freeroam/fr_combat.js.
(function () {
  // splash = share of a burst on the others close by, by how many that enemy has taken within `forget` s of the first;
  // r = half width along the road, ry = half depth (world px) [DRAFT]
  const RULE = { pct: .06, time: 4, tick: 1, max: 5, splash: [.2, .15, .1, .05], forget: 10, r: 110, ry: 51 };
  const FLAME = { cell: 128, cols: 4, frames: 12, fps: 12, size: 1.1 };      // size = share of the enemy's height
  const BURST = { cell: 256, cols: 4, frames: 16, fps: 24, size: 280, up: 45 };   // size, up (centre above the ground) = world px; the blast spans 2 x RULE.r

  // one magic hit of `share` ATK from the hero build p: no crit, roll or domain
  // Searing Void (p.sear) raises it; Prey (p.prey) when the enemy burns
  const amount = (p, tg, share, burning) => Math.max(1, Math.round(reduceT(p.atk * share, tg.def, tg.mdef, 'mag', p.mpen) * (p.dealMul || 1) * (1 + (p.sear || 0)) * (burning ? 1 + (p.prey || 0) : 1)));

  // one more stack from p. true = the enemy already held them all: they are gone and the caller bursts them
  function ignite(tg, p) {
    if (tg.burn && tg.burn.n >= RULE.max) { tg.burn = null; return true; }
    const b = tg.burn || (tg.burn = { n: 0, clock: 0 });
    Object.assign(b, { n: b.n + 1, left: RULE.time, p });      // the tick clock keeps running
    return false;
  }
  // the full burn of a burst's stacks, as a share of ATK
  const full = () => RULE.max * RULE.pct * RULE.time / RULE.tick;
  const near = (a, t) => Math.abs(t.x - a.x) <= RULE.r && Math.abs(t.y - a.y) <= FRMove.lane(RULE.ry);
  // the share this enemy takes of one more splash (fr_combat.js runs tg.splash's clock)
  function splash(tg) {
    const s = tg.splash || (tg.splash = { n: 0, left: RULE.forget });
    return RULE.splash[Math.min(s.n++, RULE.splash.length - 1)];
  }

  function step(tg, dt, deal) {
    const b = tg.burn;
    if (!b) return;
    b.left -= dt; b.clock += dt;
    if (b.clock >= RULE.tick - 1e-6) { b.clock -= RULE.tick; deal(amount(b.p, tg, b.n * RULE.pct, true)); }
    if (b.left <= 1e-6 && tg.burn === b) tg.burn = null;
  }

  const images = {};
  const image = name => images[name] || (images[name] = Object.assign(new Image(), { src: `assets/fx/${name}.png?v=${VER}` }));
  function frame(ctx, name, S, f, x, y, s) {
    const im = image(name);
    if (im.complete && im.naturalWidth) ctx.drawImage(Sheets.pic(im), (f % S.cols) * S.cell, Math.floor(f / S.cols) * S.cell, S.cell, S.cell, x - s / 2, y - s / 2, s, s);
  }
  // flames over a burning enemy: (x, y) = its feet on screen, h = its height, t = its animation time
  function flames(ctx, tg, x, y, h, t) {
    if (tg.burn) frame(ctx, 'burn_void', FLAME, Math.floor(t * FLAME.fps) % FLAME.frames, x, y - h / 2, h * FLAME.size);
  }

  // the burst flipbooks of one screen
  function bursts() {
    const list = [];
    image('burn_void'); image('burst_void');
    return {
      list,
      net: FRSync.plain(list, ['x', 'y', 't']),      // for the friend's screen (fr_sync.js)
      add: spot => list.push({ x: spot.x, y: spot.y, t: 0 }),
      update(dt) { for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) >= BURST.frames / BURST.fps) list.splice(i, 1); },
      // for the y-sorted draw list: just in front of the enemy it came from
      items: (ctx, camX, VH) => list.map(a => ({ y: a.y + 1e-3, fn: () => frame(ctx, 'burst_void', BURST, Math.floor(a.t * BURST.fps), a.x - camX, a.y * VH - BURST.up, BURST.size) })),
      clear() { list.length = 0; },
    };
  }

  window.FRBurn = { sheets: () => [image('burn_void'), image('burst_void')], RULE, ignite, step, amount, full, near, splash, flames, bursts };
})();
