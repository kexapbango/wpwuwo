// Free Roam co-op: what the friend's screen needs to show the host's fight. The host calls pack(); the friend calls apply() with each
// message and view() every frame, and draws with the same code as solo play. Nothing is simulated on the friend's side.
// A new thing that is drawn must be added to both pack() and apply().
(function () {
  // c = { p, ally, fr, targets, fx, allyFx, pillars, bursts, crows, lists: { dust, ghosts, slashes, floats, bolts, foeArrows },
  //       screen() -> { shakeT, shakeAmp, combo }, setScreen(o), team() -> { hero, mate, sheets }, setTeam(o) }
  function create(c) {
    const { p, ally, fr, targets, lists } = c;
    const BODY = ['x', 'y', 'z', 'facing', 'anim', 'animT', 'loop', 'hurtT'];
    const FIGHT = ['hp', 'down', 'guard', 'stealth', 'enhT'];
    const FOE = ['id', 'name', 'sc', 'ai', 'x', 'y', 'facing', 'curHp', 'hp', 'lv', 'tier', 'st', 'stT', 'moving', 'rush', 'dead', 'deadT', 'flash', 'hurtT', 'atkT', 'off', 'animT', 'stunT', 'vulnT', 'paraT', 'blindT'];
    const SHOT = ['kind', 'x', 'y', 'z', 'd', 't', 'dir', 'sc', 'range', 'speed', 'rise', 'aim', 'h0', 'full'];
    const PLAIN = { dust: ['x', 'yNorm', 'vx', 'vy', 'r', 't', 'dur', 'color'], ghosts: ['x', 'y', 'z', 'facing', 'anim', 'animT', 'loop', 't', 'dur'],
      slashes: ['x', 'y', 'dir', 'radius', 'skill', 't', 'dur'], floats: ['x', 'yNorm', 'text', 'color', 'big', 't', 'dur'], bolts: ['x', 'y', 'kind', 't'] };
    const pick = (o, keys) => keys.map(k => o[k]);
    const put = (o, keys, v) => { keys.forEach((k, i) => { o[k] = v[i]; }); return o; };
    const refill = (list, items) => { list.length = 0; list.push(...items); };
    const who = w => w === p ? 0 : w === ally ? 1 : -1;
    const body = i => i === 0 ? p : ally;
    const round = (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
    const keyOf = t => t.kind && Object.keys(FREnemy.KINDS).find(k => FREnemy.KINDS[k] === t.kind);

    const packFx = (f, owner) => ({
      s: f.shots.map(s => [...pick(s, SHOT), !!s.shot.charged, !!s.shot.free, !!s.homing, owner]),
      k: f.stuck.map(s => [s.kind, s.sc, s.x, s.y, s.ang, s.t, s.dur, owner]),
      f: f.flashes.map(s => [s.kind, who(s.who), s.x, s.y, s.z, s.dir, s.sc, s.t, s.dur]),
      t: f.thrusts.map(s => [who(s.who), s.dir, s.sc, s.reach, s.crit, s.t]),
      l: f.slashes.map(s => [who(s.who), s.dir, s.sc, s.kind, s.t, s.dur]),
    });
    function unpackFx(f, d) {
      const thrown = i => { const def = i ? ally.def() : c.team().hero; return def.proj === 'knife' ? heroThrown(def) : null; };
      refill(f.shots, d.s.map(v => { const s = put({}, SHOT, v), [charged, free, homing, o] = v.slice(SHOT.length); return Object.assign(s, { shot: { charged, free }, homing, th: thrown(o) }); }));
      refill(f.stuck, d.k.map(([kind, sc, x, y, ang, t, dur, o]) => ({ kind, sc, x, y, ang, t, dur, th: thrown(o) })));
      refill(f.flashes, d.f.map(([kind, w, x, y, z, dir, sc, t, dur]) => ({ kind, who: w < 0 ? null : body(w), x, y, z, dir, sc, t, dur })));
      refill(f.thrusts, d.t.map(([w, dir, sc, reach, crit, t]) => ({ who: body(w), dir, sc, reach, crit, t })));
      refill(f.slashes, d.l.map(([w, dir, sc, kind, t, dur]) => ({ who: body(w), dir, sc, kind, t, dur })));
    }

    function pack(paused) {
      const team = c.team(), mate = ally.on ? ally.fight : null;
      const weapon = def => heroHeld(def).it;
      const out = {
        paused, screen: c.screen(),
        team: { hero: team.hero.id, lv: team.lv, mate: ally.on ? ally.id : null, weapons: [weapon(team.hero), mate && weapon(ally.def())], friend: team.friend, sheets: team.sheets },
        p: [...pick(p, BODY), p.skillRing, ...pick(fr, FIGHT), fr.p.maxhp],
        a: mate && [...pick(ally, BODY), ...pick(mate, FIGHT), mate.p.maxhp, ally.gap, ally.dashes, mate.skillCd],
        foes: targets.map(t => [...pick(t, FOE), keyOf(t) || '', t.burn ? t.burn.n : 0]),
        fx: [packFx(c.fx, 0), packFx(c.allyFx, 1)],
        arrows: lists.foeArrows.map(a => [a.x, a.y, a.dir, a.d, a.sc, a.path]),
        pillars: c.pillars.list.map(a => [a.x, a.y, a.t]),
        bursts: c.bursts.list.map(a => [a.x, a.y, a.t]),
        crows: c.crows.list.map(a => [a.x, a.y, a.facing, a.anim, a.t, a.flash]),
      };
      for (const k in PLAIN) out[k] = lists[k].map(o => pick(o, PLAIN[k]));
      return JSON.stringify(out, round);
    }

    // positions glide to the latest message; a jump this long (a blink, a respawn) is taken at once
    const aim = (o, x, y) => { o.netX = x; o.netY = y; if (o.x === undefined || Math.abs(o.x - x) > 250) { o.x = x; o.y = y; } };
    let paused = false, got = 0;

    function apply(text) {
      const m = JSON.parse(text);
      paused = m.paused; got = performance.now();
      c.setTeam(m.team);
      c.setScreen(m.screen);
      const hero = (o, f, v) => {
        const at = { x: o.x, y: o.y };
        put(o, BODY, v); Object.assign(o, at); aim(o, v[0], v[1]);
        return v.slice(BODY.length);
      };
      let rest = hero(p, fr, m.p);
      p.skillRing = rest.shift();
      put(fr, FIGHT, rest); fr.p = Object.assign({}, fr.p, { maxhp: rest[FIGHT.length] });
      if (m.a && ally.on) {
        const f = ally.fight;
        rest = hero(ally, f, m.a);
        put(f, FIGHT, rest); f.p = Object.assign({}, f.p, { maxhp: rest[FIGHT.length] });
        [ally.gap, ally.dashes, f.skillCd] = rest.slice(FIGHT.length + 1);
      }
      refill(targets, m.foes.map((v, i) => {
        const old = targets[i], t = put({}, FOE, v), [key, burn] = v.slice(FOE.length);
        const x = t.x, y = t.y;
        if (old && old.id === t.id) { t.x = old.x; t.y = old.y; }
        aim(t, x, y);
        return Object.assign(t, { kind: key ? FREnemy.KINDS[key] : undefined, burn: burn ? { n: burn } : null });
      }));
      unpackFx(c.fx, m.fx[0]); unpackFx(c.allyFx, m.fx[1]);
      refill(lists.foeArrows, m.arrows.map(([x, y, dir, d, sc, path]) => ({ x, y, dir, d, sc, path })));
      refill(c.pillars.list, m.pillars.map(([x, y, t]) => ({ x, y, t })));
      refill(c.bursts.list, m.bursts.map(([x, y, t]) => ({ x, y, t })));
      refill(c.crows.list, m.crows.map(([x, y, facing, anim, t, flash]) => ({ x, y, facing, anim, t, flash })));
      for (const k in PLAIN) refill(lists[k], m[k].map(v => put({}, PLAIN[k], v)));
    }

    // between two messages: clocks run on and positions glide, so it does not move in steps. false = nothing from the host for a while
    function view(dt) {
      const alive = performance.now() - got < 2000;
      if (paused || !alive) return alive;
      const g = Math.min(1, dt * 18);
      for (const o of [p, ...(ally.on ? [ally] : []), ...targets]) { o.x += (o.netX - o.x) * g; o.y += (o.netY - o.y) * g; }
      for (const o of [p, ally]) { o.animT += dt; o.hurtT = Math.max(0, o.hurtT - dt); }
      for (const f of [fr, ally.fight]) if (f.guard > 0) f.guard = Math.max(0, f.guard - dt);
      for (const t of targets) { t.animT += dt; t.atkT += dt; t.stT += dt; if (t.dead) t.deadT += dt; t.flash = Math.max(0, t.flash - dt * 5.2); t.hurtT = Math.max(0, t.hurtT - dt); }
      for (const f of [c.fx, c.allyFx]) {
        for (const s of f.shots) { s.t += dt; s.d += s.speed * dt; s.x += s.dir * s.speed * dt; s.z = f.height(s, s.d); }
        for (const list of [f.stuck, f.thrusts, f.slashes, f.flashes]) for (const s of list) s.t += dt;
      }
      for (const a of lists.foeArrows) { a.x += a.dir * 520 * dt; a.d += 520 * dt; }
      for (const list of [c.pillars.list, c.bursts.list, c.crows.list, lists.dust, lists.ghosts, lists.slashes, lists.floats, lists.bolts]) for (const o of list) o.t += dt;
      for (const d of lists.dust) d.x += d.vx * dt;
      return alive;
    }

    return { pack, apply, view };
  }

  window.FRSync = { create };
})();
