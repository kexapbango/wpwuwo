// Character menu: hero cards. The Character tab opens it; one tap on a card opens the selected hero screen (herosel.js), a double fast tap makes that hero the active one.
// Classic script, loaded after js/mainmenu.js.
(function () {
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-chars';
  pg.innerHTML = '<img id="cArt" alt=""><div id="cInfo"></div><div id="cFilt"></div><div id="cGrid"></div>';
  $('p-shop').before(pg);
  const tab = document.querySelector('.tab[data-p="equip"]');
  const heroes = () => HEROES.filter(h => !h.legacy);
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));
  const art = h => `assets/portraits/${h.spr}.webp?v=${VER}`;
  const fil = new Set();                                    // element filter: empty = every hero
  const tagOf = h => heroAway(h) ? 'Away' : run && h.id === hero().id ? 'On a run' : '';

  function render() {
    const cur = hero(), role = ROLES[cur.role] || {};
    if ($('cArt').getAttribute('src') !== art(cur)) $('cArt').src = art(cur);
    $('cInfo').innerHTML = `<small>${role.n || ''}</small><b>${elIcon(cur.el)} ${cur.name}</b><span>Lv. ${1 + upOf(cur.id, 'lv').u} · ${cur.info}</span><em>Active hero. Double tap a card to change.</em>`;
    $('cFilt').innerHTML = EL_ORDER.map(e => `<button class="${fil.has(e) ? 'on' : ''}" data-e="${e}" aria-label="${elName(e)}">${elIcon(e)}</button>`).join('');
    $('cFilt').querySelectorAll('button').forEach(b => b.onclick = () => { fil.has(b.dataset.e) ? fil.delete(b.dataset.e) : fil.add(b.dataset.e); SFX('click_001'); render(); });
    const list = heroes().filter(h => !fil.size || fil.has(h.el));
    $('cGrid').innerHTML = !list.length ? '<p class="cnone">No hero has this element.</p>' : list.map(h => {
      const t = tagOf(h);
      return `<button class="hc${h.id === cur.id ? ' on' : ''}" data-id="${h.id}"><img src="${art(h)}" alt=""><i>${(ROLES[h.role] || {}).n || ''}</i>${elIcon(h.el)}<span><b>${h.name}</b><em>Lv. ${1 + upOf(h.id, 'lv').u}</em></span>${t ? `<u>${t}</u>` : ''}</button>`;
    }).join('');
    $('cGrid').querySelectorAll('.hc').forEach(b => b.onclick = () => tap(b.dataset.id));
  }
  let lastId = null, timer = null;
  function tap(id) {                                       // one tap opens the hero screen after a short wait; a second tap on the same card inside it makes the hero active instead
    if (timer && lastId === id) { clearTimeout(timer); timer = null; return activate(id); }
    clearTimeout(timer); lastId = id; timer = setTimeout(() => { timer = null; openHero(id); }, 280);
  }
  function activate(id) {
    if (id === hero().id) return SFX('click_001');
    if (run) { SFX('back_001'); return message('Heroes', 'Heroes can only be swapped between runs.'); }
    S.hero = id; save(); applyHero(); SFX('click_001'); render();
  }
  // app.js has already shown the Equip page when this runs: show the cards instead
  tab.addEventListener('click', () => { show('chars'); render(); });
})();
