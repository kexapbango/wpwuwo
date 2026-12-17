// Hero abilities on hooks. An ability is one entry in ABIL: `key` = the field its rank sets on the stats (UP_ABILITY[..].f in data.js), plus a handler per moment.
// combat code in adventure.js calls abil(name, ctx) (sync) or abilA(name, ctx) (async, awaited) at each moment; only abilities whose key is set on `p` run.
// Moments (ctx always holds p, st, e unless noted):
//   fightStart                 once, before round 1
//   roundStart                 top of every round (ctx.turn)
//   beforeAttack               a normal shot, before damage: change ctx.atk / ctx.pen / ctx.charged (ctx.free = a counter shot, ctx.n = shots so far)
//   afterAttack                a shot has landed or missed (ctx.crit, ctx.free)
//   onHit                      after you took a hit
//   onDodge                    after a dodge (async: may counterattack with heroAttack)
//   thornsDealt                after Thorns hit the enemy: ctx.dmg = damage dealt; push healing into ctx.heal
const ABIL = [];
function abilReg(a) { ABIL.push(a); }
function abil(name, ctx) { const p = ctx.p; for (const a of ABIL) if (p[a.key] && a[name]) a[name](ctx); return ctx; }
async function abilA(name, ctx) { const p = ctx.p; for (const a of ABIL) if (p[a.key] && a[name]) await a[name](ctx); return ctx; }
const resolveStack = ctx => { const { p, st } = ctx; if (st.resolve < p.resolve.max) { st.resolve++; setTimeout(() => Scene.float('Resolve x' + st.resolve, '#ffb27f', 'hero'), 250); showAtk(); } };

// Eagle Eye (Forest Archer): every Nth shot is a charged arrow that always crits
abilReg({ key: 'eagle',
  beforeAttack(c) { const p = c.p; if (!c.free && c.n % p.eagle.n === 0) { c.charged = true; c.pen += p.chpen; c.atk *= (1 + p.eagle.mul) * (1 + p.deadEye); Scene.float('Eagle Eye!', '#ffd23f', 'hero'); } } });

// Shadow Step (Knife Scout): after every dodge, 1-4 free counter knives
abilReg({ key: 'shadow',
  async onDodge(c) { const { e, p, st } = c;
    await wait(250); Scene.float('Shadow Step!', '#c9a8ff', 'hero');
    const kn = p.shadow.lo + Math.floor(Math.random() * (p.shadow.hi - p.shadow.lo + 1));
    for (let i = 0; i < kn && alive(e); i++) { if (i) await wait(180); await heroAttack(e, p, st, { mul: p.shadow.mul, counter: true }); }
    st.counter = true; } });

// Iron Resolve (Blade Warden): every hit taken or dodged adds DEF this fight; rank 5 heals from Thorns damage
abilReg({ key: 'resolve',
  fightStart(c) { addMod(c.p, c.st, { stats: ['def', 'mdef'], pct: (p, st) => st.resolve * p.resolve.def, src: 'Iron Resolve' }); },      // each stack adds DEF (both); the stack count lives in st.resolve
  onHit: resolveStack,
  onDodge: resolveStack,
  thornsDealt(c) { if (c.p.resolve.heal) c.heal += Math.max(1, Math.round(c.dmg * c.p.resolve.heal)); } });

// Smite (3rd Oracle): a skill from the sky every 2-3 rounds, cast by castSkill (SK_ALL.smite in cards.js)
const smDue = p => p && p.smFast ? 2 : 3;              // the next Smite comes in 3 rounds (2 with the hero card)
abilReg({ key: 'smite',
  async roundStart(c) { const { p, st, e } = c;
    // the timer lives in the RUN (run.flags.smite), so a Smite that falls due after the enemy died is still pending at the start of the next battle
    const bag = run && run.flags ? run.flags : (st.flags = st.flags || {}), sm = bag.smite || (bag.smite = { left: smDue(p) });
    sm.left--;
    if (sm.left > 0 || !alive(e) || st.skip > 0) return;                  // not due yet, or nothing to hit, or he cannot act: it stays due
    const foes = aliveFoes(e), main = foes[0], splash = 1 - Math.min(.5, .25 * (foes.length - 1));      // the main enemy (pack leader / the boss) takes it all; the others are splashed for 75% (2 enemies) or 50% (3)
    // Judgement Smite: 30% of Smites (more with the hero card); rank 5: after a Smite that was not one, the next is always one (the flag lives in the run, like the timer)
    const judge = Math.random() < (p.smJudge || .3) || (p.smite.guar && sm.fail);
    SK_ALL.smite.mul = p.smite.mul; SK_ALL.smite.n = judge ? 'Judgement' : 'Smite';                         // the name is only used by the label, which is switched off below
    const fs = foeFs(main, st, e), was = [fs.vulnLeft, fs.paraLeft, fs.blindLeft];
    const others = judge && p.smite.guar ? foes.filter(t => t !== main) : [], wasO = others.map(t => { const f = foeFs(t, st, e); return [f.vulnLeft, f.paraLeft, f.blindLeft]; });
    for (const t of others) { const f = foeFs(t, st, e); for (const k of ['vulnLeft', 'paraLeft', 'blindLeft']) if (Math.random() >= (t.eres || 0)) f[k] = Math.max(f[k] || 0, 1); }      // rank 5 Judgement: the other enemies get all three for 1 turn, no stun (each can be resisted)
    if (judge) { let r = 0; for (const k of ['vulnLeft', 'paraLeft', 'blindLeft']) { if (Math.random() < (main.eres || 0)) r++; else fs[k] = 2; }      // main enemy only, BEFORE the damage so Exposed raises the Smite itself; 2 enemy turns (the stun uses the first); each of the three can be resisted (Effect Resistance)
      if (r) Scene.float('Resisted!', '#9fe3ff', main === e ? 'enemy' : main.id); }
    SK_COL.smite = SK_COL.smite || '#fff3a0'; p.sk = Object.assign({}, p.sk, { smite: 1 });
    if (Scene.fxAt) { const who = t => t === e ? 'enemy' : t.id, from = .34;            // the effect is only an effect: it starts and the cast goes on at once (it begins partway, so the bolt lands ~0.2 s after the numbers)
      Scene.fxAt(judge ? 'smite_judgement' : 'smite', who(main), { from });
      if (!judge) for (const t of foes) if (t !== main) Scene.fxAt('smite', who(t), { sc: .55, from }); }       // a small one on each splashed enemy
    // opt.pow = the damage layers as ONE additive total (castSkill already applies 1 + skdmg); vamp = his extra Smite Spellvamp; nolabel = no floating "Smite!" (set it to false to show it again)
    if (await castSkill(e, p, st, 'smite', { pow: (1 + (p.skdmg || 0) + (p.smdmg || 0) + (judge ? p.jgdmg || 0 : 0)) / (1 + (p.skdmg || 0)), vamp: p.smvamp || 0, nolabel: true, tgs: foes, tmul: t => t === main ? 1 : splash, only: main }) !== false) { sm.left = smDue(p); sm.fail = !judge; }
    else if (judge) { [fs.vulnLeft, fs.paraLeft, fs.blindLeft] = was; others.forEach((t, i) => { const f = foeFs(t, st, e); [f.vulnLeft, f.paraLeft, f.blindLeft] = wasO[i]; }); }                         // the cast did not happen: take the debuffs back
  } });
