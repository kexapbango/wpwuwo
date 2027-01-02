// Free Roam, Corvin's Void Pillar (FREEROAM 4): a wide pull (tug, then a steady drag that grows toward the centre), hits in the column only, and its flipbooks (strike, loop, fade) and ground pulses.
// freeroam.js calls create(), then cast / update / list / clear. The cooldown and the damage are in fr_skills.js. Loaded before js/freeroam/freeroam.js.
(function () {
  // world px, widths and depths in full. w x d = the column, which hits. pw x pd = the pull. The opening tug (tug s) closes `close` of the
  // distance; then the pull runs from `edge` px/s at the rim to `mid` at the centre. boss = share of the pull on a boss
  const RULE = { time: 3, hits: 10, w: 150, d: 33, pw: 600, pd: 130, tug: .4, close: .4, edge: 60, mid: 260, boss: .5 };
  const FPS = 24, CELL = 512, COLS = 8, FOOT = 448, SIZE = 512;      // FOOT = the ground in a frame; SIZE = drawn world px of a frame (its column is then RULE.w wide)
  const SHEET = { strike: 8, loop: 24, fade: 16 };                   // frames

  // targets = the enemies (the array freeroam.js keeps); others(inColumn) = what else a hit burns (the crows)
  function create(targets, others) {
    const img = {}, list = [];
    for (const k in SHEET) img[k] = Object.assign(new Image(), { src: `assets/fx/void_pillar_${k}.png?v=${VER}` });

    // spot = the centre { x, y }; hit(tg) deals one hit
    const cast = (spot, hit) => list.push({ x: spot.x, y: spot.y, hit, t: 0, n: 0 });
    const inside = (tg, a, w, d) => !tg.dead && Math.abs(tg.x - a.x) <= w / 2 && Math.abs(tg.y - a.y) <= FRMove.lane(d / 2);
    const column = (tg, a) => inside(tg, a, RULE.w, RULE.d);

    // move one enemy toward the centre for dt seconds, t = the pillar's age. Depth counts as longer, as in walking
    function drag(tg, a, t, dt) {
      const k = tg.boss ? RULE.boss : 1, px = FRMove.lane(1), deep = FRMove.depth();
      const dx = a.x - tg.x, dy = (a.y - tg.y) / px;
      const tugging = Math.max(0, Math.min(dt, RULE.tug - t));
      let share = 1 - Math.pow(1 - RULE.close * k, tugging / RULE.tug);
      const gy = dy / deep, far = Math.hypot(dx, gy);
      if (dt > tugging && far > 0) {
        const u = Math.min(1, Math.max(Math.abs(dx) / (RULE.pw / 2), Math.abs(dy) / (RULE.pd / 2)));
        share += (1 - share) * Math.min(1, (RULE.mid - (RULE.mid - RULE.edge) * u) * k * (dt - tugging) / far);
      }
      tg.x += dx * share; tg.y += (a.y - tg.y) * share;
      tg.pulled = true;
    }

    function update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i], was = a.t;
        a.t += dt;
        for (const tg of targets) if (inside(tg, a, RULE.pw, RULE.pd)) drag(tg, a, was, dt);
        while (a.n < RULE.hits && a.t >= (a.n + 1) * RULE.time / RULE.hits - 1e-6) {
          a.n++;
          for (const tg of targets) if (column(tg, a)) a.hit(tg);
          if (others) others(c => column(c, a));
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

    // faint rings on the ground that close in from the edge of the pull, so its reach can be seen
    function pulses(ctx, a, x, y) {
      const fade = Math.min(1, a.t * 5, (RULE.time - a.t) * 2);
      ctx.save(); ctx.strokeStyle = '#e8238f'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const q = (a.t * .8 + i / 3) % 1, s = 1 - .75 * q;
        ctx.globalAlpha = Math.max(0, fade) * .7 * Math.min(1, q * 6 + .35) * (1 - q * .6);
        ctx.beginPath(); ctx.ellipse(x, y, RULE.pw / 2 * s, RULE.pd / 2 * s, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    function draw(ctx, a, camX, VH) {
      const fadeAt = RULE.time - SHEET.fade / FPS, strikeEnd = SHEET.strike / FPS;
      const kind = a.t < strikeEnd ? 'strike' : a.t < fadeAt ? 'loop' : 'fade';
      const from = kind === 'strike' ? 0 : kind === 'loop' ? strikeEnd : fadeAt, im = img[kind];
      let f = Math.floor((a.t - from) * FPS);
      f = kind === 'loop' ? f % SHEET.loop : Math.min(SHEET[kind] - 1, f);
      pulses(ctx, a, a.x - camX, a.y * VH);
      if (!im.complete || !im.naturalWidth) return;
      ctx.drawImage(Sheets.pic(im), (f % COLS) * CELL, Math.floor(f / COLS) * CELL, CELL, CELL, a.x - camX - SIZE / 2, a.y * VH - SIZE * FOOT / CELL, SIZE, SIZE);
    }

    // for the y-sorted draw list: just behind whoever stands at its centre
    const items = (ctx, camX, VH) => list.map(a => ({ y: a.y - 1e-3, fn: () => draw(ctx, a, camX, VH) }));
    const clear = () => { list.length = 0; };

    return { cast, update, items, clear, sheets: img, list, net: FRSync.plain(list, ['x', 'y', 't']) };
  }

  window.FRPillar = { create, RULE };
})();
