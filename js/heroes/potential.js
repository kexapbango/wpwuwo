// Potential Liberation and Costume Attunement (ARCHITECTURE 2). Loaded after js/heroes/gear.js and BEFORE js/adventure/adventure.js: heroBase() calls potStats while the page loads.
// S.pot = { v: 2, h: { heroId: { p0: 1 } } (permanent nodes), c: { costumeId: { s0: 1 } } (bonding nodes) }, S.bond = { heroId: costumeId }. Only the data runs at load.
// Nodes: p0-p3 permanent (white), s0-s9 bonding (diamond), g0-g2 locked (gold). The same links in every domain; only the drawing differs (POTLAY).
const POTV = { atk: .125, maxhp: .15, def: .045, crit: .125 / 3, critDmg: .25, ddmg: .15 };      // one unit of each stat = equal worth
const POT_UNITS = 6, POT_PERM = .075;                                 // units a costume's bonding stats add up to; units of one permanent node
// costume id: [stat, units, nodes]. Units add to POT_UNITS, nodes to 10. The first stat is also the hero's permanent stat. [DRAFT]
const POT = {
  ranger1: [['atk', 3, 5], ['crit', 1.5, 2], ['critDmg', 1.5, 3]],
  ranger2: [['atk', 3, 5], ['critDmg', 2, 3], ['ddmg', 1, 2]],
  ranger3: [['maxhp', 4, 7], ['def', 2, 3]],
  dark_oracle3: [['atk', 4, 7], ['ddmg', 2, 3]],
  raven: [['atk', 3, 5], ['ddmg', 2, 3], ['crit', 1, 2]],
};
// the hero's first costume: the one he is attuned to from the start, whose first stat is his permanent stat (its id is not always the hero's)
const potBase = h => h.costumes ? h.costumes[0].id : h.spr;
const POT_LINK = { p0: '', p1: '', p2: '', p3: '', s0: 'p0', s1: 's0', s2: 'p1', s3: 's2', s4: 'p1', s5: 'p2', s6: 's5', s7: 'p2', s8: 'p3', s9: 'p3', g0: 's1', g1: 's4', g2: 's8' };      // node: the one before it ('' = the hero)
const POT_PN = ['p0', 'p1', 'p2', 'p3'], POT_SN = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];
const POT_COST = { p0: 375, p1: 375, p2: 375, p3: 375, s0: 1500, s1: 2500, s2: 1500, s3: 2500, s4: 1500, s5: 1500, s6: 2500, s7: 1500, s8: 1500, s9: 1500 };      // coins [DRAFT]
function potNodes(cid) {                                              // the 10 bonding nodes as [stat, value], the stats taken in turn so every branch is mixed
  const left = POT[cid].map(x => x[2]), out = [];
  while (out.length < POT_SN.length) POT[cid].forEach(([k, u, n], j) => { if (left[j]-- > 0) out.push([k, POTV[k] * u / n]); });
  return out;
}
const potNode = (h, cid, n) => n[0] === 's' ? potNodes(cid)[+n.slice(1)] : [POT[potBase(h)][0][0], POTV[POT[potBase(h)][0][0]] * POT_PERM];
const potHas = (h, cid, n) => !!(S.pot && (n[0] === 's' ? (S.pot.c[cid] || {})[n] : (S.pot.h[h.id] || {})[n]));
const bondOf = h => (S.bond && S.bond[h.id]) || potBase(h);
// the totals of a costume (or the permanent nodes): owned, or all of them with max
function potSum(h, cid, perm, max) {
  const t = {};
  if (!perm && !POT[cid]) return t;                                    // a costume with no stats yet
  for (const n of perm ? POT_PN : POT_SN) { const [k, v] = potNode(h, cid, n); t[k] = (t[k] || 0) + (max || potHas(h, cid, n) ? v : 0); }
  return t;
}
function potStats(h) {                                                  // permanent + bound costume, for gearApply
  if (!POT[potBase(h)]) return {};
  const t = potSum(h, potBase(h), true), b = potSum(h, bondOf(h), false);
  for (const k in b) t[k] = (t[k] || 0) + b[k];
  return t;
}
function potBuy(h, cid, n) {                                            // '' when it worked, else why not
  if (!POT_COST[n]) return 'This node is locked.';
  if (potHas(h, cid, n)) return 'Already liberated.';
  if (POT_LINK[n] && !potHas(h, cid, POT_LINK[n])) return 'Liberate the node before it first.';
  if (S.coins < POT_COST[n]) return 'You need ' + POT_COST[n] + ' coins.';
  spend(POT_COST[n]); S.pot = S.pot || { v: 2, h: {}, c: {} };
  const set = n[0] === 's' ? S.pot.c : S.pot.h, id = n[0] === 's' ? cid : h.id;
  set[id] = Object.assign({}, set[id], { [n]: 1 });
  save(); showStats(); return '';
}
function potMig() {                                                     // the three-lane tree's nodes are refunded in coins
  const p = S.pot; if (!p || p.v === 2) return;
  for (const a of Object.values(p.h || {})) S.coins += 500 * a.filter(Boolean).length;
  for (const a of Object.values(p.c || {})) for (const k of a) S.coins += [0, 1000, 3000, 6000][k] || 0;
  delete S.pot;
}

// ---------- drawing ----------
// One constellation per domain in a 470 x 320 box. at: hero, p0-p3, s0-s9, g0-g2 (x,y). bend: one number per link in that order (share of the link's length, to one side).
// line: 'q' a curve, 'k' a sharp kink, 's' a wave. deco: faint background shapes.
const potRing = (cx, cy, rx, ry, a, dash) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${cx} ${cy})" stroke-dasharray="${dash}"/>`;
const potHex = (cx, cy, r, dash) => `<path d="M${[0, 1, 2, 3, 4, 5].map(i => (cx + r * Math.cos(i * Math.PI / 3)).toFixed(0) + ' ' + (cy + r * Math.sin(i * Math.PI / 3)).toFixed(0)).join('L')}Z" stroke-dasharray="${dash}"/>`;
const potWave = (y, amp, len, ph) => { let d = `M-20 ${y + ph}`; for (let x = -20, i = 0; x < 490; x += len, i++) d += `q${len / 2} ${i % 2 ? amp : -amp} ${len} 0`; return `<path d="${d}"/>`; };
const POTLAY = {
  space: { line: 'q', at: '231,174 202,127 278,149 249,228 173,199 163,79 202,40 315,90 380,76 347,171 318,245 380,216 231,292 108,222 134,280 278,44 420,134 50,161',
    bend: [0, 0, 0, 0, -.2, 0, -.2, 0, 0, .2, 0, 0, .25, -.2, -.2, 0, -.2],
    deco: () => potRing(235, 160, 215, 82, -22, '150 26 60 40') + potRing(230, 165, 190, 76, 34, '90 30 200 22') + potRing(231, 174, 100, 100, 0, '2 9') },
  mech: { line: 'k', at: '62,160 97,86 152,134 142,206 78,248 176,56 262,40 240,104 354,92 262,162 238,208 340,196 268,258 166,282 45,296 370,36 418,142 412,284',
    bend: [0, 0, 0, 0, .12, -.1, -.12, .1, .1, -.12, .1, -.1, .12, -.12, -.1, .12, .1],
    deco: () => [70, 140, 215, 295, 380].map((r, i) => potRing(62, 160, r, r, i * 37, `${r} ${r / 2}`)).join('') + '<path d="M0 118h150M0 208h110M200 8h130M300 312h150" stroke-dasharray="40 14"/>' },
  matter: { line: 'q', at: '235,165 200,108 298,150 258,224 168,188 236,50 168,30 336,92 406,58 374,184 332,250 404,278 204,280 104,150 106,246 98,52 432,226 42,188',
    bend: [],
    deco: () => potHex(235, 165, 74, '') + potHex(235, 165, 140, '90 20') + potHex(235, 165, 215, '40 30') + potHex(70, 80, 34, '') + potHex(400, 120, 42, '') + potHex(70, 280, 26, '') },
  em: { line: 'q', at: '235,162 236,96 304,160 234,230 168,162 296,66 360,40 362,124 424,150 356,214 280,278 344,284 168,268 108,222 112,84 420,70 418,262 48,160',
    bend: [.25, .25, .25, .25, .22, .2, .22, .2, .2, .22, .2, .2, .22, .22, .2, .2, .2],
    deco: () => [1, 2, 3, 4].map(i => potRing(235 - i * 50, 162, i * 50, i * 36, 0, '') + potRing(235 + i * 50, 162, i * 50, i * 36, 0, '')).join('') },
  bio: { line: 's', at: '235,272 128,244 348,246 286,188 180,184 66,206 98,134 404,200 342,152 432,136 296,116 342,62 232,126 164,108 116,190 48,66 402,54 196,40',
    bend: [.14, -.14, .12, -.12, .16, -.14, -.16, .14, .14, .14, -.14, -.12, .14, -.14, .16, -.12, .14],
    deco: () => potWave(100, 44, 70, 0) + potWave(100, -44, 70, 0) + potWave(250, 30, 58, 0) + [15, 85, 155, 225, 295, 365, 435].map(x => `<path d="M${x} 80v40"/>`).join('') },
  thermal: { line: 'q', at: '235,262 160,240 312,238 276,178 188,174 92,198 66,128 392,192 428,124 376,278 290,108 334,46 232,100 166,100 92,286 110,48 298,286 120,148',
    bend: [-.2, .2, .15, -.15, .25, -.2, -.25, .2, -.15, .2, -.2, .15, -.2, -.2, .2, .2, .15],
    deco: () => [30, 90, 160, 320, 390, 450].map((x, i) => `<path d="M${x} 330q-30 -45 0 -90t0 -90t0 -90t0 -80" stroke-dasharray="${60 + i * 12} 26"/>`).join('') },
};
const potPts = k => POTLAY[k].at.split(' ').map(x => x.split(',').map(Number));
function potPath(a, b, k, line) {
  const dx = b[0] - a[0], dy = b[1] - a[1], nx = -dy * k, ny = dx * k, at = (t, s) => `${(a[0] + dx * t + nx * s).toFixed(1)} ${(a[1] + dy * t + ny * s).toFixed(1)}`;
  if (!k) return `M${at(0, 0)}L${at(1, 0)}`;
  return `M${at(0, 0)}` + (line === 's' ? `C${at(.33, 1.6)} ${at(.67, -1.6)} ${at(1, 0)}` : line === 'k' ? `L${at(.55, 1)}L${at(1, 0)}` : `Q${at(.5, 1)} ${at(1, 0)}`);
}
(function () {
  const name = (h, k) => ({ atk: heroBase(h).atype === 'mag' ? 'Magic ATK' : 'ATK', maxhp: statName('maxhp'), def: statName('def'), crit: statName('crit'), critDmg: statName('critDmg'), ddmg: 'Domain DMG' })[k];
  const PATH = {
    atk: 'M20 2l2 2-10.5 11.5-3-3zM5.5 11.5l7 7-1.8 1.6-2-1.3-3.4 3.4-2.5-2.5 3.4-3.4-1.3-2z',
    matk: 'M16 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM9.5 11.5l3 3L4.5 22.5l-3-3z',
    maxhp: 'M12 21C5 16 2 12.5 2 8.5 2 5.5 4.4 3.5 7 3.5c2 0 3.8 1.1 5 3 1.2-1.9 3-3 5-3 2.6 0 5 2 5 5 0 4-3 7.5-10 12.5z',
    def: 'M12 2l8.5 3v6c0 5.5-3.7 9.2-8.5 11-4.8-1.8-8.500-5.5-8.5-11V5z',
    crit: 'M11 1h2v3.1a8 8 0 0 1 6.9 6.9H23v2h-3.1a8 8 0 0 1-6.9 6.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zm1 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    critDmg: 'M12 1l2.4 6.8 6.6-3.3-3.3 6.3 5.3 2.4-6.3 1.7 2.8 6.6-6-3.6L10 23l-1.2-7.2-6.3 3 3.200-6.2L1 10.4l6.6-1.7-3-6.2 6.4 3.6z',
    lock: 'M6.5 10V7.5a5.5 5.5 0 0 1 11 0V10H19v12H5V10zm2.8 0h5.4V7.5a2.7 2.7 0 0 0-5.4 0zM11 14v4h2v-4z',
  };
  const svg = k => `<svg class="poti" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${PATH[k]}"/></svg>`;
  window.potSvg = svg;                                                  // js/heroes/mastery.js draws with the same icons
  const icon = (h, k) => k === 'ddmg' ? domIcon(domsOf(h)[0]) : svg(k === 'atk' && heroBase(h).atype === 'mag' ? 'matk' : k);
  const pct = bonusText;
  const rows = (h, have, max) => Object.keys(max).map(k => `<div class="potr"><span>${icon(h, k)} ${name(h, k)}</span><b>${pct(have[k])}${have === max ? '' : ' / ' + pct(max[k])}</b></div>`).join('');
  let sel = null, note = '';                                            // picked node and the last refusal
  const PREV = [...DOM_ORDER.map(k => [k]), ['space', 'thermal']];      // Debug preview: every constellation, then a two-domain blend
  window.potPreview = -1;                                               // -1 = off
  window.potPreviewOpen = () => { potPreview = 0; openHero(hero().id); openGrowth('pot'); };

  const bg = document.createElement('div'); bg.id = 'potBg'; $('p-upgrade').prepend(bg);
  const SPECKS = [[30, 40, 2], [455, 60, 1.6], [300, 12, 1.4], [440, 300, 2], [20, 300, 1.5], [140, 12, 1.2], [60, 120, 1], [400, 250, 1.1], [200, 300, 1], [380, 20, 1], [15, 210, 1.3], [462, 190, 1]];

  window.potDraw = h => {
    const el = $('gPot'), cid = costumeOf(h).id;
    if (!POT[cid]) { el.innerHTML = '<p class="dim">No potential for this costume yet.</p>'; return; }
    const prev = potPreview >= 0 ? PREV[potPreview] : null, doms = prev || domsOf(h), key = POTLAY[doms[0]] ? doms[0] : 'space', lay = POTLAY[key];
    const c1 = DOMAINS[key].c, c2 = (DOMAINS[doms[1]] || DOMAINS[key]).c, pts = potPts(key), ids = ['', ...Object.keys(POT_LINK)], pos = id => pts[ids.indexOf(id)];
    for (const e of [el, bg]) { e.style.setProperty('--d1', c1); e.style.setProperty('--d2', c2); }
    bg.innerHTML = `<svg viewBox="0 0 470 320" preserveAspectRatio="xMidYMid slice"><g class="deco">${lay.deco()}</g>${doms[1] ? `<g class="deco two">${POTLAY[doms[1]].deco()}</g>` : ''}<g class="speck">${SPECKS.map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="${s[2]}"/>`).join('')}</g></svg>`;
    const at = p => `style="left:${(p[0] / 4.7).toFixed(2)}%;top:${(p[1] / 3.2).toFixed(2)}%"`;
    let lines = '', btns = '';
    Object.keys(POT_LINK).forEach((id, i) => {
      const lock = id[0] === 'g', on = !lock && potHas(h, cid, id);
      lines += `<path class="${on ? 'on' : lock ? 'lk' : ''}" d="${potPath(pos(POT_LINK[id]), pos(id), lay.bend[i] || 0, lay.line)}"/>`;
      if (lock) { btns += `<i class="potn big" ${at(pos(id))} title="Locked">${svg('lock')}</i>`; return; }
      const [k] = potNode(h, cid, id);
      btns += `<button class="potn${id[0] === 'p' ? ' perm' : ' stat'}${on ? ' on' : ''}${sel === id ? ' sel' : ''}" data-n="${id}" aria-label="${name(h, k)}" ${at(pos(id))}>${icon(h, k)}</button>`;
    });
    let pick = 'Tap a node to see it.';
    const got = sel && potHas(h, cid, sel);
    if (sel) { const [k, v] = potNode(h, cid, sel); pick = `${sel[0] === 's' ? 'Attunement' : 'Permanent'}: ${name(h, k)} +${pct(v)}${got ? '' : ` · <b>${POT_COST[sel].toLocaleString('en-US')} coins</b>`}`; }
    el.innerHTML = `<div class="pott"><div class="potbox"><svg class="potl" viewBox="0 0 470 320">${lines}</svg><img src="${artOf(h)}" alt="" ${at(pts[0])}>${btns}</div></div>
      <div class="pots"><div class="potsc"><header><b>${costumeOf(h).n}</b><small>${S.coins.toLocaleString('en-US')} coins</small></header>${prev ? `<button id="potPv">Preview: ${prev.map(domShort).join(' + ')} ›</button>` : ''}<h4>Permanent Stats</h4>${rows(h, potSum(h, cid, true), potSum(h, cid, true, true))}
      <h4>Attuned Stat${bondOf(h) === cid ? ' <em>Activated</em>' : ''}</h4>${rows(h, potSum(h, cid, false), potSum(h, cid, false, true))}</div>
      <p class="potp">${note ? `<span class="potw">${note}</span>` : pick}</p><footer><button class="cbtn" id="potGo"${!sel || got ? ' disabled' : ''}>${got ? 'Liberated' : 'Liberate'}</button><button class="cbtn" id="potAll">Bulk Liberate</button></footer></div>`;
    el.querySelectorAll('button.potn').forEach(b => b.onclick = () => { sel = b.dataset.n; note = ''; SFX('click_001'); potDraw(h); });
    $('potGo').onclick = () => { note = potBuy(h, cid, sel); GSFX(note ? 'bump' : 'coin'); renderUp(); };
    $('potAll').onclick = () => {                                       // every node you can pay for, nearest first
      let n = 0; for (const id of [...POT_PN, ...[...POT_SN].sort((a, b) => POT_COST[a] - POT_COST[b])]) if (!potBuy(h, cid, id)) n++;
      note = n ? n + ' liberated.' : 'Nothing you can liberate now.'; GSFX(n ? 'coin' : 'bump'); renderUp();
    };
    if ($('potPv')) $('potPv').onclick = () => { potPreview = potPreview < PREV.length - 1 ? potPreview + 1 : -1; SFX('click_001'); potDraw(h); };
  };

  // the Info tab's Attuned Stat block and the Costume Attunement window (in code: bond)
  window.attBlock = h => {
    const cid = bondOf(h);
    if (!POT[cid]) return '';
    const c = costumesOf(h).find(x => x.id === cid) || costumesOf(h)[0], s = potSum(h, cid, false);
    return `<div id="attE"><span>${domIcons(h)}</span><i></i><button id="attB" aria-label="Costume Attunement"><img src="${portrait(cosArt(h, c))}" alt=""></button></div><h4>Attuned Stat</h4>`
      + Object.keys(s).map(k => `<p>${statIcon(k)}<span>${name(h, k)}</span><b>${pct(s[k])}</b></p>`).join('');
  };
  window.attOpen = (h, cid = bondOf(h)) => {
    let ov = $('bondOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'bondOv'; document.body.append(ov); }
    const list = costumesOf(h), c = list.find(x => x.id === cid) || list[0], s = potSum(h, c.id, false), bound = bondOf(h) === c.id;
    ov.innerHTML = `<div><button id="bondX" aria-label="Close">✕</button><section><h3>${c.n}</h3><h4>Attuned Stat</h4><p class="dim">${POT[c.id] ? 'These stats apply only while the hero is attuned to this costume.' : 'This costume has no Attuned Stat yet.'}</p>${rows(h, s, s)}</section>
      <aside><nav>${list.map(x => `<button data-c="${x.id}" class="${x.id === c.id ? 'on' : ''}" title="${x.n}"><img src="${portrait(cosArt(h, x))}" alt=""></button>`).join('')}</nav>
      <button class="cbtn" id="bondGo"${bound || run || !POT[c.id] ? ' disabled' : ''}>${bound ? 'Attuned' : 'Attune'}</button></aside></div>`;
    ov.hidden = false;
    $('bondX').onclick = () => { ov.hidden = true; SFX('back_001'); };
    ov.querySelectorAll('[data-c]').forEach(b => b.onclick = () => attOpen(h, b.dataset.c));
    $('bondGo').onclick = () => { S.bond = S.bond || {}; S.bond[h.id] = c.id; save(); showStats(); heroRender(); attOpen(h, c.id); };
  };
})();
