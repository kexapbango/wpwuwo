// Mastery (GAME_DESIGN 2, Mastery stats; ARCHITECTURE 2): the hero's three specials as three arms of 5 nodes. One per hero, active in every costume.
// Loaded after js/heroes/potential.js (uses potPath, potRing, potSvg) and BEFORE js/adventure/adventure.js (mstMig runs while the page loads).
// Saved as levels, the same as before: S.up[heroId][special] = { b, u }, a node = MST_LV levels, so UP_SPECIAL (js/data.js) still does the numbers.
const MST_LV = 2, MST_N = 5, MST_COST = [64, 80, 100, 125, 157];       // coins for node 1..5 of an arm [DRAFT]
const mstNodes = (h, k) => Math.floor(upOf(h.id, k).u / MST_LV);
function mstMig() {                                                     // bought specials: 2 levels = 1 free node, an odd level is refunded, everything is on
  if (S.mstMig) return;
  for (const u of Object.values(S.up)) for (const k in UP_SPECIAL) if (u[k]) {
    let b = u[k].b;
    if (b % MST_LV) { b--; S.coins += Math.round(UP_COST.special.base * Math.pow(UP_COST.special.grow, b)); }
    u[k] = { b, u: b };
  }
  S.mstMig = 1;
}
function mstBuy(h, k) {                                                 // the next node of an arm; '' when it worked, else why not
  const n = mstNodes(h, k);
  if (n >= MST_N) return 'This arm is full.';
  if (S.coins < MST_COST[n]) return 'You need ' + MST_COST[n] + ' coins.';
  spend(MST_COST[n]);
  S.up[h.id] = S.up[h.id] || {}; S.up[h.id][k] = { b: (n + 1) * MST_LV, u: (n + 1) * MST_LV };
  save(); showStats(); return '';
}

// ---------- drawing: three winding arms in a 470 x 320 box ----------
(function () {
  const HERO_AT = [232, 172];
  const ARMS = [      // nodes from the hero outwards, and where the arm's name sits
    { at: [[258, 122], [214, 92], [232, 46], [290, 32], [346, 58]], tag: [416, 60] },
    { at: [[182, 182], [164, 234], [108, 246], [64, 204], [70, 146]], tag: [70, 100] },
    { at: [[280, 208], [252, 260], [302, 292], [366, 272], [398, 218]], tag: [412, 170] },
  ];
  const PATH = {
    pierce: 'M3 19L14 8l-3-1 1-4h9v9l-4 1-1-3L5 21z',
    opening: 'M13 1L4 14h6l-2 9 11-14h-6z',
    combo: 'M3 5l7 7-7 7v-4l3-3-3-3zM12 5l7 7-7 7v-4l3-3-3-3z',
    dodge: 'M8 5h14v2.6H8zM2 10.7h15v2.6H2zM6 16.4h13V19H6z',
    block: 'M12 2l8.5 3v6c0 5.5-3.7 9.2-8.5 11-4.8-1.8-8.5-5.5-8.5-11V5zM7 10v3h10v-3z',
    lastStand: 'M4 2h2.4v20H4zM8 3h12l-3 5 3 5H8z',
    secondWind: 'M12 21C5 16 2 12.5 2 8.5 2 5.5 4.4 3.5 7 3.5c2 0 3.8 1.1 5 3 1.2-1.9 3-3 5-3 2.6 0 5 2 5 5 0 4-3 7.5-10 12.5zM11 7.5v3H8v2h3v3h2v-3h3v-2h-3v-3z',
    spellDrain: 'M12 2c4 6 7 9.5 7 13a7 7 0 0 1-14 0c0-3.5 3-7 7-13z',
    searVoid: 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 1.500-5 3-6 0 2 1 3 2 3.500C9 8 10 5 12 2z',
    devour: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1 2v6l4 2 1-2-3-1.500V7z',
    prey: 'M12 5c5 0 9 4 11 7-2 3-6 7-11 7S3 15 1 12c2-3 6-7 11-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    skillDmg: 'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5z',
  };
  const icon = k => PATH[k] ? `<svg class="poti" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${PATH[k]}"/></svg>` : potSvg(k === 'magicPierce' ? 'matk' : k);      // crit and critDmg share Potential's icons
  let sel = null, note = '', who = null;                                // picked node [arm, number], the last refusal, the hero they belong to

  const bg = document.createElement('div'); bg.id = 'mstBg'; $('p-upgrade').prepend(bg);

  window.mstDraw = h => {
    const el = $('gMst'), keys = h.sp || [];
    if (who !== h.id) { who = h.id; sel = null; note = ''; }
    const doms = domsOf(h), d = DOMAINS[doms[0]] || DOMAINS.space, c1 = d.c, c2 = (DOMAINS[doms[1]] || d).c;
    for (const e of [el, bg]) { e.style.setProperty('--d1', c1); e.style.setProperty('--d2', c2); }
    bg.innerHTML = `<svg viewBox="0 0 470 320" preserveAspectRatio="xMidYMid slice"><g class="deco">${[62, 118, 178, 244].map((r, i) => potRing(HERO_AT[0], HERO_AT[1], r, r, i * 47, `${r * 1.4} ${r * .7}`)).join('')}</g></svg>`;
    if (!keys.length) { el.innerHTML = '<p class="dim">This hero has no Mastery.</p>'; return; }
    const at = p => `style="left:${(p[0] / 4.7).toFixed(2)}%;top:${(p[1] / 3.2).toFixed(2)}%"`;
    let lines = '', btns = '';
    keys.slice(0, ARMS.length).forEach((k, a) => {
      const arm = ARMS[a], have = mstNodes(h, k), name = UP_SPECIAL[k].name;
      arm.at.forEach((p, i) => {
        const on = i < have;
        lines += `<path class="${on ? 'on' : ''}" d="${potPath(i ? arm.at[i - 1] : HERO_AT, p, .2, 'q')}"/>`;
        btns += `<button class="potn stat${on ? ' on' : ''}${sel && sel[0] === a && sel[1] === i ? ' sel' : ''}" data-a="${a}" data-i="${i}" aria-label="${name} ${i + 1}" ${at(p)}>${icon(k)}</button>`;
      });
      btns += `<span class="mstt" ${at(arm.tag)}>${name}<b>${have} / ${MST_N}</b></span>`;
    });
    const rows = keys.map(k => { const n = mstNodes(h, k); return `<div class="mstr"><span>${icon(k)} ${UP_SPECIAL[k].name}</span><b>${n} / ${MST_N}</b><small>${n ? kw(UP_SPECIAL[k].d(n * MST_LV)) : 'Not mastered yet.'}</small></div>`; }).join('');
    let pick = 'Tap a node to see it.', can = false, got = false;
    if (sel) {
      const [a, i] = sel, k = keys[a], have = mstNodes(h, k);
      got = i < have; can = i === have;
      pick = `${UP_SPECIAL[k].name} ${i + 1} / ${MST_N}: ${kw(UP_SPECIAL[k].d((i + 1) * MST_LV))} in total${got ? '' : ` · <b>${MST_COST[i]} coins</b>`}`;
    }
    el.innerHTML = `<div class="pott"><div class="potbox"><svg class="potl" viewBox="0 0 470 320">${lines}</svg><img src="${artOf(h)}" alt="" ${at(HERO_AT)}>${btns}</div></div>
      <div class="pots"><div class="potsc"><header><b>${h.name}</b><small>${S.coins.toLocaleString('en-US')} coins</small></header>${rows}</div>
      <p class="potp">${note ? `<span class="potw">${note}</span>` : pick}</p><footer><button class="cbtn" id="mstGo"${!sel || got ? ' disabled' : ''}>${got ? 'Mastered' : 'Master'}</button><button class="cbtn" id="mstAll">Bulk Master</button></footer></div>`;
    el.querySelectorAll('button.potn').forEach(b => b.onclick = () => { sel = [+b.dataset.a, +b.dataset.i]; note = ''; SFX('click_001'); mstDraw(h); });
    $('mstGo').onclick = () => { note = can ? mstBuy(h, keys[sel[0]]) : 'Master the node before it first.'; GSFX(note ? 'bump' : 'coin'); renderUp(); };
    $('mstAll').onclick = () => {                                       // every node you can pay for, cheapest first
      let n = 0;
      for (;;) { const k = keys.filter(x => mstNodes(h, x) < MST_N).sort((x, y) => mstNodes(h, x) - mstNodes(h, y))[0]; if (!k || mstBuy(h, k)) break; n++; }
      note = n ? n + ' mastered.' : 'Nothing you can master now.'; GSFX(n ? 'coin' : 'bump'); renderUp();
    };
  };
})();
