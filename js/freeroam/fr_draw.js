// Free Roam drawing: scenery, both heroes, the y-sorted scene, effects, damage numbers and the companion's small view.
// Enemies draw themselves (fr_foes.js). Loaded before freeroam.js.
(function () {
  function create(env) {
  const { ctx, p, ally, fr, targets, foes, crows, pillars, bursts, fx, allyFx, waves, cmdEl, abilEl, getHeroDef, playerName, scaleAt, SMITE_FX,
    ghosts, dust, slashes, floats, bolts, HERO_SCALE, LANE_TOP, LANE_BOT, WORLD_LEN } = env;
  const { drawTarget, drawFoeArrow, drawFoeOrb, foeArrows, foeOrbs, spare, sctx } = foes;
  let W = 0, H = 0, dpr = 1, ZM = 1, VW = 0, VH = 1, camX = 0, shakeT = 0, shakeAmp = 0, guest = null, friend = null, ctrl = null;      // this frame's view (draw)

  // Background & prop images (assets/scene/)
  const BG = {};
  const BG_FILES = {
    path: 'path.jpg',
    strip: 'ground_strip.png',
    bottom: 'bottom_ground.png',
    trees: 'trees.png',
    fence: 'fences.png',
    grass: 'grass.png',
    houseA: 'house_a.png',
    houseB: 'house_b.png',
    sign: 'sign.png',
    crates: 'crates.png',
    barrels: 'barrels.png',
  };
  function loadBg() {
    if (Object.keys(BG).length) return;
    const v = typeof VER !== 'undefined' ? VER : '1';
    for (const [k, f] of Object.entries(BG_FILES)) {
      const im = new Image();
      im.src = 'assets/scene/' + f + '?v=' + v;
      BG[k] = im;
    }
  }
  const imgOk = im => im && im.complete && im.naturalWidth > 0;

  // Scenery layout
  const HOUSES = [
    { key: 'houseA', x: 260, s: 0.72 },
    { key: 'houseB', x: 960, s: 0.76 },
    { key: 'houseA', x: 1720, s: 0.70 },
    { key: 'houseB', x: 2480, s: 0.78 },
    { key: 'houseA', x: 3260, s: 0.73 },
  ];
  const PROPS = [
    { key: 'sign', x: 520, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'barrels', x: 740, y: LANE_TOP - 0.005, s: 0.36 },
    { key: 'crates', x: 1180, y: LANE_BOT + 0.035, s: 0.40 },
    { key: 'sign', x: 1500, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'crates', x: 1960, y: LANE_TOP - 0.006, s: 0.38 },
    { key: 'barrels', x: 2220, y: LANE_BOT + 0.035, s: 0.38 },
    { key: 'sign', x: 2740, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'barrels', x: 3040, y: LANE_TOP - 0.005, s: 0.36 },
    { key: 'crates', x: 3420, y: LANE_BOT + 0.035, s: 0.40 },
  ];

  function tileLayer(im, y, h, parallax) {
    if (!imgOk(im)) return false;
    const scale = h / im.naturalHeight;
    const tw = Math.max(1, im.naturalWidth * scale);
    const off = -(((camX * ZM * parallax) % tw) + tw) % tw;
    for (let x = off - tw; x < W + tw; x += tw) ctx.drawImage(im, x, y, tw + 0.5, h);
    return true;
  }

  function drawProp(pr) {
    const im = BG[pr.key];
    if (!imgOk(im)) return;
    const sc = (H / 520) * pr.s / ZM;      // scenery keeps its size
    const pw = im.naturalWidth * sc;
    const ph = im.naturalHeight * sc;
    const sx = pr.x - camX - pw / 2;
    if (sx > VW + 40 || sx + pw < -40) return;
    const sy = pr.y * VH;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + pw / 2, sy, pw * 0.36, Math.max(4, ph * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(im, sx, sy - ph, pw, ph);
  }

  // nothing can hurt you: the hero fades to white and back, on the spare canvas like a warning
  function drawGuarded(id, an, x, y, sc, wp, who = p, f = fr) {
    const legs = who.legs;
    const half = 260 * sc, up = 340 * sc, h = up + 60 * sc, pw = Math.ceil(half * 2 * dpr), ph = Math.ceil(h * dpr);
    if (FRGfx.low()) {
      FRGfx.ring(ctx, '#ffffff', .5 - .5 * Math.cos(Math.PI * 8 * f.guard), x, y, sc);
      Rig.draw(ctx, id, an, who.animT, who.loop, x, y, who.facing < 0, sc, who.hurtT * 3, null, wp, legs);
      return;
    }
    if (spare.width < pw || spare.height < ph) { spare.width = Math.max(spare.width, pw); spare.height = Math.max(spare.height, ph); }
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, spare.width, spare.height);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Rig.draw(sctx, id, an, who.animT, who.loop, half, up, who.facing < 0, sc, who.hurtT * 3, null, wp, legs);
    sctx.globalCompositeOperation = 'source-atop'; sctx.globalAlpha = .8 * (.5 - .5 * Math.cos(Math.PI * 8 * f.guard)); sctx.fillStyle = '#ffffff';
    sctx.fillRect(0, 0, half * 2, h);
    sctx.globalCompositeOperation = 'source-over'; sctx.globalAlpha = 1;
    ctx.drawImage(spare, 0, 0, pw, ph, x - half, y - up, pw / dpr, ph / dpr);
  }

  // a hero's own sword turns pink after his skill
  function enhWeapon(def, wp, f) {
    if (!(wp && wp.swap && def.enhSword && f.enhT > 0) || heroHeld(def).it) return wp;
    const im = wgImg(def.enhSword);
    return im.complete && im.naturalWidth ? Object.assign({}, wp, { img: im }) : wp;
  }

  // two players: the player's name above the hero's name
  function playerTag(name, x, y) {
    ctx.font = '800 ' + 12 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(18,13,9,0.85)'; ctx.strokeText(name, x, y); ctx.fillStyle = '#ffd28a'; ctx.fillText(name, x, y);
  }

  function drawAlly() {
    const def = ally.def(), x = ally.x - camX, y = ally.y * VH, sc = scaleAt(ally.y), f = ally.fight;
    const wp = enhWeapon(def, typeof heroWeaponSpec === 'function' ? heroWeaponSpec(def) : null, f), an = Rig.has(def.spr, ally.anim) ? ally.anim : 'idle';
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)'; ctx.beginPath(); ctx.ellipse(x, y, 34 * sc, 11 * sc, 0, 0, Math.PI * 2); ctx.fill();
    const tall = Rig.top(def.spr) * sc;
    if (f.stealth > 0) { FRVfx.mist(ctx, 'back', x, y, tall); ctx.globalAlpha = .3; }
    if (f.guard > 0 && !f.down && !(f.stealth > 0)) drawGuarded(def.spr, an, x, y, sc, wp, ally, f);
    else Rig.draw(ctx, def.spr, an, ally.animT, ally.loop, x, y, ally.facing < 0, sc, ally.hurtT * 3, null, wp, ally.legs);
    ctx.globalAlpha = 1;
    if (f.stealth > 0) FRVfx.mist(ctx, 'front', x, y, tall);
    FRVfx.heal(ctx, f.healT, x, y, tall);
    const by = y - Rig.top(def.spr) * sc - 10;
    ctx.fillStyle = 'rgba(18,13,9,0.78)'; ctx.fillRect(x - 33, by - 1, 66, 8);
    ctx.fillStyle = '#6fce6a'; ctx.fillRect(x - 32, by, 64 * f.hp / f.p.maxhp, 6);
    ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfeecb'; ctx.fillText(def.name, x, by - 5);
    if (def.pname) playerTag(def.pname, x, by - 18);
    ctx.restore();
  }

  function drawHeroAndGhosts() {
    const def = getHeroDef();
    const canRig = typeof Rig !== 'undefined' && !def.legacy && typeof RIGS !== 'undefined' && RIGS[def.spr];
    const wp = enhWeapon(def, canRig && typeof heroWeaponSpec === 'function' ? heroWeaponSpec(def) : null, fr);

    if (canRig) {
      for (const g of ghosts) {
        const a = Math.max(0, 1 - g.t / g.dur) * 0.4;
        ctx.save();
        ctx.globalAlpha = a;
        Rig.draw(ctx, def.spr, g.anim, g.animT, g.loop, g.x - camX, g.y * VH - g.z, g.facing < 0, scaleAt(g.y), 0.35, null, wp);
        ctx.restore();
      }
    }

    const hx = p.x - camX;
    const hy = p.y * VH;
    const sc = scaleAt(p.y);

    if (p.skillRing > 0) {
      const u = 1 - p.skillRing / 0.5;
      ctx.save();
      ctx.strokeStyle = `rgba(124, 196, 255, ${(1 - u) * 0.88})`;
      ctx.lineWidth = 4 * (1 - u) + 1;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 28 + u * 96, 10 + u * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    const shScale = Math.max(0.62, 1 - p.z / 95);
    ctx.beginPath();
    ctx.ellipse(hx, hy, 34 * sc * shScale, 11 * sc * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (canRig) {
      const an = Rig.has(def.spr, p.anim) ? p.anim : 'idle';
      const tall = Rig.top(def.spr) * sc;
      if (fr.stealth > 0) FRVfx.mist(ctx, 'back', hx, hy - p.z, tall);
      ctx.save();
      if (fr.stealth > 0) ctx.globalAlpha = .3;      // hidden: faint
      if (fr.guard > 0 && !fr.down && !(fr.stealth > 0)) drawGuarded(def.spr, an, hx, hy - p.z, sc, wp);
      else Rig.draw(ctx, def.spr, an, p.animT, p.loop, hx, hy - p.z, p.facing < 0, sc, p.hurtT * 3, null, wp, p.legs);
      ctx.restore();
      if (fr.stealth > 0) FRVfx.mist(ctx, 'front', hx, hy - p.z, tall);
      FRVfx.heal(ctx, fr.healT, hx, hy - p.z, tall);
    } else {
      ctx.fillStyle = '#f5d98e';
      ctx.fillRect(hx - 18, hy - 72 - p.z, 36, 72);
    }

    const owner = guest ? guest.host : friend && playerName();      // the host's hero, on either screen
    if (owner) {
      const shown = guest ? ctrl : def, y = hy - p.z - (canRig ? Rig.top(shown.spr) * sc : 72) - 10;
      ctx.save();
      ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfeecb'; ctx.fillText(shown.name, hx, y - 5);
      playerTag(owner, hx, y - 18);
      ctx.restore();
    }
  }

  // two players: emoji rise from over the sender's name
  function drawEmotes() {
    const over = (who, def, z) => who.y * VH - z - Rig.top(def.spr) * scaleAt(who.y) - 46;
    const lead = guest ? ctrl : getHeroDef();
    FREmote.draw(ctx, 'host', p.x - camX, over(p, lead, p.z));
    if (ally.on) FREmote.draw(ctx, 'friend', ally.x - camX, over(ally, ally.def(), 0));
  }

  function draw(v) {
    ({ W, H, dpr, ZM, VW, VH, camX, shakeT, shakeAmp, guest, friend, ctrl } = v);
    ctx.save();
    if (shakeT > 0) {
      ctx.translate((Math.random() - 0.5) * shakeAmp * 2, (Math.random() - 0.5) * shakeAmp * 2);
    }
    drawScene();
    ctx.save(); ctx.scale(ZM, ZM); drawEmotes(); ctx.restore();
    waves.draw(ctx, W, H);      // empty outside the waves setting
    ctx.restore();
    drawAway();
  }

  // the companion's own small view while he is off your screen
  let away = false;
  const AWAY = { w: 180, h: 85, top: .28 };      // window size, share of the height cut off above
  function drawAway() {
    const who = guest && guest.mine ? p : ally, sx = who.x - camX, m = away ? -40 : 10;      // two edges, so it does not flicker at the border
    away = ally.on && (sx < -m || sx > VW + m);
    if (!away) return;
    // between your HP and the command buttons, whatever the screen height
    const x = cmdEl.offsetLeft, y = abilEl.getBoundingClientRect().bottom + 5, bw = AWAY.w;
    const bh = Math.max(40, Math.min(AWAY.h, cmdEl.offsetTop - 5 - y)), k = bh / (H * (1 - AWAY.top)), w = bw / k / ZM, keep = camX;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.clip();
    ctx.translate(x, y - H * AWAY.top * k); ctx.scale(k, k);
    camX = Math.max(0, Math.min(WORLD_LEN - w, who.x - w / 2));
    drawScene();
    camX = keep;
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#d4a84f'; ctx.lineWidth = 2; ctx.strokeRect(x, y, bw, bh);
    ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#120d09'; ctx.fillStyle = '#ffd28a';
    const ax = sx < 0 ? x + 10 : x + bw - 10;
    ctx.strokeText(sx < 0 ? '◀' : '▶', ax, y + bh / 2); ctx.fillText(sx < 0 ? '◀' : '▶', ax, y + bh / 2);
    ctx.restore();
  }

  function drawScene() {
    const laneTopY = H * LANE_TOP;
    const laneBotY = H * LANE_BOT;
    if (FRPerf.f.bg) { ctx.fillStyle = '#5d4a36'; ctx.fillRect(-12, -12, W + 24, H + 24); }
    else {
    // Sky backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3a4f66');
    sky.addColorStop(0.45, '#87a0ab');
    sky.addColorStop(0.55, '#a8b099');
    sky.addColorStop(1, '#3a2d21');
    ctx.fillStyle = sky;
    ctx.fillRect(-12, -12, W + 24, H + 24);

    tileLayer(BG.trees, laneTopY - H * 0.38, H * 0.42, 0.32);

    for (const h of HOUSES) {
      const im = BG[h.key];
      if (!imgOk(im)) continue;
      const sc = (H / 520) * h.s;
      const hw = im.naturalWidth * sc;
      const hh = im.naturalHeight * sc;
      const sx = h.x - camX * ZM * 0.82 - hw / 2;
      if (sx > W + 80 || sx + hw < -80) continue;
      ctx.drawImage(im, sx, laneTopY - hh + 8, hw, hh);
    }

    tileLayer(BG.fence, laneTopY - H * 0.14, H * 0.16, 0.9);
    tileLayer(BG.grass, laneTopY - H * 0.055, H * 0.07, 1);
    if (!tileLayer(BG.path, laneTopY - 8, H - laneTopY + 8, 1)) {
      const road = ctx.createLinearGradient(0, laneTopY, 0, H);
      road.addColorStop(0, '#8d795b');
      road.addColorStop(1, '#5d4a36');
      ctx.fillStyle = road;
      ctx.fillRect(0, laneTopY, W, H - laneTopY);
    }
    tileLayer(BG.strip, laneTopY - H * 0.03, H * 0.055, 1);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.13)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 14]);
    ctx.beginPath();
    ctx.moveTo(0, laneTopY); ctx.lineTo(W, laneTopY);
    ctx.moveTo(0, laneBotY); ctx.lineTo(W, laneBotY);
    ctx.stroke();
    ctx.restore();

    }

    foes.look({ camX, VW, VH, ZM, dpr, lead: guest ? ally : p });
    ctx.save(); ctx.scale(ZM, ZM);
    // Y-sorted draw list: props, targets, hero
    const drawList = PROPS.map(pr => ({ y: pr.y, fn: () => drawProp(pr) }));
    const front = ally.on ? [p.y, ally.y] : [p.y];
    if (!FRPerf.f.chars && !FRPerf.f.unseen) for (const tg of targets) drawList.push({ y: tg.st !== 'windup' ? tg.y : Math.min(tg.y + 1, ...front.filter(y => y > tg.y).map(y => y - 1e-4)), fn: () => drawTarget(tg) });      // a wind-up is over the other enemies, never over a hero who is in front of it
    if (!FRPerf.f.chars) drawList.push({ y: p.y, fn: drawHeroAndGhosts });
    if (ally.on && !FRPerf.f.chars) drawList.push({ y: ally.y, fn: drawAlly });
    if (!FRPerf.f.chars) drawList.push(...crows.items(ctx, camX, VH, H, scaleAt));
    if (!FRPerf.f.fx) drawList.push(...pillars.items(ctx, camX, VH, H), ...bursts.items(ctx, camX, VH, H)); 
    // what flies is drawn at its own depth, so one passing behind you is hidden behind you
    if (!FRPerf.f.fx) drawList.push(...fx.items(ctx, camX, VH), ...allyFx.items(ctx, camX, VH), ...foeArrows.map(a => ({ y: a.y, fn: () => drawFoeArrow(a) })), ...foeOrbs.map(o => ({ y: o.y, fn: () => drawFoeOrb(o) })));
    if (!FRPerf.f.chars && !FRPerf.f.unseen) drawList.push(...FRBoss.items(ctx, targets, camX, VH));
    FRBoss.ground(ctx, targets, camX, VH);
    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();
    // a parry's burst is over everything that stands on the road
    if (!FRPerf.f.fx) for (const tg of targets) if (tg.boss && !tg.dead) FRBoss.burst(ctx, tg, camX, VH, scaleAt(tg.y, HERO_SCALE * tg.sc));

    if (!FRPerf.f.fx) {
    // Dust puffs
    for (const d of dust) {
      const u = d.t / d.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x - camX, d.yNorm * VH + d.vy * u * 0.35, d.r * (1 + u * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Slash arcs
    for (const sl of slashes) {
      const u = sl.t / sl.dur;
      const sx = sl.x - camX;
      const sy = sl.y * VH - 48;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = sl.skill ? '#8ad4ff' : '#fff0bd';
      ctx.lineWidth = (sl.skill ? 16 : 10) * (1 - u * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const r = sl.radius * (0.65 + u * 0.35);
      if (sl.dir > 0) ctx.arc(sx, sy, r * 0.55, -0.95, 0.75);
      else ctx.arc(sx, sy, r * 0.55, Math.PI - 0.75, Math.PI + 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // Muzzle flashes, slashes, spear thrusts
    fx.draw(ctx, camX, VH);
    allyFx.draw(ctx, camX, VH);

    // Smite
    for (const b of bolts) {
      const f = SMITE_FX[b.kind];
      if (!imgOk(f.img)) continue;
      const i = Math.min(f.n - 1, Math.floor(b.t * 24)), u = FRMove.full(H * f.size), x = b.x - camX, y = b.y * VH;
      ctx.drawImage(Sheets.pic(f.img), (i % f.cols) * f.fw, Math.floor(i / f.cols) * f.fh, f.fw, f.fh, x - f.ax * u, y - f.ay * u, f.fw * u, f.fh * u);
      if (b.kind === 'judge') SmiteFX.shafts(ctx, b.t - SmiteFX.HIT.judge, x, y, u);
      // rays and flash only when the strike is in this view (your screen, or the companion's window)
      if (x > -100 && x < VW + 100) SmiteFX.draw(ctx, b.kind === 'judge', b.t - SmiteFX.HIT[b.kind], x, y, VW, VH);
    }

    ctx.restore();

    // Floating damage numbers (screen px: the text keeps its size)
    for (const f of floats) {
      const u = f.t / f.dur;
      const sx = (f.x - camX) * ZM;
      const sy = f.yNorm * H - u * 54;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u * u);
      const crit = f.big === 'crit', pop = crit ? 1 + .7 * Math.max(0, 1 - f.t / .14) : 1;      // a critical: larger, gold edge, pops in
      ctx.font = `${crit ? '900 ' + Math.round(31 * pop) + 'px' : f.big ? '900 22px' : '800 17px'} system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(18,13,9,0.85)';
      if (crit) { ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#ffc83d'; ctx.strokeText(f.text, sx, sy); ctx.lineWidth = 4; ctx.strokeStyle = '#1a0f08'; }
      ctx.strokeText(f.text, sx, sy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
      ctx.restore();
    }

    }

    if (!FRPerf.f.bg) tileLayer(BG.bottom, H * 0.92, H * 0.09, 1.08);
  }

  return { draw, loadBg };
  }
  window.FRDraw = { create };
})();
