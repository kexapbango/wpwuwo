// One home for how a stat is named, written and limited. The list itself is STATS (js/data/heroes.js). Loaded right after it.
const statDef = k => STATS.find(s => s.k === k);
const statName = k => { const s = statDef(k); return s.gn || s.n; };      // the name outside stat sheets (gear, Debug, growth screens)
const round1 = x => Math.round(x * 10) / 10;
const pctText = x => Math.round(x * 1000) / 10 + '%';
const bonusText = x => (x * 100).toFixed(2) + '%';      // the exact size of a Potential / Awakening bonus
// by the `f` of a STATS entry. d = DEF: the damage blocked
const STAT_FMT = { n: x => Math.round(x), m: x => round1(x) + '%', r: round1, p: pctText, x: x => pctText(x - 1), d: x => Math.round(100 * x) + '%' };
const STAT_GAIN = { n: (a, c) => Math.round(a) - Math.round(c), m: (a, c) => round1(a - c), r: (a, c) => round1(a - c), p: (a, c) => pctText(a - c), x: (a, c) => pctText(a - c), d: (a, c) => Math.round(100 * a) - Math.round(100 * c) + '%' };      // gain over the base, in the shown unit
const statText = (k, v) => STAT_FMT[statDef(k).f](v);
// the limits every finished build obeys (normal stats() and Free Roam). DEF / MDEF / Dmg Red. also use their max where they are added up.
const statMax = k => statDef(k).max;
function limitStats(p) {
  for (const k of ['spd', 'aspd']) p[k] = Math.max(statDef(k).min, p[k]);
  for (const k of ['steal', 'vamp']) p[k] = Math.min(statMax(k), p[k]);
  p.maxhp = Math.round(p.maxhp); p.dres = Math.min(DOMR.cap, p.dres);
  return p;
}
