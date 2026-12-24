// Free Roam enemies: their stats and how they act (GAME_DESIGN 15). fr_combat.js takes the stats from stats(); freeroam.js calls update() and draws the state.
// Loaded before js/fr_combat.js and js/freeroam.js.
(function () {
  // The reference hero at level 100 (the Forest Archer), by tier: 1 level only, 2 every upgrade without gear, 3 with gear. ATK, HP, DEF blocked share.
  const REF = [{ atk: 414, hp: 1333, def: .05 }, { atk: 1045, hp: 2858, def: .13 }, { atk: 2100, hp: 6500, def: .24 }];
  const HITS_TO_KILL = 3.5, HITS_TO_DIE = 8;      // plain hits, no crit or ability [DRAFT]

  const AI = {
    notice: 420,          // px along the road
    speed: 170,           // px/s at Speed 100
    depth: 0.22,          // lane depth per second (share of the screen height)
    reach: 105, lane: 0.06,
    windup: 0.5,          // seconds from the tell to the hit
    release: 0.05,        // the last part of the wind-up, where the axe comes down
    blink: 0.2,           // the white blink starts this long before the hit
    recover: 0.7,
    flinch: 0.25,
  };
  // group variants against the basic Goblin: HP, damage, speed, wind-up, size, colour
  const KINDS = {
    fast:  { name: 'Fast Goblin', hp: .6, atk: .7, spd: 1.5, windup: .4, size: .85, tint: '#ffd000' },
    hard:  { name: 'Hard Goblin', hp: 1, atk: 1.8, spd: .9, windup: .65, size: 1, tint: '#9a35d6' },
    heavy: { name: 'Heavy Goblin', hp: 2.5, atk: 1, spd: .6, windup: .6, size: 1.25, tint: '#6d86a6' },
  };
  // max = attackers per hero; gap = seconds between two wind-ups starting; hold = a turn with no swing is passed on; ring = waiting distance; wake = a noticing enemy alerts others this close
  const GROUP = { max: 2, gap: 0.35, hold: 3, ring: 190, ringStep: 80, wake: 400 };
  const windupOf = tg => FRDebug.tune('windup', tg.windup || AI.windup);
  let gap = 0, clock = 0;
  const POSE = 0.1, IMPACT = 0.14;               // seconds into the rig's attack: axe raised (held), and axe down

  function stats(lv, tier) {
    const r = REF[tier - 1], atk = r.atk * (lv + 10) / 110, hp = r.hp * (lv + 5) / 105;
    return { hp: Math.round(atk * HITS_TO_KILL), atk: hp / HITS_TO_DIE / (1 - r.def) };
  }

  function reset(tg) { Object.assign(tg, { x: tg.hx, y: tg.hy, st: 'idle', stT: 0, cool: 0, aim: null, angry: false, moving: false, turn: false, turnT: 0, wait: Math.random(), swung: false, spot: null, side: 0 }); }

  const set = (tg, st) => { tg.st = st; tg.stT = 0; };
  // heroes = [{ id, x, y, threat, down }]: the highest threat in notice range, then the nearest
  function pick(tg, heroes) {
    const range = tg.angry ? AI.notice * 2 : AI.notice;
    return heroes.filter(h => !h.down && Math.abs(h.x - tg.x) <= range)
      .sort((a, b) => b.threat - a.threat || Math.abs(a.x - tg.x) - Math.abs(b.x - tg.x))[0] || null;
  }
  // still in front of the blow: he does not turn during a wind-up
  const inReach = (tg, h) => { const d = (h.x - tg.x) * tg.facing; return d > -30 && d <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane; };

  // who may attack and where the others wait; call once a frame, before update(). view = { l, r } of the screen
  function direct(list, dt, heroes, view) {
    clock += dt; gap -= dt;
    const foes = list.filter(t => t.ai && !t.dead);
    for (const a of foes) if (a.angry) for (const b of foes) if (Math.abs(a.x - b.x) < GROUP.wake && heroes.some(h => !h.down)) b.angry = true;
    for (const t of foes) { t.goal = pick(t, heroes); t.spot = null; t.wait += dt; t.seen = t.x > view.l + 20 && t.x < view.r - 20; }
    for (const h of heroes) {
      const mine = foes.filter(t => t.goal === h), crowd = mine.length > GROUP.max;
      for (const t of mine) {
        if (!crowd) { t.turn = true; t.turnT = 0; t.swung = false; t.side = 0; continue; }
        if (!t.turn) continue;
        t.turnT += dt;
        if (t.stunT > 0 || (t.swung && t.st !== 'recover' && t.st !== 'windup') || (t.turnT > GROUP.hold && t.st !== 'windup')) { t.turn = t.swung = false; t.wait = 0; t.side = 0; }
      }
      if (!crowd) continue;
      // turns: the longest waiting, nearer first
      const score = t => t.wait - Math.abs(t.x - h.x) / 300;
      const next = mine.filter(t => !t.turn && t.seen && !(t.stunT > 0) && t.cool <= 0).sort((a, b) => score(b) - score(a));
      for (let n = mine.filter(t => t.turn).length; n < GROUP.max && next.length; n++) {
        const t = next.shift(), other = mine.find(o => o.turn);
        t.turn = true; t.turnT = 0; t.side = other ? -(other.side || Math.sign(other.x - h.x) || 1) : Math.sign(t.x - h.x) || 1;
      }
      // waiting spots on both sides of the hero, drifting so nobody stands still, kept on screen
      const count = { '-1': 0, 1: 0 };
      mine.filter(t => !t.turn).forEach((t, i) => {
        let s = t.side || Math.sign(t.x - h.x) || 1;
        if (count[s] > count[-s]) s = -s;
        const lo = view.l + 45, hi = view.r - 45, r = GROUP.ring + (i % 2) * GROUP.ringStep;
        if ((h.x + s * r < lo || h.x + s * r > hi) && h.x - s * r >= lo && h.x - s * r <= hi) s = -s;
        t.side = s; count[s]++;
        const seed = list.indexOf(t) * 2.1;
        t.spot = {
          x: Math.max(lo, Math.min(hi, h.x + s * r + Math.sin(clock * 1.1 + seed) * 35)),
          y: Math.max(.57, Math.min(.86, h.y + [-.09, .09, 0][i % 3] + Math.sin(clock * 1.7 + seed) * .045)),
        };
      });
    }
    // no standing inside each other
    for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) {
      const a = foes[i], b = foes[j];
      if (Math.abs(a.x - b.x) > 55 || Math.abs(a.y - b.y) > .04) continue;
      const sx = a.x < b.x ? -1 : 1, sy = a.y < b.y ? -1 : 1;
      for (const [t, k] of [[a, 1], [b, -1]]) if (t.st !== 'windup' && !(t.stunT > 0)) { t.x += sx * k * 50 * dt; t.y = Math.max(.57, Math.min(.86, t.y + sy * k * .05 * dt)); }
    }
  }

  // a hit flinches him, but never breaks a wind-up (an attack every 0.6 s would lock him)
  function hurt(tg) {
    tg.angry = true;
    if (tg.st !== 'windup') set(tg, 'flinch');
  }

  function move(tg, x, y, dt) {
    const k = tg.spd / 100 * (tg.paraT > 0 ? .8 : 1);
    const dx = x - tg.x, dy = y - tg.y, mx = AI.speed * k * dt, my = AI.depth * k * dt;
    tg.moving = Math.abs(dx) > 4 || Math.abs(dy) > .006;
    tg.x += Math.max(-mx, Math.min(mx, dx));
    tg.y += Math.max(-my, Math.min(my, dy));
  }

  // env = { heroes, strike(tg, hero) }
  function update(tg, dt, env) {
    tg.stT += dt; tg.moving = false;
    if (tg.cool > 0) tg.cool -= dt * (tg.paraT > 0 ? .8 : 1);
    if (tg.stunT > 0) { set(tg, 'idle'); tg.aim = null; return; }      // Smite's stun breaks a wind-up

    if (tg.st === 'windup') {
      if (tg.stT >= windupOf(tg)) {
        tg.swung = true;
        const aim = env.heroes.find(h => h.id === tg.aim);       // where he is now, not where he was
        if (aim && !aim.down && inReach(tg, aim)) env.strike(tg, aim);
        tg.cool = AI.recover * 100 / tg.spd; set(tg, 'recover');
      }
      return;
    }
    if (tg.st === 'flinch') { if (tg.stT < FRDebug.tune('flinch', AI.flinch)) return; set(tg, 'idle'); }

    const h = pick(tg, env.heroes);
    if (!h) { tg.angry = false; set(tg, 'idle'); move(tg, tg.hx, tg.hy, dt); if (tg.moving) tg.facing = tg.hx < tg.x ? -1 : 1; return; }
    tg.angry = true;
    tg.facing = h.x >= tg.x ? 1 : -1;
    if (tg.spot) {                                                       // waiting for a turn
      if (Math.abs(tg.spot.x - tg.x) > 60) tg.facing = tg.spot.x > tg.x ? 1 : -1;      // walks the way he faces
      move(tg, tg.spot.x, tg.spot.y, dt); if (tg.st !== 'recover' || tg.cool <= 0) set(tg, 'idle'); return;
    }
    const near = Math.abs(h.x - tg.x) <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane * .8;
    if (tg.cool <= 0 && near && tg.turn && tg.seen && gap <= 0) { gap = GROUP.gap; tg.aim = h.id; set(tg, 'windup'); return; }
    const dist = Math.abs(h.x - tg.x), stand = AI.reach * .8;            // stop beside him; step back only when on top of him
    move(tg, tg.side ? h.x + tg.side * stand : dist > stand || dist < 40 ? h.x - tg.facing * stand : tg.x, h.y, dt);
    if (tg.st !== 'recover' || tg.cool <= 0) set(tg, 'idle');
  }

  // the warning on the whole body while winding up: orange-red pulsing faster and stronger, then one white blink. null = not winding up
  function warn(tg) {
    if (tg.st !== 'windup') return null;
    const w = windupOf(tg), u = Math.min(1, tg.stT / w), left = w - tg.stT;
    const blink = left <= AI.blink && left > AI.blink - .08;
    const pulse = .5 - .5 * Math.cos(Math.PI * 2 * (2 * u + 3 * u * u));      // the pulses get quicker
    return { color: blink ? '#ffffff' : '#ff3b0a', a: blink ? .9 : .3 + .25 * u + .2 * pulse, lean: Math.min(1, tg.stT / .12), shake: Math.sin(tg.stT * 90) * (1 + 2 * u) };
  }

  // which animation to draw, its time and whether it loops; has(name) = the rig has it
  function pose(tg, has) {
    if (tg.st === 'windup') {
      const w = windupOf(tg), held = Math.max(.01, w - AI.release);
      const lift = Math.min(.12, held);                            // the axe goes up fast, then stays up
      return ['attack', tg.stT < held ? POSE * Math.min(1, tg.stT / lift) : POSE + (IMPACT - POSE) * Math.min(1, (tg.stT - held) / AI.release), false];
    }
    if (tg.st === 'recover' && tg.stT < .2) return ['attack', IMPACT + tg.stT, false];
    if (tg.st === 'flinch' && has('hurt')) return ['hurt', tg.stT, false];
    if (tg.moving) { const an = has('walk') ? 'walk' : has('run') ? 'run' : null; if (an) return [an, tg.animT, true]; }
    return ['idle', tg.animT, true];
  }

  window.FREnemy = { KINDS, GROUP, direct, stats, reset, update, hurt, pose, warn, AI, REF, IMPACT };
})();
