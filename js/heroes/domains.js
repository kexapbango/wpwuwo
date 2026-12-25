// Domains: Matter, Biology, Electromagnetism, Mechanics, Energy & Thermodynamics, Spacetime. Icons, names and colours; the damage rules are in js/heroes/domains.js (GAME_DESIGN 3, Domains).
// HEROES[].dom is an array of up to two domain keys: the first is the primary (card colour, main icon), the second shows as a small icon and as the lower colour of the card. An empty or missing array = no domain.
// `domIcon(k, sm)` is one icon, `domIcons(h)` a hero's icons, `domName(k)` / `domShort(k)` the full / short name, `domNames(h)` the short names joined, `domColor(h)` / `domColor2(h)` the primary / secondary colour, `heroHasDom(h, k)` for filters.
// Icons are placeholder emblems drawn in a 32x32 box (`ART[key]` returns the SVG markup): gradient fills, a dark outline, one highlight. Gradients and clips live in one hidden <svg> that this file adds to the page (`domDefs`): ids g-<key> (light top to deep base), g-<key>2 (lighter accent), cl-thL / cl-thR (left / right half).
// Classic script, loaded after js/heroes/statmods.js (before combat.js and adventure.js, which read it at load).
const DOMAINS = {
  matter:  { n: 'Matter',                  s: 'Matter',    c: '#b98548', hi: '#ecc98d', lo: '#8a5a28', a: '#f6e2b8' },
  bio:     { n: 'Biology',                 s: 'Bio',       c: '#3fbf6a', hi: '#8ff09a', lo: '#1b8248', a: '#c9ffcf' },
  em:      { n: 'Electromagnetism',        s: 'EM',        c: '#3a9ae6', hi: '#8fdcff', lo: '#1c62bd', a: '#d2f0ff' },
  mech:    { n: 'Mechanics',               s: 'Force',     c: '#e5a52e', hi: '#ffd777', lo: '#c0691a', a: '#fff0bd' },
  thermal: { n: 'Energy & Thermodynamics', s: 'Thermal',   c: '#e5503a', hi: '#ff9d5c', lo: '#c42a2e', a: '#ffe0a8' },
  space:   { n: 'Spacetime',               s: 'Spacetime', c: '#8c5ad6', hi: '#cda4ff', lo: '#5528ad', a: '#ebdcff' },
};
const OUT = '#0f1220';
// shape helpers: filled shape with the domain gradient / accent gradient / a flat colour, all with the dark outline
const sh = (d, fill, w = 1.5, extra = '') => `<path d="${d}" fill="${fill}" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke fill"${extra}/>`;
const line = (d, col, w = 1.3, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
// a stroke with its own dark outline underneath (strands, arcs)
const rope = (d, k, w = 2.6) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="${w + 2.2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="url(#g-${k}2)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const G = k => `url(#g-${k})`, G2 = k => `url(#g-${k}2)`, SH = 'rgba(8,10,24,.28)', HL = 'rgba(255,255,255,.55)';

const ART = {
  // crystal cluster: a tall quartz with two shorter shards; the right half of each is shaded
  matter: k => sh('M3 28L3.5 16 7 9.5 11 15v13z', G(k)) + `<path d="M7 9.5L11 15v13H7z" fill="${SH}"/>` + line('M7 9.5L5.2 16.5V26', HL, 1)
    + sh('M21 28V15l4-5.5 3.5 6.5.5 12z', G(k)) + `<path d="M25 9.5L28.500 16l.5 12h-4z" fill="${SH}"/>` + line('M25 9.5L23.200 16.5V26', HL, 1)
    + sh('M16 1.5l5.500 8V28h-11V9.500z', G(k)) + `<path d="M16 1.5l5.500 8V28h-3.7V9.500z" fill="${SH}"/>` + `<path d="M16 1.5L10.500 9.5h3.700z" fill="${HL}" opacity=".5"/>`
    + line('M14.200 9.5V28M17.800 9.5V28M10.500 9.5h11M16 1.5l-1.8 8M16 1.5l1.800 8', 'rgba(15,18,32,.5)', .8),
  // double helix with rungs, a leaf sprouting from the top
  bio: k => rope('M8.500 30C8.500 25 19.5 25 19.5 20.5S8.500 16 8.5 13', k, 2.4) + rope('M19.500 30C19.500 25 8.5 25 8.5 20.5S19.500 16 19.5 13', k, 2.4)
    + line('M10 27.2h8M9.800 23.3h8.400M10.200 17.7h7.600', OUT, 1.1, .7)
    + sh('M14 13C12 5 19 2 29 2.5 29.5 11 23 16 14 13z', G(k), 1.5) + line('M15.500 12.5C19 9 23 6.5 26.5 5', 'rgba(15,18,32,.5)', 1) + line('M16 9.2c1-1.5 2.5-2.6 4-3.3', HL, 1),
  // bolt cutting through two curved field lines
  em: k => rope('M7 5C1.500 12 1.5 21 7 28', k, 1.9) + rope('M25 5C30.500 12 30.5 21 25 28', k, 1.9)
    + sh('M19.500 1.5L7.800 17.5h6.700L11.500 30.5 25 13h-7z', G(k), 1.5) + line('M17.800 5.2L11.300 15', HL, 1.1),
  // an arrow driving into an impact core; shock rings spread out behind it
  mech: k => rope('M30.500 15A12.500 12.5 0 0 1 15 30.5', k, 1.8) + rope('M27 17.5A9 9 0 0 1 17.5 27', k, 1.8)
    + `<path d="M3.500 3.5L12 12" stroke="${OUT}" stroke-width="5.4" stroke-linecap="round"/><path d="M3.500 3.5L12 12" stroke="${G2(k)}" stroke-width="3" stroke-linecap="round"/>`
    + sh('M15.500 15.5L7.500 14.5 14.5 7.5z', G2(k), 1.4)
    + sh('M19 14.5a4.500 4.5 0 1 0 .01 0z', G(k), 1.5) + line('M17 17a2.800 2.8 0 0 1 2.4-2', HL, 1.1),
  // one flame, half heat and half cold: the right half is ice with facet lines
  thermal: k => `<g clip-path="url(#cl-thL)">${sh('M16 2c1.500 6 9.5 9 9.5 17.5a9.500 9.5 0 0 1-19 0c0-4 2-7 4.5-9.5 0 3.5 1.8 5.5 3.5 5.5C14 9 13 6 16 2z', G(k), 1.5)}</g>`
    + `<g clip-path="url(#cl-thR)">${sh('M16 2c1.500 6 9.5 9 9.5 17.5a9.500 9.5 0 0 1-19 0c0-4 2-7 4.5-9.5 0 3.5 1.8 5.5 3.5 5.5C14 9 13 6 16 2z', 'url(#g-thermal-ice)', 1.5)}</g>`
    + `<path d="M16 2c1.500 6 9.5 9 9.5 17.5a9.500 9.5 0 0 1-19 0c0-4 2-7 4.5-9.5 0 3.5 1.8 5.5 3.5 5.5C14 9 13 6 16 2z" fill="none" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>`
    + line('M16 4v24', OUT, 1, .55) + line('M16 15l5.500 4.5L16 24.5M16 9.5l3.500 3.5', 'rgba(255,255,255,.7)', 1) + line('M12.200 25.5a3.500 3.5 0 0 1-2-3.2c0-2 1.2-3 2-4.3 1 1 2.2 2.3 2.2 4a3.500 3.5 0 0 1-1.5 3.5', 'rgba(255,240,200,.85)', 1.1),
  // an hourglass whose sand has turned to a pile, inside a tilted orbit ring
  space: k => `<ellipse cx="16" cy="16" rx="14.5" ry="5.6" transform="rotate(-28 16 16)" fill="none" stroke="${OUT}" stroke-width="4.2"/><ellipse cx="16" cy="16" rx="14.5" ry="5.6" transform="rotate(-28 16 16)" fill="none" stroke="${G2(k)}" stroke-width="2"/>`
    + sh('M9.500 3.5h13v2.200c0 4-4.8 6.5-6.5 10.3 1.7 3.8 6.5 6.3 6.5 10.3v2.200h-13v-2.2c0-4 4.8-6.5 6.5-10.3C14.300 12.2 9.5 9.7 9.5 5.7z', G(k), 1.5)
    + `<path d="M12 26c.8-3.6 2.6-5 4-6 1.4 1 3.2 2.4 4 6z" fill="${G2(k)}"/>` + `<path d="M14.500 8.2h3L16 12z" fill="${G2(k)}"/>`
    + line('M11.500 5.5c0 2.2 1.5 3.6 3 5', HL, 1) + `<path d="M3.500 21.5A14.500 5.6 -28 0 0 14 21.8" fill="none"/>`,
};
const domDefs = () => {
  let g = '';
  for (const k in DOMAINS) { const x = DOMAINS[k];
    g += `<linearGradient id="g-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x.hi}"/><stop offset="1" stop-color="${x.lo}"/></linearGradient>`
       + `<linearGradient id="g-${k}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x.a}"/><stop offset="1" stop-color="${x.hi}"/></linearGradient>`; }
  g += `<linearGradient id="g-thermal-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6f2ff"/><stop offset="1" stop-color="#4f9fe0"/></linearGradient>`
     + `<clipPath id="cl-thL"><rect x="0" y="0" width="16" height="32"/></clipPath><clipPath id="cl-thR"><rect x="16" y="0" width="16" height="32"/></clipPath>`;
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${g}</defs></svg>`;
};
const DOM_ORDER = ['matter', 'bio', 'em', 'mech', 'thermal', 'space'];
const domsOf = h => (h && h.dom) || [];
const domName = k => (DOMAINS[k] || {}).n || '';
const domShort = k => (DOMAINS[k] || {}).s || '';
const domNames = (h, full) => domsOf(h).map(full ? domName : domShort).join(' / ');
const domColor = h => (DOMAINS[domsOf(h)[0]] || {}).c || '#555';
const domColor2 = h => (DOMAINS[domsOf(h)[1]] || {}).c || domColor(h);
const heroHasDom = (h, k) => domsOf(h).includes(k);
const domIcon = (k, sm) => { const x = DOMAINS[k]; return x ? `<i class="el${sm ? ' sm' : ''}" title="${x.n}" style="--ec:${x.c}"><svg viewBox="0 0 32 32">${ART[k](k)}</svg></i>` : ''; };
const domIcons = h => domsOf(h).map((k, i) => domIcon(k, i > 0)).join('');
document.body.insertAdjacentHTML('beforeend', domDefs());

// ---------- damage rules ----------
// Domain damage rules (GAME_DESIGN 3, Domains). Numbers are placeholders in DOMR.
// The chart is one table: DOM_BEATS[a] = the domain a beats. The target takes x weak from the domain that beats it; the beaten domain's attack on it is x resist; every other pair is x1.
// An attack uses the attacker's best matchup against each of the target's domains and the matchups multiply (a weakness and a resist cancel). No domain on either side = x1.
// Domain DMG (attacker, `ddmg`) and Domain Resist (target, `dres`, capped) adjust on top, only when the attacker has a domain. Burn, poison, Thorns and ally attacks ignore domains.
// Classic script, loaded right after js/heroes/domains.js.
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
