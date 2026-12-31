// Free Roam co-op: what the friend's screen needs to show the host's fight. The host calls pack(); the friend calls apply() with each
// message and view() every frame, and draws with the same code as solo play. The friend's side simulates nothing; it only guesses positions:
// others carry on at their last speed for a moment, and his own walking is shown at once, ahead of the host's answer.
// A new thing that is drawn gets a `net` of its own (or FRSync.plain) and a line in `effects` (freeroam.js).
(function () {
  // a list of plain records as a drawn thing: `keys` are sent; a record with `t` has its clock run; move(o, dt) does the rest
  function plain(list, keys, move) {
    return {
      pack: () => list.map(o => keys.map(k => o[k])),
      apply(data) { list.length = 0; list.push(...data.map(v => Object.fromEntries(keys.map((k, i) => [k, v[i]])))); },
      step(dt) { const clock = keys.includes('t'); for (const o of list) { if (clock) o.t += dt; if (move) move(o, dt); } },
    };
  }

  // c = { p, ally, fr, targets, waves, effects: { name: { pack(env), apply(data, env), step(dt) } },
  //       screen() -> { shakeT, shakeAmp, combo }, setScreen(o), team() -> { hero, mate, sheets }, setTeam(o),
  //       walk: { x, top, bot, len }, echo() -> host: [last pad number, ms since it came, the friend's haste, screen height] }
  function create(c) {
    const { p, ally, fr, targets } = c;
    const BODY = ['x', 'y', 'z', 'facing', 'anim', 'animT', 'loop', 'hurtT', 'legs'];
    const FIGHT = ['hp', 'down', 'guard', 'stealth', 'enhT', 'healT'];
    const FOE = ['id', 'name', 'sc', 'ai', 'x', 'y', 'facing', 'curHp', 'hp', 'lv', 'tier', 'st', 'stT', 'moving', 'walkT', 'rush', 'dead', 'deadT', 'flash', 'hurtT', 'atkT', 'off', 'animT', 'stunT', 'vulnT', 'paraT', 'blindT', 'tauntT', 'slowT', 'slow', 'calm', 'sus', 'alertT', 'boss', 'move', 'parryT', 'flinchT', 'gait', 'leanT', 'lineY', 'blade', 'left', 'mad', 'spark'];
    const pick = (o, keys) => keys.map(k => o[k]);
    const put = (o, keys, v) => { keys.forEach((k, i) => { o[k] = v[i]; }); return o; };
    const refill = (list, items) => { list.length = 0; list.push(...items); };
    // what the drawn things need to pack themselves: who is who, and the hero in each seat
    const env = { who: w => w === p ? 0 : w === ally ? 1 : -1, body: i => i === 0 ? p : ally, hero: i => i ? ally.def() : c.team().hero };
    const round = (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
    const keyOf = t => t.kind && Object.keys(FREnemy.KINDS).find(k => FREnemy.KINDS[k] === t.kind);

    function pack(paused) {
      const team = c.team(), mate = ally.on ? ally.fight : null;
      const weapon = def => heroHeld(def).it;
      const out = {
        paused, waves: c.waves.pack(), screen: c.screen(), at: Math.round(performance.now()), echo: mate && c.echo(),
        team: { hero: team.hero.id, lv: team.lv, mate: ally.on ? ally.id : null, weapons: [weapon(team.hero), mate && weapon(ally.def())], friend: team.friend, sheets: team.sheets, name: team.name },
        p: [...pick(p, BODY), p.skillRing, ...pick(fr, FIGHT), fr.p.maxhp],
        a: mate && [...pick(ally, BODY), ...pick(mate, FIGHT), mate.p.maxhp, ally.gap, ally.dashes, mate.skillCd, ally.dashT > 0],
        foes: targets.map(t => [...pick(t, FOE), keyOf(t) || '', t.burn ? t.burn.n : 0]),
        fx: {},
      };
      for (const k in c.effects) out.fx[k] = c.effects[k].pack(env);
      return JSON.stringify(out, round);
    }

    // positions glide to the latest message; a jump this long (a blink, a respawn) is taken at once
    const aim = (o, x, y, at) => {
      const gap = (at - o.netAt) / 1000, far = o.netX === undefined || Math.abs(x - o.netX) > 250;
      const steady = !far && gap > 0 && gap < .5;
      o.netVX = steady ? (x - o.netX) / gap : 0; o.netVY = steady ? (y - o.netY) / gap : 0;
      if (Math.abs(o.netVX) > 700)      // a dash is not carried on: it would overshoot
        o.netVX = o.netVY = 0;
      o.netX = x; o.netY = y; o.netAt = at;
      if (far || o.x === undefined) { o.x = x; o.y = y; }
    };
    let paused = false, got = 0, echo = null, own = null;      // own = the friend's walk as shown here: { anim, t }
    const sent = new Map(), path = [];      // the friend: when each pad number left, and his steps the host has not shown yet
    function sentPad(n) { sent.set(n, performance.now()); sent.delete(n - 100); }
    function reset() { sent.clear(); path.length = 0; echo = own = null; for (const o of [p, ally]) o.netX = o.netAt = undefined; }

    // the friend's own hero: the host's position plus the steps taken since the stick position the host has used
    // me = { x, y (the stick), spd, held, lock (held with an enemy ahead), atk (his attack animation) }
    function walk(dt, me) {
      if (ally.dashT) { path.length = 0; own = null; return null; }      // a dash is the host's alone
      const [seen, since, haste, height] = echo, now = performance.now(), w = c.walk;
      const free = !ally.fight.down && (ally.anim === 'idle' || ally.anim === 'walk' || ally.anim === 'run'), attacking = !ally.fight.down && ally.anim === me.atk;
      const moving = Math.hypot(me.x, me.y) > .1, g = FRMove.gait(me.x, me.y);
      const slow = FRMove.stroll(me.x, me.y), v = attacking || me.held ? slow : g;
      if (moving && (free || attacking)) {
        const d = FRMove.step(v, w.x, me.spd / 100 * haste * dt, height);
        path.push([now, d.x, d.y]);
      }
      const back = v.x * ally.facing < 0 ? -1 : 1;
      const left = sent.get(seen), from = Math.max(left === undefined ? now : left + since, now - 1200);
      while (path.length && path[0][0] <= from) path.shift();
      let x = ally.netX, y = ally.netY;
      for (const [, dx, dy] of path) { x += dx; y += dy; }
      if (free) {
        const anim = !moving ? 'idle' : me.held || g.walk ? 'walk' : 'run';
        if (!own || own.anim !== anim) own = { anim, t: moving || !own ? 0 : ally.animT };
        ally.anim = anim; ally.animT = own.t += me.held && anim === 'walk' ? dt * back : dt; ally.loop = true;
        if (!me.lock && Math.abs(me.x) > .08) ally.facing = me.x > 0 ? 1 : -1;
      } else own = null;
      return [FRMove.clampX(x, w.len), FRMove.clampY(y, w.top, w.bot)];
    }

    function apply(text) {
      const m = JSON.parse(text);
      paused = m.paused; got = performance.now(); echo = m.echo;
      c.setTeam(m.team);
      c.setScreen(m.screen);
      c.waves.apply(m.waves);
      const hero = (o, f, v) => {
        const at = { x: o.x, y: o.y };
        put(o, BODY, v); Object.assign(o, at); aim(o, v[0], v[1], m.at);
        return v.slice(BODY.length);
      };
      let rest = hero(p, fr, m.p);
      p.skillRing = rest.shift();
      put(fr, FIGHT, rest); fr.p = Object.assign({}, fr.p, { maxhp: rest[FIGHT.length] });
      if (m.a && ally.on) {
        const f = ally.fight;
        rest = hero(ally, f, m.a);
        put(f, FIGHT, rest); f.p = Object.assign({}, f.p, { maxhp: rest[FIGHT.length] });
        [ally.gap, ally.dashes, f.skillCd, ally.dashT] = rest.slice(FIGHT.length + 1);
      }
      refill(targets, m.foes.map((v, i) => {
        const old = targets[i], t = put({}, FOE, v), [key, burn] = v.slice(FOE.length);
        const x = t.x, y = t.y;
        if (old && old.id === t.id) Object.assign(t, { x: old.x, y: old.y, netX: old.netX, netY: old.netY, netAt: old.netAt });
        aim(t, x, y, m.at);
        return Object.assign(t, { kind: key ? FREnemy.KINDS[key] : undefined, burn: burn ? { n: burn } : null });
      }));
      for (const k in c.effects) c.effects[k].apply(m.fx[k], env);
    }

    // between two messages: clocks run on and positions glide, so it does not move in steps. false = nothing from the host for a while
    // me = the friend's controls (see walk), or null while he has no hero
    function view(dt, me) {
      const alive = performance.now() - got < 2000;
      if (paused || !alive) return alive;
      const g = Math.min(1, dt * 18);
      const lead = Math.min(.15, (performance.now() - got) / 1000);      // a late message: carry on a little
      const mine = me && ally.on && echo ? walk(dt, me) : null;
      for (const o of [p, ...(ally.on ? [ally] : []), ...targets]) {
        const [x, y] = o === ally && mine ? mine : [o.netX + o.netVX * lead, o.netY + o.netVY * lead];
        o.x += (x - o.x) * g; o.y += (y - o.y) * g;
      }
      for (const o of [p, ally]) {
        const back = o.netVX * o.facing < 0 ? -1 : 1;      // a backward walk runs its clock down
        o.animT += dt * (o.anim === 'walk' ? back : 1); o.hurtT = Math.max(0, o.hurtT - dt);
        if (o.legs) o.legs.t += dt * back;
      }
      for (const f of [fr, ally.fight]) if (f.guard > 0) f.guard = Math.max(0, f.guard - dt);
      for (const t of targets) { t.animT += dt; t.atkT += dt; t.stT += dt; if (t.dead) t.deadT += dt; t.flash = Math.max(0, t.flash - dt * 5.2); t.hurtT = Math.max(0, t.hurtT - dt); }
      for (const k in c.effects) c.effects[k].step(dt);
      return alive;
    }

    return { pack, apply, view, sentPad, reset };
  }

  window.FRSync = { create, plain };
})();
