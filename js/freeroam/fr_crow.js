// Free Roam, Corvin's servants (GAME_DESIGN 2, rank 5): a slain enemy may rise as a crow that fights, then blasts. Its flipbooks: form, fly, attack.
// freeroam.js calls create(), then slain / update / heroes / hit / items / clear. Loaded before js/freeroam/freeroam.js.
(function () {
  // share = of Corvin's HP, ATK, DEF, MDEF. [DRAFT]: swing = s between attacks, speed = px/s, reach = how far from Corvin it looks for enemies, threat = enemy targeting
  const RULE = { chance: .5, share: .15, time: 8, max: 3, swing: 1.5, speed: 240, depth: .3, stand: 60, reach: 420, threat: .5, size: .55 };
  const CELL = 256, FOOT = 202;      // FOOT = the ground in a frame
  const SHEET = { form: { n: 12, cols: 4, fps: 16 }, fly: { n: 12, cols: 4, fps: 20 }, attack: { n: 10, cols: 5, fps: 24, hit: 5 } };
  const dur = k => SHEET[k].n / SHEET[k].fps;

  // env = { targets, owner() = { fight, x, y } of the hero whose ability raises servants, or null, float(c, text, color), blast(spot, p) }
  function create(env) {
    const img = {}, list = [];
    for (const k in SHEET) img[k] = Object.assign(new Image(), { src: `assets/fx/crow_${k}.png?v=${VER}` });

    const play = (c, anim) => { c.anim = anim; c.t = 0; c.struck = false; };
    function slain(tg) {
      const o = env.owner();
      if (!o || list.length >= RULE.max || Math.random() >= RULE.chance) return;
      let n = 0; while (list.some(c => c.id === 'crow' + n)) n++;
      const p = o.fight.p, hp = Math.max(1, Math.round(p.maxhp * RULE.share));
      list.push({ id: 'crow' + n, x: tg.x, y: tg.y, facing: tg.facing || 1, p, hp, max: hp, left: RULE.time, cd: 0, flash: 0, anim: 'form', t: 0 });
    }
    // gone, by damage or time: every enemy in reach takes a full burst
    function end(c) {
      list.splice(list.indexOf(c), 1);
      const o = env.owner();
      env.blast({ x: c.x, y: c.y }, o ? o.fight.p : c.p);
    }
    // the enemies' side: what they can notice and strike
    const heroes = () => list.filter(c => c.anim !== 'form').map(c => ({ id: c.id, x: c.x, y: c.y, threat: RULE.threat, down: false }));
    function hit(id, tg) {
      const c = list.find(c => c.id === id);
      if (!c) return;
      const dmg = Math.max(1, Math.round(reduceT(tg.atk * (.9 + Math.random() * .2), c.p.def * RULE.share, c.p.mdef * RULE.share, tg.dtype, 0)));
      c.hp -= dmg; c.flash = .18;
      env.float(c, '-' + dmg, '#ff9fd0');
      if (c.hp <= 0) end(c);
    }
    function strike(c, tg) {
      const p = c.p; if (Math.random() < tg.dodge - (p.acc || 0)) return;
      const atk = (p.atype === 'mag' ? p.mp : p.atk) * RULE.share;
      const dmg = Math.max(1, Math.round(reduceT(atk * (.9 + Math.random() * .2), tg.def, tg.mdef, p.atype, penOf(p, p.atype)) * (p.dealMul || 1) * (tg.burn ? 1 + (p.prey || 0) : 1)));
      env.hurt(c, tg, dmg);
    }
    const move = (c, gx, gy, dt) => {
      const mx = RULE.speed * dt, my = RULE.depth * dt, dx = gx - c.x, dy = gy - c.y;
      c.x += Math.max(-mx, Math.min(mx, dx)); c.y += Math.max(-my, Math.min(my, dy));
    };
    function update(dt) {
      for (const c of list.slice()) {
        c.t += dt; c.flash = Math.max(0, c.flash - dt);
        if (c.anim === 'form') { if (c.t >= dur('form')) play(c, 'fly'); continue; }
        if ((c.left -= dt) <= 0) { end(c); continue; }
        c.cd -= dt;
        const o = env.owner() || c;
        const tg = env.targets.filter(t => !t.dead && Math.abs(t.x - o.x) <= RULE.reach).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
        if (c.anim === 'attack') {
          if (!c.struck && c.t >= SHEET.attack.hit / SHEET.attack.fps) {
            c.struck = true;
            if (c.foe && !c.foe.dead && Math.abs(c.foe.x - c.x) <= RULE.stand * 2 && Math.abs(c.foe.y - c.y) <= .09) strike(c, c.foe);
          }
          if (c.t >= dur('attack')) play(c, 'fly');
          continue;
        }
        if (!tg) { const side = +c.id.slice(4) - 1; move(c, o.x + side * 70, o.y - .03 * Math.abs(side), dt); if (o.facing) c.facing = o.facing; continue; }
        c.facing = tg.x >= c.x ? 1 : -1;
        const gx = tg.x - c.facing * RULE.stand;
        move(c, gx, tg.y, dt);
        if (c.cd <= 0 && Math.abs(c.x - gx) < 20 && Math.abs(c.y - tg.y) < .04) { c.cd = RULE.swing; c.foe = tg; play(c, 'attack'); }
      }
    }
    function draw(ctx, c, camX, VH, s) {
      const S = SHEET[c.anim], im = img[c.anim];
      let f = Math.floor(c.t * S.fps);
      f = c.anim === 'fly' ? f % S.n : Math.min(S.n - 1, f);
      if (!im.complete || !im.naturalWidth) return;
      ctx.save();
      ctx.translate(c.x - camX, c.y * VH);
      ctx.scale(c.facing < 0 ? -1 : 1, 1);
      if (c.flash > 0) ctx.globalAlpha = .45;
      ctx.drawImage(Sheets.pic(im), (f % S.cols) * CELL, Math.floor(f / S.cols) * CELL, CELL, CELL, -s / 2, -s * FOOT / CELL, s, s);
      ctx.restore();
    }
    // for the y-sorted draw list; scale(y) = the size of a body at that depth
    const items = (ctx, camX, VH, H, scale) => list.map(c => ({ y: c.y + 2e-3, fn: () => draw(ctx, c, camX, VH, H * RULE.size * scale(c.y)) }));
    const clear = () => { list.length = 0; };

    return { sheets: Object.values(img), slain, update, heroes, hit, items, clear, list, net: FRSync.plain(list, ['x', 'y', 'facing', 'anim', 't', 'flash']) };
  }

  window.FRCrow = { create, RULE };
})();
