// Domain damage rules (GAME_DESIGN 16, Domains). Numbers are placeholders in DOMR.
// The chart is one table: DOM_BEATS[a] = the domain a beats. The target takes x weak from the domain that beats it; the beaten domain's attack on it is x resist; every other pair is x1.
// An attack uses the attacker's best matchup against each of the target's domains and the matchups multiply (a weakness and a resist cancel). No domain on either side = x1.
// Domain DMG (attacker, `ddmg`) and Domain Resist (target, `dres`, capped) adjust on top, only when the attacker has a domain. Burn, poison, Thorns and ally attacks ignore domains.
// Classic script, loaded right after js/domains.js.
const DOMR = { on: true, weak: 1.5, resist: .5, cap: .9, last: 1 };
const DOM_BEATS = { thermal: 'bio', bio: 'matter', matter: 'mech', mech: 'em', em: 'space', space: 'thermal' };
const domPair = (a, d) => DOM_BEATS[a] === d ? DOMR.weak : DOM_BEATS[d] === a ? DOMR.resist : 1;
const domMatch = (att, def) => !att || !att.length || !def || !def.length ? 1 : def.reduce((m, d) => m * Math.max(...att.map(a => domPair(a, d))), 1);
// the multiplier of one hit: `att` / `def` are units with .dom (array), .ddmg and .dres
function domHit(att, def) {
  let m = 1;
  if (DOMR.on && att && att.dom && att.dom.length) m = domMatch(att.dom, def && def.dom) * (1 + (att.ddmg || 0)) * (1 - Math.min(DOMR.cap, (def && def.dres) || 0));
  return DOMR.last = m;
}
const domOut = (p, t) => domHit(p, t);          // your hit on an enemy
const domIn = (src, p) => domHit(src, p);       // an enemy's hit on you
// a mark for the damage number: up (more than a neutral hit) or down (less); read straight after the hit and cleared
const domTag = () => { const m = DOMR.last; DOMR.last = 1; return m > 1.001 ? ' ▲' : m < .999 ? ' ▼' : ''; };
