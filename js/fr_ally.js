// Free Roam companion (GAME_DESIGN 15): his own combat state and behaviour. freeroam.js draws him. Loaded before js/freeroam.js.
(function () {
  const ID = 'ranger3';                        // the Warden
  const NEAR = { behind: 90, leash: 380, swing: 120, lane: .06, hit: .2 };
  // env = { view, targets, leader, speedX, speedY, top, bot, len }
  function create(env) {
    const a = { on: false, x: 0, y: .72, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null };
    const def = () => HEROES.find(h => h.id === ID);
    const play = (anim, loop) => { if (a.anim !== anim) { a.anim = anim; a.animT = 0; a.loop = loop; } };
    const f = a.fight = FRFight.create(env.view(a, play));

    a.setup = () => {
      const l = env.leader();
      Object.assign(a, { x: l.x - NEAR.behind, y: l.y, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null });
      if (a.on) f.reset(def(), []);
    };
    a.def = def;
    a.entry = () => ({ id: 'ally', x: a.x, y: a.y, threat: f.p.threat, down: !!f.down });

    // only enemies already after one of you: he never wakes one up
    function choose() {
      const l = env.leader(), cost = t => Math.abs(t.x - a.x) - (t.tgt === 'you' ? 150 : 0) - (t === a.foe ? 60 : 0);
      return env.targets.filter(t => !t.dead && t.tgt && Math.abs(t.x - l.x) <= NEAR.leash).sort((m, n) => cost(m) - cost(n))[0] || null;
    }

    a.update = dt => {
      f.update(dt, [], null);                  // his timers only: protection, ability, getting up
      a.animT += dt; a.hurtT = Math.max(0, a.hurtT - dt); a.cd -= dt;
      if (f.down) return;
      if (a.act > 0) { a.act -= dt; return; }
      const l = env.leader(), far = Math.abs(a.x - l.x) > NEAR.leash;
      a.foe = far ? null : choose();
      const t = a.foe, k = f.p.spd / 100;
      let gx = a.x, gy = a.y;
      if (t) {
        a.facing = t.x >= a.x ? 1 : -1;
        const dist = Math.abs(t.x - a.x);
        if (dist <= NEAR.swing && Math.abs(t.y - a.y) <= NEAR.lane) {      // holds his place
          if (a.cd <= 0) { const an = typeof attackAnim === 'function' ? attackAnim(def()) : 'attack'; a.cd = a.act = f.attackTime(); a.anim = ''; play(an, false); f.attack(); }
          else play('idle', true);
          return;
        }
        if (dist > NEAR.swing * .8) gx = t.x - a.facing * NEAR.swing * .8;
        gy = t.y;
      } else {
        const x = l.x - l.facing * NEAR.behind;
        if (Math.abs(x - a.x) > 40 || Math.abs(l.y - a.y) > .05) { gx = x; gy = l.y; }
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
  window.FRAlly = { create, ID, NEAR };
})();
