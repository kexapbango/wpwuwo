// Free Roam, Corvin's Void Pillar (FREEROAM 4): drags enemies to its centre (hard at first, then weakly) and hits them; its flipbooks (strike, loop, fade).
// freeroam.js calls create(), then cast / update / list / clear. The cooldown and the damage are in fr_skills.js. Loaded before js/freeroam/freeroam.js.
(function () {
  const RULE = { time: 3, hits: 10, pull: .4, drag: 50, dragY: .05, r: 200, ry: .14 };      // [DRAFT] pull = seconds of the strong first drag; drag, dragY = the weak one after it (px/s, depth/s); r = half width along the road, ry = half depth
  const FPS = 24, CELL = 512, COLS = 8, FOOT = 448, SIZE = .9;       // FOOT = the ground in a frame; SIZE = frame size as a share of the screen height
  const SHEET = { strike: 8, loop: 24, fade: 16 };                   // frames

  // targets = the enemies (the array freeroam.js keeps)
  function create(targets) {
    const img = {}, list = [];
    for (const k in SHEET) img[k] = Object.assign(new Image(), { src: `assets/fx/void_pillar_${k}.png?v=${VER}` });

    // spot = the centre { x, y }; hit(tg) deals one hit
    const cast = (spot, hit) => list.push({ x: spot.x, y: spot.y, hit, t: 0, n: 0 });
    const inside = (tg, a) => !tg.dead && Math.abs(tg.x - a.x) <= FRMove.full(RULE.r) && Math.abs(tg.y - a.y) <= RULE.ry;

    function update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        const strong = a.t < RULE.pull, k = strong ? Math.min(1, dt / (RULE.pull - a.t)) : 0;
        const to = (d, max) => strong ? d * k : Math.max(-max, Math.min(max, d));      // how far to move this frame
        a.t += dt;
        for (const tg of targets) if (!tg.boss && inside(tg, a)) {      // bosses are not pulled
          tg.x += to(a.x - tg.x, RULE.drag * dt); tg.y += to(a.y - tg.y, RULE.dragY * dt);
          tg.pulled = true;
        }
        while (a.n < RULE.hits && a.t >= (a.n + 1) * RULE.time / RULE.hits - 1e-6) {
          a.n++;
          for (const tg of targets) if (inside(tg, a)) a.hit(tg);
        }
        if (a.t >= RULE.time) list.splice(i, 1);
      }
      // practice targets do not walk, so they slide back to their places
      for (const tg of targets) if (tg.pulled && !tg.ai && !list.length) {
        const k = Math.min(1, dt * 4);
        tg.x += (tg.hx - tg.x) * k; tg.y += (tg.hy - tg.y) * k;
        if (Math.abs(tg.x - tg.hx) < 1) { tg.x = tg.hx; tg.y = tg.hy; tg.pulled = false; }
      }
    }

    function draw(ctx, a, camX, VH, H) {
      const fadeAt = RULE.time - SHEET.fade / FPS, strikeEnd = SHEET.strike / FPS;
      const kind = a.t < strikeEnd ? 'strike' : a.t < fadeAt ? 'loop' : 'fade';
      const from = kind === 'strike' ? 0 : kind === 'loop' ? strikeEnd : fadeAt, im = img[kind];
      let f = Math.floor((a.t - from) * FPS);
      f = kind === 'loop' ? f % SHEET.loop : Math.min(SHEET[kind] - 1, f);
      if (!im.complete || !im.naturalWidth) return;
      const s = FRMove.full(H * SIZE);
      ctx.drawImage(Sheets.pic(im), (f % COLS) * CELL, Math.floor(f / COLS) * CELL, CELL, CELL, a.x - camX - s / 2, a.y * VH - s * FOOT / CELL, s, s);
    }

    // for the y-sorted draw list: just behind whoever stands at its centre
    const items = (ctx, camX, VH, H) => list.map(a => ({ y: a.y - 1e-3, fn: () => draw(ctx, a, camX, VH, H) }));
    const clear = () => { list.length = 0; };

    return { cast, update, items, clear, sheets: img, list, net: FRSync.plain(list, ['x', 'y', 't']) };
  }

  window.FRPillar = { create, RULE };
})();
