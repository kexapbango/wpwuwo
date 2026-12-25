// Achievement page (BD2's Achv): page p-achv, opened by the ETC row Achievement through the hidden tab #tAchv (title bar and back arrow come from mainmenu.js; back returns to ETC).
// Three rail tabs: Achv (the list: categories on the left, a sort pill and search on top, rows with a ribbon, goal, "Achievement EXP n", a favorite star and a round claim button),
// Level (Achievement level track: a reward row per level, claimed with Obtain all or a tap) and Title (title missions: claiming one gives a title). Titles are customizable:
// the Profile's title pill opens a window (titlePick) with the titles you have; achTitle() is the picked one (read by profile.js and cardedit.js).
// Rows: SER (achievement series: one row per goal) and TITLES (one title mission each). val() is read from the game's own state and kept as a high-water mark in S.ach.p, so a goal never un-completes.
// Save: S.ach = { p: { key: best value }, got: { rowId: 1 }, fav: { rowId: 1 } (max 10), xp: Achievement EXP, lv: { level: 1 } (claimed level rewards), tg: { titleId: 1 } (titles owned),
//   sel: picked title id, c: { kill, feed, days, last } (counters), nt: { rowId: 1 } (announced), q: 1 once the first scan ran }. Extra counters in S: drawTotal, star5 (draw.js), mtotal (mission.js).
// A row with `off` is dimmed while Adventure is off. compToast (mission.js) announces a completed row. Classic script, loaded after js/menus/mission.js and js/menus/etc.js. Debug: achDebug.done / reset.
(function () {
  const K = window.evKit; if (!K) return;
  const G = (k, n) => ({ k, n }), day = K.day, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = () => S.ach || (S.ach = { p: {}, got: {}, fav: {}, xp: 0, lv: {}, tg: {}, sel: 'newcomer', c: { kill: 0, feed: 0, days: 0, last: -1 }, nt: {} });
  const fmt = n => n.toLocaleString('en-US');

  // ----- what the goals read -----
  const owned = () => allHeroes().filter(heroOwned).length;
  const costumes = () => allHeroes().reduce((s, h) => s + costumesOf(h).filter((c, i) => owns(h, i)).length, 0);
  const gearN = () => { const g = S.gear; if (!g) return 0; return g.bag.reduce((a, s) => a + s.n, 0) + Object.values(g.eq || {}).reduce((a, e) => a + Object.values(e).filter(Boolean).length, 0); };
  const VAL = {
    draw: () => Math.max(S.drawTotal || 0, (S.drawLog || []).length),
    star5: () => Math.max(S.star5 || 0, (S.drawLog || []).filter(l => l.r >= 5).length),
    heroes: owned, costumes,
    level: () => Math.max(1, ...HEROES.map(lvOf)),
    gear: gearN, feed: () => A().c.feed, coins: () => S.coins || 0,
    mis: () => S.mtotal || 0, days: () => A().c.days,
    kill: () => A().c.kill, wins: () => (S.rec && S.rec.wins) || 0, arc: () => (S.rec && S.rec.far ? S.rec.far[0] + 1 : 1),
  };
  const best = key => { const o = A(), v = VAL[key](); if (v > (o.p[key] || 0)) o.p[key] = v; return o.p[key] || 0; };

  const CATS = [['chars', 'Characters'], ['draw', 'Draw'], ['gear', 'Gear'], ['items', 'Items'], ['mission', 'Mission'], ['adv', 'Adventure']];
  // [category, value key, name, description of a goal, goals, Achievement EXP per goal, off]
  const SER = [
    ['draw', 'draw', 'Lucky Pull', g => `Draw ${fmt(g)} time${g > 1 ? 's' : ''}.`, [1, 10, 50, 200], [2, 5, 10, 20]],
    ['draw', 'star5', 'Shooting Star', g => g === 1 ? 'Draw a 5-star costume.' : `Draw ${g} 5-star costumes.`, [1, 3, 10], [10, 20, 40]],
    ['chars', 'heroes', 'Party Time', g => `Own ${g} heroes.`, [4, 8, 14], [5, 10, 20]],
    ['chars', 'costumes', 'Wardrobe', g => `Own ${g} costumes.`, [5, 10, 15, 20], [3, 5, 10, 20]],
    ['chars', 'level', 'Growing Up', g => `Raise a hero to level ${g}.`, [5, 10, 20, 40], [3, 5, 10, 20]],
    ['gear', 'gear', 'Gear Up', g => `Own ${g} piece${g > 1 ? 's' : ''} of gear.`, [1, 10, 30, 60], [2, 5, 10, 20]],
    ['items', 'feed', 'Mushroom Feast', g => `Feed mushrooms to heroes ${fmt(g)} time${g > 1 ? 's' : ''}.`, [1, 10, 50, 150], [2, 5, 10, 20]],
    ['items', 'coins', 'Pocket Change', g => `Hold ${fmt(g)} Coins.`, [1000, 10000, 100000], [3, 10, 20]],
    ['mission', 'mis', 'Busy Bee', g => `Claim ${fmt(g)} mission${g > 1 ? 's' : ''}.`, [1, 10, 50, 200], [2, 5, 10, 20]],
    ['mission', 'days', 'Regular', g => `Log in on ${g} day${g > 1 ? 's' : ''}.`, [1, 7, 30, 100], [2, 5, 10, 20]],
    ['adv', 'kill', 'Monster Hunter', g => `Win ${fmt(g)} battle${g > 1 ? 's' : ''} in Adventure.`, [1, 10, 50, 200], [3, 5, 10, 20], true],
    ['adv', 'wins', 'Road Ender', g => `Win ${g} run${g > 1 ? 's' : ''}.`, [1, 5, 20], [10, 20, 40], true],
    ['adv', 'arc', 'Onward', g => `Reach Arc ${g}.`, [2, 3], [10, 20], true],
  ];
  // title missions: [id, name, category, description, value key, goal, colours, off]
  const TT = [
    ['lucky', 'Lucky Charm', 'draw', 'Draw a 5-star costume.', 'star5', 1, ['#e8b13a', '#a5621a']],
    ['collector', 'Collector', 'chars', 'Own 10 costumes.', 'costumes', 10, ['#a15be0', '#5a2a9a']],
    ['unbound', 'Hero Unbound', 'chars', 'Raise a hero to level 40.', 'level', 40, ['#3fa3e0', '#1d5a9a']],
    ['hoarder', 'Gear Hoarder', 'gear', 'Own 30 pieces of gear.', 'gear', 30, ['#6f8a9a', '#394a55']],
    ['gourmet', 'Mushroom Gourmet', 'items', 'Feed mushrooms to heroes 50 times.', 'feed', 50, ['#e0693f', '#9a2f1a']],
    ['rich', 'Moneybags', 'items', 'Hold 100,000 Coins.', 'coins', 100000, ['#d8c23a', '#8a7a14']],
    ['regular', 'Regular', 'mission', 'Log in on 7 days.', 'days', 7, ['#3fbf7a', '#1a6a43']],
    ['master', 'Mission Master', 'mission', 'Claim 50 missions.', 'mis', 50, ['#e05a8a', '#9a2a55']],
    ['slayer', 'Monster Slayer', 'adv', 'Win 100 battles in Adventure.', 'kill', 100, ['#c93a3a', '#7a1414'], true],
    ['blazer', 'Trailblazer', 'adv', 'Reach Arc 3.', 'arc', 3, ['#e08a3a', '#8a4414'], true],
  ];
  const NEW = { id: 'newcomer', name: 'Newcomer', c: ['#e0483c', '#8f1f1c'] };
  const TITLES = [NEW].concat(TT.map(t => ({ id: t[0], name: t[1], c: t[6] })));
  const ROWS = [];
  SER.forEach(s => s[4].forEach((g, i) => ROWS.push({ kind: 'a', id: s[1] + (i + 1), cat: s[0], key: s[1], title: `${s[2]} ${i + 1}`, desc: s[3](g), goal: g, exp: s[5][i], off: !!s[6] })));
  TT.forEach(t => ROWS.push({ kind: 't', id: 't_' + t[0], tid: t[0], cat: t[2], key: t[4], title: `Title Mission - ${t[1]}`, desc: t[3], goal: t[5], off: !!t[7] }));
  const rowsOf = k => ROWS.filter(r => r.kind === k);
  const val = r => Math.min(r.goal, best(r.key));
  const state = r => A().got[r.id] ? 'got' : r.off && !advOn() ? 'dim' : val(r) >= r.goal ? 'ready' : 'wait';

  // ----- Achievement level -----
  const LV_TOP = 30, need = L => 20 + 5 * L;                               // EXP from level L to L + 1
  const lvAt = xp => { let L = 1; while (L < LV_TOP && xp >= need(L)) { xp -= need(L); L++; } return L; };
  const lvLeft = xp => { let L = 1; while (L < LV_TOP && xp >= need(L)) { xp -= need(L); L++; } return [xp, L < LV_TOP ? need(L) : 0]; };
  const lvRew = L => [G('coins', 100 * L), L % 5 === 0 ? G('soul', 1) : L % 3 === 0 ? G('cookie', 1) : L % 2 === 0 ? G('junk', 40 + 5 * L) : G('y', 2 + Math.floor(L / 4))];
  const lvl = () => lvAt(A().xp);
  const lvState = L => A().lv[L] ? 'got' : L <= lvl() ? 'ready' : 'lock';
  const lvReady = () => { const o = []; for (let L = 2; L <= LV_TOP; L++) if (lvState(L) === 'ready') o.push(L); return o; };

  // ----- titles -----
  const hasTitle = id => id === 'newcomer' || !!A().tg[id];
  const titleOf = id => TITLES.find(t => t.id === id) || NEW;
  const pill = (t, cls) => `<span class="avPill${cls ? ' ' + cls : ''}" style="--a:${t.c[0]};--b:${t.c[1]}">${esc(t.name)}</span>`;
  const pillImg = t => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="72" viewBox="0 0 360 72"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.c[0]}"/><stop offset="1" stop-color="${t.c[1]}"/></linearGradient></defs><rect x="3" y="3" width="354" height="66" rx="33" fill="url(#g)" stroke="#fff" stroke-opacity=".55" stroke-width="3"/><text x="180" y="47" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="30" fill="#fff">${esc(t.name)}</text></svg>`);
  window.achTitle = () => { const t = titleOf(A().sel); return hasTitle(t.id) ? t.name : NEW.name; };

  // ----- claiming -----
  const ART = { a: '<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 20h8"/></svg>' };
  const HAND = '<svg viewBox="0 0 32 32"><path d="M17 3v9M13 8.5l4 4 4-4"/><path d="M4 20h5c2 0 3 1 5 1h5.5c1.2 0 1.8 1.6.6 2.2L14 25.5H8M4 18v9"/><path d="M19 21.5l7-3.3c1.4-.6 2.6 1 1.5 2.2L20 27l-8 2.5"/></svg>';
  function claim(list) {
    if (!list.length) return;
    const a = list.filter(r => r.kind === 'a'), t = list.filter(r => r.kind === 't');
    let exp = 0; a.forEach(r => { A().got[r.id] = 1; exp += r.exp; }); A().xp += exp;
    t.forEach(r => { A().got[r.id] = 1; A().tg[r.tid] = 1; });
    save(); render(); tick();
    if (t.length) rewardPop(t.map(r => ({ img: pillImg(titleOf(r.tid)), n: null, wide: 1 })));
    if (exp) band(`Obtained <b>${exp} Achievement EXP</b>.`);
  }
  function claimLv(levels) {
    if (!levels.length) return;
    const tot = {}; levels.forEach(L => { A().lv[L] = 1; lvRew(L).forEach(r => { tot[r.k] = (tot[r.k] || 0) + r.n; }); });
    Object.keys(tot).forEach(k => K.give({ k, n: tot[k] }));
    save(); showStats(); render(); tick();
    rewardPop(Object.keys(tot).map(k => ({ img: K.ART[k], n: tot[k], r: K.RAR[k] })));
  }

  // ----- page -----
  let tab = 'a', cat = 'all', sort = 'def', q = '';
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-achv';
  const IC = { a: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 20h8"/>', l: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 20h8M9.5 8.5l2 2 3-3.5"/>', t: '<path d="M4 20h16M5 20l-1-9 4.5 3L12 6l3.5 8L20 11l-1 9M12 3v1"/>' };
  const CI = { chars: '<path d="M12 4a3 3 0 100 6 3 3 0 000-6zM5 20c0-4 3-6 7-6s7 2 7 6z"/>', draw: '<path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.3l6-.7z"/>', gear: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>', items: '<path d="M6 9h12l1 11H5zM9 9V7a3 3 0 016 0v2"/>', mission: '<path d="M9 4h6v2H9zM7 5h10a1 1 0 011 1v14H6V6a1 1 0 011-1zM9 11h6M9 15h6"/>', adv: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>' };
  pg.innerHTML = '<div class="avRail"></div><div class="avCats"></div><div class="avTop"></div><div class="avSub"></div><div class="avList"></div><div class="avFoot"></div><div class="avBand"></div>';
  $('p-shop').before(pg);
  const el = s => pg.querySelector(s);
  const put = (e, html) => { if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } };
  const rowList = () => rowsOf(tab === 't' ? 't' : 'a');
  const inCat = r => cat === 'all' || (cat === 'fav' ? !!A().fav[r.id] : r.cat === cat);
  const ready = (rows) => rows.filter(r => state(r) === 'ready');
  const dots = { a: () => ready(rowsOf('a')).length > 0, t: () => ready(rowsOf('t')).length > 0, l: () => lvReady().length > 0 };
  const any = () => dots.a() || dots.t() || dots.l();

  function sorted(rows) {
    const o = { ready: 0, wait: 1, dim: 2, got: 3 }, i = r => ROWS.indexOf(r);
    if (sort === 'az') return rows.slice().sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'prog') return rows.slice().sort((a, b) => (val(b) / b.goal) - (val(a) / a.goal) || i(a) - i(b));
    return rows.slice().sort((a, b) => o[state(a)] - o[state(b)] || i(a) - i(b));
  }
  function rowHtml(r) {
    const st = state(r), fav = A().fav[r.id], t = r.kind === 't' ? titleOf(r.tid) : null;
    return `<div class="avRow ${r.kind} ${st}" data-id="${r.id}"><button class="avRib" data-f="${r.id}" aria-label="Favorite"><svg class="avFavI${fav ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2 7.2 19l1-5.4-4-3.8 5.4-.7z"/></svg><svg class="avCat" viewBox="0 0 24 24">${CI[r.cat]}</svg></button>
      <div class="avTxt"><b>${r.title} <span>${fmt(st === 'got' ? r.goal : val(r))} / ${fmt(r.goal)}</span></b><p>${r.desc}</p>${t ? pill(t) : `<em class="avXp"><svg viewBox="0 0 24 24">${IC.a}</svg>Achievement EXP ${r.exp}</em>`}</div>
      <button class="claimGo" aria-label="${st === 'got' ? 'Claimed' : 'Obtain'}">${st === 'got' ? K.CHECK : HAND}</button></div>`;
  }
  function lvHtml() {
    const xp = A().xp, cur = lvl(), [have, nx] = lvLeft(xp);
    let h = '';
    for (let L = LV_TOP; L >= 1; L--) {
      const st = L === 1 ? 'got' : lvState(L), tiles = L === 1 ? '' : lvRew(L).map(r => `<div class="avT"><img src="${K.ART[r.k]}" alt="${K.NAME[r.k]}"><i>${'<u></u>'.repeat(K.RAR[r.k])}</i><em>${fmt(r.n)}</em>${st === 'got' ? `<b class="avCk">${K.CHECK}</b>` : ''}</div>`).join('');
      h += `<div class="avLv ${st}${L === cur ? ' cur' : ''}" data-l="${L}"><u class="avSeg${L <= cur ? ' on' : ''}"></u>${L === cur ? `<b class="avXpB">${fmt(xp)}</b>` : ''}<span>Lv. ${L}</span><div class="avTs">${tiles}</div></div>`;
    }
    return h;
  }
  function headTitle() { const rows = rowsOf('a'), got = rows.filter(r => A().got[r.id]).length; return tab === 'l' ? `Achievement lvl ${lvl()}` : tab === 't' ? `Title <small>${Object.keys(A().tg).length + 1}/${TITLES.length}</small>` : `Achv <small>${got}/${rows.length}</small>`; }
  window.achvTitle = headTitle;

  function render() {
    pg.dataset.t = tab;
    put(el('.avRail'), ['a', 'l', 't'].map(k => `<button class="${k === tab ? 'on' : ''}" data-t="${k}" aria-label="${{ a: 'Achievement', l: 'Achievement level', t: 'Title' }[k]}"><svg viewBox="0 0 24 24">${IC[k]}</svg>${dots[k]() ? '<i class="msDot"></i>' : ''}</button>`).join(''));
    const lv = tab === 'l', rows = rowList();
    put(el('.avCats'), lv ? '' : [['all', 'All'], ['fav', 'Favorites']].concat(CATS).map(c => `<button class="${c[0] === cat ? 'on' : ''}" data-c="${c[0]}">${c[1]}${rows.some(r => (c[0] === 'all' || c[0] === 'fav' ? false : r.cat === c[0]) && state(r) === 'ready') || (c[0] === 'all' && ready(rows).length) ? '<i class="msDot"></i>' : ''}</button>`).join(''));
    const SORTS = { def: 'Default', az: 'A-Z', prog: 'Progress' };
    if (!el('.avTop input')) put(el('.avTop'), lv ? '' : `<div class="avSort"><button class="avSortB">${SORTS[sort]}<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div class="avSM">${Object.keys(SORTS).map(k => `<button data-s="${k}" class="${k === sort ? 'on' : ''}">${SORTS[k]}</button>`).join('')}</div></div><button class="avSrch" aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg></button>`);
    const list = sorted(rows.filter(inCat).filter(r => !q || (r.title + ' ' + r.desc).toLowerCase().includes(q)));
    const catName = cat === 'all' ? 'All' : cat === 'fav' ? 'Favorites' : CATS.find(c => c[0] === cat)[1], cr = rows.filter(inCat);
    put(el('.avSub'), lv ? '' : `<b><svg viewBox="0 0 24 24"><path d="M7 3h10v18l-5-4-5 4z"/></svg>${catName}</b><span>${cr.filter(r => A().got[r.id]).length}/${cr.length}</span>`);
    const sc = el('.avList').scrollTop;
    put(el('.avList'), lv ? lvHtml() : list.length ? list.map(rowHtml).join('') : '<p class="avNone">Nothing here.</p>');
    if (!lv) el('.avList').scrollTop = sc;
    const can = lv ? lvReady().length > 0 : ready(rows).length > 0, nf = Object.keys(A().fav).length;
    put(el('.avFoot'), (lv ? '<p>Enhance your rewards by raising your achievement level! You can reach higher levels by earning more Achievement EXP.</p>' : `<span>Favorites ${nf} / 10</span>`) + `<button class="avAll${can ? '' : ' off'}">Obtain all</button>`);
    pg.classList.toggle('lv', lv);
  }
  let band_t = 0;
  function band(html) { const b = el('.avBand'); b.innerHTML = `<span>${html}</span>`; b.classList.add('on'); clearTimeout(band_t); band_t = setTimeout(() => b.classList.remove('on'), 1800); }

  pg.onclick = e => {
    const t = e.target;
    if (t.closest('.avRail button')) { const b = t.closest('.avRail button'); if (b.dataset.t !== tab) { tab = b.dataset.t; cat = 'all'; q = ''; render(); SFX('click_001'); const l = el('.avList'); if (tab === 'l') { const c = l.querySelector('.cur'); if (c) l.scrollTop = c.offsetTop - l.clientHeight / 2; } else l.scrollTop = 0; } return; }
    if (t.closest('.avCats button')) { cat = t.closest('.avCats button').dataset.c; render(); el('.avList').scrollTop = 0; return; }
    if (t.closest('.avSortB')) { el('.avSM').classList.toggle('on'); return; }
    if (t.closest('.avSM button')) { sort = t.closest('.avSM button').dataset.s; el('.avSM').classList.remove('on'); render(); return; }
    if (t.closest('.avSrch')) return prompter();
    if (t.closest('.avAll')) { if (tab === 'l') { const l = lvReady(); return l.length ? claimLv(l) : band('Nothing to obtain.'); } const l = ready(rowList()); return l.length ? claim(l) : band('Nothing to obtain.'); }
    const rib = t.closest('.avRib');
    if (rib) { const o = A().fav, id = rib.dataset.f; if (o[id]) delete o[id]; else if (Object.keys(o).length >= 10) return band('Favorites are full.'); else o[id] = 1; save(); render(); return; }
    const row = t.closest('.avRow');
    if (row) { const r = ROWS.find(x => x.id === row.dataset.id), st = state(r); if (st === 'ready') claim([r]); else band(st === 'got' ? 'Already claimed.' : st === 'dim' ? 'Adventure is unavailable for now.' : 'Not completed yet.'); return; }
    const lv = t.closest('.avLv');
    if (lv) { const L = +lv.dataset.l; if (lvState(L) === 'ready' && L > 1) claimLv([L]); }
  };
  function prompter() {         // the search field: a small input that replaces the sort pill row
    const top = el('.avTop'); if (top.querySelector('input')) return;
    top.innerHTML = `<input class="avQ" placeholder="Search" maxlength="24" value="${esc(q)}"><button class="avSrch" aria-label="Close search"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`; top.dataset.h = '';
    const i = top.querySelector('input'); i.focus();
    i.oninput = () => { q = i.value.trim().toLowerCase(); renderList(); };
    top.querySelector('.avSrch').onclick = ev => { ev.stopPropagation(); q = ''; render(); };
  }
  function renderList() { const rows = rowList(), list = sorted(rows.filter(inCat).filter(r => !q || (r.title + ' ' + r.desc).toLowerCase().includes(q))); put(el('.avList'), list.length ? list.map(rowHtml).join('') : '<p class="avNone">Nothing here.</p>'); }
  document.addEventListener('click', e => { if (!e.target.closest('.avSort')) { const m = pg.querySelector('.avSM'); if (m) m.classList.remove('on'); } });

  // ----- title picker (the Profile's title pill) -----
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'titleOv';
  ov.innerHTML = '<div class="box win dlg"><div class="wh"><h3>Title</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb"><div class="avPick"></div><p class="avHint">Titles come from Achievement.</p></div></div>';
  $('msgOv').parentNode.appendChild(ov);
  let pickDone = null;
  const shut = () => { ov.classList.remove('on'); SFX('close_001'); if (pickDone) pickDone(); };
  ov.querySelector('.wx').onclick = shut; ov.onclick = e => { if (e.target === ov) shut(); };
  ov.querySelector('.avPick').onclick = e => { const b = e.target.closest('button'); if (!b) return; A().sel = b.dataset.id; save(); SFX('click_001'); drawPick(); tick(); };
  const drawPick = () => { ov.querySelector('.avPick').innerHTML = TITLES.filter(t => hasTitle(t.id)).map(t => `<button data-id="${t.id}" class="${t.id === A().sel ? 'on' : ''}">${pill(t)}</button>`).join(''); };
  window.titlePick = done => { pickDone = done; drawPick(); $('msgOv').parentNode.appendChild(ov); ov.classList.add('on'); SFX('open_001'); };

  // ----- counters, announcements, dots -----
  const evKill = window.evKill; window.evKill = () => { if (evKill) evKill(); A().c.kill++; save(); };
  const feed = window.feedGo; if (feed) window.feedGo = (h, qty) => { const r = feed(h, qty); if (r) { A().c.feed++; save(); } return r; };
  function announce() {
    const o = A(), fresh = ROWS.filter(r => state(r) === 'ready' && !o.nt[r.id]);
    if (!fresh.length) return;
    fresh.forEach(r => { o.nt[r.id] = 1; });
    if (o.q) {
      if (fresh.length > 3) compToast('Achievement', `${fresh.length} achievements completed!`);
      else fresh.forEach(r => compToast(r.kind === 't' ? 'Title Mission' : 'Achievement', `${r.title} ${fmt(r.goal)} / ${fmt(r.goal)} Completed!`));
    }
    save();
  }
  function tick() {
    const o = A(); if (o.c.last !== day()) { o.c.last = day(); o.c.days++; save(); }
    new Set(ROWS.map(r => r.key)).forEach(best);
    announce(); o.q = 1;
    const d = any(), r = document.querySelector('#p-etc [data-r="achv"]'); if (r) { const has = r.querySelector('.msDot'); if (d && !has) r.insertAdjacentHTML('beforeend', '<i class="msDot"></i>'); else if (!d && has) has.remove(); }
    const m = document.querySelector('#hIcons [data-go="tEtc"]'); if (m) m.classList.toggle('dot', d);
    if (pg.classList.contains('on')) render();
  }
  let shown = false;
  new MutationObserver(() => { const s = pg.classList.contains('on'); if (s && !shown) { tab = 'a'; cat = 'all'; q = ''; render(); } shown = s; }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  setInterval(tick, 1000);
  window.achKit = { ROWS, TITLES, state, lvl, claim, claimLv };
  window.achDebug = {
    done() { const o = A(); Object.keys(VAL).forEach(k => { o.p[k] = Math.max(o.p[k] || 0, 100000); }); save(); tick(); },
    reset() { S.ach = null; A(); tick(); },
  };
  tick();
})();
