// Selected hero screen (page p-hero): hero list down the left, tabs Info, Costume and Gear (the Gear tab is built in js/menus/gearpage.js), the hero in the middle, the stat sheet or the skills on the right.
// Classic script, loaded after js/menus/charmenu.js. The viewed hero is separate from the active hero (S.hero): viewing never swaps.
(function () {
  let vid = null, tab = 'info', cs = 'pot', ct = 'skill';      // viewed hero, tab, what the Upgrade button opens on the Costume tab
  const heroes = allHeroes;
  const viewed = () => heroes().find(h => h.id === vid) || hero();
  const lv = lvOf;
  const art = artOf;
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-hero';
  pg.innerHTML = `<div id="hList"></div>
    <div id="hTabs"><button data-t="info">Info</button><button data-t="costume">Costume</button><button data-t="gear">Gear</button></div>
    <img id="hsArt" alt=""><div id="hGArc"></div><button id="hSkill"></button><div id="hBrief"></div><div id="hBar"><span>Combat Power</span><b id="hCP"></b><button id="hQ" aria-label="Open the stats page">?</button></div><div id="hCos"></div><div id="hPick"></div><div id="hGear"><div id="gPre"></div><div id="gTop"><canvas id="gSd"></canvas><span>Combat Power<b id="gCP"></b></span><button class="grd" id="gRec"><i><svg viewBox="0 0 24 24"><path d="M12 3C7.5 3 4.5 6.5 4.5 11v5H8v4h8v-4h3.5v-5c0-4.500-3-8-7.500-8zM8.5 12h7"/></svg></i>Recommended Gear</button><button class="grd" id="gPreB"><i><svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5"/></svg></i>Preset</button></div><div id="gBtns"><button class="cbtn" id="gUpEq">Upgrade Equipped Gear</button><button class="cbtn" id="gRem">Remove All</button><button class="cbtn" id="gAuto">Auto Equip</button></div><div id="gFit"></div><div id="gStats" class="statsheet"></div><div id="gBag"><header><label id="gDet" class="dsw"><span>See Details</span><input type="checkbox" id="gDetC"><i></i></label><label id="gInf" class="dsw"><span>See information</span><input type="checkbox" id="gInfC"><i></i></label><div id="gFbar"><div id="gFilt"></div><button class="gro" id="gFiltB" aria-label="Filter"><svg viewBox="0 0 24 24"><path d="M3 5h11l-4 5v7l-3-2v-5zM15 11h6M15 15h6M15 19h6"/></svg></button><button class="gro" id="gSortB" aria-label="Sort"><svg viewBox="0 0 24 24"><path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 11h5M14 16h3"/></svg></button><div id="gSortM"></div></div></header><div id="gGrid"></div><footer><b id="gBagN"></b><button class="cbtn" id="gBuy"></button><small id="gMsg"></small><i class="brk"></i><button class="cbtn" id="gUpAll">Upgrade All</button><button class="cbtn" id="gSel">Select Gear</button><button class="cbtn" id="gCraft">Craft Gear</button></footer></div></div><button class="cbtn" id="hsGrow">Growth</button>`;
  $('p-shop').before(pg);
  { const t = document.getElementById('title'), gp = document.createElement('button'), st = document.createElement('div'); gp.id = 'hGP'; gp.innerHTML = '<b>+</b>Growth Preview'; st.id = 'hStars'; t.append(gp, st);
    const d = document.createElement('i'); d.id = 'hDom'; t.querySelector('span').before(d); }      // the pill sits after the name and the stars under it, inside the shared title row
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));

  pg.insertAdjacentHTML('beforeend', '<button id="hsSet" class="btn"></button>');
  $('hsSet').onclick = () => {
    const h = viewed();
    if (h.ph || h.id === hero().id) return;
    if (run) { SFX('back_001'); return message('Heroes', 'Heroes can only be swapped between runs.'); }
    S.hero = h.id; save(); applyHero(); SFX('click_001'); render();
  };
  window.viewedHero = viewed;
  window.heroTitle = () => { const h = viewed(); return tab === 'gear' ? 'Gear' : heroNm(h) + '  Lv. ' + lv(h); };
  function render() {
    const h = viewed(), cur = hero();
    if (h.ph && tab === 'gear') tab = 'info';                 // placeholder heroes have no Gear tab
    $('hTabs').querySelector('[data-t="gear"]').style.display = h.ph ? 'none' : '';
    $('hList').innerHTML = heroes().map(x => `<button class="hl${x.id === h.id ? ' on' : ''}${x.id === cur.id ? ' act' : ''}${x.ph ? ' ph' : ''}" data-id="${x.id}"><i style="background-image:url(${art(x)})"></i><span>${heroNm(x)}</span></button>`).join('');
    { const on = $('hList').querySelector('.hl.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    $('hList').querySelectorAll('.hl').forEach(b => b.onclick = () => { vid = b.dataset.id; SFX('click_001'); render(); });
    const an = cosArt(h, costumeOf(h)); tapShow($('hsArt'), an); $('hsArt').classList.toggle('cg', CG_ART.includes(an));
    brief(h); head(h); arc(h); $('hCP').textContent = (h.ph ? h.cp : combatPower(h)).toLocaleString('en-US'); $('hQ').style.visibility = h.ph ? 'hidden' : '';
    document.querySelector('#title span').textContent = heroTitle();
    pg.dataset.tab = tab; pg.dataset.ph = h.ph ? '1' : ''; pageBg(pg, h, tab === 'gear' ? null : .35);
    $('hTabs').querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('hsGrow').textContent = tab === 'costume' ? 'Upgrade' : h.ph || lvOf(h) < LV_MAX ? 'Growth' : awkDone(h) ? 'Awakening complete' : 'Awakening'; $('hsGrow').style.display = h.ph ? 'none' : '';
    { const b = $('hsSet'), on = h.id === cur.id; b.hidden = !!h.ph; b.disabled = on; b.textContent = on ? 'Active' : 'Set Active'; }
    if (tab === 'costume') costume(h);
    if (tab === 'gear') gearDraw(h);
  }
  // the stars under the name (their left edge follows the name; the pill is after it in the title row)
  function head(h) {
    $('hDom').innerHTML = domIcons(h);
    const n = Math.min(5, window.costumeStars ? costumeStars(costumeOf(h)) : 3);
    $('hStars').innerHTML = '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(5 - n);
    const put = () => { $('hStars').style.left = document.querySelector('#title span').offsetLeft + 'px'; };
    put(); requestAnimationFrame(put);
  }
  // Info tab: the Attuned Stat block (the full stats are on the Stats page, statpage.js); a placeholder hero keeps his short panel
  function brief(h) {
    $('hBrief').classList.toggle('att', !h.ph);
    if (h.ph) {                                           // placeholder hero: fixed numbers, no stat sheet
      const row = (n, v) => `<p><span>${n}</span><b>${v}</b></p>`;
      $('hBrief').innerHTML = `<header><i class="pt" style="background-image:url(${art(h)})"></i><span><b>${(ROLES[h.role] || {}).n || ''}${domsOf(h).length ? ' · ' + domNames(h) : ''}</b><em>Lv. ${lv(h)}</em></span>${domIcons(h)}</header>`
        + row('HP', h.hp) + row(statName(h.mag ? 'mp' : 'atk'), h.atk) + row(statName('def'), statText('def', h.def)) + `<small>${PROFILE[h.id].ttl}</small>`;
      return;
    }
    $('hBrief').innerHTML = attBlock(h);
    if ($('attB')) $('attB').onclick = () => { SFX('click_001'); attOpen(h); };
  }
  // Info tab: the worn gear in an arc beside the hero, and the worn costume's skill
  function arc(h) {
    const eq = (!h.ph && S.gear.eq[h.id]) || {};
    $('hGArc').innerHTML = h.ph ? '' : GSLOTS.map(sl => { const it = eq[sl];
      return `<button data-sl="${sl}" class="${it ? 'has' : ''}" aria-label="${GSLOT_NAME[sl]}" style="${it ? 'border-color:' + gearRar(it.r).color : ''}">`
        + (it ? `<img src="${gearIcon(it.id, it.r, gearLook(it), gearD(it))}?v=${VER}" style="filter:${gearTint(it.id)}" alt="">${it.u ? `<s>+${it.u}</s>` : ''}` : `<img class="gh" src="${gSlotSrc(sl)}" alt="">`) + '</button>'; }).join('');
    const rk = h.ab ? upOf(h.id, 'ab').u : 0;
    $('hSkill').hidden = !(h.ab && !h.ph);
    if (h.ab && !h.ph) $('hSkill').innerHTML = `<b>+</b><img src="${abilPic(h.ab, rk)}" alt="${UP_ABILITY[h.ab].name}">${rk ? `<s>+${rk}</s>` : ''}`;
    $('hGArc').querySelectorAll('[data-sl]').forEach(b => b.onclick = () => {
      if (eq[b.dataset.sl]) return openGear({ slot: b.dataset.sl });
      tab = 'gear'; SFX('click_001'); render();
    });
  }
  $('hSkill').onclick = () => openCostumeItem(viewed());
  $('hQ').onclick = $('hBar').onclick = () => { if (!viewed().ph) openHeroStats(); };
  // Costume tab: costume name and hero name on top, then the tabs Skill, Special, Profile and Line; the costume picker sits under the hero's art
  const ROWS = [['World', 'world'], ['Height', 'ht'], ['Birthday', 'bd'], ['Affiliation / Position', 'aff'], ['Hobby', 'hob'], ['What I like', 'like'], ['What I dislike', 'dis'], ['What I cherish', 'cher']];
  const NONE = 'Not written yet.';
  function skillBody(h, c) {                              // only skills: a placeholder hero's four, or the hero's ability (his Mastery has its own tab)
    if (h.ph) return `<section class="cbody">${c.sk.map((s, k) => `<div class="sk"><header><i>${k + 1}</i><span><b>${s.n}</b><em>SP ${s.sp} · Cooldown ${s.cd} turn${s.cd > 1 ? 's' : ''}</em></span></header><p>${kw(s.d)}</p></div>`).join('')}</section>`;
    if (!h.ab) return '<section class="cbody"><p>This hero has no skills.</p></section>';
    const def = UP_ABILITY[h.ab], o = upOf(h.id, 'ab'), at = Math.max(1, o.u);
    return `<section class="cbody"><header><img src="${abilPic(h.ab, o.u)}" alt=""><span><b>${def.name}</b><em>Rank ${o.u} / ${def.max}${o.u ? '' : ' · not learned'}</em></span></header>`
      + `<p>${kw(def.d(at))}</p>${o.u ? '' : '<p class="dim">Shown at rank 1.</p>'}<p><b>Rank ${def.max}:</b> ${kw(def.r5)}</p></section>`;
  }
  function specialBody(h) {                               // the hero's Mastery, one block per arm
    return `<section class="cbody">${(h.sp || []).map(k => {
      const def = UP_SPECIAL[k], n = mstNodes(h, k), at = Math.max(1, n) * MST_LV;
      return `<div class="sk"><header><i>${n}</i><span><b>${def.name}</b><em>${n} / ${MST_N} nodes${n ? '' : ' \u00b7 not mastered'}</em></span></header><p>${kw(def.d(at))}</p>${n ? '' : '<p class="dim">Shown with 1 node.</p>'}</div>`;
    }).join('')}</section>`;
  }
  function profileBody(c) {                               // the costume's profile: a quote, labelled rows, two rumors
    const p = CPROF[c.id], row = (n, v) => `<p><span>${n}</span><b>${v || NONE}</b></p>`;
    return `<section class="cbody hpf"><p class="intro">${p.intro || NONE}</p>`
      + ROWS.map(([n, k]) => row(k === 'world' ? n + '<button id="hWq" aria-label="What is World?">?</button>' : n, p[k])).join('')
      + p.rum.map((r, i) => row('Rumor ' + (i + 1), r)).join('') + '</section>';
  }
  function lineBody(c) {                                  // no voice audio yet: a tap only marks the line
    return `<section class="cbody hln">${CPROF[c.id].lines.map(l => `<button><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.500A8.300 8.300 0 0 1 19.500 9M19 16.500A8.300 8.300 0 0 1 4.500 15M19.500 4.500V9H15M4.500 19.500V15H9"/><path class="tri" d="M10 8.500L16 12L10 15.500Z"/></svg><span>${l}</span></button>`).join('')}</section>`;
  }
  function costume(h) {
    const cos = costumesOf(h), ci = costumeIx(h), c = cos[ci], tabs = [['skill', 'Skill'], ...(h.sp && h.sp.length ? [['special', 'Mastery']] : []), ['profile', 'Profile'], ['line', 'Line']];
    if (!tabs.some(([k]) => k === ct)) ct = 'skill';
    cs = ct === 'special' ? 'mst' : 'pot';                 // what the Upgrade button opens on the Growth page
    $('hPick').innerHTML = '<small>Select Costume</small><div>' + cos.map((x, i) => `<button class="cp${i === ci ? ' on' : ''}${owns(h, i) ? '' : ' lock'}" data-co="${i}" title="${x.n}"><img src="${portrait(cosArt(h, x))}" alt=""></button>`).join('') + '</div>';
    $('hCos').innerHTML = `<div class="chd"><b>${c.n}</b><em>${heroNm(h)} · ${(ROLES[h.role] || {}).n || ''}</em></div>`
      + `<nav class="cst">${tabs.map(([k, n]) => `<button data-ct="${k}" class="${ct === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`
      + (ct === 'profile' ? profileBody(c) : ct === 'line' ? lineBody(c) : ct === 'special' ? specialBody(h) : skillBody(h, c));
    { const wq = $('hWq'); if (wq) wq.onclick = () => message(CPROF[c.id].world + ' world', WORLDS[CPROF[c.id].world]); }
    $('hCos').querySelectorAll('.hln button').forEach(b => b.onclick = () => { $('hCos').querySelectorAll('.hln button').forEach(x => x.classList.toggle('on', x === b)); SFX('click_001'); });
    $('hPick').querySelectorAll('[data-co]').forEach(b => b.onclick = () => { if (!owns(h, +b.dataset.co)) return SFX('back_001'); COS[h.id] = +b.dataset.co; SFX('click_001'); render(); });
    $('hCos').querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { ct = b.dataset.ct; SFX('click_001'); render(); });
  }
  $('hTabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; SFX('click_001'); render(); });
  $('hGP').onclick = () => openGPreview();
  $('hsGrow').onclick = () => openGrowth(tab === 'costume' ? cs : lvOf(viewedHero()) < LV_MAX ? 'lv' : 'awk');
  window.heroRender = render;
  window.openHero = id => { if (id) vid = id; show('hero'); render(); SFX('click_001'); };
})();
