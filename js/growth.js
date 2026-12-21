// Growth page (page p-upgrade): a hero's level (fed with mushrooms, js/mushroom.js), specials and ability. Opened from the hero screen with openGrowth(page, key).
// Buying and switching live in adventure.js (renderUp); it calls growthDraw(h) at its end and this file only lays the page out.
// Classic script, loaded after js/charmenu.js and before js/herosel.js.
(function () {
  let pg = 'lv', sel = null;                       // sub page (lv level, sp specials, ab ability) and the selected special
  let fq = { y: 0, b: 0, r: 0 }, ft = 'y', fh = null;   // mushrooms to feed per tier, the selected tier, the hero they are for
  const root = $('p-upgrade');
  const art = h => portrait(h.spr);
  const spots = [[50, 14], [22, 74], [78, 74]];    // the three special nodes (left %, top %) around the hero

  function nodes(h) {
    if (pg === 'sp') {
      const keys = h.sp || [];
      if (!keys.length) return '<p class="upnote">This hero has no specials.</p>';
      return `<div class="gring"></div><div class="gc" style="background-image:url(${art(h)})"></div>` + keys.map((k, i) => {
        const o = upOf(h.id, k), mx = UP_SPECIAL[k].max;
        return `<button class="gn${i === 0 ? ' up' : ''}${k === sel ? ' on' : ''}${o.u >= mx ? ' full' : o.u ? ' lit' : ''}" data-k="${k}" style="left:${spots[i][0]}%;top:${spots[i][1]}%"><b>${o.u}</b><small>/ ${mx}</small><span>${UP_SPECIAL[k].name}</span></button>`;
      }).join('');
    }
    if (pg === 'ab') {
      if (!h.ab) return '<p class="upnote">This hero has no ability.</p>';
      const o = upOf(h.id, 'ab'), mx = UP_ABILITY[h.ab].max;
      return `<div class="gring"></div><img class="gic${o.u ? '' : ' dim'}" src="${abilPic(h.ab, o.u)}" alt="">
        <div class="gdots">${Array.from({ length: mx }, (_, i) => `<i class="${i < o.u ? 'on' : i < o.b ? 'bought' : ''}"></i>`).join('')}</div>`;
    }
    return '';
  }

  // ---- level: mushrooms to EXP ----
  const roomLeft = h => feedRoom(h) - MK.reduce((t, k) => t + fq[k] * MUSH[k].xp, 0);      // EXP still missing to the cap after the chosen mushrooms
  function alloc(h, up) {                          // mushrooms for `up` levels: Yellow first, then Blue, then King, only as many as needed (the last one may overshoot; surplus carries over)
    const o = upOf(h.id, 'lv'), q = { y: 0, b: 0, r: 0 }; let need = -o.x;
    for (let n = o.b; n < Math.min(LV_TOP, o.b + up); n++) need += lvNeed(n);
    for (const k of MK) { if (need <= 0) break; q[k] = Math.min(S.mush[k], Math.ceil(need / MUSH[k].xp)); need -= q[k] * MUSH[k].xp; }
    return q;
  }
  function preview(h, n) {                            // the stat sheet at level n + 1, with what it adds over now in gold
    const keep = S.up[h.id], el = $('upStats'), now = document.createElement('div'), cp0 = combatPower(h);
    now.innerHTML = statSheet(heroBase(h), h);
    S.up[h.id] = Object.assign({}, keep, { lv: { b: n, u: n, x: 0 } });
    el.innerHTML = statSheet(heroBase(h), h);
    const cp1 = combatPower(h);
    $('gPow').innerHTML = `<svg viewBox="0 0 32 32"><path d="M4 4l3-1 12 12-3 3L4 6zM28 4l-3-1L13 15l3 3 12-12zM8 22l3 3-4 4-3-3zM24 22l-3 3 4 4 3-3z"/></svg>${cp0.toLocaleString('en-US')}${cp1 > cp0 ? ` <u>(+${(cp1 - cp0).toLocaleString('en-US')})</u>` : ''}`;
    if (keep) S.up[h.id] = keep; else delete S.up[h.id];
    statGains(el, now, true);
  }
  function feedDraw(h) {
    if (fh !== h.id) { fh = h.id; fq = { y: 0, b: 0, r: 0 }; ft = 'y'; }
    for (const k of MK) fq[k] = Math.min(fq[k], S.mush[k]);
    const o = upOf(h.id, 'lv'), cap = o.b >= LV_TOP, p = feedPlan(h, fq), need = lvNeed(o.b);
    $('gLvN').innerHTML = cap ? `Lv. ${LV_MAX}<small>MAX</small>` : `Lv. ${o.b + 1}${p.up ? `<em> → Lv. ${p.n + 1}</em>` : ''}<small>EXP ${o.x} / ${need}</small>`;
    $('gBar').innerHTML = cap ? '<i class="u" style="width:100%"></i>' : `<i class="b" style="width:${p.up ? 100 : (o.x + p.add) / need * 100}%"></i><i class="u" style="width:${o.x / need * 100}%"></i>`;
    preview(h, cap ? o.b : p.add ? p.n : o.b + 1);    // nothing chosen: what the next single level adds
    $('gMush').innerHTML = MK.map(k => `<div class="gm${k === ft ? ' on' : ''}"><button data-k="${k}" aria-label="${MUSH[k].name}"><img src="${MUSH[k].icon}?v=${VER}" alt=""><b>${S.mush[k].toLocaleString('en-US')}</b></button><span>${fq[k]}</span></div>`).join('');
    const top = feedPlan(h, S.mush).up, sl = $('gSl');      // the slider reaches as many levels as every mushroom you own gives
    sl.max = top; sl.value = Math.min(p.up, top); sl.disabled = !top; sl.style.setProperty('--p', top ? sl.value / top * 100 + '%' : '0%');
    const left = roomLeft(h), q = fq[ft];
    root.querySelector('[data-q="min"]').disabled = root.querySelector('[data-q="-1"]').disabled = q <= 0;
    root.querySelector('[data-q="1"]').disabled = q >= S.mush[ft] || left <= 0;
    root.querySelector('[data-q="max"]').disabled = p.up >= top;
    $('gGo').textContent = cap ? 'Growth complete' : 'Growth'; $('gGo').disabled = !p.add;
  }
  $('gFeed').onclick = e => {
    const h = upHero, m = e.target.closest('.gm button'), b = e.target.closest('.gq'), go = e.target.closest('#gGo');
    if (!h) return;
    if (m) ft = m.dataset.k;
    else if (b) {
      const a = b.dataset.q;
      if (a === 'max') fq = alloc(h, feedPlan(h, S.mush).up); else fq[ft] = a === 'min' ? 0 : Math.max(0, Math.min(S.mush[ft], fq[ft] + +a));
    } else if (go && !go.disabled) { if (feedGo(h, fq)) { fq = { y: 0, b: 0, r: 0 }; GSFX('gem'); renderUp(); return; } }
    else return;
    SFX('click_001'); growthDraw(h);
  };
  $('gSl').oninput = () => { if (upHero) { fq = alloc(upHero, +$('gSl').value); growthDraw(upHero); } };
  function rigLoop() {                             // the hero idling in the middle of the level page
    const c = $('gRig'), h = upHero;
    if (!c || !c.offsetParent || !h || h.legacy) return requestAnimationFrame(rigLoop);
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = Math.round(c.clientWidth * dpr), ht = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== ht) { c.width = w; c.height = ht; }
    const g = c.getContext('2d'); g.clearRect(0, 0, w, ht);
    const bx = Rig.box(h.spr), u = Math.min(ht * .94 / bx[2], w * .98 / (bx[1] - bx[0]));
    Rig.draw(g, h.spr, 'idle', performance.now() / 1000, true, w / 2 - (bx[0] + bx[1]) / 2 * u, ht * .97, false, u, 0, null, heroWeaponSpec(h));
    requestAnimationFrame(rigLoop);
  }
  requestAnimationFrame(rigLoop);

  window.growthDraw = h => {
    const keys = h.sp || [];
    if (!keys.includes(sel)) sel = keys[0] || null;
    root.dataset.g = pg;
    root.querySelectorAll('#upRail button').forEach(b => b.classList.toggle('on', b.dataset.g === pg));
    feedDraw(h);
    $('upSpec').querySelectorAll('.uprow').forEach(r => r.classList.toggle('sel', r.dataset.row === sel));
    const g = $('gNodes'), html = nodes(h);
    if (g.innerHTML !== html) g.innerHTML = html;
    g.querySelectorAll('.gn').forEach(b => b.onclick = () => { sel = b.dataset.k; SFX('click_001'); growthDraw(h); });
  };
  root.querySelectorAll('#upRail button').forEach(b => b.onclick = () => { pg = b.dataset.g; SFX('click_001'); renderUp(); });

  // page: 'lv' | 'sp' | 'ab'; key = the special to show on the specials page
  window.openGrowth = (page, key) => {
    pg = page || 'lv'; if (key && key !== 'ab') sel = key;
    document.querySelector('.tab[data-p="upgrade"]').click();      // shows the page (app.js) and draws it for the active hero
    upHero = viewedHero(); pageBg($('p-upgrade'), viewedHero(), .55); renderUp();
  };
})();
