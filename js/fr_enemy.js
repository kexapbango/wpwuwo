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
    release: 0.12,        // the last part of the wind-up, where the blow comes down
    recover: 0.7,
    flinch: 0.25,
  };
  const POSE = 0.15, IMPACT = 0.28;              // seconds into the rig's attack: held pose, and the moment it connects

  function stats(lv, tier) {
    const r = REF[tier - 1], atk = r.atk * (lv + 10) / 110, hp = r.hp * (lv + 5) / 105;
    return { hp: Math.round(atk * HITS_TO_KILL), atk: hp / HITS_TO_DIE / (1 - r.def) };
  }

  function reset(tg) { Object.assign(tg, { x: tg.hx, y: tg.hy, st: 'idle', stT: 0, cool: 0, aim: null, angry: false, moving: false }); }

  const set = (tg, st) => { tg.st = st; tg.stT = 0; };
  // heroes = [{ id, x, y, threat, down }]: the highest threat in notice range, then the nearest
  function pick(tg, heroes) {
    const range = tg.angry ? AI.notice * 2 : AI.notice;
    return heroes.filter(h => !h.down && Math.abs(h.x - tg.x) <= range)
      .sort((a, b) => b.threat - a.threat || Math.abs(a.x - tg.x) - Math.abs(b.x - tg.x))[0] || null;
  }
  // still in front of the blow: he does not turn during a wind-up
  const inReach = (tg, h) => { const d = (h.x - tg.x) * tg.facing; return d > -30 && d <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane; };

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
      const w = FRDebug.tune('windup', AI.windup);
      if (tg.stT >= w) {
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
    const near = Math.abs(h.x - tg.x) <= AI.reach && Math.abs(h.y - tg.y) <= AI.lane * .8;
    if (tg.cool <= 0 && near) { tg.aim = h.id; set(tg, 'windup'); return; }
    move(tg, h.x - tg.facing * AI.reach * .8, h.y, dt);              // stop beside him, not on him
    if (tg.st !== 'recover' || tg.cool <= 0) set(tg, 'idle');
  }

  // which animation to draw, its time and whether it loops; has(name) = the rig has it
  function pose(tg, has) {
    if (tg.st === 'windup') {
      const w = FRDebug.tune('windup', AI.windup), held = Math.max(.01, w - AI.release);
      return ['attack', tg.stT < held ? POSE * tg.stT / held : POSE + (IMPACT - POSE) * Math.min(1, (tg.stT - held) / AI.release), false];
    }
    if (tg.st === 'recover' && tg.stT < .2) return ['attack', IMPACT + tg.stT, false];
    if (tg.st === 'flinch' && has('hurt')) return ['hurt', tg.stT, false];
    if (tg.moving) { const an = has('walk') ? 'walk' : has('run') ? 'run' : null; if (an) return [an, tg.animT, true]; }
    return ['idle', tg.animT, true];
  }

  window.FREnemy = { stats, reset, update, hurt, pose, AI, REF };
})();
