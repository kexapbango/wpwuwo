// Free Roam combat rules in real time (FREEROAM 1 and 4). Numbers come from the hero build (heroBase) and the Free Roam enemy stats (js/freeroam/fr_enemy.js);
// damage, defense, penetration and domain functions are the ones in js/adventure/combat.js and js/heroes/domains.js. freeroam.js draws what `view` is told.
// Loaded before js/freeroam/freeroam.js. Never touches the Adventure save (S.hp, S.run).
(function () {
  const FR = {
    ROUND: 1.5,          // seconds that stand for one turn-based round
    FIGHT_END: 5,        // seconds without a hit (either way) before the fight counts as over
    COMBO_GAP: 0.18,
    GUARD: 0.5, GUARD_CD: 1, REVIVE: 3,
    COMBO_MUL: 0.5,                                      // a combo hit: this share of the hit it follows
    SLOW: { max: .5, time: 2 },   // a new slow restarts the time [DRAFT time]
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  function create(view) {
    const F = { h: null, p: null, hp: 0, down: 0, attacks: 0, opened: false, resolve: 0, idle: 99, rgnT: 0, hitBack: false, k: {}, queue: [] };
    const later = (sec, fn) => F.queue.push({ t: sec, fn });
    const allTargets = view.targets;

    function stats(h) {
      let rank = 0;
      const p = FRDebug.withRank(h.id, () => { const a = (S.up[h.id] || {}).ab; if (h.skill) rank = a ? a.u : 1; return heroBase(h); });   // [DRAFT] rank 1 until ranks can be bought
      if (rank) FRSkills.KITS.find(k => k.stat === h.skill).build(p, Math.min(5, rank));      // a hero whose ability ranks aren't in UP_ABILITY yet
      limitStats(p); p.dom = domsOf(h);
      return FRDebug.player(h.id, p);
    }
    const level = () => FRDebug.level(FRDebug.heroLv(F.h.id));      // dummies match the hero's level unless Debug sets one

    // an enemy or a dummy: the Free Roam numbers for its level and tier (js/freeroam/fr_enemy.js), no DEF, resistances or domain
    function dress(tg) {
      const lv = level(), tier = FRDebug.tier();
      Object.assign(tg, { lv, tier, dom: [], def: 0, mdef: 0, dtype: 'phys', spd: 100, combo: 0, resil: 0, eres: 0, dodge: 0 }, FREnemy.stats(lv, tier));
      const k = tg.kind;      // a group variant
      if (k) Object.assign(tg, { hp: Math.round(tg.hp * k.hp), atk: tg.atk * k.atk, spd: 100 * k.spd, windup: k.windup });
      FRDebug.dummy(tg);
      revive(tg);
    }
    function revive(tg) { Object.assign(tg, { curHp: tg.hp, dead: false, stunT: 0, vulnT: 0, paraT: 0, blindT: 0, slow: 0, slowT: 0, burn: null, swingCd: 0.6, swingT: 0 }); if (tg.ai) FREnemy.reset(tg); }

    function endFight() { F.attacks = 0; F.opened = false; F.rgnT = 0; hook('endFight'); }
    function reset(h, targets) {
      F.h = h; F.p = stats(h); F.hp = F.p.maxhp; F.down = 0; F.guard = F.guardCd = 0; F.idle = 99; F.stealth = 0; F.healT = 0; F.skillCd = F.enhT = 0; F.k = {}; F.queue.length = 0; endFight();
      targets.forEach(dress);
    }
    const touch = () => { F.idle = 0; };
    // group = the attack, skill or enemy blow this healing belongs to; its heals add up in one number
    function heal(v, group = F.taking) {
      const got = Math.min(F.p.maxhp - F.hp, Math.round(v));
      if (got > 0 && F.hp > 0) { F.hp += got; FRTotals.show(group, 'heal', got, '+' + got, '#7be07b', false, view.heroFloat); if (F.h.id === 'ranger3') F.healT = FRVfx.TICK; }      // the Warden's tick
    }
    function damage(tg, dmg, text, color, big, dir, group) {
      if (tg.dead) return;
      const ambush = !!tg.calm;      // he has not noticed anyone yet
      if (ambush) { const more = Math.round(dmg * FREnemy.STEALTH.mul); text = 'Ambush ' + String(text).replace(String(dmg), String(more)); dmg = more; }
      if (tg.parryT > 0) { const more = Math.round(dmg * FRBoss.RULE.bonus); text = String(text).replace(String(dmg), String(more)); dmg = more; }      // a parried boss
      tg.curHp = Math.max(0, tg.curHp - dmg);
      view.hurtTarget(tg, dir, big);
      FRTotals.show(group, tg, dmg, String(text), color, big, (t, col, b) => view.float(tg, t, col, b));
      if (tg.curHp <= 0) view.killTarget(tg);
      touch();
    }
    // burn damage: no flinch, hit stop or hit count
    function sear(tg, dmg, big) {
      if (tg.dead) return;
      if (tg.parryT > 0) dmg = Math.round(dmg * FRBoss.RULE.bonus);
      tg.curHp = Math.max(0, tg.curHp - dmg);
      if (big) Object.assign(tg, { flash: 0.9, angry: true });
      view.float(tg, String(dmg), DMG_COL[F.p.atype], big);
      if (tg.curHp <= 0) view.killTarget(tg);
      touch();
    }
    // the burst: all of it on the burning enemy, a share on those close by (no stacks to them)
    function burst(p, main) {
      const R = FRBurn.RULE, spot = { x: main.x, y: main.y };
      view.burstFx(spot);
      if (p.devour && F.skillCd > 0) F.skillCd = Math.max(0, F.skillCd - p.devour);      // Devour
      for (const t of allTargets) if (!t.dead && (t === main || FRBurn.near(spot, t))) sear(t, FRBurn.amount(p, t, FRBurn.full() * (t === main ? 1 : R.area), t === main || !!t.burn), t === main);
    }

    // ---- your attacks ----
    // one basic shot; free = { mul } for a Shadow Step knife: a skill (no shot count, combo or Opening Shot)
    function shot(free) {
      const p = F.p, s = { group: {}, atk: p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk, pen: penOf(p, p.atype), charged: false, free: !!free, skill: !!free, roll: rand(.9, 1.1) };
      if (free) s.atk *= free.mul;
      else {
        F.attacks++;
        hook('onShot', s);
        if (!F.opened) s.opening = p.opening;                  // Opening Shot: until the first hit of the fight lands
      }
      if (!free) s.atk *= FRAttacks.of(F.h).dmg;
      s.crit = s.charged || Math.random() < p.crit;
      return s;
    }
    function land(s, tg, dir) {
      if (tg.dead || F.down) return;
      const p = F.p;
      if (missed(tg, p)) return;
      let atk = s.atk * (s.crit ? p.critDmg : 1);
      if (s.opening) atk *= 1 + s.opening;
      let dmg = Math.max(1, Math.round(reduceT(atk * s.roll, tg.def, tg.mdef, p.atype, s.pen) * domOut(p, tg) * (p.shadow && (s.back || tg.facing === dir) ? 1 + p.shadow.back + (s.stab || 0) : 1) * (s.skill && tg.vulnT > 0 ? 1.2 : 1) * (tg.burn ? 1 + (p.prey || 0) : 1)));
      if (s.echo) dmg = Math.max(1, Math.round(dmg * FR.COMBO_MUL));
      if (!s.free && !s.echo) F.opened = true;
      damage(tg, dmg, dmg + (s.crit ? '!' : '') + domTag(), DMG_COL[p.atype], s.crit && 'crit', dir, s.group);
      if (p.steal) heal(dmg * p.steal, s.group);
      if (s.slow && !s.echo) slow(tg, s.slow);      // a combo hit triggers nothing
      if (s.burn && !s.echo) kindle(tg, p);
    }
    // enemy Evasion less your Accuracy
    function missed(tg, p) { const m = Math.random() < tg.dodge - (p.acc || 0); if (m) view.float(tg, 'Miss!', '#9fe3ff'); return m; }
    // one burn stack from the build p; the hit on a full set bursts it
    function kindle(tg, p) {
      if (tg.dead) return;
      if (Math.random() < tg.eres) view.float(tg, 'Resisted!', '#9fe3ff');
      else if (FRBurn.ignite(tg, p)) burst(p, tg);
    }
    function slow(tg, v) { if (!tg.dead) Object.assign(tg, { slow: Math.min(FR.SLOW.max, tg.slow + v), slowT: FR.SLOW.time }); }
    // a dash cancels the attack: what has not landed or left the hand never does. live() taken at the press tells whether it was cancelled
    const live = () => { const n = F.cuts | 0; return () => (F.cuts | 0) === n; };
    const cut = () => { F.cuts = (F.cuts | 0) + 1; };
    // a pressed attack: the shot, then a combo roll per extra hit. A combo hit repeats that shot at half: same charge, crit and roll
    function attack() {
      if (F.down) return;
      if (hook('onAttack')) return;
      const s = shot(), on = live();
      view.launch(s);
      for (let c = 0; c < F.p.comboMax && Math.random() < F.p.combo; c++) later(FR.COMBO_GAP * (c + 1), () => { if (!on()) return; view.heroFloat('Combo!', '#7fd8ff'); view.launch(Object.assign({}, s, { echo: true })); });
    }

    // ---- hero kit (js/freeroam/fr_skills.js): its skill button and passive hooks ----
    const c = { F, missed, later, touch, heal, shot, land, launch: s => view.launch(s), counter: (s, tg) => view.counter(s, tg), damage, smiteFx: (spot, judge) => view.smiteFx(spot, judge), pillarFx: (spot, onHit) => view.pillarFx(spot, onHit), all: allTargets, blink: range => view.blink ? view.blink(range) : null, floatOn: (tg, text, color) => view.float(tg, text, color), float: (text, color) => view.heroFloat(text, color) };
    const kit = () => FRSkills.of(F.p);
    const hook = (name, ...a) => { const k = kit(); return k && k[name] ? k[name](c, ...a) : undefined; };
    const skillReady = () => { const k = kit(); return !!k && !(F.skillCd > 0) && !F.down && (!k.skill.ready || k.skill.ready(c)); };
    // the press: env = { foes, x, by }; the cooldown starts here
    function cast(env) {
      if (!skillReady()) return false;
      const sk = kit().skill;
      const group = {};      // every hit and heal of this cast, however late, adds up together
      const own = { shot: free => Object.assign(shot(free), { group }), damage: (t, d, text, color, big, dir) => damage(t, d, text, color, big, dir, group), heal: v => heal(v, group) };
      if (sk.cast(Object.assign({}, c, own, env)) === false) return false;      // nothing to cast on: no cooldown
      if (!sk.cdAfter) F.skillCd = sk.cd;
      return true;
    }
    const haste = () => hook('haste') || 1;

    // ---- a dummy hits you ----
    function enemyHit(tg) {
      F.taking = {};      // what you heal from this blow adds up in one number
      blow(tg);
      F.taking = null;
    }
    function blow(tg) {
      if (tg.dead || F.down || F.guard > 0 || view.safe()) return;      // a dash or the moment after a hit cannot be hit
      const p = F.p; touch();
      const sure = !!hook('evades');
      if (sure || Math.random() < p.dodge) {
        view.heroFloat('Miss!', '#9fe3ff'); view.heroDodge();
        if (p.swChance && Math.random() < p.swChance) heal(tg.atk * p.swHeal);
        hook('onHit');
        hook('onDodge', tg, sure);
        return;
      }
      const raw = tg.atk * (tg.paraT > 0 ? .8 : 1) * rand(.9, 1.1);
      const up = hook('defUp') || 1;
      let dmg = reduceT(raw, p.def + up - 1, p.mdef + up - 1, tg.dtype, 0) * p.dmgTaken * (1 - p.dr) * domIn(tg, p);
      const blocked = Math.random() < p.block; if (blocked) dmg *= .5;
      if (p.lastStand && F.hp < p.maxhp * .5) dmg *= 1 - p.lastStand;
      dmg = Math.max(1, Math.round(dmg));
      F.hp = Math.max(0, F.hp - dmg);
      view.heroFloat('-' + dmg + (blocked ? ' Block' : '') + domTag(), blocked ? '#9fd0ff' : '#ffffff');
      view.heroHurt(dmg > p.maxhp * .15);
      if (!(F.guardCd > 0)) { F.guard = FRDebug.tune('guard', FR.GUARD); F.guardCd = FRDebug.tune('guardCd', FR.GUARD_CD); }      // the cooldown runs from the start of the protection
      hook('onHit');
      if (F.hp > 0 && p.swChance && Math.random() < p.swChance) heal(raw * p.swHeal);      // Second Wind
      if (p.thorns) {
        const back = Math.max(1, Math.round(dmg * p.thorns * p.dealMul));
        damage(tg, back, String(back), DMG_COL[F.p.atype], false, 0);
        hook('onThorns', back);
      }
      if (F.hp <= 0) { F.down = FR.REVIVE; F.queue.length = 0; view.heroDown(); }
    }

    // ---- clock ----
    // inReach(tg) = the hero stands where this dummy can hit; swing(tg) = play its attack
    function update(dt, targets, inReach) {
      F.idle += dt;
      if (F.skillCd > 0) F.skillCd = Math.max(0, F.skillCd - dt);
      hook('tick', dt);
      if (F.guard > 0) F.guard = Math.max(0, F.guard - dt);
      if (F.guardCd > 0) F.guardCd -= dt;
      if (F.healT > 0) F.healT -= dt;
      if (F.idle >= FR.FIGHT_END && (F.attacks || F.k.stacks || F.opened)) endFight();
      if (F.down) {
        F.down = Math.max(0, F.down - dt);
        if (!F.down) { F.hp = F.p.maxhp; F.idle = 99; endFight(); view.heroUp(); }
      } else if (F.p.rgn && F.idle < FR.FIGHT_END && (F.rgnT += dt) >= FR.ROUND) { F.rgnT = 0; heal(F.p.maxhp * F.p.rgn); }
      for (let i = F.queue.length - 1; i >= 0; i--) {
        const q = F.queue[i]; if (!q || (q.t -= dt) > 0) continue;
        F.queue.splice(i, 1); q.fn();
      }
      for (const tg of targets) {
        if (tg.dead) continue;
        for (const k of ['stunT', 'vulnT', 'paraT', 'blindT', 'tauntT', 'slowT']) if (tg[k] > 0) tg[k] = Math.max(0, tg[k] - dt);
        if (!tg.slowT) tg.slow = 0;
        FRBurn.step(tg, dt, dmg => sear(tg, dmg));
        if (tg.dead) continue;
        if (tg.swingCd > 0) tg.swingCd -= dt * (tg.paraT > 0 ? .8 : 1) * (1 - tg.slow);
        if (tg.ai || !F.hitBack || F.down || tg.stunT > 0 || tg.swingCd > 0 || F.stealth > 0 || !inReach(tg)) continue;
        tg.swingCd = FR.ROUND * 100 / tg.spd;
        const one = () => {
          if (tg.dead || tg.stunT > 0 || F.down) return;
          view.swing(tg);
          later(tg.id === 'goblin' || tg.id === 'orc' ? FREnemy.IMPACT : 0.28, () => {
            if (tg.dead || !inReach(tg)) return;
            if (tg.blindT > 0 && Math.random() < T.BLIND_MISS) view.float(tg, 'Blinded!', '#e8e8f0');
            else enemyHit(tg);
          });
        };
        one();
        if (Math.random() < tg.combo) later(0.55, one);
      }
    }

    // one line for the HUD: what your ability is doing
    function abilityText() {
      const p = F.p;
      if (kit()) return hook('text');
      return F.h.ab ? UP_ABILITY[F.h.ab].name + ': rank 0' : '';
    }
    const attackTime = () => FRAttacks.of(F.h).time / (F.p.aspd * haste());

    return Object.assign(F, { live, cut, sear, kindle, reset, dress, revive, attack, land, enemyHit, kit, cast, skillReady, haste, update, abilityText, attackTime, level });
  }

  window.FRFight = { create, FR };
})();
