// Selected hero screen (page p-hero): hero list down the left, tabs Info, Costume and Gear (the Gear tab is built in js/gearpage.js), the hero in the middle, the stat sheet or the skills on the right.
// Classic script, loaded after js/charmenu.js. The viewed hero is separate from the active hero (S.hero): viewing never swaps.
(function () {
  let vid = null, tab = 'info', cs = 'ab';       // viewed hero, tab, selected skill on the Costume tab ('ab' = the ability, else a special key)
  const heroes = () => HEROES.filter(h => !h.legacy);
  const viewed = () => heroes().find(h => h.id === vid) || hero();
  const lv = h => 1 + upOf(h.id, 'lv').u;
  const art = h => `assets/portraits/${h.spr}.webp?v=${VER}`;
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-hero';
  pg.innerHTML = `<div id="hList"></div>
    <div id="hTabs"><button data-t="info">Info</button><button data-t="costume">Costume</button><button data-t="gear">Gear</button></div>
    <img id="hsArt" alt=""><div id="hBrief"></div><div id="hBar"><span>Combat Power</span><b id="hCP"></b><button id="hQ" aria-label="Open the stats page">?</button></div><div id="hCos"></div><div id="hGear"><div id="gTop"><canvas id="gSd"></canvas><span>Combat Power<b id="gCP"></b></span></div><div id="gBtns"><button class="cbtn" id="gRem">Remove All</button><button class="cbtn" id="gAuto">Auto Equip</button></div><div id="gFit"></div><div id="gStats" class="statsheet"></div><div id="gBag"><header><b id="gBagN"></b><div id="gFilt"></div></header><div id="gGrid"></div><footer><small id="gMsg"></small><button class="cbtn" id="gBuy"></button></footer></div></div><button class="cbtn" id="hsGrow">Growth</button>`;
  $('p-shop').before(pg);
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));

  window.viewedHero = viewed;
  window.heroTitle = () => { const h = viewed(); return tab === 'gear' ? 'Gear' : h.name + '  Lv. ' + lv(h); };
  function render() {
    const h = viewed(), cur = hero();
    $('hList').innerHTML = heroes().map(x => `<button class="hl${x.id === h.id ? ' on' : ''}${x.id === cur.id ? ' act' : ''}" data-id="${x.id}"><i style="background-image:url(${art(x)})"></i><span>${x.name.split(' ').pop()}</span></button>`).join('');
    $('hList').querySelectorAll('.hl').forEach(b => b.onclick = () => { vid = b.dataset.id; SFX('click_001'); render(); });
    if ($('hsArt').getAttribute('src') !== art(h)) $('hsArt').src = art(h);
    brief(h); $('hCP').textContent = combatPower(h).toLocaleString('en-US');
    document.querySelector('#title span').textContent = heroTitle();
    pg.dataset.tab = tab;
    $('hTabs').querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('hsGrow').textContent = tab === 'costume' ? 'Upgrade' : 'Growth';
    if (tab === 'costume') costume(h);
    if (tab === 'gear') gearDraw(h);
  }
  // Info tab: a short panel (element, role, level, HP / ATK / DEF); the full list is on the Stats page (statpage.js)
  function brief(h) {
    const b = heroBase(h), mag = b.atype === 'mag', row = (n, v) => `<p><span>${n}</span><b>${v}</b></p>`;
    $('hBrief').innerHTML = `<header><i class="pt" style="background-image:url(${art(h)})"></i><span><b>${(ROLES[h.role] || {}).n || ''} · ${elName(h.el)}</b><em>Lv. ${lv(h)}</em></span>${elIcon(h.el)}</header>`
      + row('HP', Math.round(b.maxhp)) + row(mag ? 'Magic Power' : 'ATK', Math.round(mag ? b.mp : b.atk)) + row('DEF', Math.round(100 * b.def / (b.def + kNow())) + '% (' + Math.round(b.def) + ')') + `<small>${h.info}</small>`;
  }
  $('hQ').onclick = $('hBar').onclick = () => openHeroStats();
  // Costume tab: the hero's ability and specials; tap one to read what it does
  function costume(h) {
    const keys = [...(h.ab ? ['ab'] : []), ...(h.sp || [])];
    if (!keys.includes(cs)) cs = keys[0];
    const chip = k => {
      const o = upOf(h.id, k === 'ab' ? 'ab' : k), on = k === cs ? ' on' : '';
      return k === 'ab' ? `<button class="cc${on}" data-k="ab"><img src="assets/ui/abil_${h.ab}.png?v=${VER}" alt=""><small>${UP_ABILITY[h.ab].name}</small></button>`
        : `<button class="cc${on}" data-k="${k}"><b>${o.u}</b><small>${UP_SPECIAL[k].name}</small></button>`;
    };
    let body = '<p>This hero has no skills.</p>';
    if (cs) {
      const ab = cs === 'ab', def = ab ? UP_ABILITY[h.ab] : UP_SPECIAL[cs], o = upOf(h.id, cs), at = Math.max(1, o.u);
      body = `<header>${ab ? `<img src="assets/ui/abil_${h.ab}.png?v=${VER}" alt="">` : `<i>${o.u}</i>`}<span><b>${def.name}</b>
        <em>${ab ? 'Rank' : 'Level'} ${o.u} / ${def.max}${o.u ? '' : ' · not learned'}</em></span></header>
        <p>${kw(def.d(at))}</p>${o.u ? '' : `<p class="dim">Shown at ${ab ? 'rank' : 'level'} 1.</p>`}${ab ? `<p><b>Rank ${def.max}:</b> ${kw(def.r5)}</p>` : ''}`;
    }
    $('hCos').innerHTML = `<div class="ccs">${keys.map(chip).join('')}</div><section>${body}</section>`;
    $('hCos').querySelectorAll('.cc').forEach(b => b.onclick = () => { cs = b.dataset.k; SFX('click_001'); render(); });
  }
  $('hTabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; SFX('click_001'); render(); });
  $('hsGrow').onclick = () => openGrowth(tab === 'costume' ? (cs === 'ab' ? 'ab' : 'sp') : 'lv', cs);
  window.heroRender = render;
  window.openHero = id => { if (id) vid = id; show('hero'); render(); SFX('click_001'); };
})();
