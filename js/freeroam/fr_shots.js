// Free Roam flight and effects (FREEROAM 4; range, speed and lane: fr_attacks.js): arrow, knife, orb and the spear thrust and sword slash flipbooks. Distances are screen px along the road, heights are px above the lane.
// freeroam.js calls create(), then later / fire / thrust / slash / update / draw / clear. Damage is applied through `land`. Loaded before js/freeroam/freeroam.js.
(function () {
  // the 3rd Oracle's light lance: 256 px frames facing right, its center and hit point at (160, 128)
  const LANCE = { forming: { n: 8, cols: 4, fps: 32 }, flight: { n: 12, cols: 4, fps: 24 }, impact: { n: 10, cols: 5, fps: 32 } }, LANCE_SCALE = 0.8;
  const HAND = 70;           // launch height (the hands), rig design units
  const SPEAR_H = 45;        // height of the Warden's spear, rig design units
  const ARC = 100;           // arrow rise at full range, rig design units
  const DIP = 0.7;           // the knife flies level up to this share of its range
  const TOUCH = 42, MUZZLE = 42;
  // sword slash flipbooks (HEROES[].slashFx): frames in a grid; x, y = the top-left corner from the feet, w, h, ang = its box (design units, degrees ccw), sized around the swing of the rig's own sword; delay = seconds before it shows, so it leads the blade slightly; hit = the hit time the picture is drawn for
  const SLASH = { void: { src: 'assets/fx/slash_void.png', fw: 256, fh: 256, cols: 4, n: 16, fps: 60, hit: .1, delay: .033, x: -53, y: 314, w: 227, h: 428, ang: 26 } };
  SLASH.void_enh = Object.assign({}, SLASH.void, { src: 'assets/fx/slash_void_enhanced.png' });      // after Corvin's skill
  const THRUST = { fw: 512, fh: 256, cols: 5, n: 9, fps: 30, hit: 3, px: 51, tip: 359, back: 40, thick: 2.2 };      // tip = px from the pivot to the point on the hit frame

  const load = src => Object.assign(new Image(), { src: src + '?v=' + VER });
  const ok = im => im && im.complete && im.naturalWidth > 0;

  // middle of the drawn pixels of a weapon cell, so a thrown weapon spins about itself and not about its cell
  const mids = new Map();
  function middle(th) {
    const key = th.img.src + ':' + th.sx + ':' + th.sy;
    if (mids.has(key)) return mids.get(key);
    let m = [th.sw / 2, th.sh / 2];
    try {
      const c = Object.assign(document.createElement('canvas'), { width: th.sw, height: th.sh }), g = c.getContext('2d');
      g.drawImage(th.img, th.sx, th.sy, th.sw, th.sh, 0, 0, th.sw, th.sh);
      const d = g.getImageData(0, 0, th.sw, th.sh).data;
      let x0 = th.sw, x1 = -1, y0 = th.sh, y1 = -1;
      for (let y = 0; y < th.sh; y++) for (let x = 0; x < th.sw; x++) if (d[(y * th.sw + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 >= 0) m = [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2];
    } catch (e) {}
    mids.set(key, m);
    return m;
  }

  // o = { targets, land(shot, tg, dir), dust(x, yNorm) }
  function create(o) {
    const ARROW = load('assets/heroes/ranger1/10.png'), ORB = load('assets/fx/default_orb.png'), SPEAR = load('assets/fx/spear_thrust.png');
    const BLADE = Object.fromEntries(Object.entries(SLASH).map(([k, f]) => [k, load(f.src)]));
    const shots = [], stuck = [], thrusts = [], slashes = [], queue = [], flashes = [];      // flashes: lances forming and striking
    const LIMG = {}; for (const k in LANCE) LIMG[k] = load(`assets/fx/lance_${k}.png`);
    function lanceFrame(ctx, kind, i, x, y, dir, sc) {
      const f = LANCE[kind], im = LIMG[kind], u = LANCE_SCALE * sc;
      if (!ok(im)) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
      ctx.drawImage(Sheets.pic(im), (i % f.cols) * 256, Math.floor(i / f.cols) * 256, 256, 256, -160 * u, -128 * u, 256 * u, 256 * u);
      ctx.restore();
    }
    // the lance takes shape in front of `who` during the wind-up of `sec` seconds
    const charge = (who, dir, sc, sec) => { if (sec > 0) flashes.push({ kind: 'forming', who, dir, sc, t: 0, dur: sec }); };
    let gold = null;

    const later = (sec, fn) => sec > 0 ? queue.push({ t: sec, fn }) : fn();

    // a = { kind, row (the hero's FRAttacks.of), shot, x, y (lane), sc (hero draw scale), dir, homing, th (heroThrown picture) }
    function fire(a) {
      const k = a.row || FRAttacks.SHOT[a.kind] || FRAttacks.SHOT.arrow, x0 = a.x + a.dir * MUZZLE, h0 = HAND * a.sc, charged = a.shot.charged;
      const pr = Object.assign({}, a, { x0, x: x0, h0, z: h0, d: 0, t: 0, y0: a.y, range: k.range, lane: k.lane, speed: k.speed * (charged ? 1.35 : 1), aim: 0, rise: 0 });
      if (a.kind === 'arrow') {                       // aims at the first enemy ahead in your lane; with none it lands at full range
        for (const tg of o.targets) {
          const D = (tg.x - x0) * a.dir;
          if (!tg.dead && D > 0 && D <= k.range && Math.abs(tg.y - a.y) < k.lane && (!pr.aim || D < pr.aim)) pr.aim = D;
        }
        const u = (pr.aim || k.range) / k.range;
        pr.rise = ARC * a.sc * u * u * (charged ? 0.35 : 1);
      }
      shots.push(pr);
    }

    function height(pr, d) {
      const R = pr.range, h = pr.h0;
      if (pr.kind === 'default_orb' || pr.kind === 'lance' || pr.homing) return h;
      if (pr.kind === 'knife') { const u = (d - DIP * R) / ((1 - DIP) * R); return u > 0 ? h * (1 - u * u) : h; }
      if (!pr.aim) { const u = d / R; return h * (1 - u * u) + 4 * pr.rise * u * (1 - u); }
      const D = pr.aim;
      if (d <= D) { const u = d / D; return h + 4 * pr.rise * u * (1 - u); }
      const e = d - D, m = 4 * pr.rise / D, rem = Math.max(40, R - D);       // the target is gone: fall on, into the ground by full range
      return h - m * e - (pr.full ? h - m * rem : Math.max(0, h - m * rem)) / (rem * rem) * e * e;
    }
    const angle = pr => Math.atan2(height(pr, pr.d - 4) - height(pr, pr.d + 4), 8 * pr.dir);

    function move(pr, dt) {
      const prev = pr.x;
      pr.t += dt;
      pr.d += pr.speed * dt;
      pr.x = pr.x0 + pr.dir * pr.d;
      if (pr.homing) { const u = Math.min(1, pr.d / Math.max(20, Math.abs(pr.homing.x - pr.x0))); pr.y = pr.y0 + (pr.homing.y - pr.y0) * u; }
      pr.z = height(pr, pr.d);
      let hit = null;                                 // the first enemy touched on the way since the last frame
      for (const tg of o.targets) {
        if (tg.dead || (pr.homing && tg !== pr.homing)) continue;
        if (tg.x < Math.min(prev, pr.x) - TOUCH || tg.x > Math.max(prev, pr.x) + TOUCH) continue;
        if (!pr.homing && Math.abs(pr.y - tg.y) >= pr.lane) continue;
        if (!hit || Math.abs(tg.x - prev) < Math.abs(hit.x - prev)) hit = tg;
      }
      if (hit) {
        if (pr.kind === 'lance') flashes.push({ kind: 'impact', x: hit.x - pr.dir * 14, y: pr.y, z: pr.z, dir: pr.dir, sc: pr.sc, t: 0, dur: LANCE.impact.n / LANCE.impact.fps });
        o.land(pr.shot, hit, pr.dir); return true;
      }
      if (pr.z <= 0 && pr.kind !== 'default_orb' && pr.kind !== 'lance') {   // a miss sticks in the ground
        const down = pr.kind === 'knife' ? 1.0 : Math.max(0.35, Math.abs(Math.atan(Math.tan(angle(pr)))));
        stuck.push({ kind: pr.kind, th: pr.th, sc: pr.sc, x: pr.x, y: pr.y, ang: pr.dir > 0 ? down : Math.PI - down, t: 0, dur: 0.9 });
        o.dust(pr.x, pr.y);
        return true;
      }
      return pr.d >= pr.range && (pr.kind === 'default_orb' || pr.kind === 'lance' || !!pr.homing);
    }

    // the Warden's thrust: the flipbook follows `who` (x, y, z); hit() runs `delay` seconds after the press, on the hit frame
    function thrust(who, dir, sc, reach, crit, hit, delay) {
      thrusts.push({ who, dir, sc, reach, crit, t: THRUST.hit / THRUST.fps - delay });
      later(delay, hit);
    }

    // a sword slash: the flipbook follows `who`; hit() runs `delay` seconds after the press. rate = speed of the attack animation
    function slash(who, dir, sc, kind, hit, rate, delay) {
      const f = SLASH[kind];
      slashes.push({ who, dir, sc, kind, t: -(f.delay || 0) / (rate || 1) - (delay - f.hit), dur: f.n / f.fps });
      later(delay, hit);
    }
    function update(dt) {
      for (let i = queue.length - 1; i >= 0; i--) {
        const q = queue[i]; if (!q || (q.t -= dt) > 0) continue;
        queue.splice(i, 1); q.fn();
      }
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i] && move(shots[i], dt)) shots.splice(i, 1);
      for (const list of [stuck, thrusts, slashes, flashes]) for (let i = list.length - 1; i >= 0; i--) {
        list[i].t += dt;
        if (list[i].t >= (list[i].dur || THRUST.n / THRUST.fps)) list.splice(i, 1);
      }
    }

    // picture of an arrow or knife, centred on the origin, pointing right
    function body(ctx, kind, th, sc) {
      if (kind === 'arrow') { if (ok(ARROW)) { const u = RIGS.ranger1.s * sc; ctx.drawImage(ARROW, -163 * u, -64 * u, 320 * u, 128 * u); } return; }
      if (th && ok(th.img)) {
        const u = th.len / th.sw * th.s * sc, m = middle(th);
        ctx.drawImage(th.img, th.sx, th.sy, th.sw, th.sh, -m[0] * u, -m[1] * u, th.sw * u, th.sh * u);
      } else { ctx.fillStyle = '#e6eef5'; ctx.fillRect(-10, -2, 20, 4); }      // the sheet is still loading
    }

    function golden() {
      if (gold || !ok(SPEAR)) return gold;
      gold = Object.assign(document.createElement('canvas'), { width: SPEAR.naturalWidth, height: SPEAR.naturalHeight });
      const g = gold.getContext('2d');
      g.drawImage(SPEAR, 0, 0);
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255, 200, 40, 0.8)'; g.fillRect(0, 0, gold.width, gold.height);
      return gold;
    }

    function drawStuck(ctx, s, camX, H) {
        const gy = s.y * H;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (s.dur - s.t) / 0.3);
        ctx.beginPath(); ctx.rect(s.x - camX - 200, gy - 300, 400, 302); ctx.clip();      // the point is in the ground
        ctx.translate(s.x - camX, gy); ctx.rotate(s.ang);
        const back = s.kind === 'arrow' ? 120 * RIGS.ranger1.s * s.sc : s.th ? s.th.len * 0.2 * s.th.s * s.sc : 8;
        ctx.translate(-back, 0);
        body(ctx, s.kind, s.th, s.sc);
        ctx.restore();
    }
    function drawShot(ctx, pr, camX, H) {
        const sx = pr.x - camX, sy = pr.y * H - pr.z;
        ctx.save();
        ctx.translate(sx, sy);
        if (pr.kind === 'lance') {
          ctx.globalAlpha = Math.max(0, Math.min(1, (pr.range - pr.d) / (pr.range * 0.15)));
          lanceFrame(ctx, 'flight', Math.floor(pr.t * LANCE.flight.fps) % LANCE.flight.n, 0, 0, pr.dir, pr.sc);
        } else if (pr.kind === 'default_orb') {
          ctx.globalAlpha = Math.max(0, Math.min(1, (pr.range - pr.d) / (pr.range * 0.15)));
          ctx.rotate(pr.t * 14 * pr.dir);
          if (ok(ORB)) ctx.drawImage(ORB, -22, -22, 44, 44);
        } else {
          const glow = pr.shot.charged ? '#ffd23f' : pr.shot.free ? '#c9a8ff' : null;
          if (glow) {
            ctx.save();
            ctx.rotate(angle(pr));
            const len = Math.min(pr.d, pr.shot.charged ? 90 : 44), grad = ctx.createLinearGradient(-len, 0, 0, 0);
            grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(1, glow);
            ctx.strokeStyle = grad; ctx.lineWidth = pr.shot.charged ? 6 : 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, 0); ctx.stroke();
            ctx.restore();
            FRGfx.halo(ctx, glow, 0, 0, 90 * pr.sc, 34 * pr.sc);
          }
          if (pr.kind === 'knife') ctx.rotate(pr.t * 24 * pr.dir); else ctx.rotate(angle(pr));
          body(ctx, pr.kind, pr.th, pr.sc);
        }
        ctx.restore();
    }
    // arrows, knives and orbs, each at its lane depth: fr_draw.js sorts them with the characters
    const items = (ctx, camX, H) => [...stuck.map(s => ({ y: s.y, fn: () => drawStuck(ctx, s, camX, H) })), ...shots.map(pr => ({ y: pr.y, fn: () => drawShot(ctx, pr, camX, H) }))];
    // what belongs to the hand that made it (muzzle flash, slash, thrust): over everyone
    function draw(ctx, camX, H) {
      for (const f of flashes) {
        const n = LANCE[f.kind].n, i = Math.min(n - 1, Math.floor(f.t / f.dur * n)), w = f.who;
        if (w) lanceFrame(ctx, f.kind, i, w.x + f.dir * MUZZLE - camX, w.y * H - (w.z || 0) - HAND * f.sc, f.dir, f.sc);      // follows the hands
        else lanceFrame(ctx, f.kind, i, f.x - camX, f.y * H - f.z, f.dir, f.sc);
      }
      for (const s of slashes) {
        const f = SLASH[s.kind], img = BLADE[s.kind], i = Math.floor(s.t * f.fps);
        if (i < 0 || i >= f.n || !ok(img)) continue;
        ctx.save();
        ctx.translate(s.who.x - camX, s.who.y * H - s.who.z);
        ctx.scale(s.dir * s.sc, s.sc);
        ctx.translate(f.x, -f.y); ctx.rotate(-f.ang * Math.PI / 180);
        ctx.drawImage(Sheets.pic(img), (i % f.cols) * f.fw, Math.floor(i / f.cols) * f.fh, f.fw, f.fh, 0, 0, f.w, f.h);
        ctx.restore();
      }
      for (const t of thrusts) {
        const i = Math.floor(t.t * THRUST.fps), img = t.crit ? golden() : SPEAR;
        if (i < 0 || i >= THRUST.n || !img || !ok(SPEAR)) continue;
        const u = (t.reach + 15 - THRUST.back) / THRUST.tip;
        ctx.save();
        ctx.translate(t.who.x + t.dir * THRUST.back - camX, t.who.y * H - t.who.z - SPEAR_H * t.sc);
        ctx.scale(t.dir, 1);
        FRGfx.halo(ctx, 'rgba(30, 20, 10, 0.45)', THRUST.fw * u * .5 - THRUST.px * u, 0, THRUST.fw * u, 26 * t.sc);       // keeps the pale streak readable on the light road
        ctx.drawImage(Sheets.pic(img), (i % THRUST.cols) * THRUST.fw, Math.floor(i / THRUST.cols) * THRUST.fh, THRUST.fw, THRUST.fh, -THRUST.px * u, -THRUST.fh / 2 * u * THRUST.thick, THRUST.fw * u, THRUST.fh * u * THRUST.thick);
        ctx.restore();
      }
    }

    // a cancelled attack of `who`: its thrust, slash and forming lance go; what already flies stays
    const cancel = who => { for (const list of [thrusts, slashes, flashes]) for (let i = list.length - 1; i >= 0; i--) if (list[i].who === who) list.splice(i, 1); };
    const clear = () => { shots.length = stuck.length = thrusts.length = slashes.length = queue.length = flashes.length = 0; };

    // an enemy arrow flies the hero's arrow path: h0 = bow height, aim = distance to the hero ahead (0 = none)
    const loft = (h0, aim, range, sc) => { const u = (aim || FRAttacks.SHOT.arrow.range) / FRAttacks.SHOT.arrow.range; return { kind: 'arrow', h0, aim, range, rise: aim ? ARC * sc * u * u : 0, full: true }; };


    // for the friend's screen (fr_sync.js): owner 0 = your shots, 1 = the companion's
    const SENT = ['kind', 'x', 'y', 'z', 'd', 't', 'dir', 'sc', 'range', 'speed', 'rise', 'aim', 'h0', 'full'];
    const refill = (list, items) => { list.length = 0; list.push(...items); };
    const pack = (owner, { who }) => ({
      s: shots.map(s => [...SENT.map(k => s[k]), !!s.shot.charged, !!s.shot.free, !!s.homing, owner]),
      k: stuck.map(s => [s.kind, s.sc, s.x, s.y, s.ang, s.t, s.dur, owner]),
      f: flashes.map(s => [s.kind, who(s.who), s.x, s.y, s.z, s.dir, s.sc, s.t, s.dur]),
      t: thrusts.map(s => [who(s.who), s.dir, s.sc, s.reach, s.crit, s.t]),
      l: slashes.map(s => [who(s.who), s.dir, s.sc, s.kind, s.t, s.dur]),
    });
    function apply(d, { body, hero }) {
      const thrown = i => { const def = hero(i); return def.proj === 'knife' ? heroThrown(def) : null; };
      refill(shots, d.s.map(v => { const s = Object.fromEntries(SENT.map((k, i) => [k, v[i]])), [charged, free, homing, o] = v.slice(SENT.length); return Object.assign(s, { shot: { charged, free }, homing, th: thrown(o) }); }));
      refill(stuck, d.k.map(([kind, sc, x, y, ang, t, dur, o]) => ({ kind, sc, x, y, ang, t, dur, th: thrown(o) })));
      refill(flashes, d.f.map(([kind, w, x, y, z, dir, sc, t, dur]) => ({ kind, who: w < 0 ? null : body(w), x, y, z, dir, sc, t, dur })));
      refill(thrusts, d.t.map(([w, dir, sc, reach, crit, t]) => ({ who: body(w), dir, sc, reach, crit, t })));
      refill(slashes, d.l.map(([w, dir, sc, kind, t, dur]) => ({ who: body(w), dir, sc, kind, t, dur })));
    }

    function step(dt) {
      for (const s of shots) { s.t += dt; s.d += s.speed * dt; s.x += s.dir * s.speed * dt; s.z = height(s, s.d); }
      for (const list of [stuck, thrusts, slashes, flashes]) for (const s of list) s.t += dt;
    }
    const net = owner => ({ pack: env => pack(owner, env), apply, step });

    return { net, sheets: { blade: Object.values(BLADE), lance: Object.values(LIMG), spear: [SPEAR] }, cancel, loft, height, later, charge, fire, thrust, slash, update, draw, items, clear, shots, stuck, thrusts, slashes, flashes };
  }

  window.FRShots = { SLASHES: Object.keys(SLASH), create };
})();
