// Free Roam debug panels (FREEROAM 5): Hero, Stats and Debug. Overrides live in this page only and are never saved.
// fr_combat.js asks withRank / player / level / dummy; freeroam.js calls mount() once. Loaded before both.
(function () {
  const foe = { lv: null, tier: null, hpMul: null, atkMul: null, def: null, mdef: null };
  const times = { windup: null, flinch: null, grace: null, dashCd: null, guard: null, guardCd: null, swing: null, rush: null, dashN: null, dashReset: null, dashLock: null, swap: null, size: null, depth: null };
  const mine = {};                  // by hero id
  let heroId = null;                // the hero picked here; null = your active hero
  const of = id => mine[id] || (mine[id] = {});
  const FAMS = ['sword', 'saber', 'spear', 'axe', 'cudgel', 'dagger'];      // melee families a melee hero can try
  const share = v => { const x = Math.min(90, Math.max(0, v)) / 100; return x / (1 - x) * kNow(); };      // blocked % -> DEF points
  const has = v => v != null;

  // [key, label, min, max]
  const FOE = [['lv', 'Level', 1, 100], ['tier', 'Tier (1 level, 2 upgraded, 3 geared)', 1, 3], ['hpMul', 'HP x', 1, 50], ['atkMul', 'ATK x', 1, 50], ['def', 'DEF blocked %', 0, 90], ['mdef', 'Magical DEF blocked %', 0, 90]];
  const GROW = [['lv', 'Level', 1, 100], ['tier', 'Tier (1 level, 2 upgraded, 3 geared)', 1, 3]];
  const YOU = [['maxhp', 'HP', 1, 999999], ['atk', 'ATK', 1, 999999], ['def', 'DEF blocked %', 0, 90], ['mdef', 'Magical DEF blocked %', 0, 90],
    ['crit', 'Crit %', 0, 100], ['critDmg', 'Crit dmg %', 100, 1000], ['combo', 'Combo %', 0, 100], ['dodge', 'Evasion %', 0, 100],
    ['aspd', 'Attack Speed %', 20, 500], ['spd', 'Movement Speed', 10, 300], ['rank', 'Ability rank', 0, 5]];

  const TIMES = [['windup', 'Enemy wind-up (s)', 0.15, 2], ['flinch', 'Enemy flinch (s)', 0, 1], ['grace', 'Safe after a dash (s)', 0, 1], ['dashCd', 'Gap between dashes (s)', 0.22, 3], ['dashN', 'Dashes before cooldown', 1, 10], ['dashReset', 'Dash count resets after (s)', 0, 10], ['dashLock', 'Dash cooldown (s)', 0, 20], ['swap', 'Swap cooldown (s)', 0, 30], ['guard', 'Safe after a hit (s)', 0, 2], ['guardCd', 'Protection cooldown (s)', 0, 5], ['size', 'Character size %', 60, 100], ['depth', 'Depth speed %', 20, 80], ['swing', 'Attackers at once', 1, 5], ['rush', 'All attack after (s in crowd)', 0, 60]];
  const tune = (k, def) => has(times[k]) ? times[k] : def;
  const tier = () => has(foe.tier) ? foe.tier : 1;

  // tier 3: a fixed set, one plain item per slot the hero can use (never what you own)
  const STD = { r: 3, u: 5 };
  function stdGear(h) {
    const eq = {};
    for (const slot of GSLOTS) {
      const id = gearBaseIds().find(i => GEAR[i].slot === slot && gearUse(h, i));
      if (id) eq[slot] = { id, r: STD.r, u: STD.u, s: gearPool(id).slice(0, GSMALL) };
    }
    return eq;
  }
  // runs fn (heroBase) with your level, tier and rank; the save and the collection buff are put back before anything can write them
  function withRank(id, fn) {
    const y = of(id), r = y.rank, lv = y.lv, t = y.tier;
    if (!has(r) && !has(lv) && !has(t)) return fn();
    const h = HEROES.find(h => h.id === id), keep = { up: S.up[id], pot: S.pot, bond: S.bond, awk: S.awk, gear: S.gear }, coll = collBuff;
    const u = S.up[id] = Object.assign({}, keep.up), all = n => ({ b: n, u: n });
    if (has(lv)) u.lv = all(lv - 1);
    if (has(t)) {
      for (const k of h.sp || []) if (t > 1) u[k] = all(UP_SPECIAL[k].max); else delete u[k];
      if (h.ab) if (t > 1) u.ab = all(UP_ABILITY[h.ab].max); else delete u.ab;
      const on = ids => Object.fromEntries(ids.map(k => [k, 1])), nodes = Object.keys(POT_COST);
      S.pot = t > 1 ? { v: 2, h: { [id]: on(nodes) }, c: { [potBase(h)]: on(nodes) } } : null;
      S.bond = {};
      S.awk = t > 1 ? { [id]: { hp: 10, atk: 10, def: 10, c: 1 } } : null;
      S.gear = { bag: [], eq: { [id]: t > 2 ? stdGear(h) : {} } };
      const c = t > 1 ? COLL_MAX : 0;
      collBuff = () => ({ atk: c, mp: c, hp: c });      // the enemy reference has the full buff
    }
    if (has(r)) u.ab = all(r);
    try { return fn(); } finally {
      collBuff = coll; if (keep.up) S.up[id] = keep.up; else delete S.up[id];
      for (const k of ['pot', 'bond', 'awk', 'gear']) if (keep[k] === undefined) delete S[k]; else S[k] = keep[k];
    }
  }
  const heroLv = id => has(of(id).lv) ? of(id).lv : Math.min(100, 1 + upOf(id, 'lv').u);
  // final numbers of hero `id` (p = from fr_combat.js) with your values on top
  function player(id, p) {
    const o = of(id);
    if (has(o.maxhp)) p.maxhp = o.maxhp;
    if (has(o.atk)) { if (p.atype === 'mag') { p.mp = o.atk; p.atk = Math.min(p.atk, o.atk); } else if (p.atype === 'hyb') { p.atk = o.atk; p.mp = 0; } else p.atk = o.atk; }
    for (const k of ['def', 'mdef']) if (has(o[k])) p[k] = share(o[k]);
    for (const k of ['crit', 'critDmg', 'combo', 'dodge', 'aspd']) if (has(o[k])) p[k] = o[k] / 100;
    if (has(o.spd)) p.spd = o.spd;
    return p;
  }
  const level = def => has(foe.lv) ? foe.lv : def;
  function dummy(tg) {
    if (has(foe.hpMul)) tg.hp = Math.round(tg.hp * foe.hpMul);
    if (has(foe.atkMul)) tg.atk *= foe.atkMul;
    if (has(foe.def)) tg.def = share(foe.def);
    if (has(foe.mdef)) tg.mdef = share(foe.mdef);
  }

  const STYLE = `
    .frDbg { position:absolute; inset:0; z-index:5; display:none; overflow:auto; touch-action:pan-y; background:rgba(14,10,7,.94); color:#f6e7c1; padding:0 16px 16px; font-size:13px; }
    .frDbg.on { display:block; }
    .frHead { position:sticky; top:0; z-index:1; display:flex; gap:8px; align-items:center; padding:10px 0; background:#0e0a07; }
    .frHead b { flex:1; font-size:15px; }
    .frDbg button { padding:7px 14px; border-radius:999px; background:#241a10; border:1px solid #d4a84f; color:#f5d98e; font:700 12px system-ui, sans-serif; cursor:pointer; }
    .frDbg button.on { background:#9e311d; border-color:#ffd28a; color:#fff4d6; }
    .frCols { display:grid; grid-template-columns:1fr 1fr; gap:0 24px; align-items:start; }
    .frDbg h4 { margin:8px 0 4px; color:#ffd28a; }
    .frDbg label { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:3px 0; }
    .frDbg input { width:90px; padding:5px 8px; border-radius:8px; border:1px solid #6d5730; background:#1d150d; color:#fff; font:600 13px system-ui, sans-serif; user-select:text; -webkit-user-select:text; }
    .frDbg table { width:100%; border-collapse:collapse; }
    .frDbg td, .frDbg th { padding:3px 6px; text-align:right; border-bottom:1px solid #ffffff14; }
    .frDbg td:first-child, .frDbg th:first-child { text-align:left; }
    .frPick { display:flex; flex-wrap:wrap; gap:10px; padding-top:8px; }
  `;

  // o = { root, bar, before, fr, targets, hero() (the one on screen), setup() }
  let box = null;
  const isOpen = () => !!box && box.classList.contains('on');
  const close = () => box && box.classList.remove('on');

  function mount(o) {
    const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'frDbg'; o.root.appendChild(box);
    for (const [name, fn] of [['Hero', heroes], ['Stats', stats], ['Debug', debug]]) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'frTog', textContent: name, id: 'fr' + name + 'Btn' });
      b.onclick = () => fn(o);
      o.bar.insertBefore(b, o.before);
    }
  }
  function show(title, html, extra = '') {
    box.innerHTML = `<div class="frHead"><b>${title}</b>${extra}<button type="button" data-x>Close</button></div>${html}`;
    box.querySelector('[data-x]').onclick = close;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'FPS counter';
    b.onclick = () => b.classList.toggle('on', FRGfx.fps(box.parentNode));
    box.querySelector('.frHead').appendChild(b);
    const t = document.createElement('button'); t.type = 'button'; t.textContent = 'Performance test';
    t.onclick = () => { close(); FRPerf.start(); };
    box.querySelector('.frHead').appendChild(t);
    const l = document.createElement('button'); l.type = 'button'; l.textContent = 'Live readout'; l.className = FRLive.on() ? 'on' : '';
    l.onclick = () => l.classList.toggle('on', FRLive.toggle());
    box.querySelector('.frHead').appendChild(l);
    box.classList.add('on'); box.scrollTop = 0;
  }

  function heroes(o) {
    const cur = o.hero().id, list = HEROES.filter(h => h.spr && !h.legacy && !h.ph);
    show('Hero (Free Roam only)', `<div class="frPick">${list.map(h => `<button type="button" data-h="${h.id}" class="${h.id === cur ? 'on' : ''}">${h.name}</button>`).join('')}</div>`);
    box.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { heroId = b.dataset.h; o.setup(); close(); });
  }

  function stats(o) {
    const h = o.hero(), p = o.fr.p, pc = v => Math.round(v * 1000) / 10 + '%', bl = v => Math.round(100 * v / (v + kNow())) + '%', n = v => Math.round(v).toLocaleString('en-US');
    const you = [['HP', n(p.maxhp)], [p.atype === 'mag' ? 'Magic Power' : 'ATK', n(p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk)], ['DEF blocked', bl(p.def)], ['Magical DEF blocked', bl(p.mdef)],
      ['Crit', pc(p.crit)], ['Crit dmg', pc(p.critDmg)], ['Combo', pc(p.combo)], ['Evasion', pc(p.dodge)], ['Attack Speed', pc(p.aspd)], ['Movement Speed', n(p.spd)], ['Ability', o.fr.abilityText() || '-']];
    // "You hit" / "It hits": one normal hit, no crit, block or random spread
    const foes = o.targets.map(t => {
      const atk = p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk;
      const out = Math.max(1, reduceT(atk, t.def, t.mdef, p.atype, penOf(p, p.atype)) * domOut(p, t));
      const back = Math.max(1, reduceT(t.atk, p.def, p.mdef, t.dtype, 0) * p.dmgTaken * (1 - p.dr) * domIn(t, p));
      return `<tr><td>${t.name}</td><td>${n(t.hp)}</td><td>${n(t.atk)}</td><td>${bl(t.def)}</td><td>${bl(t.mdef)}</td><td>${n(out)}</td><td>${n(back)}</td></tr>`;
    });
    show('Stats', `<div class="frCols" style="grid-template-columns:2fr 3fr"><div><h4>${h.name}</h4><table>${you.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>
      <div><h4>Enemies, Lv ${o.targets[0].lv}, tier ${o.targets[0].tier}</h4><table><tr><th></th><th>HP</th><th>ATK</th><th>DEF</th><th>MDEF</th><th>You hit</th><th>It hits</th></tr>${foes.join('')}</table></div></div>`);
  }

  function debug(o) {
    const h = o.hero(), p = o.fr.p, y = of(h.id), bl = v => Math.round(100 * v / (v + kNow()));
    const now = { maxhp: p.maxhp, atk: Math.round(p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk), def: bl(p.def), mdef: bl(p.mdef),
      crit: Math.round(p.crit * 1000) / 10, critDmg: Math.round(p.critDmg * 100), combo: Math.round(p.combo * 100), dodge: Math.round(p.dodge * 100), aspd: Math.round(p.aspd * 100), spd: Math.round(p.spd),
      rank: has(y.rank) ? y.rank : upOf(h.id, 'ab').u };
    const hints = { lv: o.targets[0].lv, tier: 1, windup: FREnemy.AI.windup, flinch: FREnemy.AI.flinch, grace: 0.06, dashCd: 0.55, guard: 0.5, guardCd: 1, swing: 2, rush: 4, dashN: 3, dashReset: 1.5, dashLock: 3, swap: 5, size: 80, depth: 35, hpMul: 1, atkMul: 1, def: 'normal', mdef: 'normal' };
    const row = (group, [k, label, min, max], val, hint) => `<label>${label}<input type="number" inputmode="decimal" data-g="${group}" data-k="${k}" min="${min}" max="${max}" value="${has(val) ? val : ''}" placeholder="${hint}"></label>`;
    const allyDef = o.allyId() && HEROES.find(x => x.id === o.allyId());
    const picks = [h, allyDef].filter(x => x && !x.ranged).map(x => `<div class="frPick" data-wpick="${x.id}"><span>${x.name} holds</span>${['', ...FAMS].map(f => `<button type="button" data-w="${f}" class="${(of(x.id).weapon || '') === f ? 'on' : ''}">${f ? WPACK[f].name : 'Own'}</button>`).join('')}</div>`).join('');
    show('Debug (blank = the real value)', `${picks}<div class="frCols"><div><h4>Enemies</h4>${FOE.map(f => row('foe', f, foe[f[0]], hints[f[0]])).join('')}<h4>Timing and movement</h4>${TIMES.map(f => row('time', f, times[f[0]], hints[f[0]])).join('')}</div>
      <div><h4>${h.name}</h4>${GROW.map(f => row('you', f, y[f[0]], f[0] === 'lv' ? heroLv(h.id) : 'real')).join('')}${YOU.map(f => row('you', f, y[f[0]], now[f[0]])).join('')}${!o.allyId() ? '' : `<h4>Companion</h4>${GROW.map(f => row('ally', f, of(o.allyId())[f[0]], f[0] === 'lv' ? heroLv(o.allyId()) : 'real')).join('')}`}<h4>Enemies in the group</h4><div data-foes></div></div></div>`,
      `<button type="button" data-chase>Stop chasing far: ${FREnemy.rules.giveUp ? 'on' : 'off'}</button><button type="button" data-reset>Reset</button><button type="button" data-ok>Apply</button>`);
    const foes = () => {
      const el = box.querySelector('[data-foes]');
      if (!o.group()) { el.textContent = 'Set Enemy to group to add or remove.'; return; }
      el.innerHTML = [['', 'Goblin'], ['fast', 'Raider'], ['hard', 'Brute'], ['heavy', 'Ogre'], ['bow', 'Archer'], ['caster', 'Satyr']].map(([k, n]) =>
        `<label>${n}: ${o.count(k)} <span><button type="button" data-n="-1" data-f="${k}">−</button> <button type="button" data-n="1" data-f="${k}">+</button></span></label>`).join('');
      el.querySelectorAll('button').forEach(b => b.onclick = () => { o.add(b.dataset.f, +b.dataset.n); foes(); });
    };
    foes();
    box.querySelectorAll('[data-wpick] [data-w]').forEach(b => b.onclick = () => {      // at once, no Apply needed
      of(b.parentNode.dataset.wpick).weapon = b.dataset.w || null;
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    });
    box.querySelector('[data-chase]').onclick = e => { FREnemy.rules.giveUp = !FREnemy.rules.giveUp; e.target.textContent = 'Stop chasing far: ' + (FREnemy.rules.giveUp ? 'on' : 'off'); };
    box.querySelector('[data-ok]').onclick = () => {
      box.querySelectorAll('input').forEach(i => {
        const t = i.dataset.g === 'foe' ? foe : i.dataset.g === 'time' ? times : i.dataset.g === 'ally' ? of(o.allyId() || h.id) : y, k = i.dataset.k, v = parseFloat(i.value);
        if (!Number.isFinite(v)) t[k] = null;
        else { t[k] = Math.min(+i.max, Math.max(+i.min, v)); if (k === 'lv' || k === 'tier' || k === 'dashN' || k === 'rank' || k === 'maxhp' || k === 'tier') t[k] = Math.round(t[k]); }
      });
      o.setup(); close();
    };
    box.querySelector('[data-reset]').onclick = () => { FREnemy.rules.giveUp = true; for (const t of [foe, times, y, of(o.allyId() || h.id)]) for (const k in t) t[k] = null; o.setup(); close(); };
  }

  window.FRDebug = { weapon: id => (mine[id] || {}).weapon || null, heroLv, withRank, player, level, tier, tune, dummy, mount, isOpen, close, pick: () => heroId && HEROES.find(h => h.id === heroId) };
})();
