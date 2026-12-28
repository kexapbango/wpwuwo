// Free Roam hero kits: one entry per hero ability, holding its skill button and passive hooks (FREEROAM 4). fr_combat.js runs them.
// Loaded before js/freeroam/fr_combat.js. A kit is picked by `stat`, the object its ability puts on the build (rank 0: none, so no kit).
// build(p, rank), only for a kit whose ranks can't be bought: a hero's HEROES entry names it in `skill` instead of `ab`.
// skill: label, cd (s, from the press; cdAfter: the kit starts it itself), instant (dust colour: no cast animation, usable during a dash),
// dropBuffered (the press drops a buffered attack), ready(c), ally (a companion uses it), cast(c) (false: nothing
// to cast on, no cooldown).
// Optional hooks: onAttack(c) (true: replaces the attack), evades(c) (true: sure dodge), onDodge(c, tg, sure), onShot(c, s), defUp(c), onHit(c) (hit or dodge), onThorns(c, dmg), haste(c), tick(c, dt), endFight(c), text(c).
// c = { F (fight state; c.F.k is the kit's own state, cleared on reset and swapped with the hero), float, heal, later, touch, shot, land, launch, counter, blink (null for a companion), all (every enemy), damage, smiteFx, pillarFx, floatOn } and, in cast, the press: { foes (on screen), targets, area, x, y, facing, by }.
(function () {
  const stack = c => {
    const r = c.F.p.resolve;
    if ((c.F.k.stacks || 0) < r.max) { c.F.k.stacks = (c.F.k.stacks || 0) + 1; c.float('Resolve x' + c.F.k.stacks, '#ffb27f'); }
  };

  // Knife Scout: c.F.stealth > 0 = hidden (freeroam.js draws it faint and enemies can't target him)

  const rand = (a, b) => a + Math.random() * (b - a);

  const KITS = [
    {   // Forest Archer
      stat: 'eagle',
      skill: {
        label: 'RUSH', cd: 7, instant: '#9dffb0', time: 4, speed: .3,      // attack and movement speed
        cast(c) { c.F.k.rushT = this.time; c.float('Rush!', '#9dffb0'); },
      },
      onShot(c, s) {
        const p = c.F.p;
        if (c.F.attacks % p.eagle.n) return;
        s.charged = true; s.pen += p.chpen; s.atk *= (1 + p.eagle.mul) * (1 + p.deadEye);
        c.float('Eagle Eye!', '#ffd23f');
      },
      haste(c) { return c.F.k.rushT > 0 ? 1 + this.skill.speed : 1; },
      tick(c, dt) { if (c.F.k.rushT > 0) c.F.k.rushT = Math.max(0, c.F.k.rushT - dt); },
      text(c) { const n = c.F.p.eagle.n, left = n - c.F.attacks % n; return left === 1 ? 'Eagle Eye: next shot' : `Eagle Eye: in ${left} shots`; },
    },
    {   // Blade Warden
      stat: 'resolve',
      skill: {
        label: 'TAUNT', cd: 12, time: 4, hits: 3, gap: .2,      // each hit is 100% ATK; foes = the enemies on screen, by = the hero's id as enemies know him
        cast(c) {
          c.touch();
          const list = c.foes.filter(t => !t.dead);
          list.forEach(t => Object.assign(t, { tauntT: this.time, taunter: c.by, angry: true }));
          c.float('Taunt!', '#ffb27f');
          for (let i = 0; i < this.hits; i++) c.later(i * this.gap, () => list.forEach(t => c.land(c.shot({ mul: 1 }), t, t.x >= c.x ? 1 : -1)));
        },
      },
      defUp(c) { return 1 + (c.F.k.stacks || 0) * c.F.p.resolve.def; },      // Iron Resolve: +X% DEF and Magical DEF per stack
      onHit: stack,
      onThorns(c, dmg) { const h = c.F.p.resolve.heal; if (h) c.heal(Math.max(1, dmg * h)); },
      endFight(c) { c.F.k.stacks = 0; },
      text(c) { return `Iron Resolve: ${c.F.k.stacks || 0} / ${c.F.p.resolve.max}`; },
    },
    {   // Knife Scout: hide, then blink behind an enemy and stab
      stat: 'shadow',
      skill: {
        label: 'SHADOW', cd: 5, cdAfter: true, instant: '#c9a8ff', dropBuffered: true, time: 3,      // the cooldown starts when he reappears
        cut: 2,                                  // each dodge during the cooldown takes this off it
        range: 300, stun: 3, near: 1.5,          // [DRAFT range]; stun = the stabbed enemy, near = those close to a kill (rank 5)
        ready(c) { return !(c.F.stealth > 0); },
        cast(c) { c.F.stealth = this.time; c.float('Hidden', '#c9a8ff'); },
      },
      reveal(c) { c.F.stealth = 0; c.F.skillCd = this.skill.cd; },
      // an attack out of hiding blinks behind the nearest enemy and stabs; with nobody in range it is a normal attack
      onAttack(c) {
        if (!(c.F.stealth > 0)) return false;
        this.reveal(c);
        const tg = c.blink(this.skill.range);
        if (!tg) return false;
        const p = c.F.p, sk = this.skill;
        const stun = (t, sec) => { if (!t.dead && Math.random() >= t.resil) { t.stunT = Math.max(t.stunT, sec); c.floatOn(t, 'Stunned!', '#fff3a0'); } };
        const s = Object.assign(c.shot(), { back: true, stab: p.shadow.stab });
        const dir = tg.facing;                   // the way the enemy faces = a hit from behind
        let done = false;
        const hit = shot => {
          if (tg.dead) return;
          c.land(shot, tg, dir);
          if (done || !tg.dead) return;
          done = true; c.F.skillCd = 0; c.float('Reset!', '#c9a8ff');
          if (p.shadow.stun) for (const t of c.all) if (t !== tg && FRBurn.near(tg, t)) stun(t, sk.near);
        };
        c.float('Backstab!', '#c9a8ff');
        if (p.shadow.stun) stun(tg, sk.stun);    // before the blow, so he cannot turn around
        hit(s);
        const on = c.F.live();
        for (let i = 0; i < p.comboMax && Math.random() < p.combo; i++) c.later(0.18 * (i + 1), () => { if (!on()) return; c.float('Combo!', '#7fd8ff'); hit(Object.assign({}, s, { echo: true })); });
        return true;
      },
      // whatever still reaches him while hidden is always evaded, and ends it
      evades(c) { if (!(c.F.stealth > 0)) return false; this.reveal(c); return true; },
      onDodge(c, tg, forced) { if (!forced && c.F.skillCd > 0) c.F.skillCd = Math.max(0, c.F.skillCd - this.skill.cut); },
      tick(c, dt) { if (c.F.stealth > 0 && (c.F.stealth -= dt) <= 0) this.reveal(c); },
      text(c) { return c.F.stealth > 0 ? `Shadow Step: hidden ${c.F.stealth.toFixed(1)} s` : c.F.skillCd > 0 ? `Shadow Step: ${c.F.skillCd.toFixed(1)} s` : 'Shadow Step: ready'; },
    },
    {   // 3rd Oracle
      stat: 'smite',
      skill: {
        label: 'SMITE', cd: 8, stun: 1.5, debuff: 4.5, range: 560,
        ally: { busy: .5 },      // a companion casts it by herself, when an enemy her command chose is in reach (s = her cast time)
        // [DRAFT] half width along the road (full size, FRMove.full) and depth. Inside r / judge: all of it. Out to the outer size: half damage, stun and debuffs
        area: { r: 115, judge: 175, ry: .09, outer: 200, outerJudge: 300, outerRy: .14 },
        // c.targets = what it can be aimed at, c.area = what it can hit (default: the same)
        cast(c) {
          const F = c.F, p = F.p, { facing } = c, area = c.area || c.targets;
          // the enemy with the highest ATK; a tie goes to the one with more enemies around it
          const reach = this.area, main = FRTarget.pick(c, this.range, t => t.atk, t => FRTarget.covered(area, t, FRMove.full(reach.outer), reach.outerRy));
          if (!main) { c.float('No target', '#c9c2b0'); return false; }
          const judge = Math.random() < (p.smJudge || .3) || (p.smite.guar && !!F.k.smiteFail);
          F.k.smiteFail = !judge;
          // it is cast where he stands now and stays there: whoever is inside when it lands takes it, so it can be walked out of
          const spot = { x: main.x, y: main.y }, A = this.area, r = FRMove.full(judge ? A.judge : A.r), out = FRMove.full(judge ? A.outerJudge : A.outer);
          c.smiteFx(spot, judge);
          c.later(SmiteFX.HIT[judge ? 'judge' : 'smite'], () => {
            const inside = (t, w, d) => Math.abs(t.x - spot.x) <= w && Math.abs(t.y - spot.y) <= d;
            const foes = area.filter(t => !t.dead && inside(t, out, A.outerRy));
            const share = new Map(foes.map(t => [t, inside(t, r, A.ry) ? 1 : .5]));      // fixed at the hit
            if (!foes.length) { c.floatOn(spot, 'Missed!', '#c9c2b0'); return; }
            const afflict = (t, sec) => {
              let resisted = 0;
              for (const k of ['vulnT', 'paraT', 'blindT']) { if (Math.random() < t.eres) resisted++; else t[k] = Math.max(t[k], sec); }
              if (resisted) c.floatOn(t, 'Resisted!', '#9fe3ff');
            };
            if (judge) foes.forEach(t => afflict(t, this.debuff * share.get(t)));      // before the damage, so Exposed raises the Smite
            const ign = penOf(p, 'mag'), mul = p.smite.mul * (1 + p.skdmg + p.smdmg) * (judge ? 2 : 1);      // a Judgement is twice a Smite
            for (const t of foes) {
              if (t.dead || c.missed(t, p)) continue;
              const dmg = Math.max(1, Math.round(reduceT(Math.max(p.atk, p.mp) * mul * rand(.9, 1.1), t.def * (1 - ign), t.mdef * (1 - ign), 'mag', 0)
                * domOut(p, t) * (t.vulnT > 0 ? 1.2 : 1) * share.get(t)));
              c.damage(t, dmg, dmg + domTag(), DMG_COL.mag, true, facing);
              const hv = dmg * (p.vamp + p.smvamp); if (hv) c.heal(hv);
            }
            for (const t of foes) {
              if (t.dead) continue;
              if (Math.random() < t.resil) c.floatOn(t, 'Resisted!', '#9fe3ff');
              else { t.stunT = Math.max(t.stunT, this.stun * share.get(t)); c.floatOn(t, 'Stunned!', '#fff3a0'); }
            }
          });
        },
      },
      text(c) { return c.F.skillCd > 0 ? `Smite: ${c.F.skillCd.toFixed(1)} s` : 'Smite: ready'; },
    },
    {   // Corvin: Void Pillar, then the pink sword. js/freeroam/fr_pillar.js shows the pillar and times its hits
      stat: 'pillar',
      skill: {
        label: 'PILLAR', cd: 12, enh: 5, range: 560, slow: { hit: .05, basic: .1 },      // enh = seconds of pink sword and slash
        ally: { busy: .32 },      // a companion casts it too, when an enemy his command chose is in reach (s = the cast time)
        // cast where it catches the most enemies (bosses are not pulled); the hits count as skill
        cast(c) {
          const { F } = c, area = c.area || c.targets;
          const tg = FRTarget.pick(c, this.range, t => FRTarget.covered(area.filter(e => !e.boss), t, FRMove.full(FRPillar.RULE.r), FRPillar.RULE.ry));
          if (!tg) { c.float('No target', '#c9c2b0'); return false; }
          F.enhT = this.enh; c.touch(); c.float('Void Pillar!', '#ff5fb4');
          c.pillarFx({ x: tg.x, y: tg.y }, t => {
            const { st, stT } = t;
            c.land(Object.assign(c.shot({ mul: F.p.pillar }), { slow: this.slow.hit, burn: true }), t, 0);
            if (t.ai) Object.assign(t, { st, stT });      // no flinch: ten in 3 s would lock him
          });
        },
      },
      onShot(c, s) { if (c.F.enhT > 0) Object.assign(s, { slow: this.skill.slow.basic, burn: true }); },
      tick(c, dt) { if (c.F.enhT > 0) c.F.enhT = Math.max(0, c.F.enhT - dt); },
      text(c) { return c.F.skillCd > 0 ? `Void Pillar: ${c.F.skillCd.toFixed(1)} s` : 'Void Pillar: ready'; },
    },
  ];

  window.FRSkills = { KITS, of: p => KITS.find(k => p && p[k.stat]) || null };
})();
