// Free Roam companion (GAME_DESIGN 15): his own combat state and behaviour. freeroam.js draws him. Loaded before js/freeroam.js.
(function () {
  const IDS = ['ranger1', 'ranger3'];          // heroes offered as companion
  const NEAR = { behind: 90, leash: 380, swing: 120, lane: .06, hit: .2, hold: 170, close: 110, back: .35, backWait: 1.2 };
  // env = { view, targets, leader, speedX, speedY, top, bot, len }
  function create(env) {
    const a = { on: false, id: IDS[1], mode: 'follow', post: null, back: 0, x: 0, y: .72, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null };
    const def = () => HEROES.find(h => h.id === a.id);
    const range = () => env.range(def());          // 0 = melee
    const play = (anim, loop) => { if (a.anim !== anim) { a.anim = anim; a.animT = 0; a.loop = loop; } };
    const f = a.fight = FRFight.create(env.view(a, play));

    a.setup = () => {
      const l = env.leader();
      Object.assign(a, { x: l.x - NEAR.behind, y: l.y, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null, back: 0 });
      a.command(a.mode);
      if (a.on) f.reset(def(), []);
    };
    a.def = def;
    a.entry = () => ({ id: 'ally', x: a.x, y: a.y, threat: f.p.threat, down: !!f.down });

    a.command = m => { a.mode = m; a.post = { x: a.x, y: a.y }; a.foe = null; };

    // only enemies already after one of you: he never wakes one up
    function choose() {
      const l = env.leader(), cost = t => Math.abs(t.x - a.x) - (t.tgt === 'you' ? 150 : 0) - (t === a.foe ? 60 : 0);
      const aimed = env.aimed();
      if (a.mode === 'attack' && aimed && !aimed.dead) return aimed;
      const near = a.mode === 'hold' ? t => Math.abs(t.x - a.post.x) <= (range() * .75 || NEAR.hold) : t => Math.abs(t.x - l.x) <= NEAR.leash;
      return env.targets.filter(t => !t.dead && t.tgt && near(t)).sort((m, n) => cost(m) - cost(n))[0] || null;
    }

    a.update = dt => {
      f.update(dt, [], null);                  // his timers only: protection, ability, getting up
      a.animT += dt; a.hurtT = Math.max(0, a.hurtT - dt); a.cd -= dt;
      if (f.down) return;
      if (a.act > 0) { a.act -= dt; return; }
      const l = env.leader(), hold = a.mode === 'hold', R = range(), k = f.p.spd / 100;
      a.foe = a.mode === 'follow' && Math.abs(a.x - l.x) > NEAR.leash ? null : choose();
      const t = a.foe, attack = () => { const an = typeof attackAnim === 'function' ? attackAnim(def()) : 'attack'; a.cd = a.act = f.attackTime(); a.anim = ''; play(an, false); f.attack(); };
      let gx = a.x, gy = a.y;
      // a ranged hero steps back a little when an enemy after him gets close, then shoots again
      a.back -= dt;
      const on = R && env.targets.find(e => !e.dead && e.tgt === 'ally' && Math.abs(e.x - a.x) < NEAR.close && Math.abs(e.y - a.y) < .1);
      if (on && a.back < -NEAR.backWait) { a.back = NEAR.back; a.away = on.x > a.x ? -1 : 1; }
      if (a.back > 0) gx = a.x + a.away * 100;
      else if (t) {
        a.facing = t.x >= a.x ? 1 : -1;
        const dist = Math.abs(t.x - a.x), reach = R ? R * .75 : NEAR.swing, stand = R ? R * .6 : NEAR.swing * .8;
        if (dist <= reach && Math.abs(t.y - a.y) <= (R ? .04 : NEAR.lane)) {      // holds his place
          if (a.cd <= 0) attack(); else play('idle', true);
          return;
        }
        if (dist > stand) gx = t.x - a.facing * stand;
        if (hold && !R) gx = Math.max(a.post.x - 80, Math.min(a.post.x + 80, gx));
        gy = t.y;
      } else {
        const x = hold ? a.post.x : l.x - l.facing * NEAR.behind, y = hold ? a.post.y : l.y;
        if (Math.abs(x - a.x) > (hold ? 8 : 40) || Math.abs(y - a.y) > (hold ? .01 : .05)) { gx = x; gy = y; }
      }
      const mx = env.speedX * k * dt, my = env.speedY * k * dt / env.height();
      const dx = Math.max(-mx, Math.min(mx, gx - a.x)), dy = Math.max(-my, Math.min(my, gy - a.y));
      a.x = Math.max(60, Math.min(env.len - 60, a.x + dx)); a.y = Math.max(env.top, Math.min(env.bot, a.y + dy));
      if (Math.abs(dx) > .3 || Math.abs(dy) > .0005) { if (!t && Math.abs(dx) > .3) a.facing = dx > 0 ? 1 : -1; play('run', true); }
      else play('idle', true);
    };
    // the swing: every enemy in front and in reach
    a.swing = (reach, dir, shot) => { for (const t of env.targets) { const d = (t.x - a.x) * dir; if (!t.dead && d > -30 && d <= reach && Math.abs(t.y - a.y) <= .09) f.land(shot, t, dir); } };
    return a;
  }
  window.FRAlly = { create, IDS, NEAR };
})();
