// Free Roam, Corvin's servants (GAME_DESIGN 2, rank 5): a slain enemy may rise as a crow that fights, then blasts. Its flipbooks: form, fly, attack.
// freeroam.js calls create(), then slain / update / heroes / hit / items / clear. Loaded before js/freeroam/freeroam.js.
(function () {
  // share = of Corvin's HP, ATK, DEF, MDEF. [DRAFT]: swing = s between attacks, speed = px/s, depth = screen heights/s, edge = px kept inside
  // the screen, threat = enemy targeting
  const RULE = { chance: .5, share: .1, time: 8, max: 3, swing: 1.5, speed: 450, depth: .55, stand: 60, edge: 40, threat: .5, size: .55 };
  const CELL = 256, FOOT = 202;      // FOOT = the ground in a frame
  const SHEET = { form: { n: 12, cols: 4, fps: 16 }, fly: { n: 12, cols: 4, fps: 20 }, attack: { n: 10, cols: 5, fps: 24, hit: 5 } };
  const dur = k => SHEET[k].n / SHEET[k].fps;

  // env = { targets, owner() = { fight, x, y, view: { l, r } } of the hero whose ability raises servants, or null, float(c, text, color),
  // hurt(c, tg, dmg), blast(spot, p) }
  // They wait by him until a basic attack is pressed with an enemy on screen; then they fight while any is there.
  function create(env) {
    const img = {}, list = [];
    let engaged = false, lead = null, marked = null;      // lead = the crow that stays on the enemy your basic attack is on
    for (const k in SHEET) img[k] = Object.assign(new Image(), { src: `assets/fx/crow_${k}.png?v=${VER}` });

    const play = (c, anim) => { c.anim = anim; c.t = 0; c.struck = false; };
    function slain(tg) {
      const o = env.owner();
      if (!o || Math.random() >= RULE.chance) return;
      const oldest = list.length >= RULE.max ? list.shift() : null;      // makes room: the list is in the order they rose
      let n = 0; while (list.some(c => c.id === 'crow' + n)) n++;
      const p = o.fight.p, hp = Math.max(1, Math.round(p.maxhp * RULE.share));
      list.push({ id: 'crow' + n, x: tg.x, y: tg.y, facing: tg.facing || 1, p, hp, max: hp, left: RULE.time, cd: 0, flash: 0, anim: 'form', t: 0, foe: null, out: false });
      if (oldest) blast(oldest);
    }
    function blast(c) {
      const o = env.owner();
      env.blast({ x: c.x, y: c.y }, o ? o.fight.p : c.p);
    }
    // gone, by damage or time: it bursts
    function end(c) {
      const i = list.indexOf(c);
      if (i < 0) return;
      list.splice(i, 1);
      blast(c);
    }
    // the enemies' side: what they can notice and strike
    const heroes = () => list.filter(c => c.anim !== 'form').map(c => ({ id: c.id, x: c.x, y: c.y, threat: RULE.threat, down: false }));
    function hit(id, tg) {
      const c = list.find(c => c.id === id);
      if (c) harm(c, tg.atk, tg.dtype);
    }
    // its master's Void Pillar burns the crows standing in the column
    function scorch(inColumn) {
      for (const c of list.slice()) if (c.anim !== 'form' && inColumn(c)) harm(c, c.p.atk * c.p.pillar, c.p.atype);
    }
    function harm(c, atk, type) {
      if (!list.includes(c)) return;
      const dmg = Math.max(1, Math.round(reduceT(atk * (.9 + Math.random() * .2), c.p.def * RULE.share, c.p.mdef * RULE.share, type, 0)));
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
    // who each formed crow goes for
    function command(o) {
      const on = t => !!t && !t.dead && t.x >= o.view.l && t.x <= o.view.r;
      const foes = env.targets.filter(on), formed = list.filter(c => c.anim !== 'form');
      const near = (a, all) => all.slice().sort((m, n) => Math.hypot(m.x - a.x, (m.y - a.y) * 1000) - Math.hypot(n.x - a.x, (n.y - a.y) * 1000))[0] || null;
      if (o.fight.k.signal) {
        o.fight.k.signal = false;
        if (foes.length) { engaged = true; for (const c of list) c.out = false; }
      }
      if (!foes.length) engaged = false;
      const mine = engaged && on(o.fight.k.foe) ? o.fight.k.foe : null;
      if (mine && (mine !== marked || !formed.includes(lead))) { marked = mine; lead = near(mine, formed); }
      for (const c of formed) {
        if (!engaged) { c.foe = null; continue; }
        // its enemy got off your screen: it flies back and waits for your next attack
        if (c.foe && !c.foe.dead && !on(c.foe)) { c.foe = null; c.out = true; }
        if (mine && c === lead) { c.foe = mine; c.out = false; }
        else if (!c.out && !on(c.foe)) c.foe = mine || near(c, foes);
      }
    }
    function update(dt) {
      const o = env.owner();
      if (o) command(o);
      for (const c of list.slice()) {
        if (!list.includes(c)) continue;      // burst by another's blast this frame
        c.t += dt; c.flash = Math.max(0, c.flash - dt);
        if (c.anim === 'form') { if (c.t >= dur('form')) play(c, 'fly'); continue; }
        if ((c.left -= dt) <= 0) { end(c); continue; }
        c.cd -= dt;
        const kept = x => o ? Math.max(o.view.l + RULE.edge, Math.min(o.view.r - RULE.edge, x)) : x;      // never off your screen
        const tg = o && c.foe && !c.foe.dead ? c.foe : null;
        if (c.anim === 'attack') {
          c.x = kept(c.x);
          if (!c.struck && c.t >= SHEET.attack.hit / SHEET.attack.fps) {
            c.struck = true;
            if (c.hit && !c.hit.dead && Math.abs(c.hit.x - c.x) <= RULE.stand * 2 && Math.abs(c.hit.y - c.y) <= .09) strike(c, c.hit);
          }
          if (c.t >= dur('attack')) play(c, 'fly');
          continue;
        }
        if (!tg) {
          const home = o || c, side = +c.id.slice(4) - 1;
          move(c, home.x + side * 70, home.y - .03 * Math.abs(side), dt); c.x = kept(c.x);
          if (home.facing) c.facing = home.facing;
          continue;
        }
        c.facing = tg.x >= c.x ? 1 : -1;
        const gx = kept(tg.x - c.facing * RULE.stand);
        move(c, gx, tg.y, dt); c.x = kept(c.x);
        if (c.cd <= 0 && Math.abs(c.x - gx) < 20 && Math.abs(c.y - tg.y) < .04) { c.cd = RULE.swing; c.hit = tg; play(c, 'attack'); }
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
    const clear = () => { list.length = 0; engaged = false; lead = marked = null; };

    return { sheets: Object.values(img), slain, update, heroes, hit, scorch, items, clear, list, net: FRSync.plain(list, ['x', 'y', 'facing', 'anim', 't', 'flash']) };
  }

  window.FRCrow = { create, RULE };
})();
