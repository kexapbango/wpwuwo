// Growth Preview window (the pill next to the title on the hero screen), BD2's growth preview: tabs Characters, Costume and Special. Nothing is bought or changed.
//  Characters: the stat sheet and Combat Power at any level 1-100 (gain over now in gold, red when lower), a Mastery switch (on = with his nodes, off = without), his idle rig and stars.
//  Costume: the hero's ability at any rank (- / + arrows), and the costumes he owns.   Mastery: each arm with any number of nodes, one at a time.
// Classic script, loaded after js/menus/herosel.js. `openGPreview()` is called by the pill (herosel.js).
(function () {
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'gpOv';
  ov.innerHTML = `<div class="box win gp" data-t="ch"><div class="wh"><h3 id="gpT"></h3><button class="wx" id="gpX" aria-label="Close">&#10005;</button></div>
    <div class="wb"><div id="gpL"><div id="gpCh"><div id="gpS"><button id="gpM" aria-label="One level down">&minus;</button><input type="range" id="gpR" min="1" max="${LV_MAX}" step="1" aria-label="Level"><button id="gpP" aria-label="One level up">+</button></div>
      <div id="gpCP"></div><div id="gpStats" class="statsheet"></div></div><div id="gpCo"></div><div id="gpSp"></div></div>
      <div id="gpRt"><button id="gpTg" role="switch" aria-label="Mastery"><i></i><span>Mastery</span></button><canvas id="gpRig"></canvas><div id="gpCt"></div></div></div>
    <nav id="gpTabs"></nav></div>`;
  $('msgOv').parentNode.appendChild(ov);
  const box = ov.querySelector('.box'), $$ = (s, r = ov) => [...r.querySelectorAll(s)];
  let hh = null, tab = 'ch', lvl = 1, spOn = true, rank = 0, sel = null, sv = {};
  const bought = h => (h.sp || []).some(k => upOf(h.id, k).b > 0);
  const stars = h => Math.min(5, window.costumeStars ? costumeStars(costumeOf(h)) : 3);
  function sheet(h, n, noSp) {                            // the stat sheet and Combat Power with the hero at level n + 1 (null = as he is now) and, with noSp, his specials off; his saved state is put back
    const keep = S.up[h.id]; let html, cp;
    try {
      const o = Object.assign({}, keep);
      if (n !== null) o.lv = { b: n, u: n, x: 0 };
      if (noSp) (h.sp || []).forEach(k => { o[k] = Object.assign({}, o[k], { u: 0 }); });
      if (n !== null || noSp) S.up[h.id] = o;
      html = statSheet(heroBase(h), h); cp = combatPower(h);
    } finally { if (keep) S.up[h.id] = keep; else delete S.up[h.id]; }
    return { html, cp };
  }
  const arrows = (mid, lo, hi) => `<button class="ar${lo ? ' off' : ''}" data-a="dn" aria-label="Previous">&#8249;</button><b>${mid}</b><button class="ar${hi ? ' off' : ''}" data-a="up" aria-label="Next">&#8250;</button>`;
  function characters(h) {
    const now = sheet(h, null, false), at = sheet(h, lvl - 1, !spOn), el = $('gpStats'), was = document.createElement('div');
    was.innerHTML = now.html; el.innerHTML = at.html; statGains(el, was, false);
    $$('u', el).forEach(u => { if (/\(-/.test(u.textContent)) u.classList.add('neg'); });
    const d = at.cp - now.cp;
    $('gpCP').innerHTML = `Combat Power <svg viewBox="0 0 32 32"><path d="M4 4l3-1 12 12-3 3L4 6zM28 4l-3-1L13 15l3 3 12-12zM8 22l3 3-4 4-3-3zM24 22l-3 3 4 4 3-3z"/></svg><b>${at.cp.toLocaleString('en-US')}</b>${d ? ` <u class="${d < 0 ? 'neg' : ''}">(${d > 0 ? '+' : '-'}${Math.abs(d).toLocaleString('en-US')})</u>` : ''}`;
    $('gpR').value = lvl; $('gpR').style.setProperty('--p', ((lvl - 1) / (LV_MAX - 1) * 100) + '%');
    const n = stars(h); $('gpCt').innerHTML = `<div id="gpStars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</div>`;
  }
  function costume(h) {
    let body;
    if (!h.ab) body = '<p>This hero has no ability.</p>';
    else {
      const def = UP_ABILITY[h.ab], at = Math.max(1, rank);
      body = `<header><img src="${abilPic(h.ab, rank)}" alt=""><span><b>${def.name}</b><em>Rank ${rank} / ${def.max}${rank ? '' : ' \u00b7 not learned'}</em></span></header><p>${kw(def.d(at))}</p>${rank ? '' : '<p class="dim">Shown at rank 1.</p>'}<p><b>Rank ${def.max}:</b> ${kw(def.r5)}</p>`;
      $('gpCt').innerHTML = arrows('+' + rank, rank <= 0, rank >= def.max);
    }
    const cos = costumesOf(h), ci = costumeIx(h);
    body += '<small class="gph">Costume in possession</small><div class="gpcs">' + cos.map((x, i) => owns(h, i) ? `<button class="gpc${i === ci ? ' on' : ''}" data-co="${i}" title="${x.n}"><img src="${portrait(h.ph ? 'ph_' + x.id : h.spr)}" alt=""></button>` : '').join('') + '</div>';
    $('gpCo').innerHTML = body; if (!h.ab) $('gpCt').innerHTML = '';
  }
  function special(h) {
    const keys = h.sp || [];
    if (!keys.length) { $('gpSp').innerHTML = '<p>This hero has no Mastery.</p>'; $('gpCt').innerHTML = ''; return; }
    if (!keys.includes(sel)) sel = keys[0];
    const def = UP_SPECIAL[sel], v = Math.floor(sv[sel] / MST_LV), at = Math.max(1, v) * MST_LV;
    $('gpSp').innerHTML = `<div class="gpch">${keys.map(k => `<button class="${k === sel ? 'on' : ''}" data-k="${k}"><b>${Math.floor(sv[k] / MST_LV)}</b><small>${UP_SPECIAL[k].name}</small></button>`).join('')}</div>`
      + `<header><b>${def.name}</b><em>${v} / ${MST_N} nodes${v ? '' : ' \u00b7 not mastered'}</em></header><p>${kw(def.d(at))}</p>${v ? '' : '<p class="dim">Shown with 1 node.</p>'}`;
    $('gpCt').innerHTML = arrows('Node ' + v, v <= 0, v >= MST_N);
  }
  function draw() {
    const h = hh, tabs = [['ch', 'Characters'], ['co', 'Costume'], ...(h.sp && h.sp.length ? [['sp', 'Mastery']] : [])];
    if (!tabs.some(([k]) => k === tab)) tab = 'ch';
    box.dataset.t = tab;
    $('gpTabs').innerHTML = tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('');
    $('gpT').innerHTML = `${domIcons(h)}<span>${heroNm(h)}</span>${tab === 'ch' ? `<em>Lv. ${lvl}<small> / ${LV_MAX}</small></em>` : ''}`;
    const can = bought(h), tg = $('gpTg'); tg.classList.toggle('on', can && spOn); tg.disabled = !can; tg.setAttribute('aria-checked', can && spOn);
    $('gpCt').innerHTML = '';
    if (tab === 'ch') characters(h); else if (tab === 'co') costume(h); else special(h);
  }
  const set = v => { lvl = Math.max(1, Math.min(LV_MAX, v)); draw(); };
  $('gpR').oninput = () => set(+$('gpR').value);
  $('gpM').onclick = () => { SFX('click_001'); set(lvl - 1); };
  $('gpP').onclick = () => { SFX('click_001'); set(lvl + 1); };
  $('gpTg').onclick = () => { if ($('gpTg').disabled) return; spOn = !spOn; SFX('click_001'); draw(); };
  ov.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; SFX('click_001'); return draw(); }
    if (t.dataset.k) { sel = t.dataset.k; SFX('click_001'); return draw(); }
    if (t.dataset.co !== undefined) { const h = hh; if (!owns(h, +t.dataset.co)) return; COS[h.id] = +t.dataset.co; SFX('click_001'); if (window.heroRender) heroRender(); return draw(); }
    if (t.dataset.a && !t.classList.contains('off')) {
      const s = t.dataset.a === 'up' ? 1 : -1; SFX('click_001');
      if (tab === 'co') rank = Math.max(0, Math.min(UP_ABILITY[hh.ab].max, rank + s));
      else if (tab === 'sp') sv[sel] = Math.max(0, Math.min(UP_SPECIAL[sel].max, sv[sel] + s * MST_LV));
      draw();
    }
  });
  const close = () => ov.classList.remove('on');
  $('gpX').onclick = () => { SFX('back_001'); close(); };
  ov.onclick = e => { if (e.target === ov) close(); };
  window.openGPreview = () => {
    const h = viewedHero(); if (!h || h.ph) return;
    hh = h; tab = 'ch'; lvl = lvOf(h); spOn = bought(h); rank = h.ab ? upOf(h.id, 'ab').u : 0; sel = null;
    sv = {}; (h.sp || []).forEach(k => { sv[k] = upOf(h.id, k).u; });
    draw(); ov.classList.add('on'); SFX('open_001');
  };
  (function loop() {                                      // the hero idling on the right
    const c = $('gpRig'), h = hh;
    if (!c || !c.offsetParent || !h || h.legacy) return requestAnimationFrame(loop);
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * dpr), ht = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }
    const g = c.getContext('2d'); g.clearRect(0, 0, w, ht);
    const bx = Rig.box(h.spr), u = Math.min(ht * .94 / bx[2], w * .98 / (bx[1] - bx[0]));
    Rig.draw(g, h.spr, 'idle', performance.now() / 1000, true, w / 2 - (bx[0] + bx[1]) / 2 * u, ht * .97, false, u, 0, null, heroWeaponSpec(h));
    requestAnimationFrame(loop);
  })();
})();
