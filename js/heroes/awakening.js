// Awakening (ARCHITECTURE 2): level 100 only. Three nodes of 10 steps, then the center. S.awk = { heroId: { hp, atk, def, c } }
// Classic script, loaded after js/heroes/potential.js and BEFORE js/adventure/adventure.js: gearApply calls awkStats.
(function () {
  const STEPS = 10, CENTER = 5000, stepCost = n => 200 + 40 * n, KEYS = ['hp', 'atk', 'def'];
  let sel = 'hp', hero = null;
  const of = h => (S.awk && S.awk[h.id]) || {};
  const capped = h => !h.ph && 1 + upOf(h.id, 'lv').u >= LV_MAX;
  const magic = h => { const b = heroRaw(h); return b.mp > b.atk; };
  const tank = h => h.role === 'tank' || h.role === 'support';
  function vals(h, k, n) {                                  // what n steps of a node give
    const b = heroRaw(h), f = n / STEPS;
    if (k === 'hp') return Math.round(Math.round(b.maxhp * (LV_MAX + 5) / 6 * .2) * f);
    if (k === 'atk') return Math.round(Math.round(Math.max(b.atk, b.mp) * (LV_MAX + 10) / 11 * .1) * f);
    return .08 * f;
  }
  const center = h => tank(h) ? { maxhp: .14, def: .04 } : { atk: .12, ddmg: .1 };
  window.awkStats = h => {
    if (!S.awk || !S.awk[h.id] || !capped(h)) return {};
    const o = of(h), c = o.c ? center(h) : {};
    return { hpf: vals(h, 'hp', o.hp || 0), atkf: vals(h, 'atk', o.atk || 0), nodeDef: vals(h, 'def', o.def || 0), maxhp: c.maxhp, atk: c.atk, def: c.def, ddmg: c.ddmg };
  };
  window.awkDone = h => !!of(h).c;
  const full = h => KEYS.every(k => of(h)[k] >= STEPS);
  const cost = (h, k) => k === 'c' ? (of(h).c || !full(h) ? 0 : CENTER) : (of(h)[k] || 0) >= STEPS ? 0 : stepCost(of(h)[k] || 0);   // 0 = nothing to buy
  window.awkBuy = (h, k) => {
    const c = cost(h, k); if (!capped(h) || !c || S.coins < c) return false;
    spend(c); S.awk = S.awk || {}; const o = S.awk[h.id] = S.awk[h.id] || {}; o[k] = (o[k] || 0) + 1; return true;
  };
  const bulk = h => { let n = 0; for (;;) { const k = [...KEYS, 'c'].filter(k => cost(h, k) && cost(h, k) <= S.coins).sort((a, b) => cost(h, a) - cost(h, b))[0]; if (!k || !awkBuy(h, k)) return n; n++; } };

  const root = $('gAwk'), pc = v => (v * 100).toFixed(2) + '%';
  const ICON = { hp: '♥', atk: '⚔', def: '⛨' };
  const name = (h, k) => k === 'hp' ? 'HP' : k === 'atk' ? (magic(h) ? 'Magic Power' : 'ATK') : k === 'def' ? (magic(h) ? 'MDEF' : 'DEF') : 'Awakening';
  root.innerHTML = `<div id="awS"><div id="awW"><svg viewBox="0 0 100 100"></svg>
    <button data-k="c" aria-label="Center Awakening"><span></span><canvas></canvas></button>${KEYS.map(k => `<button data-k="${k}"><i>${ICON[k]}</i><b></b></button>`).join('')}</div></div><div id="awP"></div>`;
  const bg = document.createElement('div'); bg.id = 'awBg'; $('p-upgrade').prepend(bg);
  const AT = { hp: -90, atk: 150, def: 30 }, pt = (a, r) => `${(50 + r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(55 + r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
  const LINK = { hp: 'M50 23.5V28', atk: 'M24.5 73.8L28.2 71', def: 'M75.5 73.8L71.8 71' };      // node edge to ring
  const seal = o => '<circle class="thin" cx="50" cy="55" r="30"/>' + KEYS.map(k => `<path class="ln${o[k] ? ' flow' : ''}" d="${LINK[k]}"/>`
    + Array.from({ length: STEPS }, (_, i) => { const a = AT[k] - 55 + i * 11; return `<path class="seg${i < (o[k] || 0) ? ' lit' : ''}" d="M${pt(a + 1.6, 27)}A27 27 0 0 1 ${pt(a + 9.4, 27)}"/>`; }).join('')).join('');
  let pattern = '', key = '';
  function paint(h) {                                       // the hero's domain colours and pattern (POTLAY, js/heroes/potential.js)
    const d = domsOf(h), a = POTLAY[d[0]] ? d[0] : 'space', now = a + (d[1] || '');
    if (now === key) return; key = now;
    for (const e of [bg, $('gAwk')]) { e.style.setProperty('--d1', DOMAINS[a].c); e.style.setProperty('--d2', (DOMAINS[d[1]] || DOMAINS[a]).c); }
    pattern = `<svg viewBox="0 0 470 320" preserveAspectRatio="xMidYMid slice"><g>${POTLAY[a].deco()}</g>${POTLAY[d[1]] ? `<g class="two">${POTLAY[d[1]].deco()}</g>` : ''}</svg>`;
    bg.innerHTML = `<div class="base">${pattern}</div>`;
    root.querySelector('[data-k="c"] span').innerHTML = domIcon(a);
  }
  $('p-upgrade').addEventListener('pointerdown', e => {      // a tap lights the dark: a bright copy of the pattern, painted once, only its opacity animates
    if ($('p-upgrade').dataset.g !== 'awk') return;
    const r = bg.getBoundingClientRect(), l = document.createElement('div'), old = bg.querySelectorAll('.awl');
    if (old.length >= 5) old[0].remove();
    l.className = 'awl'; l.innerHTML = pattern;
    l.style.setProperty('--x', (e.clientX - r.left) * bg.offsetWidth / r.width + 'px'); l.style.setProperty('--y', (e.clientY - r.top) * bg.offsetHeight / r.height + 'px');
    l.onanimationend = () => l.remove(); bg.append(l);
  });
  window.awkDraw = h => {
    paint(h);
    if (hero !== h.id) { hero = h.id; sel = 'hp'; }
    const o = of(h);
    root.querySelector('#awW > svg').innerHTML = seal(o);
    $('awW').classList.toggle('ready', full(h) && !o.c); $('awW').classList.toggle('done', !!o.c);
    root.querySelectorAll('#awW button').forEach(b => {
      if (b.dataset.k !== 'c') b.style.setProperty('--f', (o[b.dataset.k] || 0) * 100 / STEPS + '%');
      const k = b.dataset.k, done = k === 'c' ? o.c : o[k] >= STEPS;
      b.classList.toggle('on', k === sel); b.classList.toggle('full', !!done);
      if (k !== 'c') { b.querySelector('b').textContent = `${o[k] || 0}/${STEPS}`; b.setAttribute('aria-label', name(h, k)); }
    });
    const row = (t, v, off) => `<p${off ? ' class="z"' : ''}><span>${t}</span><b>${v}</b></p>`, c = center(h), price = cost(h, sel);
    const CN = { maxhp: 'HP', def: name(h, 'def'), atk: name(h, 'atk'), ddmg: 'Domain DMG' };
    $('awP').innerHTML = '<h4>Engraving</h4>' + KEYS.map(k => row(`${name(h, k)} <small>${o[k] || 0}/${STEPS}</small>`, k === 'def' ? pc(vals(h, k, o[k] || 0)) : vals(h, k, o[k] || 0))).join('')
      + '<h4>Awakening</h4>' + Object.keys(c).map(k => row(CN[k], pc(c[k]), !o.c)).join('')
      + `<footer><small>${price ? `${name(h, sel)}: ${price.toLocaleString('en-US')} coins` : sel === 'c' && !o.c ? 'Fill all three nodes first' : 'Complete'}</small>
        ${price || (sel === 'c' && !o.c) ? `<button class="cbtn" data-a="one"${price && S.coins >= price ? '' : ' disabled'}>${sel === 'c' ? 'Awaken' : 'Engrave'}</button>` : ''}${o.c ? '' : `<button class="cbtn grey" data-a="all"${[...KEYS, 'c'].some(k => cost(h, k) && cost(h, k) <= S.coins) ? '' : ' disabled'}>Bulk Engrave</button>`}</footer>`;
  };
  root.onclick = e => {
    const h = upHero, k = e.target.closest('[data-k]'), a = e.target.closest('[data-a]');
    if (!h || (!k && !a)) return;
    SFX('click_001');
    if (k) { sel = k.dataset.k; return awkDraw(h); }
    const was = awkDone(h);
    if (a.dataset.a === 'one' ? awkBuy(h, sel) : bulk(h)) {
      GSFX('gem'); save(); renderUp();
      if (!was && awkDone(h)) { const w = $('awW'); w.classList.add('flash'); setTimeout(() => w.classList.remove('flash'), 900); }
    }
  };
  (function loop() {                                        // the hero idling in the ring
    const c = root.querySelector('canvas'), h = c.offsetParent && upHero;      // upHero exists only after adventure.js
    if (h && !h.legacy) {
      const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * dpr), ht = Math.round(c.clientHeight * dpr);
      if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }
      const g = c.getContext('2d'); g.clearRect(0, 0, w, ht);
      const bx = Rig.box(h.spr), u = Math.min(ht * .8 / bx[2], w * .9 / (bx[1] - bx[0]));
      Rig.draw(g, h.spr, 'idle', performance.now() / 1000, true, w / 2 - (bx[0] + bx[1]) / 2 * u, ht * .9, false, u, 0, null, heroWeaponSpec(h));
    }
    requestAnimationFrame(loop);
  })();
})();
