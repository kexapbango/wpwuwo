// Growth page (page p-upgrade): a hero's level, specials and ability. Opened from the hero screen with openGrowth(page, key).
// Buying and switching live in adventure.js (renderUp); it calls growthDraw(h) at its end and this file only lays the page out.
// Classic script, loaded after js/charmenu.js and before js/herosel.js.
(function () {
  let pg = 'lv', sel = null;                       // sub page (lv level, sp specials, ab ability) and the selected special
  const root = $('p-upgrade');
  const art = h => `assets/portraits/${h.spr}.webp?v=${VER}`;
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
      return `<div class="gring"></div><img class="gic${o.u ? '' : ' dim'}" src="assets/ui/abil_${h.ab}.png?v=${VER}" alt="">
        <div class="gdots">${Array.from({ length: mx }, (_, i) => `<i class="${i < o.u ? 'on' : i < o.b ? 'bought' : ''}"></i>`).join('')}</div>`;
    }
    return `<img class="gArt" src="${art(h)}" alt="">`;
  }

  window.growthDraw = h => {
    const keys = h.sp || [];
    if (!keys.includes(sel)) sel = keys[0] || null;
    root.dataset.g = pg;
    root.querySelectorAll('#upRail button').forEach(b => b.classList.toggle('on', b.dataset.g === pg));
    const o = upOf(h.id, 'lv');
    $('gLvN').innerHTML = `Lv. ${o.u + 1}<small>${o.b + 1} bought · max ${LV_MAX}</small>`;
    $('gBar').innerHTML = `<i class="b" style="width:${(o.b + 1) / LV_MAX * 100}%"></i><i class="u" style="width:${(o.u + 1) / LV_MAX * 100}%"></i>`;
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
    upHero = viewedHero(); renderUp();
  };
})();
