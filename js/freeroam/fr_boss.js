// Free Roam boss (FREEROAM 2): the Boar King chases, stops, swings, charges and throws his cleaver; an attack pressed just before a heavy
// swing, charge or cleaver reaches you parries it. fr_enemy.js hands tg.boss targets to update / hurt / pose / warn / reset here.
// Free Roam (fr_enemy_field.js, fr_draw.js) calls press() on a hero's attack or skill, draw() for the flash, ground() for the marks and items() for the cleaver.
// While the cleaver flies (tg.blade) fr_enemy_field.js hides the one in his hand.
(function () {
  // times in s; dmg = times a Goblin's hit (1 = 1/8 of an even hero's HP)      [DRAFT]
  const RULE = {
    chase: [1.5, 3], stop: [.6, 1.4], speed: 1, rest: 1, window: .25, stun: 3, bonus: 1.5, cc: .5, flinch: .25, flinchGap: 4, heavy: .4, other: .3,
    basic: { warn: .5, dmg: 1.6, reach: 245, lane: .07 }, big: { warn: 1, dmg: 2.8, reach: 245, lane: .08 }, stand: 100, notice: 450,
    // a chase is sometimes a run, more often from far: chance, far = chance beyond farAt px, lean s before he bolts,
    // mul = times his walk (3.15 = 480 px/s, your hero does 415), time = how long he keeps it up
    run: { chance: .4, far: .7, farAt: 350, lean: .3, mul: 3.15, time: [.8, 1.5] },
  };
  // charge: half = lane half-width of its strip, speed px/s, past = how far beyond you he runs. toss: the cleaver out and back.
  // special = s between charges and throws, only from beyond `from` px. mad = under this share of HP      [DRAFT]
  const SP = {
    charge: { warn: 1, dmg: 2.8, half: .1, speed: 800, past: 250, max: 750, front: 70 },
    toss: { warn: .8, dmg: 1.6, half: .05, speed: 620, range: 650, hand: 80 },
    special: [3, 5], from: 200, mad: .3, quick: .6, faster: 1.3, moreRuns: .5, madWarn: .7, madCharge: 1.25, madToss: 1.15, back: 2,      // angry: warnings and speeds times these; back = parried cleaver
   
  };
  const PIC = Object.assign(new Image(), { src: 'assets/creatures/boar/10.png' });      // his cleaver
  Rig.keep('boar', 'Weapon_000', 'Right Hand - L View', 'attack');      // in his hand in every pose, not only while he swings
  const CC = ['stunT', 'paraT', 'blindT', 'tauntT'];
  const span = ([a, b]) => a + Math.random() * (b - a);
  const moveOf = tg => tg.move === 'heavy' ? RULE.big : tg.move === 'charge' ? SP.charge : tg.move === 'toss' ? SP.toss : RULE.basic;
  const inReach = (tg, h, m) => { const d = (h.x - tg.x) * tg.facing; return d > -40 && d <= m.reach && Math.abs(h.y - tg.y) <= m.lane; };
  const set = (tg, st) => { tg.st = st; tg.stT = 0; };
  const world = x => Math.max(60, Math.min(3740, x));
  const pace = tg => tg.mad ? SP.quick : 1;      // angry: shorter pauses

  const warnOf = tg => moveOf(tg).warn * (tg.mad ? SP.madWarn : 1);
  const chargeSpeed = tg => SP.charge.speed * (tg.mad ? SP.madCharge : 1), tossSpeed = tg => SP.toss.speed * (tg.mad ? SP.madToss : 1);

  // s until the attack under way reaches this hero; null if it will not (or cannot be parried)
  function eta(tg, h) {
    const left = tg.st === 'windup' ? Math.max(0, warnOf(tg) - tg.stT) : 0;
    if (tg.move === 'heavy') return tg.st === 'windup' && inReach(tg, h, RULE.big) ? left : null;
    if (tg.move === 'charge') {
      const d = (h.x - tg.x) * tg.facing - SP.charge.front;
      if (tg.st !== 'windup' && tg.st !== 'charge' || Math.abs(h.y - tg.lineY) > SP.charge.half || d < -SP.charge.front - 40 || d > tg.left) return null;
      return left + Math.max(0, d) / chargeSpeed(tg);
    }
    if (tg.move === 'toss') {
      if (Math.abs(h.y - tg.lineY) > SP.toss.half) return null;
      const b = tg.blade;
      if (tg.st === 'windup') { const d = (h.x - tg.x) * tg.facing; return d > 0 && d < SP.toss.range ? left + Math.max(0, d - SP.toss.hand) / tossSpeed(tg) : null; }
      if (tg.st !== 'throwing' || !b) return null;
      const d = (h.x - b.x) * b.dir;
      return d > -30 && (b.back || d <= SP.toss.range - b.d) ? Math.max(0, d) / tossSpeed(tg) : null;
    }
    return null;
  }
  // what a press now would be: null = nothing coming at you, false = too early, true = in the window
  const cue = (tg, h) => { if (!tg.boss || tg.dead || !tg.move) return null; const t = eta(tg, h); return t === null ? null : t <= RULE.window; };
  // the same as one number for the friend's press: 1 in the window, 0 too early, -1 nothing
  const seenBy = (targets, h) => { const c = targets.map(t => cue(t, h)); return c.includes(true) ? 1 : c.includes(false) ? 0 : -1; };

  // a hit on one hero; the friend's lands late, so that his press can still arrive
  function hit(tg, h, mul, env) {
    const late = env.lag(h.id);
    if (late > 0) tg.due.push({ id: h.id, t: late, mul }); else strike(tg, h, mul, env);
  }
  function strike(tg, h, mul, env) { const base = tg.atk; tg.atk = base * mul; env.strike(tg, h); tg.atk = base; }
  function drop(tg) { tg.blade = null; tg.due = []; }

  function attack(tg, move, h) {
    Object.assign(tg, { move, gait: '', leanT: 0, pressed: {}, done: {}, lineY: h.y, blade: null,
      left: move === 'charge' ? Math.min(SP.charge.max, Math.abs(h.x - tg.x) + SP.charge.past) : 0 });
    set(tg, 'windup');
  }

  function reset(tg) { Object.assign(tg, { gait: '', leanT: 0, move: '', parryT: 0, plan: 'chase', planT: span(RULE.chase), flinchT: 0, flinchCd: 0, wait: .5, cc: {}, pressed: {}, done: {}, due: [], lineY: tg.hy, blade: null, left: 0, mad: false, spCd: span(SP.special), guess: null }); }

  // the hero he goes for: the one taunting, else his last one, sometimes swapping after an attack
  function target(tg, heroes) {
    const live = heroes.filter(h => !h.down && !h.hidden && !h.id.startsWith('crow'));
    const taunt = tg.tauntT > 0 && live.find(h => h.id === tg.taunter);
    let h = taunt || live.find(x => x.id === tg.tgt);
    if (!h) h = live.sort((a, b) => Math.abs(a.x - tg.x) - Math.abs(b.x - tg.x))[0];
    tg.tgt = h && h.id;
    return h;
  }

  // s left before the wind-up under way lands
  const left = tg => warnOf(tg) - tg.stT;

  // guess(tg, hero, dt) = where a Blinded enemy thinks the hero is (fr_enemy.js)
  // env = { heroes, strike(tg, hero), lag(heroId) -> s the friend's screen is behind, walk(tg, x, y, dt, mul) }
  function update(tg, dt, env, guess) {
    tg.moving = false;
    if (tg.spark && tg.spark.t > 0) tg.spark.t -= dt;
    if (tg.calm) {      // waits until a hero comes close or hurts him
      if (!(tg.curHp < tg.hp) && !env.heroes.some(h => !h.down && !h.hidden && Math.abs(h.x - tg.x) <= RULE.notice)) return;
      tg.calm = false;
    }
    for (const d of [...tg.due]) if ((d.t -= dt) <= 0) { tg.due.splice(tg.due.indexOf(d), 1); const h = env.heroes.find(x => x.id === d.id); if (h && !h.down) strike(tg, h, d.mul, env); }
    if (!tg.mad && tg.curHp > 0 && tg.curHp < tg.hp * SP.mad) { tg.mad = true; if (env.mad) env.mad(tg); }
    if (tg.spCd > 0 && tg.st === 'idle' && !(tg.parryT > 0) && !(tg.stunT > 0)) tg.spCd -= dt;      // not during an attack, a rest or a stun
    for (const k of CC) { const was = tg.cc[k] || 0; if (tg[k] > was + .001) tg[k] = was + (tg[k] - was) * RULE.cc; tg.cc[k] = tg[k] || 0; }      // half as long on him
    if (tg.flinchCd > 0) tg.flinchCd -= dt;
    if (tg.parryT > 0 || tg.stunT > 0) { tg.gait = ''; tg.leanT = 0; }
    if (tg.parryT > 0) { tg.parryT -= dt; tg.stT += dt; return; }
    if (tg.stunT > 0) { if (tg.st !== 'idle') set(tg, 'idle'); tg.move = ''; drop(tg); return; }
    if (tg.flinchT > 0) { tg.flinchT -= dt; return; }
    tg.stT += dt;
    if (tg.st === 'deflect' && tg.blade) {
      const b = tg.blade;
      b.x += b.dir * tossSpeed(tg) * SP.back * dt; b.t += dt;
      if ((b.x - tg.x) * b.dir >= 0) { tg.spark = { x: tg.x, y: tg.y, t: FRVfx.PARRY }; tg.blade = null; tg.parryT = RULE.stun; set(tg, 'parried'); }
      return;
    }
    if (tg.st === 'parried') set(tg, 'idle');

    const fair = x => !x.down && !x.id.startsWith('crow');
    if (tg.st === 'windup') {
      const m = moveOf(tg);
      if (tg.move === 'charge' || tg.move === 'toss') tg.y += (tg.lineY - tg.y) * Math.min(1, dt * 6);      // steps into the marked lane
      if (tg.stT < warnOf(tg)) return;
      if (tg.move === 'charge') { tg.y = tg.lineY; set(tg, 'charge'); }
      else if (tg.move === 'toss') { tg.blade = { x: tg.x + tg.facing * SP.toss.hand, y: tg.lineY, dir: tg.facing, d: 0, back: false, t: 0 }; set(tg, 'throwing'); }
      else { for (const h of env.heroes) if (fair(h) && inReach(tg, h, m)) hit(tg, h, m.dmg, env); set(tg, 'recover'); }
      return;
    }
    if (tg.st === 'charge') {
      const C = SP.charge, step = Math.min(chargeSpeed(tg) * dt, tg.left), was = tg.x;
      tg.x = world(tg.x + tg.facing * step); tg.left -= step; tg.moving = true; tg.walkT += step / 340;
      for (const h of env.heroes) if (fair(h) && !tg.done[h.id] && Math.abs(h.y - tg.lineY) <= C.half) {
        const a = (h.x - was) * tg.facing, b = (h.x - tg.x) * tg.facing;
        if (a > -40 && b <= C.front) { tg.done[h.id] = true; hit(tg, h, C.dmg, env); }
      }
      if (tg.left <= 0 || tg.x === was) set(tg, 'recover');
      return;
    }
    if (tg.st === 'throwing') {
      const b = tg.blade, T = SP.toss, was = b.x;
      b.x += b.dir * tossSpeed(tg) * dt; b.d += tossSpeed(tg) * dt; b.t += dt;
      for (const h of env.heroes) if (fair(h) && !tg.done[h.id] && Math.abs(h.y - b.y) <= T.half && (h.x - was) * b.dir >= -20 && (h.x - b.x) * b.dir <= 20) { tg.done[h.id] = true; hit(tg, h, T.dmg, env); }
      if (!b.back && (b.d >= T.range || b.x <= 60 || b.x >= 3740)) { b.back = true; b.dir = -b.dir; tg.done = {}; tg.pressed = {}; }      // a new pass: hits and parries again
      else if (b.back && (b.x - tg.x) * b.dir >= 0) {      // caught: he turns to the closer hero and slashes at once
        const near = env.heroes.filter(h => fair(h) && !h.hidden).sort((m, n) => Math.abs(m.x - tg.x) - Math.abs(n.x - tg.x))[0];
        if (near && !(tg.blindT > 0)) tg.facing = near.x > tg.x ? 1 : -1;
        tg.blade = null; tg.move = 'basic'; set(tg, 'recover');
        for (const h of env.heroes) if (fair(h) && inReach(tg, h, RULE.basic)) hit(tg, h, RULE.basic.dmg, env);
      }
      return;
    }
    if (tg.st === 'recover') {
      if (tg.stT < RULE.rest * pace(tg) || tg.due.length) return;
      tg.move = ''; tg.wait = (.3 + Math.random() * .5) * pace(tg);
      const others = env.heroes.filter(h => !h.down && !h.hidden && !h.id.startsWith('crow') && h.id !== tg.tgt);
      if (others.length && Math.random() < RULE.other) tg.tgt = others[0].id;
      set(tg, 'idle');
    }

    const h = target(tg, env.heroes);
    if (!h) return;
    // Blinded: he chases and attacks where he guesses the hero is
    if (!(tg.blindT > 0)) tg.guess = null;
    const at = tg.blindT > 0 ? guess(tg, h, dt) : h;
    if (tg.wait > 0) tg.wait -= dt;
    if (Math.abs(at.x - tg.x) > 6) tg.facing = at.x > tg.x ? 1 : -1;
    if (tg.leanT > 0) { tg.leanT -= dt; return; }
    if (tg.wait <= 0 && inReach(tg, at, RULE.basic)) return attack(tg, Math.random() < RULE.heavy ? 'heavy' : 'basic', at);
    if (tg.wait <= 0 && tg.spCd <= 0 && Math.abs(at.x - tg.x) > SP.from) {
      tg.spCd = span(SP.special) * pace(tg);
      return attack(tg, Math.random() < .55 ? 'charge' : 'toss', at);
    }
    if ((tg.planT -= dt) <= 0) {
      tg.plan = tg.plan === 'chase' ? 'stop' : 'chase'; tg.planT = span(RULE[tg.plan]) * (tg.plan === 'stop' ? pace(tg) : 1); tg.gait = '';
      const R = RULE.run;
      if (tg.plan === 'chase' && Math.random() < (Math.abs(at.x - tg.x) > R.farAt ? R.far : R.chance) + (tg.mad ? SP.moreRuns : 0)) { tg.gait = 'run'; tg.leanT = R.lean; tg.planT = span(R.time); return; }
    }
    if (tg.gait === 'run' && Math.abs(at.x - tg.x) <= RULE.stand + 20 && Math.abs(at.y - tg.y) <= RULE.basic.lane) { tg.gait = ''; tg.plan = 'stop'; tg.planT = span(RULE.stop); }      // arrived
    if (tg.plan === 'chase') env.walk(tg, at.x - tg.facing * RULE.stand, at.y, dt, (tg.gait === 'run' ? RULE.run.mul : RULE.speed) * (tg.mad ? SP.faster : 1));
  }

  // a hero pressed attack or skill. Only the first press against an attack counts, so mashing does not parry.
  // seen = what the friend's screen showed (seenBy); yours is read here
  function press(targets, hero, at, seen) {
    for (const tg of targets) {
      if (!tg.boss || tg.dead || !tg.move || tg.parryT > 0 || tg.pressed[hero]) continue;
      const c = seen === undefined ? cue(tg, at) : seen < 0 ? null : seen > 0;
      // the friend's press may land after the attack did: it still counts while that hit is waiting
      if (c === null) continue;
      tg.pressed[hero] = true;
      if (!c || tg.st === 'recover' && !tg.due.some(d => d.id === hero)) continue;
      if (tg.move === 'toss') {
        const b = tg.blade || { x: at.x, y: tg.lineY, d: 0, t: 0 };
        tg.blade = { ...b, dir: Math.sign(tg.x - b.x) || 1, back: true }; tg.spark = { x: b.x, y: b.y, t: FRVfx.PARRY };
        tg.move = ''; tg.due = []; set(tg, 'deflect');
      } else { tg.spark = { x: at.x + (Math.sign(tg.x - at.x) || 1) * SPARK.ahead, y: at.y, t: FRVfx.PARRY }; tg.parryT = RULE.stun; tg.move = ''; drop(tg); set(tg, 'parried'); }
      return tg;
    }
    return null;
  }

  function hurt(tg, by) {
    if (by && !tg.tgt) tg.tgt = by;
    if (!['windup', 'charge', 'throwing', 'deflect'].includes(tg.st) && !(tg.parryT > 0) && !(tg.flinchCd > 0)) { tg.flinchT = RULE.flinch; tg.flinchCd = RULE.flinchGap; }
  }

  // the body warning: everything but the basic swing
  function warn(tg) {
    if (tg.leanT > 0) return { color: '#000', a: 0, lean: 1 - tg.leanT / RULE.run.lean, shake: 0 };      // about to bolt
    if (tg.st !== 'windup' || !tg.move || tg.move === 'basic')
      return tg.mad ? { color: '#ff1a00', a: .18 + .12 * Math.sin(tg.animT * 9), lean: 0, shake: 0, rage: true } : null;
    const u = Math.min(1, tg.stT / warnOf(tg)), pulse = .5 - .5 * Math.cos(Math.PI * 2 * (2 * u + 3 * u * u));
    return { color: '#ff3b0a', a: .3 + .25 * u + .2 * pulse, lean: tg.move === 'charge' ? Math.min(1, tg.stT / .3) : Math.min(1, tg.stT / .12), shake: Math.sin(tg.stT * 90) * (1 + 2 * u) };
  }

  // POSE = weapon raised, IMPACT = weapon down (s into the rig's attack)
  function pose(tg, has, POSE, IMPACT) {
    if (tg.st === 'parried' || tg.flinchT > 0 || tg.hurtT > 0 && tg.st === 'idle' && !tg.moving) return ['hurt', tg.st === 'parried' ? Math.min(.14, tg.stT) : .1, false];
    const loop = name => { const d = Rig.dur(tg.id, name); return [name, (tg.walkT % d + d) % d, true]; };
    if (tg.st === 'charge') return loop(has('run') ? 'run' : 'walk');
    if (tg.st === 'throwing' || tg.st === 'deflect' || tg.move === 'charge') return ['idle', tg.animT, true];
    if (tg.st === 'windup') {
      const w = warnOf(tg), held = w - .08;
      return ['attack', tg.stT < held ? POSE * Math.min(1, tg.stT / .2) : POSE + (IMPACT - POSE) * Math.min(1, (tg.stT - held) / .08), false];
    }
    if (tg.st === 'recover' && tg.stT < .4) return ['attack', IMPACT + tg.stT, false];
    if (tg.moving && tg.gait === 'run' && has('run')) { const d = Rig.dur(tg.id, 'run'); return ['run', (tg.walkT % d + d) % d, true]; }
    if (tg.moving && has('walk')) { const d = Rig.dur(tg.id, 'walk'); return ['walk', (tg.walkT % d + d) % d, true]; }
    return ['idle', tg.animT, true];
  }

  // the parry's burst: in front of the hero who parried, at chest height (a knocked back cleaver: on the cleaver)
  const SPARK = { ahead: 45, up: 75 };
  function burst(ctx, tg, camX, VH, sc) {
    const s = tg.spark;
    if (s && s.t > 0) FRVfx.parry(ctx, s.x - camX, s.y * VH - SPARK.up, FRVfx.PARRY - s.t, sc, tg.x < s.x);
  }

  // the warning flash (press now). me = the hero this screen plays
  let cueAt = 0;      // when the window opened (kept here: the friend's screen makes new targets every message)
  function draw(ctx, tg, me, camX, VH, sx, sy, sc) {
    if (cue(tg, me) !== true || tg.st === 'recover') { cueAt = 0; return; }
    const b = tg.blade, x = b ? b.x - camX : sx, y = b ? b.y * VH - 80 : sy - 190 * sc, w = b ? 150 : 330 * sc;
    if (!cueAt) cueAt = performance.now();
    FRVfx.flash(ctx, x, y, (performance.now() - cueAt) / 1000, w);
  }

  // the marks on the road: where the charge or the cleaver will go
  function ground(ctx, targets, camX, VH) {
    for (const tg of targets) {
      if (!tg.boss || tg.dead || tg.st !== 'windup' || !['heavy', 'charge', 'toss'].includes(tg.move)) continue;
      const m = moveOf(tg), heavy = tg.move === 'heavy', half = heavy ? m.lane : m.half, y = heavy ? tg.y : tg.lineY;
      const len = heavy ? m.reach + 40 : tg.move === 'charge' ? tg.left + SP.charge.front : SP.toss.range;
      const x = tg.x - camX - (heavy ? tg.facing * 40 : 0), u = Math.min(1, tg.stT / warnOf(tg)), top = (y - half) * VH, h = half * 2 * VH;
      const rect = l => [Math.min(x, x + tg.facing * l), top, l, h];
      ctx.save();
      ctx.fillStyle = '#ff2314'; ctx.strokeStyle = '#ff7a5c'; ctx.lineWidth = 3;
      ctx.globalAlpha = .14; ctx.fillRect(...rect(len));
      ctx.globalAlpha = .42; ctx.fillRect(...rect(len * u));
      ctx.globalAlpha = .8; ctx.strokeRect(...rect(len));
      ctx.restore();
    }
  }
  // the cleaver in the air, at its lane depth
  const items = (ctx, targets, camX, VH) => targets.filter(t => t.boss && !t.dead && t.blade).map(t => ({ y: t.blade.y, fn: () => {
    const b = t.blade;
    if (!b || !PIC.complete || !PIC.naturalWidth) return;
    ctx.save(); ctx.translate(b.x - camX, b.y * VH - 55); ctx.rotate(b.t * 18);
    ctx.drawImage(PIC, -60, -60 * PIC.naturalHeight / PIC.naturalWidth, 120, 120 * PIC.naturalHeight / PIC.naturalWidth);
    ctx.restore();
  } }));

  window.FRBoss = { RULE, SP, left, reset, update, press, cue, seenBy, hurt, warn, pose, draw, burst, ground, items };
})();
