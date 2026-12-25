// Character menu: hero cards. The Character tab opens it; one tap on a card opens the selected hero screen (herosel.js), a double fast tap makes that hero the active one.
// Classic script, loaded after js/menus/mainmenu.js.
(function () {
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-chars';
  pg.innerHTML = '<img id="cArt" alt=""><div id="cInfo"></div><div id="cFilt"></div><div id="cSort"></div><div id="cGrid"></div>';
  $('p-shop').before(pg);
  const tab = document.querySelector('.tab[data-p="equip"]');
  const heroes = allHeroes;                                 // the four playable heroes, then the placeholder heroes (roster.js)
  const show = id => document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + id));
  const art = artOf;
  let sortK = 'def', sortD = 1;                             // sort: 'def' (roster order), 'lv', 'name', 'stars'; sortD 1 = up, -1 = down
  const SORTS = [['def', 'Default'], ['lv', 'Level'], ['name', 'Name'], ['stars', 'Stars']];
  const atypeOf = h => h.ph ? (h.mag ? 'mag' : 'phys') : heroBase(h).atype;           // hybrids count as both
  const heroStars = h => window.costumeStars ? costumeStars(costumeOf(h)) : 3;
  const ATK = { phys: 'atk', mag: 'mp' }, ATK_N = { phys: 'Physical', mag: 'Magic' };
  const atkIcon = a => window.statIcon ? statIcon(ATK[a]) : '';
  const tagOf = h => h.ph ? (heroOwned(h) ? '' : 'Not owned') : heroAway(h) ? 'Away' : run && h.id === hero().id ? 'On a run' : '';

  // The domain, attack-type and search bar, shared with the Collection books (window.heroFilter). Each bar keeps its own picks; empty = every hero.
  function heroFilter(bar, change, mid = '') {          // mid = extra buttons before the search
    const fil = new Set(), att = new Set();             // domains, attack types ('phys', 'mag')
    let q = '';
    bar.classList.add('hfilt');
    bar.innerHTML = DOM_ORDER.map(e => `<button data-e="${e}" aria-label="${domName(e)}">${domIcon(e)}</button>`).join('') + ['phys', 'mag'].map(a => `<button data-a="${a}" class="at" aria-label="${ATK_N[a]}"></button>`).join('')
      + mid + '<input class="fq" type="search" placeholder="Search" maxlength="24" aria-label="Search heroes"><button class="rd fqb" aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg></button>';
    const inp = bar.querySelector('.fq'), qb = bar.querySelector('.fqb');
    const mark = () => {
      bar.querySelectorAll('[data-a]').forEach(b => { if (!b.firstChild) b.innerHTML = atkIcon(b.dataset.a); b.classList.toggle('on', att.has(b.dataset.a)); });
      bar.querySelectorAll('[data-e]').forEach(b => b.classList.toggle('on', fil.has(b.dataset.e)));
      qb.classList.toggle('on', !!q.trim());
    };
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !(b.dataset.e || b.dataset.a || b === qb)) return; SFX('click_001');
      if (b.dataset.e) fil.has(b.dataset.e) ? fil.delete(b.dataset.e) : fil.add(b.dataset.e);
      else if (b.dataset.a) att.has(b.dataset.a) ? att.delete(b.dataset.a) : att.add(b.dataset.a);
      else if (bar.classList.toggle('qo')) inp.focus(); else { q = ''; inp.value = ''; }
      mark(); change();
    });
    inp.addEventListener('input', () => { q = inp.value; mark(); change(); });
    return {
      bar, draw: mark,
      clear() { fil.clear(); att.clear(); q = ''; inp.value = ''; bar.classList.remove('qo'); mark(); },
      match(h, c) {          // c = one costume: the search then reads only its name and the hero's
        const t = q.trim().toLowerCase();
        return (!fil.size || domsOf(h).some(d => fil.has(d))) && (!att.size || [...att].some(a => atypeOf(h) === a || atypeOf(h) === 'hyb'))
          && (!t || [heroNm(h), ...(c ? [c] : costumesOf(h)).map(x => x.n)].some(n => n.toLowerCase().includes(t)));
      },
    };
  }
  window.heroFilter = heroFilter;
  const filt = heroFilter($('cFilt'), () => { $('cSort').classList.remove('on'); render(); },
    '<button id="cSortB" class="rd" aria-label="Sort"><svg viewBox="0 0 24 24"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg></button>');
  $('cFilt').querySelector('.fq').id = 'cQ'; $('cFilt').querySelector('.fqb').id = 'cQB';
  $('cSortB').onclick = () => { SFX('click_001'); $('cSort').classList.toggle('on'); $('cFilt').classList.remove('qo'); render(); };
  $('cSort').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; SFX('click_001');
    if (b.dataset.k === sortK) sortD = -sortD; else { sortK = b.dataset.k; sortD = 1; }      // a new sort starts at A-Z or high to low; the same one again turns it around
    render();
  });
  function heroCard(h, o = {}) {  // also used by the Collection's Character book (window.heroCard): o.coll = its plainer card (stars, domain, names), o.noCos = no costume name
    if (o.coll) return `<button class="hc hcc${domsOf(h).length > 1 ? ' d2' : ''}${domsOf(h).length ? '' : ' nd'}" data-id="${h.id}" style="--ec:${domColor(h)};--ec2:${domColor2(h)}"><img src="${art(h)}" alt=""><s class="cs">${'★'.repeat(heroStars(h))}</s><span><ins class="dm">${domIcons(h)}</ins>${o.noCos ? '' : `<small>${costumeOf(h).n}</small>`}<b>${heroNm(h)}</b></span></button>`;
    const cur = hero();
    const t = tagOf(h), a = atypeOf(h), n = heroStars(h), sk = h.ph || !h.ab ? 0 : upOf(h.id, 'ab').u;      // the +N is the hero's skill upgrade (his ability rank) for now
      return `<button class="hc${h.id === cur.id ? ' on' : ''}${h.ph ? ' ph' : ''}${heroOwned(h) ? '' : ' no'}${domsOf(h).length > 1 ? ' d2' : ''}${domsOf(h).length ? '' : ' nd'}" data-id="${h.id}" style="--ec:${domColor(h)};--ec2:${domColor2(h)}"><img src="${art(h)}" alt="">${sk ? `<ins class="sk">+${sk}</ins>` : ''}${domIcons(h)}<s class="at" title="${a === 'hyb' ? 'Hybrid' : ATK_N[a]}">${a === 'hyb' ? atkIcon('phys') + atkIcon('mag') : atkIcon(a)}</s><span><small>${costumeOf(h).n}</small><b>${heroNm(h)}</b><em><q>${'★'.repeat(n)}</q> Lv. ${lvOf(h)}</em></span>${t ? `<u>${t}</u>` : ''}</button>`;
  }
  window.heroCard = heroCard;
  function render() {
    pageBg(pg, null, .45);
    const cur = hero(), role = ROLES[cur.role] || {};
    if ($('cArt').getAttribute('src') !== art(cur)) $('cArt').src = art(cur);
    $('cInfo').innerHTML = `<small>${costumeOf(cur).n}</small><b>${domIcons(cur)} ${heroNm(cur)}</b><span>${role.n || ''} · Lv. ${lvOf(cur)} · ${cur.info}</span><em>Active hero. Open another card to change.</em>`;
    const list = heroes().filter(h => filt.match(h));
    if (sortK !== 'def') { const key = { lv: lvOf, stars: heroStars, name: heroNm }[sortK], ix = new Map(heroes().map((h, i) => [h.id, i]));
      list.sort((a, b) => (sortK === 'name' ? key(a).localeCompare(key(b)) * sortD : (key(b) - key(a)) * sortD) || ix.get(a.id) - ix.get(b.id)); }
    else if (sortD < 0) list.reverse();
    filt.draw(); $('cSortB').classList.toggle('on', sortK !== 'def' || sortD < 0);
    $('cSort').innerHTML = SORTS.map(([k, n]) => `<button data-k="${k}" class="${k === sortK ? 'on' : ''}">${n}<b>${k === sortK ? (k === 'def' ? (sortD > 0 ? '' : 'Reversed') : sortD > 0 ? (k === 'name' ? 'A-Z' : 'High-Low') : (k === 'name' ? 'Z-A' : 'Low-High')) : ''}</b></button>`).join('');
    $('cGrid').innerHTML = !list.length ? '<p class="cnone">No hero matches.</p>' : list.map(h => heroCard(h)).join('');
    $('cGrid').querySelectorAll('.hc').forEach(b => b.onclick = () => openHero(b.dataset.id));      // one tap opens the hero screen; Set Active is there
  }
  // app.js has already shown the Equip page when this runs: show the cards instead
  tab.addEventListener('click', () => { show('chars'); $('cSort').classList.remove('on'); render(); });
})();
