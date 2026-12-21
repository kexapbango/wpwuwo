// Character menu: hero cards. The Character tab opens it; one tap on a card opens the selected hero screen (herosel.js), a double fast tap makes that hero the active one.
// Classic script, loaded after js/mainmenu.js.
(function () {
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-chars';
  pg.innerHTML = '<img id="cArt" alt=""><div id="cInfo"></div><div id="cFilt"></div><div id="cSort"></div><div id="cGrid"></div>';
  $('p-shop').before(pg);
  const tab = document.querySelector('.tab[data-p="equip"]');
  const heroes = allHeroes;                                 // the four playable heroes, then the placeholder heroes (roster.js)
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));
  const art = artOf;
  const fil = new Set(), att = new Set();                   // domain filter and attack-type filter ('phys', 'mag'): empty = every hero
  let sortK = 'def', sortD = 1, q = '';                      // sort: 'def' (roster order), 'lv', 'name', 'stars'; sortD 1 = up, -1 = down; q = the search text
  const SORTS = [['def', 'Default'], ['lv', 'Level'], ['name', 'Name'], ['stars', 'Stars']];
  const atypeOf = h => h.ph ? (h.mag ? 'mag' : 'phys') : heroBase(h).atype;           // hybrids count as both
  const heroStars = h => window.costumeStars ? costumeStars(costumeOf(h)) : 3;
  const ATK = { phys: 'atk', mag: 'mp' }, ATK_N = { phys: 'Physical', mag: 'Magic' };
  const atkIcon = a => window.statIcon ? statIcon(ATK[a]) : '';
  const looks = h => { const t = q.trim().toLowerCase(); return !t || [heroNm(h), ...costumesOf(h).map(c => c.n)].some(n => n.toLowerCase().includes(t)); };
  const tagOf = h => h.ph ? (heroOwned(h) ? '' : 'Not owned') : heroAway(h) ? 'Away' : run && h.id === hero().id ? 'On a run' : '';

  $('cFilt').innerHTML = DOM_ORDER.map(e => `<button data-e="${e}" aria-label="${domName(e)}">${domIcon(e)}</button>`).join('') + ['phys', 'mag'].map(a => `<button data-a="${a}" class="at" aria-label="${ATK_N[a]}"></button>`).join('')
    + '<button id="cSortB" class="rd" aria-label="Sort"><svg viewBox="0 0 24 24"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg></button><input id="cQ" type="search" placeholder="Search" maxlength="24" aria-label="Search heroes"><button id="cQB" class="rd" aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg></button>';
  $('cFilt').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; SFX('click_001');
    if (b.dataset.e) fil.has(b.dataset.e) ? fil.delete(b.dataset.e) : fil.add(b.dataset.e);
    else if (b.dataset.a) att.has(b.dataset.a) ? att.delete(b.dataset.a) : att.add(b.dataset.a);
    else if (b.id === 'cSortB') { $('cSort').classList.toggle('on'); $('cFilt').classList.remove('qo'); return; }
    else if (b.id === 'cQB') { const o = $('cFilt').classList.toggle('qo'); $('cSort').classList.remove('on'); if (o) $('cQ').focus(); else { q = ''; $('cQ').value = ''; } }
    render();
  });
  $('cQ').addEventListener('input', () => { q = $('cQ').value; render(); });
  $('cSort').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; SFX('click_001');
    if (b.dataset.k === sortK) sortD = -sortD; else { sortK = b.dataset.k; sortD = 1; }      // a new sort starts at A-Z or high to low; the same one again turns it around
    render();
  });
  function render() {
    pageBg(pg, null, .45);
    const cur = hero(), role = ROLES[cur.role] || {};
    if ($('cArt').getAttribute('src') !== art(cur)) $('cArt').src = art(cur);
    $('cInfo').innerHTML = `<small>${costumeOf(cur).n}</small><b>${domIcons(cur)} ${heroNm(cur)}</b><span>${role.n || ''} · Lv. ${lvOf(cur)} · ${cur.info}</span><em>Active hero. Double tap a card to change.</em>`;
    const list = heroes().filter(h => (!fil.size || domsOf(h).some(d => fil.has(d))) && (!att.size || [...att].some(a => atypeOf(h) === a || atypeOf(h) === 'hyb')) && looks(h));
    if (sortK !== 'def') { const key = { lv: lvOf, stars: heroStars, name: heroNm }[sortK], ix = new Map(heroes().map((h, i) => [h.id, i]));
      list.sort((a, b) => (sortK === 'name' ? key(a).localeCompare(key(b)) * sortD : (key(b) - key(a)) * sortD) || ix.get(a.id) - ix.get(b.id)); }
    else if (sortD < 0) list.reverse();
    $('cFilt').querySelectorAll('[data-a]').forEach(b => { if (!b.firstChild) b.innerHTML = atkIcon(b.dataset.a); });
    $('cFilt').querySelectorAll('[data-e]').forEach(b => b.classList.toggle('on', fil.has(b.dataset.e)));
    $('cFilt').querySelectorAll('[data-a]').forEach(b => b.classList.toggle('on', att.has(b.dataset.a)));
    $('cSortB').classList.toggle('on', sortK !== 'def' || sortD < 0); $('cQB').classList.toggle('on', !!q.trim());
    $('cSort').innerHTML = SORTS.map(([k, n]) => `<button data-k="${k}" class="${k === sortK ? 'on' : ''}">${n}<b>${k === sortK ? (k === 'def' ? (sortD > 0 ? '' : 'Reversed') : sortD > 0 ? (k === 'name' ? 'A-Z' : 'High-Low') : (k === 'name' ? 'Z-A' : 'Low-High')) : ''}</b></button>`).join('');
    $('cGrid').innerHTML = !list.length ? '<p class="cnone">No hero matches.</p>' : list.map(h => {
      const t = tagOf(h), a = atypeOf(h), n = heroStars(h), sk = h.ph || !h.ab ? 0 : upOf(h.id, 'ab').u;      // the +N is the hero's skill upgrade (his ability rank) for now
      return `<button class="hc${h.id === cur.id ? ' on' : ''}${h.ph ? ' ph' : ''}${heroOwned(h) ? '' : ' no'}${domsOf(h).length > 1 ? ' d2' : ''}${domsOf(h).length ? '' : ' nd'}" data-id="${h.id}" style="--ec:${domColor(h)};--ec2:${domColor2(h)}"><img src="${art(h)}" alt="">${sk ? `<ins class="sk">+${sk}</ins>` : ''}${domIcons(h)}<s class="at" title="${a === 'hyb' ? 'Hybrid' : ATK_N[a]}">${a === 'hyb' ? atkIcon('phys') + atkIcon('mag') : atkIcon(a)}</s><span><small>${costumeOf(h).n}</small><b>${heroNm(h)}</b><em><q>${'★'.repeat(n)}</q> Lv. ${lvOf(h)}</em></span>${t ? `<u>${t}</u>` : ''}</button>`;
    }).join('');
    $('cGrid').querySelectorAll('.hc').forEach(b => b.onclick = () => tap(b.dataset.id));
  }
  let lastId = null, timer = null;
  function tap(id) {                                       // one tap opens the hero screen after a short wait; a second tap on the same card inside it makes the hero active instead
    if (timer && lastId === id) { clearTimeout(timer); timer = null; return activate(id); }
    clearTimeout(timer); lastId = id; timer = setTimeout(() => { timer = null; openHero(id); }, 280);
  }
  function activate(id) {
    if (heroes().find(h => h.id === id).ph) { SFX('back_001'); return message('Heroes', 'This hero is unavailable.'); }
    if (id === hero().id) return SFX('click_001');
    if (run) { SFX('back_001'); return message('Heroes', 'Heroes can only be swapped between runs.'); }
    S.hero = id; save(); applyHero(); SFX('click_001'); render();
  }
  // app.js has already shown the Equip page when this runs: show the cards instead
  tab.addEventListener('click', () => { show('chars'); $('cSort').classList.remove('on'); render(); });
})();
