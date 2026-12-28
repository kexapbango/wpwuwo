// Hero stats: the build (heroBase), stat lists and sheets (ARCHITECTURE 3), stats() and heal(). Loaded after js/core/save.js.
const heroRaw = h => Object.assign({}, HERO_BASE, (ROLES[h.role] || {}).base, h.base);      // a hero's own base stats: no level, upgrades or gear (the Stats page shows the gain over these)
function heroBase(h = hero()) {                 // base stats + Upgrade tab (core % of this hero's base, then its specials)
  const b0 = heroRaw(h), p = Object.assign({}, b0);
  const lv = 1 + upOf(h.id, 'lv').u, gm = (lv + 10) / 11;
  p.maxhp *= (lv + 5) / 6; p.atk *= gm; p.mp *= gm;
  for (const k of h.sp || []) UP_SPECIAL[k].f(p, Math.min(UP_SPECIAL[k].max, upOf(h.id, k).u));
  if (h.ab && upOf(h.id, 'ab').u > 0) UP_ABILITY[h.ab].f(p, upOf(h.id, 'ab').u);          // hero ability (Character special), rank 1..5 (rank 0 does nothing)
  gearApply(p, h, b0);          // equipped gear (js/heroes/gear.js)
  return p;
}
// The two power scores (display only, no effect in fights). Both read DEF, so change them together.
function combatPower(h) {      // one hero [DRAFT]: geometric mean of offense (stronger attack x expected crit) and durability (HP over the share that gets through DEF / MDEF), x10
  const b = heroBase(h), off = Math.max(b.atk, b.mp) * (1 + Math.min(1, b.crit) * (b.critDmg - 1)), dur = b.maxhp / Math.max(.05, 1 - (b.def + b.mdef) / 2);
  return Math.round(10 * Math.sqrt(off * dur));
}
function heroPower(h) {        // one hero's part of the profile's Total Power; a placeholder hero has fixed numbers
  const b = h.ph ? h : heroBase(h), hp = h.ph ? h.hp : b.maxhp, atk = h.ph ? (h.atk || 0) : Math.max(b.atk, b.mp || 0), def = b.def || 0;
  return hp / 5 + atk * 2 + def * 120 / (1 - def);
}
// every stat of a hero build, even the empty ones (Equip + Upgrade tabs); b = a heroBase() result
const STAT_GROUPS = [['Core', ['maxhp', 'atk', 'mp', 'def', 'mdef']], ['Offense', ['spd', 'aspd', 'crit', 'critDmg', 'acc', 'ppen', 'mpen', 'combo', 'steal', 'vamp', 'ddmg']], ['Defense', ['dodge', 'block', 'dr', 'dres', 'resil', 'eres', 'rgn', 'thorns']], ['Hero', ['opening', 'lastStand', 'swChance', 'skdmg', 'smdmg', 'smvamp']]];
// The stat rows of a hero build, in groups: [[group name, [{ k, s (the STATS entry), v (shown value), z (empty), t (tap text), gs (gain over the base b0, e.g. '+12' or '+4.5%'; '' when none or no b0) }]]]
function statList(b, h, b0) {      // adv view: card-only stats (Thorns, lifesteal, spellvamp, accuracy, resilience) show only when above 0
                       // the stats EVERY hero has (even when empty) + the hero's own special stats (only the ones in his `sp` list, e.g. 2nd Wind only on the Warden)
  const by = {}; for (const s of STATS) { if (s.k === 'spd' && !T.SPEED_ON) continue; const own = s.basic || (h && (h.sp || []).some(k => k === s.spk)), card = s.cardOnly && !s.basic; if (card ? b[s.k] > 0 : own) by[s.k] = s; }      // every basic stat (even at 0) + the hero's own special stats
  const tot = (o, k) => (o[k] || 0) + (by[k].add || []).reduce((a, x) => a + (o[x] || 0), 0);
  const at = b.atype || (b.mp > 0 ? (b.atk > 0 ? 'hyb' : 'mag') : 'phys');      // the attack stat a build uses: the other one shows only when it is above 0 (DEF and MDEF stay paired)
  const one = k => { const s = by[k], v = STAT_FMT[s.f](tot(b, k)); let gs = ''; if (b0) { const d = STAT_GAIN[s.f](tot(b, k), tot(b0, k)); if (parseFloat(d) > 0) gs = '+' + d; } return { k, s, v, z: v === 0 || v === '0%', t: s.t ? s.t(b) : '', gs }; };
  return STAT_GROUPS.map(([g, keys]) => [g, keys.filter(k => by[k] && k !== 'mpen' && !(k === 'atk' && at === 'mag' && !(b.atk > 0)) && !(k === 'mp' && at === 'phys' && !(b.mp > 0))).map(k => {
    if (k !== 'ppen') return one(k);
    const p = one('ppen'), m = one('mpen');      // Physical Pen and Magic Pen share one row, `pen`: see penCell
    return { k: 'pen', s: PEN_S, v: p.z ? m.v : m.z ? p.v : p.v + ' / ' + m.v, z: p.z && m.z, t: '', gs: '', pen: { p, m } };
  })]).filter(([, l]) => l.length);
}
// Penetration row [DRAFT]: one row for both stats. Only Physical Pen above 0: its value in red. Only Magic Pen: purple. Both: the two values cross-fade (red, then purple) on one clock. Both 0: plain.
const PEN_S = { k: 'pen', n: 'Penetration', d: 'Share of enemy DEF your hits ignore: Physical Pen against Physical DEF (red), Magic Pen against Magical DEF (purple). With both, the number switches between them.' };
const PEN_T = 3.2;      // seconds per cycle (css .cy)
const penDelay = () => `animation-delay:${(-(Date.now() / 1000) % PEN_T).toFixed(2)}s`;      // every cycling piece starts at the same phase, however often a sheet is redrawn
function penCell(r) {      // { c: class for the value cell, h: its html, gain: html of the gains (statpage), ic: class for the row (icon colour) }
  const { p, m } = r.pen, u = (x, c, k) => `<s class="pv ${c}" data-u="${k}" style="${penDelay()}">${x.v}</s>`, gn = (x, c) => `<s class="pv ${c}" style="${penDelay()}">${x.gs ? '(' + x.gs + ')' : ''}</s>`;
  if (p.z && m.z) return { c: '', h: '0%', gain: '', ic: '' };
  if (m.z) return { c: 'pr', h: u(p, 'pr', 'pp'), gain: p.gs ? '(' + p.gs + ')' : '', ic: 'pr' };
  if (p.z) return { c: 'pm', h: u(m, 'pm', 'pm'), gain: m.gs ? '(' + m.gs + ')' : '', ic: 'pm' };
  return { c: 'cy', h: u(p, 'pr', 'pp') + u(m, 'pm', 'pm'), gain: gn(p, 'pr') + gn(m, 'pm'), ic: 'cy' };
}
function statSheet(b, h, adv) {
  return statList(b, h).map(([g, l]) => `<i class="sg">${g}</i>` + l.map(r => { const pc = r.pen && penCell(r);
    return `<span data-k="${r.k}" data-v="${r.v}"${r.pen ? ` data-pp="${r.pen.p.v}" data-pm="${r.pen.m.v}"` : ''}${r.t ? ` data-t="${r.t}"` : ''} class="${r.z ? 'z' : ''}">${r.s.n}<b${pc && pc.c ? ` class="${pc.c}"` : ''}>${pc ? pc.h : r.v}</b></span>`; }).join('')).join('');
}
// gold gain of every row of sheet `el` over the same row of sheet `was` (a Penetration row gains per value); up = only gains above 0 (the Growth preview)
function statGains(el, was, up) {
  const num = x => parseFloat(String(x).replace(/,/g, ''));
  el.querySelectorAll('span[data-k]').forEach(sp => {
    const w = was.querySelector(`span[data-k="${sp.dataset.k}"]`), us = [...sp.querySelectorAll('s[data-u]')];
    (us.length ? us : [sp.querySelector('b')]).forEach(u => {
      const a = us.length ? sp.dataset[u.dataset.u] : sp.dataset.v, c = w ? (us.length ? w.dataset[u.dataset.u] : w.dataset.v) : 0;
      const d = Math.round((num(a) - (c ? num(c) : 0)) * 10) / 10;
      if (up ? d > 0 : d) u.insertAdjacentHTML('beforeend', ` <u>(${d > 0 ? '+' : ''}${d}${String(a).includes('%') ? '%' : ''})</u>`);
    });
  });
}
// tap a stat on any stat sheet: a speech bubble (pointing at the stat) with what it is; tap it again or elsewhere to close
document.addEventListener('click', e => {
  const old = document.querySelector('.stip'), sp = e.target.closest && e.target.closest('.statsheet span[data-k], #p-hstats [data-k]'), same = old && sp && old.dataset.k === sp.dataset.k && old.parentElement === sp.parentElement;
  if (old) old.remove(); if (!sp || same) return;
  const s = STATS.find(x => x.k === sp.dataset.k) || (sp.dataset.k === 'pen' ? PEN_S : 0) || (window.STAT_EXTRA || {})[sp.dataset.k], box = sp.parentElement; if (!s) return;
  const tip = document.createElement('div'); tip.className = 'stip'; tip.dataset.k = s.k; tip.innerHTML = `<b>${s.n}</b> <em>${sp.dataset.v}</em><br>${kw(sp.dataset.t || s.d)}`; box.appendChild(tip);
  const cx = sp.offsetLeft + sp.offsetWidth / 2, left = Math.max(0, Math.min(cx - tip.offsetWidth / 2, box.clientWidth - tip.offsetWidth)), above = sp.offsetTop - box.scrollTop > box.clientHeight / 2;
  tip.style.left = left + 'px'; tip.style.top = (above ? sp.offsetTop - tip.offsetHeight - 9 : sp.offsetTop + sp.offsetHeight + 9) + 'px'; tip.style.setProperty('--ax', (cx - left) + 'px'); if (above) tip.classList.add('up');
});

// ---------- hero stats for this run (base + cards + the speed / max HP run effects; ATK / DEF run effects are in js/heroes/statmods.js) ----------
function stats() {
  const p = heroBase();
  if (run) {          // cards and effects are hybrid: replay them on a copy that carries Magical DEF as its `def`, then read it back
    const q = Object.assign({}, p, { def: p.mdef, _m: true });
    for (const t of [p, q]) {
      for (const id in (typeof CARD_BY_ID === 'object' ? run.cards : {})) { const c = CARD_BY_ID[id]; if (!c) continue; if (c.fl) c.fl(t, run.cards[id]); else for (let i = 0; i < run.cards[id]; i++) c.f(t); }
      for (const e of run.effects) if (!RUN_STATS[e.stat]) t[e.stat] *= e.mult;      // ATK / DEF effects are in the modifier layer (js/heroes/statmods.js); other stats (speed, max HP) are applied here
    }
    p.mdef = q.def;
  }
  limitStats(p); p.dom = domsOf(hero()); if (run && run.comp && run.comp.hp > 0) p.hungerMul *= 1.1;      // Meadow Companion: +10% hunger while he is alive
  p.arc = S.asks.eq && S.asks.own.includes(S.asks.eq) && ARCSK[S.asks.eq].built !== false ? { id: S.asks.eq, v: Math.min(S.asks.v[S.asks.eq] || 0, ARCSK[S.asks.eq].vars.length - 1) } : null; return p;      // dodge is capped at 55%
}
const heal = (amt, p = stats(), kind = 'heal') => { const was = S.hp; S.hp = amt < 0 ? Math.max(Math.min(1, S.hp), S.hp + amt) : Math.min(p.maxhp, S.hp + amt); if (amt < 0) typeof fdAdd === 'function' && fdAdd('self', was - S.hp); else { fdAdd(kind, S.hp - was); fdAdd('over', amt - (S.hp - was)); } };      // a negative amount (Starfall's Spellvamp) never kills; kind: 'ls' | 'sv' | 'heal' (Fight data)
