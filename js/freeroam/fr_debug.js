// Free Roam debug panels (FREEROAM 5): Hero, Stats and Debug. Overrides live in this page only and are never saved.
// fr_combat.js asks withRank / player / level / dummy; freeroam.js calls mount() once. Loaded before both.
(function () {
  const foe = { dodge: null, resil: null, eres: null, lv: null, tier: null, hpMul: null, atkMul: null, def: null, mdef: null };
  const times = { windup: null, flinch: null, grace: null, dashCd: null, guard: null, guardCd: null, swing: null, rush: null, dashN: null, dashReset: null, dashLock: null, swap: null, size: null, depth: null };
  const mine = {};                  // by hero id
  let heroId = null;                // the hero picked here; null = your active hero
  const of = id => mine[id] || (mine[id] = {});
  const FAMS = ['sword', 'saber', 'spear', 'axe', 'cudgel', 'dagger'];      // melee families a melee hero can try
  const share = v => { const x = Math.min(90, Math.max(0, v)) / 100; return x; };      // blocked % -> the share
  const has = v => v != null;

  // [key, label, min, max]
  const FOE = [['lv', 'Level', 1, 100], ['tier', 'Tier (1 level, 2 upgraded, 3 geared)', 1, 3], ['hpMul', 'HP x', 1, 50], ['atkMul', 'ATK x', 1, 50], ['def', 'DEF blocked %', 0, 90], ['mdef', 'Magical DEF blocked %', 0, 90],
    ['dodge', 'Evasion %', 0, 100], ['resil', 'Resilience %', 0, 100], ['eres', 'Effect Res. %', 0, 100]];
  const GROW = [['lv', 'Level', 1, 100], ['tier', 'Tier (1 level, 2 upgraded, 3 geared)', 1, 3]];
  // hero stats by heading; PCT = typed as a percent. Names come from STATS
  const YOU = [['Core', ['maxhp', 'atk', 'mp', 'def', 'mdef']], ['Attack', ['crit', 'critDmg', 'acc', 'ppen', 'mpen', 'combo', 'aspd', 'spd', 'ddmg']],
    ['Defense', ['dodge', 'block', 'dr', 'dres', 'thorns']], ['Healing', ['steal', 'vamp', 'rgn']], ['Special', ['opening', 'lastStand', 'swChance', 'rank']]];
  const PCT = ['crit', 'critDmg', 'acc', 'ppen', 'mpen', 'combo', 'aspd', 'ddmg', 'dodge', 'block', 'dr', 'dres', 'thorns', 'steal', 'vamp', 'rgn', 'opening', 'lastStand', 'swChance'];
  const SPEC = { opening: 'opening', lastStand: 'lastStand', swChance: 'secondWind' };      // shown only to the hero who has it
  const RANGE = { maxhp: [1, 999999], atk: [1, 999999], mp: [0, 999999], def: [0, 90], mdef: [0, 90], critDmg: [100, 1000], aspd: [20, 500], spd: [10, 300], rank: [0, 5] };
  const field = k => [k, k === 'rank' ? 'Ability rank' : statName(k) + (k === 'def' || k === 'mdef' ? ' blocked %' : PCT.includes(k) ? ' %' : ''), ...(RANGE[k] || [0, 100])];

  const TIMES = [['windup', 'Enemy wind-up (s)', 0.15, 2], ['flinch', 'Enemy flinch (s)', 0, 1], ['grace', 'Safe after a dash (s)', 0, 1], ['dashCd', 'Gap between dashes (s)', 0.22, 3], ['dashN', 'Dashes before cooldown', 1, 10], ['dashReset', 'Dash count resets after (s)', 0, 10], ['dashLock', 'Dash cooldown (s)', 0, 20], ['swap', 'Swap cooldown (s)', 0, 30], ['guard', 'Safe after a hit (s)', 0, 2], ['guardCd', 'Protection cooldown (s)', 0, 5], ['size', 'Character size %', 60, 100], ['depth', 'Depth speed %', 20, 80], ['swing', 'Attackers at once', 1, 5], ['rush', 'All attack after (s in crowd)', 0, 60]];
  // Boar King and Waves: these write into the game's own tables (fr_boss.js, fr_waves.js); `real` keeps what a change replaced
  // [path, label, min, max, whole number]
  const LIVE = {
    boss: [['R.speed', 'Walk speed x', .2, 3], ['R.basic.warn', 'Swing warning (s)', .1, 3], ['R.basic.dmg', 'Swing damage x', 0, 20], ['R.big.warn', 'Heavy swing warning (s)', .1, 3], ['R.big.dmg', 'Heavy swing damage x', 0, 20],
      ['S.charge.warn', 'Charge warning (s)', .1, 3], ['S.charge.dmg', 'Charge damage x', 0, 20], ['S.charge.speed', 'Charge speed', 200, 2000], ['S.toss.warn', 'Cleaver warning (s)', .1, 3], ['S.toss.dmg', 'Cleaver damage x', 0, 20], ['S.toss.speed', 'Cleaver speed', 200, 2000],
      ['R.window', 'Parry window (s)', .05, 1], ['R.stun', 'Stun after a parry (s)', 0, 10], ['R.run.chance', 'Run chance (0-1)', 0, 1], ['S.mad', 'Rage below HP (0-1)', 0, 1]],
    wave: [['W.0.budget', 'Wave 1 points', 1, 24, 1], ['W.1.budget', 'Wave 2 points', 1, 24, 1], ['W.2.budget', 'Wave 3 points', 1, 24, 1], ['R.ranged', 'Most shooters per wave', 0, 10, 1], ['R.heavy', 'Most Ogres per wave', 0, 5, 1], ['R.rest', 'Break between waves (s)', 0, 10], ['R.back', 'Pincer: second group delay (s)', 0, 10]],
  };
  const real = {};                  // 'boss R.speed' -> the game's own value, only while changed
  function spot(g, path) {
    const keys = path.split('.'), last = keys.pop(), root = g === 'boss' ? { R: FRBoss.RULE, S: FRBoss.SP } : { R: FRWaves.RULE, W: FRWaves.WAVES };
    return [keys.reduce((o, k) => o[k], root), last];
  }
  function setLive(g, path, v) {      // v = null: back to the game's own value
    const [o, k] = spot(g, path), id = g + ' ' + path;
    if (v == null) { if (id in real) { o[k] = real[id]; delete real[id]; } return; }
    if (!(id in real)) real[id] = o[k];
    o[k] = v;
  }
  let tab = 'you';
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
    for (const k of PCT) if (has(o[k])) p[k] = o[k] / 100;
    if (has(o.mp) && p.atype === 'hyb') p.mp = o.mp;
    if (has(o.spd)) p.spd = o.spd;
    return p;
  }
  const level = def => has(foe.lv) ? foe.lv : def;
  function dummy(tg) {
    if (has(foe.hpMul)) tg.hp = Math.round(tg.hp * foe.hpMul);
    if (has(foe.atkMul)) tg.atk *= foe.atkMul;
    if (has(foe.def)) tg.def = share(foe.def);
    if (has(foe.mdef)) tg.mdef = share(foe.mdef);
    for (const k of ['dodge', 'resil', 'eres']) if (has(foe[k])) tg[k] = foe[k] / 100;
  }

  // the main UI's palette (css/shell.css); gold marks only what you changed
  const STYLE = `
    .frDbg { position:absolute; inset:0; z-index:5; display:none; overflow:auto; touch-action:pan-y; background:var(--ch); color:var(--text); padding:0 7% 16px; font-size:13px; }
    .frDbg.on { display:block; }
    .frHead { position:sticky; top:0; z-index:1; display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding:10px 0; background:var(--ch); border-bottom:1px solid #ffffff1a; }
    .frHead b { flex:1; font-size:16px; } .frHead small { font-weight:400; font-size:11px; opacity:.55; margin-left:8px; }
    .frDbg button { padding:7px 14px; border-radius:10px; background:var(--ch2); border:0; color:var(--text); font:600 12px system-ui, sans-serif; cursor:pointer; }
    .frDbg button.on, .frDbg button.main { background:var(--paper); color:var(--ch); }
    .frCols { display:grid; grid-template-columns:1fr 1fr; gap:0 24px; align-items:start; }
    .frDbg h4 { grid-column:1/-1; margin:14px 0 2px; font-size:12px; font-weight:600; opacity:.55; }
    .frDbg label { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:5px 0; border-bottom:1px solid #ffffff14; }
    .frDbg input { width:84px; padding:5px 8px; text-align:right; border-radius:8px; border:1px solid transparent; background:var(--ch2); color:var(--text); font:600 13px system-ui, sans-serif; user-select:text; -webkit-user-select:text; }
    .frDbg input:not(:placeholder-shown) { color:var(--gold); border-color:var(--gold); }
    .frDbg table { width:100%; border-collapse:collapse; }
    .frDbg td, .frDbg th { padding:4px 6px; text-align:right; border-bottom:1px solid #ffffff14; }
    .frDbg td:first-child, .frDbg th:first-child { text-align:left; }
    .frTabs { display:flex; flex-wrap:wrap; gap:6px; flex-basis:100%; }
    .frPane { display:none; grid-template-columns:1fr 1fr; gap:0 28px; align-content:start; } .frPane.on { display:grid; }
    .frPane > div { grid-column:1/-1; }
    .frPick { display:flex; flex-wrap:wrap; gap:8px; align-items:center; padding-top:10px; }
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
    box.classList.add('on'); box.scrollTop = 0;
  }

  function heroes(o) {
    const cur = o.hero().id, list = HEROES.filter(h => h.spr && !h.legacy && !h.ph);
    show('Hero (Free Roam only)', `<div class="frPick">${list.map(h => `<button type="button" data-h="${h.id}" class="${h.id === cur ? 'on' : ''}">${h.name}</button>`).join('')}</div>`);
    box.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { heroId = b.dataset.h; o.setup(); close(); });
  }

  function stats(o) {
    const h = o.hero(), p = o.fr.p, bl = v => statText('def', v), row = k => [statName(k), statText(k, p[k])], n = v => Math.round(v).toLocaleString('en-US');
    const you = [[statName('maxhp'), n(p.maxhp)], [statName(p.atype === 'mag' ? 'mp' : 'atk'), n(p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk)], [statName('def') + ' blocked', bl(p.def)], [statName('mdef') + ' blocked', bl(p.mdef)],
      ...['crit', 'critDmg', 'combo', 'dodge', 'aspd', 'spd'].map(row), ['Ability', o.fr.abilityText() || '-']];
    // "You hit" / "It hits": one normal hit, no crit, block or random spread
    const foes = o.targets.map(t => {
      const atk = p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk;
      const out = Math.max(1, reduceT(atk, t.def, t.mdef, p.atype, penOf(p, p.atype)) * domOut(p, t));
      const back = Math.max(1, reduceT(t.atk, p.def, p.mdef, t.dtype, 0) * p.dmgTaken * (1 - p.dr) * domIn(t, p));
      return `<tr><td>${t.name}</td><td>${n(t.hp)}</td><td>${n(t.atk)}</td><td>${bl(t.def)}</td><td>${bl(t.mdef)}</td><td>${n(out)}</td><td>${n(back)}</td></tr>`;
    });
    show('Stats', `<div class="frCols" style="grid-template-columns:2fr 3fr"><div><h4>${h.name}</h4><table>${you.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>
      <div><h4 ${o.targets[0].atk === undefined ? 'hidden' : ''}>Enemies, Lv ${o.targets[0].lv}, tier ${o.targets[0].tier}</h4><table ${o.targets[0].atk === undefined ? 'hidden' : ''}><tr><th></th><th>HP</th><th>ATK</th><th>DEF</th><th>MDEF</th><th>You hit</th><th>It hits</th></tr>${foes.join('')}</table></div></div>`);
  }

  function debug(o) {
    const h = o.hero(), p = o.fr.p, y = of(h.id), bl = v => Math.round(100 * v);
    const now = { maxhp: p.maxhp, atk: Math.round(p.atype === 'mag' ? p.mp : p.atype === 'hyb' ? p.atk + p.mp : p.atk), mp: Math.round(p.mp), def: bl(p.def), mdef: bl(p.mdef),
      spd: Math.round(p.spd), rank: has(y.rank) ? y.rank : upOf(h.id, 'ab').u };
    for (const k of PCT) now[k] = Math.round((p[k] || 0) * 1000) / 10;
    const hints = { lv: o.targets[0].lv, tier: 1, windup: FREnemy.AI.windup, flinch: FREnemy.AI.flinch, grace: 0.06, dashCd: 0.55, guard: 0.5, guardCd: 1, swing: 2, rush: 4, dashN: 3, dashReset: 1.5, dashLock: 3, swap: 5, size: 80, depth: 35, hpMul: 1, atkMul: 1, dodge: 0, resil: 0, eres: 0, def: 'normal', mdef: 'normal' };
    const row = (group, [k, label, min, max], val, hint) => `<label>${label}<input type="number" inputmode="decimal" data-g="${group}" data-k="${k}" min="${min}" max="${max}" value="${has(val) ? val : ''}" placeholder="${hint}"></label>`;
    const allyDef = o.allyId() && HEROES.find(x => x.id === o.allyId());
    const picks = [h, allyDef].filter(x => x && !x.ranged).map(x => `<div class="frPick" data-wpick="${x.id}"><span>${x.name} holds</span>${['', ...FAMS].map(f => `<button type="button" data-w="${f}" class="${(of(x.id).weapon || '') === f ? 'on' : ''}">${f ? WPACK[f].name : 'Own'}</button>`).join('')}</div>`).join('');
    const live = g => LIVE[g].map(f => { const [o2, k] = spot(g, f[0]), id = g + ' ' + f[0]; return row(g, f, id in real ? o2[k] : null, id in real ? real[id] : o2[k]); }).join('');
    const timeRows = keys => TIMES.filter(f => keys.includes(f[0])).map(f => row('time', f, times[f[0]], hints[f[0]])).join('');
    const FOE_TIMES = ['windup', 'flinch', 'swing', 'rush'];
    const panes = [
      ['you', 'Hero', `${picks}<h4>${h.name}</h4>${GROW.map(f => row('you', f, y[f[0]], f[0] === 'lv' ? heroLv(h.id) : 'real')).join('')}${YOU.map(([title, keys]) => `<h4>${title}</h4>${keys.filter(k => !(SPEC[k] && !(h.sp || []).includes(SPEC[k])) && !(k === 'mp' && p.atype !== 'hyb')).map(k => row('you', field(k), y[k], now[k])).join('')}`).join('')}`],
      ...(o.allyId() ? [['ally', 'Companion', GROW.map(f => row('ally', f, of(o.allyId())[f[0]], f[0] === 'lv' ? heroLv(o.allyId()) : 'real')).join('')]] : []),
      ['foe', 'Enemies', `${FOE.map(f => row('foe', f, foe[f[0]], hints[f[0]])).join('')}${timeRows(FOE_TIMES)}<div class="frPick"><button type="button" data-chase>Stop chasing far: ${FREnemy.rules.giveUp ? 'on' : 'off'}</button></div><h4>Enemies in the group</h4><div data-foes></div>`],
      ['boss', 'Boar King', live('boss')],
      ['wave', 'Waves', live('wave')],
      ['move', 'Movement', timeRows(TIMES.map(f => f[0]).filter(k => !FOE_TIMES.includes(k)))],
      ['tools', 'Tools', '<div class="frPick"><button type="button" data-fps>FPS counter</button><button type="button" data-perf>Performance test</button><button type="button" data-live>Live readout</button></div>'],
    ];
    if (!panes.some(x => x[0] === tab)) tab = 'you';
    show('Debug <small>blank = real value</small>', `<div class="frTabs">${panes.map(([k, n]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${panes.map(([k, , html]) => `<div class="frPane${k === tab ? ' on' : ''}" data-pane="${k}">${html}</div>`).join('')}`,
      `<button type="button" data-reset>Reset all</button><button type="button" class="main" data-ok>Apply</button>`);
    box.querySelector('.frHead').appendChild(box.querySelector('.frTabs'));      // the tabs stay on screen while a long tab scrolls
    box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      tab = b.dataset.tab; box.scrollTop = 0;
      box.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      box.querySelectorAll('[data-pane]').forEach(x => x.classList.toggle('on', x.dataset.pane === tab));
    });
    box.querySelector('[data-fps]').onclick = e => e.target.classList.toggle('on', FRGfx.fps(box.parentNode));
    box.querySelector('[data-perf]').onclick = () => { close(); FRPerf.start(); };
    const readout = box.querySelector('[data-live]'); readout.className = FRLive.on() ? 'on' : '';
    readout.onclick = () => readout.classList.toggle('on', FRLive.toggle());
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
        if (LIVE[i.dataset.g]) {
          const f = LIVE[i.dataset.g].find(f => f[0] === i.dataset.k), v = parseFloat(i.value), c = Math.min(f[3], Math.max(f[2], v));
          setLive(i.dataset.g, f[0], Number.isFinite(v) ? (f[4] ? Math.round(c) : c) : null); return;
        }
        const t = i.dataset.g === 'foe' ? foe : i.dataset.g === 'time' ? times : i.dataset.g === 'ally' ? of(o.allyId() || h.id) : y, k = i.dataset.k, v = parseFloat(i.value);
        if (!Number.isFinite(v)) t[k] = null;
        else { t[k] = Math.min(+i.max, Math.max(+i.min, v)); if (k === 'lv' || k === 'tier' || k === 'dashN' || k === 'rank' || k === 'maxhp' || k === 'tier') t[k] = Math.round(t[k]); }
      });
      o.setup(); close();
    };
    box.querySelector('[data-reset]').onclick = () => { FREnemy.rules.giveUp = true; for (const g in LIVE) for (const f of LIVE[g]) setLive(g, f[0], null); for (const t of [foe, times, y, of(o.allyId() || h.id)]) for (const k in t) t[k] = null; o.setup(); close(); };
  }

  window.FRDebug = { weapon: id => (mine[id] || {}).weapon || null, heroLv, withRank, player, level, tier, tune, dummy, mount, isOpen, close, pick: () => heroId && HEROES.find(h => h.id === heroId) };
})();
