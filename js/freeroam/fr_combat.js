// Free Roam combat rules in real time (FREEROAM 1 and 4). Numbers come from the hero build (heroBase) and the Free Roam enemy stats (js/freeroam/fr_enemy.js);
// damage, defense, penetration and domain functions are the ones in js/adventure/combat.js and js/heroes/domains.js. freeroam.js draws what `view` is told.
// Loaded before js/freeroam/freeroam.js. Never touches the Adventure save (S.hp, S.run).
(function () {
  const FR = {
    ROUND: 1.5,          // seconds that stand for one turn-based round
    ATK_TIME: 0.6,       // seconds per basic attack at 100% Attack Speed
    FIGHT_END: 5,        // seconds without a hit (either way) before the fight counts as over
    COMBO_GAP: 0.18,
    SMITE_CD: 8, SMITE_STUN: 1.5, SMITE_DEBUFF: 4.5, SMITE_RANGE: 560,
    // [DRAFT] half width along the road and depth. Inside r / judge: all of it. Out to the outer size: half damage, stun and debuffs
    SMITE_AREA: { r: 115, judge: 175, ry: .09, outer: 200, outerJudge: 300, outerRy: .14 },
    GUARD: 0.5, GUARD_CD: 1, REVIVE: 3,
    TAUNT_CD: 12, TAUNT_TIME: 4, TAUNT_HITS: 3, TAUNT_GAP: .2,      // Blade Warden: each hit is 100% ATK
    RUSH_CD: 7, RUSH_TIME: 4, RUSH: .3,                             // Archer: attack and movement speed
    COMBO_MUL: 0.5,                                      // a combo hit: this share of the hit it follows
    SHADOW_TIME: 3, SHADOW_CD: 3, SHADOW_CUT: 1,         // active Shadow Step [DRAFT time]; CUT: each counter during the cooldown
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  function create(view) {
    const F = { h: null, p: null, hp: 0, down: 0, attacks: 0, opened: false, resolve: 0, idle: 99, rgnT: 0, smiteCd: 0, smiteFail: false, hitBack: false, queue: [] };
    const later = (sec, fn) => F.queue.push({ t: sec, fn });

    function stats(h) {
      const p = FRDebug.withRank(h.id, () => heroBase(h));
      p.maxhp = Math.round(p.maxhp); p.spd = Math.max(10, p.spd); p.aspd = Math.max(.2, p.aspd); p.dom = domsOf(h);
      p.dres = Math.min(DOMR.cap, p.dres); p.steal = Math.min(.2, p.steal); p.vamp = Math.min(.2, p.vamp);
      return FRDebug.player(h.id, p);
    }
    const level = () => FRDebug.level(FRDebug.heroLv(F.h.id));      // dummies match the hero's level unless Debug sets one

    // an enemy or a dummy: the Free Roam numbers for its level and tier (js/freeroam/fr_enemy.js), no DEF, resistances or domain
    function dress(tg) {
      const lv = level(), tier = FRDebug.tier();
      Object.assign(tg, { lv, tier, dom: [], def: 0, mdef: 0, dtype: 'phys', spd: 100, combo: 0, resil: 0, eres: 0 }, FREnemy.stats(lv, tier));
      const k = tg.kind;      // a group variant
      if (k) Object.assign(tg, { hp: Math.round(tg.hp * k.hp), atk: tg.atk * k.atk, spd: 100 * k.spd, windup: k.windup });
      FRDebug.dummy(tg);
      revive(tg);
    }
    function revive(tg) { Object.assign(tg, { curHp: tg.hp, dead: false, stunT: 0, vulnT: 0, paraT: 0, blindT: 0, swingCd: 0.6, swingT: 0 }); if (tg.ai) FREnemy.reset(tg); }

    function endFight() { F.attacks = 0; F.opened = false; F.resolve = 0; F.rgnT = 0; }
    function reset(h, targets) {
      F.h = h; F.p = stats(h); F.hp = F.p.maxhp; F.down = 0; F.guard = F.guardCd = 0; F.idle = 99; F.smiteCd = 0; F.smiteFail = false; F.stealth = F.stealthCd = 0; F.skillCd = F.rushT = 0; F.queue.length = 0; endFight();
      targets.forEach(dress);
    }
    const touch = () => { F.idle = 0; };
    function heal(v) {
      const got = Math.min(F.p.maxhp - F.hp, Math.round(v));
      if (got > 0 && F.hp > 0) { F.hp += got; view.heroFloat('+' + got, '#7be07b'); }
    }
    function damage(tg, dmg, text, color, big, dir) {
      if (tg.dead) return;
      tg.curHp = Math.max(0, tg.curHp - dmg);
      view.hurtTarget(tg, dir, big);
      view.float(tg, text, color, big);
      if (tg.curHp <= 0) view.killTarget(tg);
      touch();
    }

    // ---- your attacks ----
    // one basic shot; free = { mul } for a Shadow Step knife: a skill (no shot count, combo or Opening Shot)
    function shot(free) {
      const p = F.p, s = { atk: p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk, pen: penOf(p, p.atype), charged: false, free: !!free, skill: !!free, roll: rand(.9, 1.1) };
      if (free) s.atk *= free.mul;
      else {
        F.attacks++;
        if (p.eagle && F.attacks % p.eagle.n === 0) {          // Eagle Eye
          s.charged = true; s.pen += p.chpen; s.atk *= (1 + p.eagle.mul) * (1 + p.deadEye);
          view.heroFloat('Eagle Eye!', '#ffd23f');
        }
        if (!F.opened) s.opening = p.opening;                  // Opening Shot: until the first hit of the fight lands
      }
      s.crit = s.charged || Math.random() < p.crit;
      return s;
    }
    function land(s, tg, dir) {
      if (tg.dead || F.down) return;
      const p = F.p;
      let atk = s.atk * (s.crit ? p.critDmg : 1);
      if (s.opening) atk *= 1 + s.opening;
      let dmg = Math.max(1, Math.round(reduceT(atk * s.roll, tg.def, tg.mdef, p.atype, s.pen) * domOut(p, tg) * (s.skill && tg.vulnT > 0 ? 1.2 : 1)));
      if (s.echo) dmg = Math.max(1, Math.round(dmg * FR.COMBO_MUL));
      if (!s.free && !s.echo) F.opened = true;
      damage(tg, dmg, dmg + (s.crit ? '!' : '') + domTag(), s.crit ? '#ffd23f' : '#ffffff', s.crit, dir);
      if (p.steal) heal(dmg * p.steal);
    }
    // a pressed attack: the shot, then a combo roll per extra hit. A combo hit repeats that shot at half: same charge, crit and roll
    function attack() {
      if (F.down) return;
      if (F.stealth > 0) { endStealth(); ambush(); return; }      // out of hiding: only the knives
      const s = shot();
      view.launch(s);
      for (let c = 0; c < F.p.comboMax && Math.random() < F.p.combo; c++) later(FR.COMBO_GAP * (c + 1), () => { view.heroFloat('Combo!', '#7fd8ff'); view.launch(Object.assign({}, s, { echo: true })); });
    }

    // ---- Shadow Step, active (Knife Scout) ----
    const shadowReady = () => !!F.p.shadow && !(F.stealth > 0) && !(F.stealthCd > 0) && !F.down;
    function shadow() {
      if (!shadowReady()) return false;
      F.stealth = FR.SHADOW_TIME; view.heroFloat('Hidden', '#c9a8ff');
      return true;
    }
    function endStealth() { F.stealth = 0; F.stealthCd = FR.SHADOW_CD; }
    const knives = () => F.p.shadow.lo + Math.floor(Math.random() * (F.p.shadow.hi - F.p.shadow.lo + 1));
    function ambush() {
      view.heroFloat('Shadow Step!', '#c9a8ff');
      for (let i = 0, n = knives(); i < n; i++) later(i * 0.12, () => view.launch(shot({ mul: F.p.shadow.mul })));
    }

    // ---- Taunt (Blade Warden) and Rush (Archer); cooldowns start on the press ----
    const tauntReady = () => !!F.p.resolve && !(F.skillCd > 0) && !F.down;
    // foes = the enemies on screen; by = the hero's id as enemies know him
    function taunt(foes, x, by) {
      if (!tauntReady()) return false;
      F.skillCd = FR.TAUNT_CD; touch();
      const list = foes.filter(t => !t.dead);
      list.forEach(t => Object.assign(t, { tauntT: FR.TAUNT_TIME, taunter: by, angry: true }));
      view.heroFloat('Taunt!', '#ffb27f');
      for (let i = 0; i < FR.TAUNT_HITS; i++) later(i * FR.TAUNT_GAP, () => list.forEach(t => land(shot({ mul: 1 }), t, t.x >= x ? 1 : -1)));
      return true;
    }
    const rushReady = () => !!F.p.eagle && !(F.skillCd > 0) && !F.down;
    function rush() {
      if (!rushReady()) return false;
      F.skillCd = FR.RUSH_CD; F.rushT = FR.RUSH_TIME; view.heroFloat('Rush!', '#9dffb0');
      return true;
    }
    const haste = () => F.rushT > 0 ? 1 + FR.RUSH : 1;

    // ---- Smite (3rd Oracle) ----
    const smiteReady = () => !!F.p.smite && F.smiteCd <= 0 && !F.down;
    function smite(x, y, facing, targets, area = targets) {
      if (!smiteReady()) return false;
      const p = F.p;
      const near = targets.filter(t => !t.dead && Math.abs(t.x - x) < FR.SMITE_RANGE)
        .sort((a, b) => (((a.x - x) * facing < 0) - ((b.x - x) * facing < 0)) || Math.abs(a.x - x) - Math.abs(b.x - x));
      const main = near[0];
      if (!main) { view.heroFloat('No target', '#c9c2b0'); return false; }
      const judge = Math.random() < (p.smJudge || .3) || (p.smite.guar && F.smiteFail);
      F.smiteCd = FR.SMITE_CD; F.smiteFail = !judge;
      // it is cast where he stands now and stays there: whoever is inside when it lands takes it, so it can be walked out of
      const spot = { x: main.x, y: main.y }, A = FR.SMITE_AREA, r = judge ? A.judge : A.r, out = judge ? A.outerJudge : A.outer;
      view.smiteFx(spot, judge);
      later(SmiteFX.HIT[judge ? 'judge' : 'smite'], () => {
        const inside = (t, w, d) => Math.abs(t.x - spot.x) <= w && Math.abs(t.y - spot.y) <= d;
        const foes = area.filter(t => !t.dead && inside(t, out, A.outerRy));
        const share = new Map(foes.map(t => [t, inside(t, r, A.ry) ? 1 : .5]));      // fixed at the hit
        if (!foes.length) { view.float(spot, 'Missed!', '#c9c2b0'); return; }
        const afflict = (t, sec) => {
          let resisted = 0;
          for (const k of ['vulnT', 'paraT', 'blindT']) { if (Math.random() < t.eres) resisted++; else t[k] = Math.max(t[k], sec); }
          if (resisted) view.float(t, 'Resisted!', '#9fe3ff');
        };
        if (judge) foes.forEach(t => afflict(t, FR.SMITE_DEBUFF * share.get(t)));      // before the damage, so Exposed raises the Smite
        const ign = penOf(p, 'mag'), mul = p.smite.mul * (1 + p.skdmg + p.smdmg) * (judge ? 2 : 1);      // a Judgement is twice a Smite
        for (const t of foes) {
          if (t.dead) continue;
          const dmg = Math.max(1, Math.round(reduceT(Math.max(p.atk, p.mp) * mul * rand(.9, 1.1), t.def * (1 - ign), t.mdef * (1 - ign), 'mag', 0)
            * domOut(p, t) * (t.vulnT > 0 ? 1.2 : 1) * share.get(t)));
          damage(t, dmg, dmg + domTag(), '#fff3a0', true, facing);
          const hv = dmg * (p.vamp + p.smvamp); if (hv) heal(hv);
        }
        for (const t of foes) {
          if (t.dead) continue;
          if (Math.random() < t.resil) view.float(t, 'Resisted!', '#9fe3ff');
          else { t.stunT = Math.max(t.stunT, FR.SMITE_STUN * share.get(t)); view.float(t, 'Stunned!', '#fff3a0'); }
        }
      });
      return true;
    }

    // ---- a dummy hits you ----
    function stack() {
      const r = F.p.resolve;
      if (r && F.resolve < r.max) { F.resolve++; view.heroFloat('Resolve x' + F.resolve, '#ffb27f'); }
    }
    function enemyHit(tg) {
      if (tg.dead || F.down || F.guard > 0 || view.safe()) return;      // a dash or the moment after a hit cannot be hit
      const p = F.p; touch();
      const hidden = F.stealth > 0;      // whatever still reaches him while hidden is always evaded, and ends it
      if (hidden) endStealth();
      if (hidden || Math.random() < p.dodge) {
        if (!hidden && F.stealthCd > 0) F.stealthCd = Math.max(0, F.stealthCd - FR.SHADOW_CUT);
        view.heroFloat('Miss!', '#9fe3ff'); view.heroDodge();
        if (p.swChance && Math.random() < p.swChance) heal(tg.atk * p.swHeal);
        stack();
        if (p.shadow) {                                          // Shadow Step
          const n = knives();
          later(0.25, () => view.heroFloat('Shadow Step!', '#c9a8ff'));
          for (let i = 0; i < n; i++) later(0.25 + i * 0.18, () => { if (!tg.dead) view.counter(shot({ mul: p.shadow.mul }), tg); });
        }
        return;
      }
      const raw = tg.atk * (tg.paraT > 0 ? .8 : 1) * rand(.9, 1.1);
      const up = 1 + (p.resolve ? F.resolve * p.resolve.def : 0);      // Iron Resolve: +X% DEF and Magical DEF per stack
      let dmg = reduceT(raw, p.def * up, p.mdef * up, tg.dtype, 0) * p.dmgTaken * (1 - p.dr) * domIn(tg, p);
      const blocked = Math.random() < p.block; if (blocked) dmg *= .5;
      if (p.lastStand && F.hp < p.maxhp * .5) dmg *= 1 - p.lastStand;
      dmg = Math.max(1, Math.round(dmg));
      F.hp = Math.max(0, F.hp - dmg);
      view.heroFloat('-' + dmg + (blocked ? ' Block' : '') + domTag(), blocked ? '#9fd0ff' : DMG_COL[tg.dtype]);
      view.heroHurt(dmg > p.maxhp * .15);
      if (!(F.guardCd > 0)) { F.guard = FRDebug.tune('guard', FR.GUARD); F.guardCd = FRDebug.tune('guardCd', FR.GUARD_CD); }      // the cooldown runs from the start of the protection
      stack();
      if (F.hp > 0 && p.swChance && Math.random() < p.swChance) heal(raw * p.swHeal);      // Second Wind
      if (p.thorns) {
        const back = Math.max(1, Math.round(dmg * p.thorns * p.dealMul));
        damage(tg, back, String(back), '#d9a8ff', false, 0);
        if (p.resolve && p.resolve.heal) heal(Math.max(1, back * p.resolve.heal));
      }
      if (F.hp <= 0) { F.down = FR.REVIVE; F.queue.length = 0; view.heroDown(); }
    }

    // ---- clock ----
    // inReach(tg) = the hero stands where this dummy can hit; swing(tg) = play its attack
    function update(dt, targets, inReach) {
      if (F.smiteCd > 0) F.smiteCd = Math.max(0, F.smiteCd - dt);
      F.idle += dt;
      if (F.skillCd > 0) F.skillCd = Math.max(0, F.skillCd - dt);
      if (F.rushT > 0) F.rushT = Math.max(0, F.rushT - dt);
      if (F.stealth > 0) { if ((F.stealth -= dt) <= 0) endStealth(); } else if (F.stealthCd > 0) F.stealthCd = Math.max(0, F.stealthCd - dt);
      if (F.guard > 0) F.guard = Math.max(0, F.guard - dt);
      if (F.guardCd > 0) F.guardCd -= dt;
      if (F.idle >= FR.FIGHT_END && (F.attacks || F.resolve || F.opened)) endFight();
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
        for (const k of ['stunT', 'vulnT', 'paraT', 'blindT', 'tauntT']) if (tg[k] > 0) tg[k] = Math.max(0, tg[k] - dt);
        if (tg.swingCd > 0) tg.swingCd -= dt * (tg.paraT > 0 ? .8 : 1);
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
      if (p.eagle) { const left = p.eagle.n - F.attacks % p.eagle.n; return left === 1 ? 'Eagle Eye: next shot' : `Eagle Eye: in ${left} shots`; }
      if (p.shadow) return F.stealth > 0 ? `Shadow Step: hidden ${F.stealth.toFixed(1)} s` : F.stealthCd > 0 ? `Shadow Step: ${F.stealthCd.toFixed(1)} s` : 'Shadow Step: ready';
      if (p.resolve) return `Iron Resolve: ${F.resolve} / ${p.resolve.max}`;
      if (p.smite) return F.smiteCd > 0 ? `Smite: ${F.smiteCd.toFixed(1)} s` : 'Smite: ready';
      return F.h.ab ? UP_ABILITY[F.h.ab].name + ': rank 0' : '';
    }
    const attackTime = () => FR.ATK_TIME / (F.p.aspd * haste());

    return Object.assign(F, { reset, dress, revive, attack, land, enemyHit, smite, smiteReady, shadow, shadowReady, taunt, tauntReady, rush, rushReady, haste, update, abilityText, attackTime, level });
  }

  window.FRFight = { create, FR };
})();
