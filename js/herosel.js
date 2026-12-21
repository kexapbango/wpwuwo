// Selected hero screen (page p-hero): hero list down the left, tabs Info, Costume and Gear (the Gear tab is built in js/gearpage.js), the hero in the middle, the stat sheet or the skills on the right.
// Classic script, loaded after js/charmenu.js. The viewed hero is separate from the active hero (S.hero): viewing never swaps.
(function () {
  let vid = null, tab = 'info', cs = 'ab', ct = 'skill';       // viewed hero, tab, what the Upgrade button opens on the Costume tab ('ab' = the ability, else the first special's key)
  const heroes = allHeroes;
  const viewed = () => heroes().find(h => h.id === vid) || hero();
  const lv = lvOf;
  const art = artOf;
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-hero';
  pg.innerHTML = `<div id="hList"></div>
    <div id="hTabs"><button data-t="info">Info</button><button data-t="costume">Costume</button><button data-t="gear">Gear</button></div>
    <img id="hsArt" alt=""><div id="hBrief"></div><div id="hBar"><span>Combat Power</span><b id="hCP"></b><button id="hQ" aria-label="Open the stats page">?</button></div><div id="hCos"></div><div id="hPick"></div><div id="hGear"><div id="gTop"><canvas id="gSd"></canvas><span>Combat Power<b id="gCP"></b></span></div><div id="gBtns"><button class="cbtn" id="gRem">Remove All</button><button class="cbtn" id="gAuto">Auto Equip</button></div><div id="gFit"></div><div id="gStats" class="statsheet"></div><div id="gBag"><div id="gPre"></div><header><b id="gBagN"></b><label id="gDet" class="dsw"><span>See Details</span><input type="checkbox" id="gDetC"><i></i></label><div id="gFilt"></div></header><div id="gGrid"></div><footer><small id="gMsg"></small><button class="cbtn" id="gBuy"></button></footer></div></div><button class="cbtn" id="hsGrow">Growth</button>`;
  $('p-shop').before(pg);
  { const t = document.getElementById('title'), gp = document.createElement('button'), st = document.createElement('div'); gp.id = 'hGP'; gp.innerHTML = '<b>+</b>Growth Preview'; st.id = 'hStars'; t.append(gp, st); }      // the pill sits after the name and the stars under it, inside the shared title row
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));

  window.viewedHero = viewed;
  window.heroTitle = () => { const h = viewed(); return tab === 'gear' ? 'Gear' : heroNm(h) + '  Lv. ' + lv(h); };
  function render() {
    const h = viewed(), cur = hero();
    if (h.ph && tab === 'gear') tab = 'info';                 // placeholder heroes have no Gear tab
    $('hTabs').querySelector('[data-t="gear"]').style.display = h.ph ? 'none' : '';
    $('hList').innerHTML = heroes().map(x => `<button class="hl${x.id === h.id ? ' on' : ''}${x.id === cur.id ? ' act' : ''}${x.ph ? ' ph' : ''}" data-id="${x.id}"><i style="background-image:url(${art(x)})"></i><span>${heroNm(x)}</span></button>`).join('');
    { const on = $('hList').querySelector('.hl.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    $('hList').querySelectorAll('.hl').forEach(b => b.onclick = () => { vid = b.dataset.id; SFX('click_001'); render(); });
    const an = h.ph ? 'ph_' + costumeOf(h).id : h.spr; tapShow($('hsArt'), an); $('hsArt').classList.toggle('cg', CG_ART.includes(an));
    brief(h); head(h); $('hCP').textContent = (h.ph ? h.cp : combatPower(h)).toLocaleString('en-US'); $('hQ').style.visibility = h.ph ? 'hidden' : '';
    document.querySelector('#title span').textContent = heroTitle();
    pg.dataset.tab = tab; pg.dataset.ph = h.ph ? '1' : '';
    $('hTabs').querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('hsGrow').textContent = tab === 'costume' ? 'Upgrade' : 'Growth'; $('hsGrow').style.display = h.ph ? 'none' : '';
    if (tab === 'costume') costume(h);
    if (tab === 'gear') gearDraw(h);
  }
  // the stars under the name (their left edge follows the name; the pill is after it in the title row)
  function head(h) {
    const n = Math.min(5, window.costumeStars ? costumeStars(costumeOf(h)) : 3);
    $('hStars').innerHTML = '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(5 - n);
    const put = () => { $('hStars').style.left = document.querySelector('#title span').offsetLeft + 'px'; };
    put(); requestAnimationFrame(put);
  }
  // Info tab: a short panel (domain, role, level, HP / ATK / DEF); the full list is on the Stats page (statpage.js)
  function brief(h) {
    if (h.ph) {                                           // placeholder hero: fixed numbers, no stat sheet
      const row = (n, v) => `<p><span>${n}</span><b>${v}</b></p>`;
      $('hBrief').innerHTML = `<header><i class="pt" style="background-image:url(${art(h)})"></i><span><b>${(ROLES[h.role] || {}).n || ''}${domsOf(h).length ? ' · ' + domNames(h) : ''}</b><em>Lv. ${lv(h)}</em></span>${domIcons(h)}</header>`
        + row('HP', h.hp) + row(h.mag ? 'Magic Power' : 'ATK', h.atk) + row('DEF', h.def) + `<small>${PROFILE[h.id].ttl}</small>`;
      return;
    }
    const b = heroBase(h), mag = b.atype === 'mag', row = (n, v) => `<p><span>${n}</span><b>${v}</b></p>`;
    $('hBrief').innerHTML = `<header><i class="pt" style="background-image:url(${art(h)})"></i><span><b>${(ROLES[h.role] || {}).n || ''}${domsOf(h).length ? ' · ' + domNames(h) : ''}</b><em>Lv. ${lv(h)}</em></span>${domIcons(h)}</header>`
      + row('HP', Math.round(b.maxhp)) + row(mag ? 'Magic Power' : 'ATK', Math.round(mag ? b.mp : b.atk)) + row('DEF', Math.round(100 * b.def / (b.def + kNow())) + '%') + `<small>${h.info}</small>`;
  }
  $('hQ').onclick = $('hBar').onclick = () => { if (!viewed().ph) openHeroStats(); };
  // Costume tab: costume name and hero name on top, then the tabs Skill, Special, Profile (an ID card) and Line; the costume picker sits under the hero's art
  const ROWS = [['Age', 'age'], ['Height', 'ht'], ['Birthday', 'bd'], ['Home', 'home'], ['Hobby', 'hob'], ['Likes', 'like'], ['Dislikes', 'dis']];
  function skillBody(h, c) {                              // only skills: a placeholder hero's four, or the hero's ability (his specials are on the Special tab)
    if (h.ph) return `<section class="cbody">${c.sk.map((s, k) => `<div class="sk"><header><i>${k + 1}</i><span><b>${s.n}</b><em>SP ${s.sp} · Cooldown ${s.cd} turn${s.cd > 1 ? 's' : ''}</em></span></header><p>${kw(s.d)}</p></div>`).join('')}</section>`;
    if (!h.ab) return '<section class="cbody"><p>This hero has no skills.</p></section>';
    const def = UP_ABILITY[h.ab], o = upOf(h.id, 'ab'), at = Math.max(1, o.u);
    return `<section class="cbody"><header><img src="${abilPic(h.ab, o.u)}" alt=""><span><b>${def.name}</b><em>Rank ${o.u} / ${def.max}${o.u ? '' : ' · not learned'}</em></span></header>`
      + `<p>${kw(def.d(at))}</p>${o.u ? '' : '<p class="dim">Shown at rank 1.</p>'}<p><b>Rank ${def.max}:</b> ${kw(def.r5)}</p></section>`;
  }
  function specialBody(h) {                               // the hero's specials (stats he can level up), one block each
    return `<section class="cbody">${(h.sp || []).map(k => {
      const def = UP_SPECIAL[k], o = upOf(h.id, k), at = Math.max(1, o.u);
      return `<div class="sk"><header><i>${o.u}</i><span><b>${def.name}</b><em>Level ${o.u} / ${def.max}${o.u ? '' : ' \u00b7 not learned'}</em></span></header><p>${kw(def.d(at))}</p>${o.u ? '' : '<p class="dim">Shown at level 1.</p>'}</div>`;
    }).join('')}</section>`;
  }
  function profileBody(h, c) {                            // the ID card: portrait, name, title, labelled fields, then a short story
    const p = PROFILE[h.id];
    return `<section class="cbody idc"><div class="idh"><i class="pt" style="background-image:url(${art(h)})"></i><span><b>${p.hn}</b><em>${p.ttl}</em></span>${domIcons(h)}</div>`
      + `<p><span>Costume</span><b>${c.n}</b></p><p><span>Role</span><b>${(ROLES[h.role] || {}).n || ''}</b></p>`
      + ROWS.map(([n, k]) => `<p><span>${n}</span><b>${p[k]}</b></p>`).join('') + `<p class="story">${p.story}</p></section>`;
  }
  function lineBody(h) {
    const p = PROFILE[h.id];
    return `<section class="cbody">${['Greeting', 'In battle', 'Idle'].map((n, i) => `<div class="lq"><small>${n}</small><p>\u201c${p.lines[i]}\u201d</p></div>`).join('')}</section>`;
  }
  function costume(h) {
    const cos = costumesOf(h), ci = costumeIx(h), c = cos[ci], tabs = [['skill', 'Skill'], ...(h.sp && h.sp.length ? [['special', 'Special']] : []), ['profile', 'Profile'], ['line', 'Line']];
    if (!tabs.some(([k]) => k === ct)) ct = 'skill';
    cs = ct === 'special' ? h.sp[0] : 'ab';                // what the Upgrade button opens on the Growth page
    $('hPick').innerHTML = '<small>Select Costume</small><div>' + cos.map((x, i) => `<button class="cp${i === ci ? ' on' : ''}${owns(h, i) ? '' : ' lock'}" data-co="${i}" title="${x.n}"><img src="${portrait(h.ph ? 'ph_' + x.id : h.spr)}" alt=""></button>`).join('') + '</div>';
    $('hCos').innerHTML = `<div class="chd"><b>${c.n}</b><em>${heroNm(h)} · ${(ROLES[h.role] || {}).n || ''}</em></div>`
      + `<nav class="cst">${tabs.map(([k, n]) => `<button data-ct="${k}" class="${ct === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`
      + (ct === 'profile' ? profileBody(h, c) : ct === 'line' ? lineBody(h) : ct === 'special' ? specialBody(h) : skillBody(h, c));
    $('hPick').querySelectorAll('[data-co]').forEach(b => b.onclick = () => { if (!owns(h, +b.dataset.co)) return SFX('back_001'); COS[h.id] = +b.dataset.co; SFX('click_001'); render(); });
    $('hCos').querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { ct = b.dataset.ct; SFX('click_001'); render(); });
  }
  $('hTabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; SFX('click_001'); render(); });
  $('hGP').onclick = () => openGPreview();
  $('hsGrow').onclick = () => openGrowth(tab === 'costume' ? (cs === 'ab' ? 'ab' : 'sp') : 'lv', cs);
  window.heroRender = render;
  window.openHero = id => { if (id) vid = id; show('hero'); render(); SFX('click_001'); };
})();
