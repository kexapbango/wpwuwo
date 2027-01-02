// Free Roam companion (FREEROAM 3): his own combat state and behaviour. fr_draw.js draws him. Loaded before js/freeroam/freeroam.js.
(function () {
  const IDS = HEROES.filter(h => h.companion).map(h => h.id);          // heroes offered as companion
  const NEAR = { behind: 90, leash: 380, swing: 120, short: 25, lane: .06, hit: .2, hold: 170, close: 110, back: .35, backWait: 1.2,
    side: .09, guard: 160, crowd: 3, crowdT: 4, low: .3, ok: .5, kite: 3, kiteEnd: 2 };
  // env = { view, targets, leader, speedX, speedY, top, bot, len }
  function create(env) {
    const a = { on: false, id: IDS[1], mode: 'follow', post: null, back: 0, safe: 0, dashT: 0, gap: 0, dashes: 0, since: 9, crowdT: 0, low: false, help: false, kite: false, way: 0, going: false, x: 0, y: .72, z: 0, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null };
    // co-op: a.remote = { def, p } = the friend plays him, with his own hero and build; a.pad = his stick
    const def = () => a.remote ? a.remote.def : HEROES.find(h => h.id === a.id);
    const range = () => env.range(def());          // 0 = melee
    const play = (anim, loop) => { if (a.anim !== anim) { a.anim = anim; a.animT = 0; a.loop = loop; a.rate = 1; } };
    const f = a.fight = FRFight.create(env.view(a, play));

    a.setup = () => {
      const l = env.leader();
      Object.assign(a, { x: l.x - NEAR.behind, y: l.y, facing: 1, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, foe: null, back: 0, safe: 0, dashT: 0, gap: 0, dashes: 0, since: 9, crowdT: 0, low: false, help: false, kite: false, going: false });
      a.command(a.mode);
      a.pad = { x: 0, y: 0 }; a.held = false; a.buf = false; a.doing = ''; a.sv = null; a.legs = null; a.goal = null;
      if (!a.on) return;
      f.reset(def(), []);
      if (a.remote) { f.p = Object.assign({}, a.remote.p); f.hp = f.p.maxhp; }
    };
    a.def = def;
    a.entry = () => ({ id: 'ally', x: a.x, y: a.y, threat: f.p.threat, down: !!f.down });

    a.command = m => { a.mode = m; a.post = { x: a.x, y: a.y }; a.foe = null; a.kite = false; };

    // Follow and Hold take only enemies already after one of you; Attack also goes for idle ones
    const foes = () => env.targets.filter(t => !t.dead && !t.calm);      // holds back from the unaware
    const after = () => foes().filter(t => t.tgt === 'ally');
    function choose(tank) {
      const l = env.leader(), aimed = env.aimed(), v = env.screen(), roam = v.r - v.l, hunt = a.mode === 'attack';
      const cost = t => Math.abs(t.x - a.x) - (t.tgt === 'you' ? (a.help ? 2000 : 150) : 0) - (t === a.foe ? 60 : 0) + (hunt && !t.tgt ? 400 : 0);
      if (hunt && !a.help && aimed && !aimed.dead && Math.abs(aimed.x - l.x) <= roam) return aimed;
      const near = a.mode === 'hold' ? t => Math.abs(t.x - a.post.x) <= (range() * .75 || NEAR.hold)
        : hunt ? t => Math.abs(t.x - l.x) <= roam                                  // about one screen from you
        : a.low && tank ? t => Math.abs(t.x - l.x) <= NEAR.guard      // hurt: only what is near you
        : t => Math.abs(t.x - l.x) <= NEAR.leash;
      return foes().filter(t => (t.tgt || hunt) && near(t)).sort((m, n) => cost(m) - cost(n))[0] || null;
    }
    // the same dash limit as yours; safe while it lasts
    function dash(dx, dy) {
      if (a.gap > 0 || a.dashT > 0) return false;
      f.cut(); env.cut(a); a.buf = false;
      const len = Math.hypot(dx, dy) || 1, D = env.dash;
      a.dx = dx / len; a.dy = dy / len; a.dashT = D.dur(); a.safe = a.dashT + D.grace(); a.act = 0;
      if (++a.dashes >= D.tune('dashN', 3)) { a.gap = D.tune('dashLock', 3); a.dashes = 0; } else a.gap = D.tune('dashCd', D.cd);
      a.since = 0; if (Math.abs(dx) > .1) a.facing = a.dx > 0 ? 1 : -1;
      a.anim = ''; play(Rig.has(def().spr, 'slide') ? 'slide' : 'run', false);
      return true;
    }
    // away from an enemy; toward the other side when the world ends there
    const away = t => { const d = a.x >= t.x ? 1 : -1; return (d > 0 ? a.x > env.len - 200 : a.x < 200) ? -d : d; };
    const move = (gx, gy, dt, mul = 1) => {
      // one straight step toward the goal; depth counts as longer, so it is slower
      const deep = env.height() / FRMove.depth(), wx = gx - a.x, wy = (gy - a.y) * deep, far = Math.hypot(wx, wy);
      const u = far ? Math.min(1, env.speedX * f.p.spd / 100 * f.haste() * mul * dt / far) : 0, dx = wx * u, dy = wy * u / deep;
      a.x = Math.max(60, Math.min(env.len - 60, a.x + dx)); a.y = Math.max(env.top, Math.min(env.bot, a.y + dy));
      return Math.abs(dx) > .3 || Math.abs(dy) > .0005;
    };
    // walking under his own attack; the legs play backwards when he backs away
    const stepLegs = (dt, legT, dx) => ({ an: 'walk', t: legT + dt * Math.max(.6, f.p.spd / 100 * f.haste()) * (dx * a.facing < 0 ? -1 : 1) });
    const attack = () => { const an = typeof attackAnim === 'function' ? attackAnim(def()) : 'attack'; a.cd = a.act = f.attackTime(); a.anim = ''; play(an, false);
      // the lance and a slash flipbook: the animation speeds up to fit the attack time, as the player's does
      const slow = FRAttacks.of(def()).anim;
      if ((def().lance || def().slashFx || slow) && Rig.has(def().spr, an)) a.rate = slow ? Rig.dur(def().spr, an) / Math.min(slow, f.attackTime()) : Math.max(1, Rig.dur(def().spr, an) / f.attackTime());
      f.attack(); };

    // a kit with `ally` (FRSkills), when it is ready: aimed at the enemy the command chose; its area can hit everyone
    const useSkill = t => {
      const sk = f.kit() && f.kit().skill;
      if (!sk || !sk.ally || !f.skillReady() || a.act > 0) return false;
      a.facing = t.x >= a.x ? 1 : -1;
      const aimed = env.targets.filter(e => e === t || e.tgt);
      if (!f.cast({ foes: aimed, targets: aimed, area: env.targets, x: a.x, y: a.y, facing: a.facing, by: 'ally' })) return false;
      a.cd = a.act = sk.ally.busy; a.anim = ''; play(Rig.has(def().spr, 'cast') ? 'cast' : 'attack', false);
      return true;
    };
    // ---- the friend's controls, in place of everything below `if (a.remote)` ----
    const locked = () => env.facesEnemy(def(), a);
    const strike = () => { if (Math.abs(a.pad.x) > .1 && !locked()) a.facing = a.pad.x > 0 ? 1 : -1; a.doing = 'attack'; attack(); };      // each swing, as the player's
    function skill() {
      const sk = f.kit() && f.kit().skill;
      if (!sk || !f.skillReady() || (!sk.instant && (a.dashT > 0 || a.act > 0))) return;
      const v = env.screen(), foesNear = env.targets.filter(t => !t.calm && Math.abs(t.x - a.x) <= (v.r - v.l) / 2);
      if (!f.cast({ foes: foesNear, targets: env.targets, area: env.targets, x: a.x, y: a.y, facing: a.facing, by: 'ally' })) return;
      if (sk.dropBuffered) a.buf = false;
      if (sk.instant) return;
      const an = Rig.has(def().spr, 'cast') ? 'cast' : 'attack';
      a.doing = 'skill'; a.act = Math.max(.32, Rig.dur(def().spr, an)); a.buf = false; a.anim = ''; play(an, false);
    }
    a.press = kind => {
      if (f.down) return;
      if (kind === 'skill') skill();
      else if (kind === 'dash') { const moving = Math.hypot(a.pad.x, a.pad.y) > .15; if (dash(moving ? a.pad.x : a.facing, moving ? a.pad.y : 0)) a.buf = false; }
      else if (a.dashT > 0) return;
      else if (a.act > 0) { if (a.doing === 'attack' && a.act < f.attackTime() * .55) a.buf = true; }
      else strike();
    };
    // after his dash he slides on and slows as you do; an attack or a skill stops it
    function slide(dt, x, y) {
      if (a.act > 0) { a.sv = null; return; }
      const k = f.p.spd / 100 * f.haste(), want = [x * env.speedX * k, y * env.speedX * FRMove.depth() * k], step = env.dash.friction * dt;
      a.sv = a.sv.map((v, i) => v + Math.max(-step, Math.min(step, want[i] - v)));
      const ex = a.sv[0] - want[0], ey = a.sv[1] - want[1];      // what is on top of his walking
      a.x = Math.max(60, Math.min(env.len - 60, a.x + ex * dt)); a.y = Math.max(env.top, Math.min(env.bot, a.y + ey * dt / env.height()));
      if (Math.abs(ex) + Math.abs(ey) < 1) a.sv = null;
    }
    function drive(dt, legT) {
      const { x, y } = a.pad, moving = Math.hypot(x, y) > .1;
      const g = FRMove.gait(x, y);
      if (a.sv) slide(dt, g.x, g.y);
      // turn = false while swinging, or holding ATK with an enemy ahead: the facing stays
      const walk = (x, y, turn) => {
        const d = FRMove.step({ x, y }, env.speedX, f.p.spd / 100 * f.haste() * dt, env.height());
        a.x = FRMove.clampX(a.x + d.x, env.len); a.y = FRMove.clampY(a.y + d.y, env.top, env.bot);
        if (turn && Math.abs(x) > .08) a.facing = x > 0 ? 1 : -1;
      };
      const slow = FRMove.stroll(x, y);
      if (a.act > 0) {
        a.act -= dt;
        if (moving && a.doing === 'attack') { walk(slow.x, slow.y, false); a.legs = stepLegs(dt, legT, slow.x); }
        if (a.act <= 0 && a.buf) { a.buf = false; strike(); }
        return;
      }
      if (!moving) return play('idle', true);
      if (a.held) {
        walk(slow.x, slow.y, !locked()); play('walk', true);
        if (slow.x * a.facing < 0) a.animT -= 2 * dt * (a.rate || 1);      // update() ran the clock forward: run it back
      } else { walk(g.x, g.y, true); play(g.walk ? 'walk' : 'run', true); }
    }
    a.update = dt => {
      f.update(dt, [], null);                  // his timers only: protection, ability, getting up
      a.animT += dt * (a.rate || 1); a.hurtT = Math.max(0, a.hurtT - dt); a.cd -= dt; a.back -= dt; a.gap -= dt; a.safe = Math.max(0, a.safe - dt);
      if ((a.since += dt) >= env.dash.tune('dashReset', 1.5)) a.dashes = 0;
      const legT = a.legs ? a.legs.t : 0;
      a.legs = null;
      if (f.down) { a.dashT = 0; a.sv = null; return; }
      if (a.dashT > 0) {
        // the friend dashes as far as you do; the AI's dash is shorter and slows down
        const full = a.remote && !a.remote.away, u = a.dashT / env.dash.dur(), v = env.dash.speed * (full ? 1 : u * .65); a.dashT -= dt;
        a.sv = full ? [a.dx * env.dash.speed, a.dy * env.dash.speed * .52] : null;
        a.x = Math.max(60, Math.min(env.len - 60, a.x + a.dx * v * dt)); a.y = Math.max(env.top, Math.min(env.bot, a.y + a.dy * v * .52 * dt / env.height()));
        return;
      }
      if (a.remote && !a.remote.away) return drive(dt, legT);      // away: the AI plays the friend's hero until he is back
      const l = env.leader(), hold = a.mode === 'hold', R = range(), tank = def().role === 'tank';
      const share = f.hp / f.p.maxhp, mine = env.leaderHp(), was = a.low;
      a.low = a.low ? share <= NEAR.ok : share < NEAR.low;
      a.help = a.help ? mine <= NEAR.ok : mine < NEAR.low;

      // a heavy's area swing: anyone but a tank gets out. The Boar King's is long: he dashes just before it lands, so he does not walk back under it
      const area = !tank && foes().find(t => {
        if (t.st !== 'windup') return false;
        const m = t.boss ? t.move === 'heavy' && FRBoss.left(t) <= .3 && FRBoss.RULE.big : t.kind && t.kind.area && FREnemy.AI, d = (a.x - t.x) * t.facing;
        return m && d > (t.boss ? -40 : -30) && d <= m.reach + 10 && Math.abs(a.y - t.y) <= m.lane;
      });
      if (area && dash(away(area), 0)) return;

      const chasers = after();
      if (tank) {
        const on = chasers.filter(t => Math.abs(t.x - a.x) <= NEAR.swing && Math.abs(t.y - a.y) <= .1);
        a.crowdT = on.length >= NEAR.crowd ? a.crowdT + dt : 0;
        const hurt = a.low && !was && a.mode === 'follow';
        if ((a.crowdT >= NEAR.crowdT || (hurt && on.length)) && on[0]) {
          const mid = { x: on.reduce((s, t) => s + t.x, 0) / on.length };
          if (dash(hurt ? l.x - a.x : away(mid), 0)) { a.crowdT = 0; return; }
        }
      }
      if (R) {
        const was = a.kite;
        a.kite = a.mode !== 'hold' && (a.kite ? chasers.length > NEAR.kiteEnd : chasers.length >= NEAR.kite);
        if (a.kite && !was) a.home = a.x;
        const close = chasers.find(t => Math.abs(t.x - a.x) < NEAR.close && Math.abs(t.y - a.y) < .1);
        if (close) {
          if (dash(away(close), 0)) return;
          if (a.back < -NEAR.backWait) { a.back = NEAR.back; a.away = away(close); a.act = 0; }      // no dash left: steps back
        }
      }
      if (a.act > 0) {
        a.act -= dt;
        // an attack started on the move: he walks on to where he was heading
        if (a.goal) { const dx = a.goal[0] - a.x; if (move(a.goal[0], a.goal[1], dt, FRMove.WALK)) a.legs = stepLegs(dt, legT, dx); }
        return;
      }
      const heading = a.goal;
      a.goal = null;

      let gx = a.x, gy = a.y, t = null;
      if (a.back > 0) gx = a.x + a.away * 100;
      else if (a.kite) {
        // keeps moving around the screen, shooting whoever is in his lane
        const shot = chasers.find(e => Math.abs(e.x - a.x) <= R * .75 && Math.abs(e.y - a.y) <= .05);
        if (shot && useSkill(shot)) return;
        if (shot && a.cd <= 0) { a.goal = heading; a.facing = shot.x >= a.x ? 1 : -1; attack(); return; }
        // Follow circles your screen; Attack circles where the chase began, so he can stay away from you
        const s = env.screen(), half = (s.r - s.l) / 2, c = Math.max(half, Math.min(env.len - half, a.home));
        const v = a.mode === 'follow' ? s : { l: c - half, r: c + half }, way = [[v.l + 90, env.top + .03], [v.r - 90, env.top + .03], [v.r - 90, env.bot - .03], [v.l + 90, env.bot - .03]];
        [gx, gy] = way[a.way % 4];
        if (Math.abs(gx - a.x) < 20 && Math.abs(gy - a.y) < .03) a.way++;
      } else {
        // too far from his leader, or from the spot he guards: he walks back before he fights again
        const strayed = hold ? Math.abs(a.x - a.post.x) > 100 : a.mode === 'follow' && Math.abs(a.x - l.x) > NEAR.leash;
        a.foe = strayed ? null : choose(tank);
        t = a.foe;
        if (t) {
          a.facing = t.x >= a.x ? 1 : -1;
          const swing = FRAttacks.of(def()).reach - NEAR.short;      // melee: a little inside his weapon's reach
          const dist = Math.abs(t.x - a.x), reach = R ? R * .75 : swing, stand = R ? R * .6 : swing * .8;
          if (dist <= reach && useSkill(t)) return;
          if (dist <= reach && Math.abs(t.y - a.y) <= (R ? .04 : NEAR.lane)) {      // holds his place
            if (a.cd <= 0) attack(); else play('idle', true);
            return;
          }
          if (dist > stand) gx = t.x - a.facing * stand;
          if (hold) gx = Math.max(a.post.x - 80, Math.min(a.post.x + 80, gx));
          gy = t.y;
        } else {
          // his place: a tank beside you, a ranged hero behind
          gx = hold ? a.post.x : l.x - l.facing * (tank ? 10 : NEAR.behind);
          gy = hold ? a.post.y : tank ? l.y + (l.y > .71 ? -NEAR.side : NEAR.side) : l.y;
        }
      }
      // starts once he is clearly off his spot, then keeps going until he is on it, so he walks in step with you
      const off = Math.abs(gx - a.x) + Math.abs(gy - a.y) * 400;
      a.going = !!t || a.kite || a.back > 0 || (a.going ? off > 1 || env.leaderMoving() : off > 30);
      // strolls beside a walking leader; runs to catch up or to fight
      a.stroll = !t && !a.kite && a.back <= 0 && env.leaderWalking() && Math.abs(gx - a.x) < (a.stroll ? 180 : 120);
      const moved = a.going && move(gx, gy, dt, a.stroll ? FRMove.WALK : 1);
      if (moved) a.goal = [gx, gy];
      if (moved) { if (!t && a.back <= 0 && Math.abs(gx - a.x) > 8) a.facing = gx > a.x ? 1 : -1; play(a.stroll ? 'walk' : 'run', true); }
      else { if (!t && !hold) a.facing = l.facing; if (!env.leaderMoving() || hold || t) play('idle', true); }
    };
    // the swing: every enemy in front and in reach
    return a;
  }
  window.FRAlly = { create, IDS, NEAR };
})();
