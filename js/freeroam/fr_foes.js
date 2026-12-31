// Free Roam enemies on the screen: who stands in each Enemy setting, their shots, hits to and from them, and their drawing.
// Behaviour and numbers are in fr_enemy.js. Loaded before freeroam.js.
(function () {
  // live enemies (js/freeroam/fr_enemy.js): a group of five or one; or the still practice dummies. id = rig
  const ENEMY_DEFS = [{ id: 'goblin', name: 'Goblin', x: 900, y: 0.72, sc: 0.85, ai: true }];
  const goblin = (x, y, key) => { const kind = FREnemy.KINDS[key]; return { ...ENEMY_DEFS[0], x, y, ...(kind && { kind, name: kind.name, sc: 0.85 * kind.size * (kind.fit || 1) }), ...(kind && kind.rig && { id: kind.rig }), ...(kind && kind.boss && { boss: true, once: false }) }; };      // a kind with its own rig (the caster) rides the same list
  const GROUP_DEFS = [goblin(900, 0.72), goblin(1020, 0.61), goblin(1080, 0.82, 'fast'), goblin(1180, 0.68, 'hard'), goblin(1260, 0.78, 'heavy'), goblin(1340, 0.66, 'bow'), goblin(1420, 0.74, 'caster')];
  const DUMMY_DEFS = [
    { id: 'goblin', name: 'Goblin', x: 820, y: 0.72, sc: 0.85 },
    { id: 'satyr1', name: 'Satyr', x: 1140, y: 0.65, sc: 0.92 },
    { id: 'orc', name: 'Orc', x: 1500, y: 0.79, sc: 0.98 },
    { id: 'golem1', name: 'Golem', x: 1940, y: 0.72, sc: 1.08 },
  ];
  // the same group, unaware: further off, some facing away (face 1 = to the right)
  const CAMP_DEFS = GROUP_DEFS.map((d, i) => ({ ...d, x: d.x + 500, camp: true, face: [1, -1, 1, 1, -1, 1, -1][i] }));
  const make = (d, i) => ({ ...d, hx: d.x, hy: d.y, calm: !!d.camp, sus: 0, facing: d.face || -1, flash: 0, hurtT: 0, atkT: 9, off: 0, deadT: 0, respawnT: 0, animT: i * 0.45 });
  // the stage (js/freeroam/fr_stage.js): unaware groups along the road; the fallen stay down
  const STAGE_DEFS = FRStage.GROUPS.map(([x, y, key, face, patrol]) => ({ ...goblin(x, y, key), camp: true, once: true, face, patrol }));
  const MODES = { group: GROUP_DEFS, camp: CAMP_DEFS, waves: [], stage: STAGE_DEFS, boss: [goblin(900, .72, 'boss')], one: ENEMY_DEFS, dummies: DUMMY_DEFS };

  function create(env) {
  const { ctx, targets, p, ally, fr, fx, crows, spawnDust, addFloat, doShake, scaleAt, HERO_SCALE, WORLD_LEN, LANE_TOP } = env;
  let camX = 0, VW = 0, VH = 1, ZM = 1, dpr = 1, lead = p;      // the view being drawn (look)
  const look = v => { ({ camX, VW, VH, ZM, dpr, lead } = v); };

  // an enemy is hit: flash, knockback, dust. by = 'you' or 'ally'; big = your heavy hit
  function react(tg, dir, big, by) {
    tg.flash = 0.9; tg.hurtT = 0.28; tg.off = (dir || 0) * (big ? 16 : 9);
    if (tg.ai) FREnemy.hurt(tg, dir ? by : null); else if (dir && !(tg.stunT > 0)) tg.facing = -dir;
    spawnDust(tg.x, tg.y, big ? 8 : 4, big ? '#7cc4ff' : '#ffd28a');
  }

  // an enemy's blow connects
  function strike(tg, h) {
    if (tg.blindT > 0 && Math.random() < T.BLIND_MISS) addFloat(tg.x, tg.y - 0.09, 'Blinded!', '#e8e8f0');
    else if (h.id.startsWith('crow')) crows.hit(h.id, tg);
    else (h.id === 'ally' ? ally.fight : fr).enemyHit(tg);
  }

  // the friend's press arrives late, so a boss hit on him waits this long; his press says what his screen showed
  const lagOf = id => id === 'ally' && env.friend() ? Math.min(.8, (FRNet.ping() || 0) / 1000 + .2) : 0;
  function parry(hero, seen) {
    const tg = FRBoss.press(targets, hero, hero === 'you' ? p : ally, seen);
    if (!tg) return;
    spawnDust(tg.x, tg.y, 16, '#ffffff'); doShake(0.18, 8);
  }

  // an enemy about to strike: drawn alone on a spare canvas so one colour covers his whole body without seams, then leaned back and shaken
  const spare = document.createElement('canvas'), sctx = spare.getContext('2d');
  // the Goblin Archer holds the bow on the rig's own weapon part, fitted as in the fit screen
  const bowOf = tg => tg.kind && tg.kind.ranged && !tg.kind.caster && weaponSheet('bow').complete ? weaponSpec(tg.id, 'bow', 1, 0, { always: true }) : null;

  // his arrows arc like the Archer's but stay in the lane he shot from: step up or down, or dash
  const FOE_ARROW = { speed: 520, range: 520, wide: 30, lane: .05, high: 55 };
  const foeArrows = [], arrowPic = Object.assign(new Image(), { src: 'assets/heroes/ranger1/10.png?v=' + VER });
  // the Satyr's orb: the Oracle's old orb, straight at hand height. It bursts on the first hero it touches and hits everyone close to him.
  // r = half width of the burst, ry = half depth [DRAFT]
  const FOE_ORB = { speed: 450, range: 500, muzzle: 42, hand: 70, wide: 30, lane: .05, r: 70, ry: .06, size: 44 };
  const foeOrbs = [], orbPic = Object.assign(new Image(), { src: 'assets/fx/default_orb.png?v=' + VER });
  function foeShoot(tg) {
    if (tg.kind.caster) {
      foeOrbs.push({ from: tg, x: tg.x + tg.facing * FOE_ORB.muzzle, y: tg.y, dir: tg.facing, d: 0, t: 0, sc: scaleAt(tg.y, HERO_SCALE) });
      return;
    }
    const x = tg.x + tg.facing * 30, sc = scaleAt(tg.y, HERO_SCALE);
    let aim = 0;      // the nearest hero ahead in the lane as the arrow leaves: it sets the arc only, no homing
    for (const h of [fr.down ? null : p, ally.on && !ally.fight.down ? ally : null]) {
      const d = h ? (h.x - x) * tg.facing : 0;
      if (d > 0 && d <= FOE_ARROW.range && Math.abs(h.y - tg.y) <= FOE_ARROW.lane && (!aim || d < aim)) aim = d;
    }
    foeArrows.push({ from: tg, x, y: tg.y, dir: tg.facing, d: 0, sc, path: fx.loft(FOE_ARROW.high * sc, aim, FOE_ARROW.range, sc) });
  }
  const foeAngle = a => Math.atan2(fx.height(a.path, a.d - 4) - fx.height(a.path, a.d + 4), 8);      // nose along the arc, facing right
  function foeArrowStep(dt, heroes) {
    for (let i = foeArrows.length - 1; i >= 0; i--) {
      const a = foeArrows[i], step = FOE_ARROW.speed * dt;
      a.x += a.dir * step; a.d += step;
      const h = heroes.find(h => !h.down && Math.abs(h.x - a.x) <= FOE_ARROW.wide && Math.abs(h.y - a.y) <= FOE_ARROW.lane);
      if (h) strike(a.from, h);
      else if (a.d >= FOE_ARROW.range) {      // a miss sticks in the ground
        const down = Math.max(.35, Math.abs(foeAngle(a)));
        fx.stuck.push({ kind: 'arrow', sc: a.sc, x: a.x, y: a.y, ang: a.dir > 0 ? down : Math.PI - down, t: 0, dur: .9 });
        spawnDust(a.x, a.y, 4, '#d8c49a');
      }
      if (h || a.d >= FOE_ARROW.range) foeArrows.splice(i, 1);
    }
  }
  function foeOrbStep(dt, heroes) {
    for (let i = foeOrbs.length - 1; i >= 0; i--) {
      const o = foeOrbs[i], step = FOE_ORB.speed * dt;
      o.t += dt; o.x += o.dir * step; o.d += step;
      const first = heroes.find(h => !h.down && Math.abs(h.x - o.x) <= FOE_ORB.wide && Math.abs(h.y - o.y) <= FOE_ORB.lane);
      if (first) {
        for (const h of heroes) if (!h.down && Math.abs(h.x - first.x) <= FOE_ORB.r && Math.abs(h.y - first.y) <= FOE_ORB.ry) strike(o.from, h);
        spawnDust(first.x, first.y, 12, '#ffd28a');
      }
      if (first || o.d >= FOE_ORB.range) foeOrbs.splice(i, 1);
    }
  }
  // a red glow marks an enemy shot, built once from the shot's own shape and reused; it pulses between medium and bright, never off
  const glows = new Map();
  function glowOf(im, w, h) {
    if (glows.has(im) || !im.complete || !im.naturalWidth) return glows.get(im);
    const c = Object.assign(document.createElement('canvas'), { width: w + 80, height: h + 80 }), g = c.getContext('2d');      // 40 px of room around it
    g.shadowColor = '#ff2314'; g.shadowBlur = 22; g.shadowOffsetX = 1000;      // only the shadow lands on the canvas
    for (let i = 0; i < 4; i++) g.drawImage(im, -960, 40, w, h);
    glows.set(im, c);
    return c;
  }
  const pulse = t => .8 + .2 * Math.sin(t * Math.PI * 10);      // 5 pulses a second
  function drawFoeOrb(o) {
      const s = FOE_ORB.size, fade = Math.max(0, Math.min(1, (FOE_ORB.range - o.d) / (FOE_ORB.range * .15)));      // fades out at the end, as the Oracle’s did
      ctx.save(); ctx.translate(o.x - camX, o.y * VH - FOE_ORB.hand * o.sc); ctx.rotate(o.t * 14 * o.dir);
      const glow = glowOf(orbPic, 64, 64), k = s / 64;
      if (glow) { ctx.globalAlpha = fade * pulse(o.t); ctx.drawImage(glow, -72 * k, -72 * k, 144 * k, 144 * k); }
      ctx.globalAlpha = fade;
      if (orbPic.complete && orbPic.naturalWidth) ctx.drawImage(orbPic, -s / 2, -s / 2, s, s);
      ctx.restore();
  }
  function drawFoeArrow(a) {
      const sc = scaleAt(a.y, HERO_SCALE), u = RIGS.ranger1.s * sc;
      ctx.save(); ctx.translate(a.x - camX, a.y * VH - Math.max(0, fx.height(a.path, a.d))); ctx.scale(a.dir, 1); ctx.rotate(foeAngle(a));
      const glow = glowOf(arrowPic, 320, 128);
      if (glow) {
        ctx.globalAlpha = pulse(a.d / FOE_ARROW.speed);
        ctx.drawImage(glow, -203 * u, -104 * u, 400 * u, 208 * u);
        ctx.globalAlpha = 1;
      }
      if (arrowPic.complete) ctx.drawImage(arrowPic, -163 * u, -64 * u, 320 * u, 128 * u);
      ctx.restore();
  }

  function drawWarned(tg, warn, an, t, loop, sx, sy, sc) {
    const half = (tg.boss ? 380 : 260) * sc, up = (tg.boss ? 500 : 340) * sc, h = up + 60 * sc, pw = Math.ceil(half * 2 * dpr), ph = Math.ceil(h * dpr);
    if (FRGfx.low()) {
      FRGfx.ring(ctx, '#ff2314', warn.a * 2, sx, sy, sc);
      ctx.save(); ctx.translate(sx + warn.shake * sc, sy); ctx.rotate(-tg.facing * 0.14 * warn.lean);
      Rig.draw(ctx, tg.id, an, t, loop, 0, 0, tg.facing > 0, sc, tg.flash, null, Object.assign({}, bowOf(tg), { hide: ['SlashFX'], skin: skinOf(tg) }));
      ctx.restore(); return;
    }
    if (spare.width < pw || spare.height < ph) { spare.width = Math.max(spare.width, pw); spare.height = Math.max(spare.height, ph); }
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, spare.width, spare.height);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Rig.draw(sctx, tg.id, an, t, loop, half, up, tg.facing > 0, sc, tg.flash, null, Object.assign({}, bowOf(tg), { hide: warn.rage ? [] : ['SlashFX'], skin: skinOf(tg) }));      // no swing smear while he holds
    sctx.globalCompositeOperation = 'source-atop'; sctx.globalAlpha = warn.a; sctx.fillStyle = warn.color;
    sctx.fillRect(0, 0, half * 2, h);
    sctx.globalCompositeOperation = 'source-over'; sctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(sx + warn.shake * sc, sy);
    ctx.rotate(-tg.facing * 0.14 * warn.lean);                    // leans away from you
    ctx.drawImage(spare, 0, 0, pw, ph, -half, -up, pw / dpr, ph / dpr);
    ctx.restore();
  }

  const skinOf = tg => tg.kind && tg.kind.tint ? Rig.tint(tg.id, tg.kind.tint) : null;

  function drawTarget(tg) {
    const sx = tg.x + tg.off - camX;
    if (sx < -140 || sx > VW + 140) return;
    const sy = tg.y * VH;
    const sc = scaleAt(tg.y, HERO_SCALE * tg.sc);
    const alpha = tg.dead ? Math.max(0, 1 - tg.deadT / 0.9) : 1;
    if (alpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 32 * sc, 10 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    const canRig = typeof Rig !== 'undefined' && typeof RIGS !== 'undefined' && RIGS[tg.id];
    if (canRig) {
      const swinging = Rig.has(tg.id, 'attack') && tg.atkT < Rig.dur(tg.id, 'attack');
      let an = tg.dead && Rig.has(tg.id, 'die') ? 'die' : swinging ? 'attack' : tg.hurtT > 0 && Rig.has(tg.id, 'hurt') ? 'hurt' : 'idle';
      let t = an === 'die' ? tg.deadT : an === 'attack' ? tg.atkT : an === 'hurt' ? (0.28 - tg.hurtT) : tg.animT, loop = an === 'idle';
      if (tg.ai && !tg.dead) [an, t, loop] = FREnemy.pose(tg, name => Rig.has(tg.id, name));
      const w = tg.ai && !tg.dead ? FREnemy.warn(tg) : null;
      if (w) drawWarned(tg, w, an, t, loop, sx, sy, sc);
      else {      // creature rigs face left
        ctx.save();
        if (tg.rush && !tg.dead) { ctx.translate(sx, sy); ctx.rotate(tg.facing * 0.09); ctx.translate(-sx, -sy); }      // leans in when all may attack
        Rig.draw(ctx, tg.id, an, t, loop, sx, sy, tg.facing > 0, sc, tg.flash, null, bowOf(tg) || (tg.kind && tg.kind.caster && { hide: ['SlashFX'] }) || (skinOf(tg) && { skin: skinOf(tg) }));
        ctx.restore();
      }
    } else {
      ctx.fillStyle = tg.flash > 0 ? '#fff' : '#8a5248';
      ctx.fillRect(sx - 20, sy - 68, 40, 68);
    }

    // HP bar, level and status effects
    if (!tg.dead) {
      if (tg.stunT > 0 || tg.parryT > 0) { const h = canRig ? Rig.top(tg.id) * sc : 68; FRVfx.stun(ctx, sx, sy - h, h); }
      if ((tg.calm && tg.sus > 0) || tg.alertT > 0) {      // the "!" fills as he notices
        const top = sy - (canRig ? Rig.top(tg.id) * sc : 68) - 30, k = tg.calm ? tg.sus : 1;
        ctx.save();
        ctx.font = '900 ' + 26 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1b120d';
        ctx.strokeText('!', sx, top); ctx.fillStyle = '#f6e7c1'; ctx.fillText('!', sx, top);
        ctx.beginPath(); ctx.rect(sx - 20, top + 3 - 26 / ZM * k, 40, 26 / ZM * k); ctx.clip();
        ctx.fillStyle = '#ff3b0a'; ctx.fillText('!', sx, top);
        ctx.restore();
      }
      if (tg.boss && !tg.dead) FRBoss.draw(ctx, tg, lead, camX, VH, sx, sy, sc);
      FRBurn.flames(ctx, tg, sx, sy, canRig ? Rig.top(tg.id) * sc : 68, tg.animT);
      const bw = 64;
      const bh = 6;
      const bx = sx - bw / 2;
      const by = sy - (canRig ? Rig.top(tg.id) * sc + 10 : 118 * sc);      // above the head
      if (tg.boss) ctx.globalAlpha = 0;      // his bar is at the top of the screen
      ctx.fillStyle = 'rgba(18,13,9,0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#e05344';
      ctx.fillRect(bx, by, bw * (tg.curHp / tg.hp), bh);
      ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(18,13,9,0.85)';
      const tag = `Lv ${tg.lv} ${tg.name} · T${tg.tier}`;
      ctx.strokeText(tag, sx, by - 5);
      ctx.fillStyle = '#f6e7c1';
      ctx.fillText(tag, sx, by - 5);
      if (!tg.boss) FRStatus.draw(ctx, tg, sx, by + bh + 3, ZM);
    }
    ctx.restore();
  }

  // Debug: add or remove a Goblin of one variant; a new one starts a short way off and walks in
  const keyOf = t => Object.keys(FREnemy.KINDS).find(k => FREnemy.KINDS[k] === t.kind) || '';
  const count = key => targets.filter(t => keyOf(t) === key).length;
  function addFoe(key, n) {
    if (n > 0) {
      if (targets.length >= 15) return;
      const side = p.x + 380 < WORLD_LEN - 60 ? 1 : -1, d = goblin(p.x + side * (340 + Math.random() * 60), LANE_TOP + .03 + Math.random() * .25, key);
      const tg = make(d, targets.length);
      GROUP_DEFS.push(d); targets.push(tg); fr.dress(tg);
    } else {
      for (let i = targets.length - 1; i >= 0; i--) if (keyOf(targets[i]) === key) { targets[i].dead = true; targets.splice(i, 1); GROUP_DEFS.splice(i, 1); break; }
    }
  }
  // for the friend's screen: they fly on between two messages
  const fly = speed => (a, dt) => { a.x += a.dir * speed * dt; a.d += speed * dt; };
  const net = { arrows: FRSync.plain(foeArrows, ['x', 'y', 'dir', 'd', 'sc', 'path'], fly(FOE_ARROW.speed)), orbs: FRSync.plain(foeOrbs, ['x', 'y', 'dir', 'd', 't', 'sc'], fly(FOE_ORB.speed)) };
  return { net, look, react, strike, lagOf, parry, foeShoot, foeArrowStep, foeOrbStep, foeArrows, foeOrbs, drawFoeArrow, drawFoeOrb, drawTarget, spare, sctx, keyOf, count, addFoe };
  }
  window.FRFoes = { ENEMY_DEFS, DUMMY_DEFS, GROUP_DEFS, MODES, goblin, make, create };
})();
