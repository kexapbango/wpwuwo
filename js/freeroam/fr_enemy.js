// Free Roam enemies: their stats and how they act (FREEROAM 2). fr_combat.js takes the stats from stats(); freeroam.js calls update() and draws the state.
// Loaded before js/freeroam/fr_combat.js and js/freeroam/freeroam.js.
(function () {
  // The reference hero at level 100 (the Forest Archer), by tier: 1 level only, 2 every upgrade without gear, 3 with gear. ATK, HP, DEF blocked share.
  const REF = [{ atk: 414, hp: 1333, def: .05 }, { atk: 1045, hp: 2858, def: .13 }, { atk: 2100, hp: 6500, def: .24 }];
  const HITS_TO_KILL = 3.5, HITS_TO_DIE = 8;      // plain hits, no crit or ability [DRAFT]

  const AI = {
    notice: 420,          // px along the road
    speed: 170,           // px/s at Speed 100
    accel: 900,           // px/s² to get going and to stop
    curve: 80,            // beyond this far, the path bends a little
    reach: 105, lane: 0.06,
    windup: 0.5,          // seconds from the tell to the hit
    release: 0.05,        // the last part of the wind-up, where the axe comes down
    blink: 0.2,           // the white blink starts this long before the hit
    recover: 0.7,
    flinch: 0.25,
  };
  // group variants against the basic Goblin: HP, damage, speed, wind-up, size, colour
  const KINDS = {
    bow:   { name: 'Goblin Archer', ranged: true, hp: .6, atk: 1, spd: .9, windup: .8, size: 1 },      // [DRAFT]
    caster: { name: 'Satyr Caster', rig: 'satyr1', ranged: true, caster: true, hp: .6, atk: 1, spd: .9, windup: .6, size: 1 },      // [DRAFT]
    fast:  { name: 'Satyr Raider', rig: 'satyr2', hp: .6, atk: .7, spd: 1.5, windup: .4, size: .85 },
    hard:  { name: 'Satyr Brute', rig: 'satyr3', hp: 1, atk: 1.8, spd: .9, windup: .65, size: 1 },
    heavy: { name: 'Ogre', rig: 'ogre', area: true, hp: 2.5, atk: 1, spd: .6, windup: .6, size: 1.25, fit: 190 / 290 },      // fit: the Ogre rig is drawn taller than the Goblin's; size = height against the basic Goblin
    boss:  { name: 'Boar King', rig: 'boar', boss: true, hp: 60 / HITS_TO_KILL, atk: 1, spd: .9, windup: 1, size: 2.25, fit: 190 / 375 },      // hp = 60 plain hits; acts in fr_boss.js [DRAFT]
  };
  // max = wind-ups at once per hero, lifted after `after` s in a crowd (crowd = this many in reach), back after `clear` s out of it;
  // gap = seconds between two wind-ups starting (rushGap once lifted); wake = a noticing enemy alerts others this close
  const GROUP = { max: 2, crowd: 3, after: 4, clear: 1, gap: 0.35, rushGap: 0.1, wake: 400 };
  const windupOf = tg => FRDebug.tune('windup', tg.windup || AI.windup);
  // the Goblin Archer: keeps `stand` px away, shoots within `range`, backs off (slower) when a hero is within `close` [DRAFT]
  const BOW = { stand: 300, range: 450, close: 150, lane: .04, rest: 1.2, back: .7 };
  // the Satyr caster: walks up to `stand` px, casts within `range` in your lane, never backs away [DRAFT]
  const CAST = { stand: 360, range: 500, close: 0, lane: .04, rest: 1.2, back: 0 };
  const ranged = t => !!(t.kind && t.kind.ranged);
  const caster = t => !!(t.kind && t.kind.caster);
  const gun = t => caster(t) ? CAST : BOW;
  // noticing (camps): front = sight px; run / dash = how far a hero behind is heard; see / hear = s for the "!" to fill; wake = s before the others react [DRAFT]
  const STEALTH = { front: 450, run: 200, dash: 250, see: 1, hear: .3, wake: .5, stagger: .8, mul: 1.5 };
  const alarms = [];      // { x, t, by }: a noticing enemy's warning on its way to those nearby
  function wake(tg, by) {
    if (!tg.calm) return;
    Object.assign(tg, { calm: false, sus: 0, angry: true, alertT: .6 });
    if (by) retarget(tg, by);
    alarms.push({ x: tg.x, t: STEALTH.wake, by });
  }
  // fills or drains the "!" of one unaware enemy; h.noise = 'run' | 'dash' while a hero can be heard
  function watch(tg, dt, heroes) {
    let fill = 0, by = null;
    for (const h of heroes) {
      if (h.down || h.hidden || h.id.startsWith('crow')) continue;
      const dx = (h.x - tg.x) * tg.facing, d = Math.abs(dx);
      const s = dx >= 0 && d <= STEALTH.front ? STEALTH.see : h.noise && d <= STEALTH[h.noise] ? STEALTH.hear : 0;
      if (s && 1 / s > fill) { fill = 1 / s; by = h.id; }
    }
    tg.sus = Math.max(0, Math.min(1, (tg.sus || 0) + (fill || -1) * dt));
    if (tg.sus >= 1) wake(tg, by);
  }
  const PATROL = { pause: 1, speed: .35 };      // s standing at each end before turning; share of walking speed [DRAFT]
  // an unaware patroller: tg.patrol = the length walked, centred on where he started
  function patrol(tg, dt) {
    if (tg.rest > 0) { if ((tg.rest -= dt) <= 0) tg.facing = -tg.facing; return; }
    const end = tg.hx + tg.facing * tg.patrol / 2;
    if (Math.abs(end - tg.x) < 8) tg.rest = PATROL.pause; else move(tg, end, tg.hy, dt, PATROL.speed);
  }
  let gap = 0, clock = 0, tall = 1;      // tall = the world height in px (lane shares -> px)
  const press = {};      // hero id -> { t: s in the crowd, out: s clear of it }
  const POSE = 0.1, IMPACT = 0.14;               // seconds into the rig's attack: axe raised (held), and axe down

  function stats(lv, tier) {
    const r = REF[tier - 1], atk = r.atk * (lv + 10) / 110, hp = r.hp * (lv + 5) / 105;
    return { hp: Math.round(atk * HITS_TO_KILL), atk: hp / HITS_TO_DIE / (1 - r.def) };
  }

  function reset(tg) { if (tg.boss) FRBoss.reset(tg); Object.assign(tg, { x: tg.hx, y: tg.hy, st: 'idle', stT: 0, rest: 0, cool: 0, aim: null, angry: false, moving: false, go: false, rush: false, vx: 0, vy: 0, walkT: Math.random(), pace: .9 + Math.random() * .2, bend: Math.random() * .5 - .25, wait: Math.random(), spot: null, side: 0, tgt: null, hits: {}, goal: null, guess: null, guessT: 0, tauntT: 0, taunter: null, calm: !!tg.camp, sus: 0, alertT: 0, stagT: 0, ...(tg.camp && { facing: tg.face }) }); }

  const set = (tg, st) => { tg.st = st; tg.stT = 0; };
  // TURN = hits from another hero that turn a fighting enemy (a chasing one turns after 1)
  const TURN = 3, rules = { giveUp: true };      // giveUp: drops a target who gets out of range (Debug)
  let seen = [];                                 // the heroes of this frame
  const drop = () => AI.notice * 2;      // read live: Debug changes notice
  const retarget = (tg, id) => { tg.tgt = id; tg.hits = {}; };
  // an enemy keeps its target until he is down or out of range; a new one: highest threat among those noticed, then the nearest
  function pick(tg, heroes) {
    if (tg.calm) return null;
    if (tg.tauntT > 0) {      // taunted: that hero, at any distance
      const t = heroes.find(h => h.id === tg.taunter && !h.down && !h.hidden);
      if (t) { if (tg.tgt !== t.id) retarget(tg, t.id); return t; }
    }
    const cur = heroes.find(h => h.id === tg.tgt);
    if (cur && !cur.down && !cur.hidden && (!rules.giveUp || tg.hunt || Math.abs(cur.x - tg.x) <= drop())) return cur;
    const h = heroes.filter(h => !h.down && !h.hidden && Math.abs(h.x - tg.x) <= (tg.hunt ? Infinity : tg.angry ? drop() : AI.notice))      // a wave knows where you are
      .sort((a, b) => b.threat - a.threat || Math.abs(a.x - tg.x) - Math.abs(b.x - tg.x))[0] || null;
    retarget(tg, h && h.id);
    return h;
  }
  // still in front of the blow: he does not turn during a wind-up
  const inReach = (tg, h) => { const d = (h.x - tg.x) * tg.facing; return d > -30 && d <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane; };

  const clearPress = () => { alarms.length = 0; for (const k in press) delete press[k]; };

  // who may start a wind-up and where each one presses in; call once a frame, before update(). view = { l, r } of the screen
  function direct(list, dt, heroes, view) {
    clock += dt; gap -= dt; tall = view.h;
    const foes = list.filter(t => t.ai && !t.dead && !t.boss);
    seen = heroes;
    for (const t of foes) { if (t.alertT > 0) t.alertT -= dt; if (t.calm) { if (t.tauntT > 0) wake(t, t.taunter); else watch(t, dt, heroes); } }
    for (let i = alarms.length - 1; i >= 0; i--) if ((alarms[i].t -= dt) <= 0) { const [a] = alarms.splice(i, 1); for (const t of foes) if (Math.abs(t.x - a.x) < GROUP.wake) wake(t, a.by); }
    for (const t of foes) pick(t, heroes);
    for (const a of foes) if (a.tgt) for (const b of foes) if (!b.tgt && !b.calm && Math.abs(a.x - b.x) < GROUP.wake) { b.angry = true; retarget(b, a.tgt); }      // tells the others who he saw
    for (const t of foes) { t.goal = pick(t, heroes); t.spot = null; t.go = t.rush = false; t.wait = t.st === 'windup' ? 0 : t.wait + dt; t.seen = t.tgt === 'ally' || (t.x > view.l + 20 && t.x < view.r - 20); }      // off screen only you are safe
    // archers take no melee slot and no place in the crowd
    for (const t of foes) if (ranged(t) && !(t.blindT > 0) && t.goal && t.seen && t.st !== 'windup' && t.st !== 'flinch' && !(t.stunT > 0) && t.cool <= 0) {
      const d = Math.abs(t.goal.x - t.x);
      const b = gun(t); t.go = d >= b.close && d <= b.range && Math.abs(t.goal.y - t.y) <= b.lane;
    }
    for (const h of heroes) {
      const mine = foes.filter(t => t.goal === h && !ranged(t) && !(t.blindT > 0)), s = press[h.id] || (press[h.id] = { t: 0, out: 0 });
      const near = t => Math.abs(h.x - t.x) <= AI.reach && Math.abs(h.y - t.y) <= AI.lane * .8;
      if (!h.down && mine.filter(t => Math.abs(h.x - t.x) <= AI.reach && Math.abs(h.y - t.y) <= AI.lane).length >= GROUP.crowd) { s.t += dt; s.out = 0; }
      else if (h.down || (s.out += dt) >= GROUP.clear) s.t = 0;
      const rush = s.t > 0 && s.t >= FRDebug.tune('rush', GROUP.after);
      // free wind-up slots go to those who have waited longest
      let free = (rush ? mine.length : FRDebug.tune('swing', GROUP.max)) - mine.filter(t => t.st === 'windup').length;
      for (const t of mine.filter(t => t.st !== 'windup' && t.st !== 'flinch' && !(t.stunT > 0) && t.cool <= 0 && t.seen && near(t)).sort((a, b) => b.wait - a.wait)) if (free-- > 0) t.go = true;
      for (const t of mine) t.rush = rush;
      if (mine.length < 2) continue;
      // all press in on both sides, overlapping, and shuffle (faster once the limit lifts)
      const count = { '-1': 0, 1: 0 };
      mine.forEach((t, i) => {
        let side = Math.abs(t.x - h.x) > 30 ? Math.sign(t.x - h.x) : t.side || (i % 2 ? 1 : -1);
        if (count[side] >= count[-side] + 2) side = -side;
        t.side = side; count[side]++;
        const seed = list.indexOf(t) * 2.1, q = clock * (rush ? 5 : 2) + seed;
        t.spot = {
          x: Math.max(60, h.x + side * (50 + (i % 3) * 16) + Math.sin(q) * 10),
          y: Math.max(.56, Math.min(.87, h.y + [-.025, .025, 0][i % 3] + Math.sin(q * 1.4) * .01)),
        };
      });
    }
  }

  // a hit flinches him, but never breaks a wind-up (an attack every 0.6 s would lock him)
  function hurt(tg, by) {
    if (tg.boss) return FRBoss.hurt(tg, by);
    if (tg.calm) { wake(tg, by); tg.stagT = STEALTH.stagger; set(tg, 'flinch'); return; }      // an ambush staggers him
    tg.angry = true;
    if (by) {
      const cur = seen.find(h => h.id === tg.tgt);
      if (!cur) retarget(tg, by);
      else if (by === tg.tgt) tg.hits = {};
      else {
        const chasing = tg.st !== 'windup' && (Math.abs(cur.x - tg.x) > AI.reach * 1.2 || Math.abs(cur.y - tg.y) > AI.lane * 2);
        if (chasing || (tg.hits[by] = (tg.hits[by] || 0) + 1) >= TURN) retarget(tg, by);
      }
    }
    if (tg.st !== 'windup') set(tg, 'flinch');
  }

  // walks toward (x, y) in one direction; depth counts as longer, so it is slower. Each enemy has its own pace and bend
  function move(tg, x, y, dt, mul = 1) {
    const max = AI.speed * mul * tg.pace * tg.spd / 100 * (tg.paraT > 0 ? .8 : 1);
    const deep = tall / FRMove.depth();
    let dx = x - tg.x, dy = (y - tg.y) * deep;
    const far = Math.hypot(dx, dy), v = far < 4 ? 0 : Math.min(max, far * 6);      // eases in at the end
    if (far > AI.curve) {
      const a = tg.bend * Math.min(1, (far - AI.curve) / 200), c = Math.cos(a), s = Math.sin(a);
      [dx, dy] = [dx * c - dy * s, dx * s + dy * c];
    }
    const step = AI.accel * dt, ease = (from, to) => from + Math.max(-step, Math.min(step, to - from));
    tg.vx = ease(tg.vx, far ? dx / far * v : 0); tg.vy = ease(tg.vy, far ? dy / far * v : 0);
    tg.x += tg.vx * dt; tg.y += tg.vy * dt / deep;
    const speed = Math.hypot(tg.vx, tg.vy);
    tg.moving = speed > 12; tg.stepped = true;
    // the legs follow the ground covered (a bigger body strides longer), and run backwards when he backs up
    if (tg.moving) tg.walkT += (tg.vx * tg.facing < -12 ? -1 : 1) * speed * dt / (AI.speed * (tg.kind ? tg.kind.size : 1));
  }

  // Blinded: he only guesses where his target is, stumbles there and swings or shoots at the guess
  function guessAt(tg, h, dt) {
    if ((tg.guessT = (tg.guessT || 0) - dt) <= 0 || !tg.guess) {
      tg.guessT = .5 + Math.random() * .5;
      tg.guess = { x: h.x + (Math.random() * 2 - 1) * 160, y: Math.max(.56, Math.min(.87, h.y + (Math.random() * 2 - 1) * .1)) };
    }
    return tg.guess;
  }
  function grope(tg, h, dt) {
    const g = guessAt(tg, h, dt), dist = Math.abs(g.x - tg.x), bow = ranged(tg);
    if (Math.abs(g.x - tg.x) > 20) tg.facing = g.x > tg.x ? 1 : -1;
    if (tg.cool <= 0 && dist <= (bow ? gun(tg).range : AI.reach) && Math.abs(g.y - tg.y) <= (bow ? gun(tg).lane : AI.lane)) { tg.aim = h.id; set(tg, 'windup'); return; }
    move(tg, caster(tg) && dist < CAST.stand ? tg.x : g.x - tg.facing * (bow ? BOW.stand : AI.reach * .8), g.y + Math.sin(tg.stT * 9) * .035, dt);      // weaves
    tg.x = Math.max(60, Math.min(3740, tg.x)); tg.y = Math.max(.56, Math.min(.87, tg.y));
    if (tg.st !== 'recover' || tg.cool <= 0) { if (tg.st !== 'idle') set(tg, 'idle'); }
  }

  // env = { heroes, strike(tg, hero), shoot(tg) }
  function update(tg, dt, env) {
    tg.stepped = false;
    if (tg.boss) FRBoss.update(tg, dt, env, guessAt); else act(tg, dt, env);
    if (!tg.stepped) tg.vx = tg.vy = 0;      // anything but walking stops him at once
  }
  function act(tg, dt, env) {
    tg.stT += dt; tg.moving = false;
    if (tg.cool > 0) tg.cool -= dt * (tg.paraT > 0 ? .8 : 1);
    if (tg.stunT > 0) { set(tg, 'idle'); tg.aim = null; return; }      // Smite's stun breaks a wind-up
    if (tg.stagT > 0) { tg.stagT -= dt; return; }
    if (tg.calm) { if (tg.st !== 'idle') set(tg, 'idle'); if (tg.patrol && !(tg.sus > 0)) patrol(tg, dt); return; }      // stops while the "!" fills

    if (tg.st === 'windup') {
      if (tg.stT >= windupOf(tg)) {
        const aim = env.heroes.find(h => h.id === tg.aim);       // where he is now, not where he was
        if (ranged(tg)) { env.shoot(tg); tg.cool = gun(tg).rest; set(tg, 'recover'); return; }      // where he faced when it began
        if (tg.kind && tg.kind.area) { for (const h of env.heroes) if (!h.down && inReach(tg, h)) env.strike(tg, h); }      // an area swing hits every hero in front
        else if (aim && !aim.down && inReach(tg, aim)) env.strike(tg, aim);
        tg.cool = AI.recover * 100 / tg.spd; set(tg, 'recover');
      }
      return;
    }
    if (tg.st === 'flinch') { if (tg.stT < FRDebug.tune('flinch', AI.flinch)) return; set(tg, 'idle'); }

    const h = pick(tg, env.heroes);
    if (!h && tg.angry && env.heroes.some(o => o.hidden && !o.down)) { if (tg.st !== 'idle') set(tg, 'idle'); return; }      // lost sight: waits
    if (!h) { tg.angry = false; set(tg, 'idle'); move(tg, tg.hx, tg.hy, dt); if (tg.moving) tg.facing = tg.hx < tg.x ? -1 : 1; return; }
    tg.angry = true;
    if (tg.blindT > 0) { grope(tg, h, dt); return; }
    tg.guess = null;
    if (Math.abs(h.x - tg.x) > 6) tg.facing = h.x > tg.x ? 1 : -1;
    if (ranged(tg)) {
      const b = gun(tg);
      if (tg.go && gap <= 0) { gap = GROUP.gap; set(tg, 'windup'); return; }
      const d = Math.abs(h.x - tg.x), away = d < b.close;
      if (away) move(tg, tg.x - tg.facing * 100, h.y, dt, b.back);
      else move(tg, d > b.stand + 30 || (!caster(tg) && d < b.stand - 80) ? h.x - tg.facing * b.stand : tg.x, h.y, dt);
      tg.x = Math.max(60, Math.min(3740, tg.x));
      if (tg.st !== 'recover' || tg.cool <= b.rest - .2) set(tg, 'idle');
      return;
    }
    if (tg.spot && !(tg.go && gap <= 0)) {                                 // pressing in
      if (Math.abs(tg.spot.x - tg.x) > 60) tg.facing = tg.spot.x > tg.x ? 1 : -1;      // walks the way he faces
      move(tg, tg.spot.x, tg.spot.y, dt); if (tg.st !== 'recover' || tg.cool <= 0) set(tg, 'idle'); return;
    }
    const near = Math.abs(h.x - tg.x) <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane * .8;
    if (tg.go && near && gap <= 0) { gap = tg.rush ? GROUP.rushGap : GROUP.gap; tg.aim = h.id; set(tg, 'windup'); return; }
    const dist = Math.abs(h.x - tg.x), stand = AI.reach * .8;            // stop beside him; step back only when on top of him
    move(tg, dist > stand || dist < 40 ? h.x - tg.facing * stand : tg.x, h.y, dt);
    if (tg.st !== 'recover' || tg.cool <= 0) set(tg, 'idle');
  }

  // the warning on the whole body while winding up: orange-red pulsing faster and stronger, then one white blink. null = not winding up
  function warn(tg) {
    if (tg.boss) return FRBoss.warn(tg);
    if (tg.st !== 'windup') return null;
    const w = windupOf(tg), u = Math.min(1, tg.stT / w), left = w - tg.stT;
    const blink = left <= AI.blink && left > AI.blink - .08;
    const pulse = .5 - .5 * Math.cos(Math.PI * 2 * (2 * u + 3 * u * u));      // the pulses get quicker
    return { color: blink ? '#ffffff' : '#ff3b0a', a: blink ? .9 : .3 + .25 * u + .2 * pulse, lean: Math.min(1, tg.stT / .12), shake: Math.sin(tg.stT * 90) * (1 + 2 * u) };
  }

  // which animation to draw, its time and whether it loops; has(name) = the rig has it
  function pose(tg, has) {
    if (tg.boss) return FRBoss.pose(tg, has, POSE, IMPACT);
    if (caster(tg)) {      // the stick goes up and stays up, then swings forward as the orb leaves
      if (tg.st === 'windup') return ['taunt', Math.min(.2, tg.stT), false];
      if (tg.st === 'recover' && tg.stT < .3) return ['orbcast', Rig.dur(tg.id, 'orbcast') * .35 + tg.stT, false];      // forward as the orb leaves
    }
    if (ranged(tg) && !caster(tg) && (tg.st === 'windup' || tg.st === 'recover')) {      // draw, hold, let go
      const dur = Rig.dur(tg.id, 'draw');
      return ['draw', tg.st === 'windup' ? dur * .3 * Math.min(1, tg.stT / (windupOf(tg) * .6)) : dur * .65 + tg.stT, false];
    }
    if (tg.st === 'windup') {
      const w = windupOf(tg), held = Math.max(.01, w - AI.release);
      const lift = Math.min(.12, held);                            // the axe goes up fast, then stays up
      return ['attack', tg.stT < held ? POSE * Math.min(1, tg.stT / lift) : POSE + (IMPACT - POSE) * Math.min(1, (tg.stT - held) / AI.release), false];
    }
    if (tg.st === 'recover' && tg.stT < .2) return ['attack', IMPACT + tg.stT, false];
    if (tg.st === 'flinch' && has('hurt')) return ['hurt', tg.stT, false];
    if (tg.moving) { const an = has('walk') ? 'walk' : has('run') ? 'run' : null; if (an) { const d = Rig.dur(tg.id, an); return [an, (tg.walkT % d + d) % d, true]; } }
    return ['idle', tg.animT, true];
  }

  window.FREnemy = { move, STEALTH, rules, KINDS, GROUP, direct, clearPress, stats, reset, update, hurt, pose, warn, AI, REF, IMPACT };
})();
