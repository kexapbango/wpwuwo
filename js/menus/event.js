// Event page (BD2's Event): a list of event banners on the left, the picked event in a big panel on the right. Page p-event; the bottom tab shows a red "!" while something can be claimed.
// Login Event (the first event): 30 gifts, one per real day. Save: S.ev = { s: day the event began, n: gifts claimed, l: day of the last claim } (days are local calendar days since 1970).
// A day you miss is not lost: the next gift waits. The event ends 40 days after it began; unclaimed gifts are gone then. Gifts are placeholders (GIFTS).
// Classic script, loaded after js/menus/reward.js. EVENTS is a list so more events (eventmission.js adds the Event Mission; the Exchange Event is next) can be added as { id, kind, name, cls, style, cur(), left(), dot(), tag, draw(el), click(e) } (cls = extra class, style = inline CSS variables, both for the banner and the panel; cur() = html of the currency pill at the page's top right, optional).
(function () {
  const LEN = 40, ART = { coins: 'assets/items/goods/genericItem_color_159.png', junk: 'assets/items/goods/scrap.png', cookie: 'assets/items/goods/fortune_cookie.svg', y: MUSH.y.icon, b: MUSH.b.icon, r: MUSH.r.icon, etok: 'assets/items/goods/event_token.svg', soul: 'assets/items/goods/golden_soul.svg' };
  const NAME = { coins: 'Coins', junk: 'Scrap', cookie: 'Fortune Cookie', y: MUSH.y.name, b: MUSH.b.name, r: MUSH.r.name, etok: 'Event Token', soul: 'Golden Soul' }, RAR = { coins: 1, junk: 1, cookie: 3, y: 1, b: 2, r: 3, etok: 2, soul: 4 };
  const G = (k, n) => ({ k, n });
  const GIFTS = [G('coins', 500), G('junk', 100), G('y', 10), G('coins', 1000), G('b', 2), G('cookie', 1),
    G('coins', 500), G('junk', 100), G('y', 10), G('coins', 1000), G('b', 2), G('cookie', 1),
    G('coins', 500), G('junk', 100), G('r', 1), G('coins', 1000), G('b', 3), G('cookie', 1),
    G('coins', 1000), G('junk', 200), G('y', 20), G('coins', 1500), G('b', 3), G('cookie', 2),
    G('coins', 1000), G('junk', 200), G('y', 20), G('coins', 1500), G('b', 5), G('r', 2)];
  const day = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const ev = () => { const o = S.ev || (S.ev = { s: day(), n: 0, l: -1 }); return o; };
  const left = () => LEN - (day() - ev().s);
  const claimable = () => left() > 0 && ev().n < GIFTS.length && ev().l !== day();
  const give = g => { if (g.k === 'coins') S.coins += g.n; else if (g.k === 'junk') S.junk += g.n; else if (g.k === 'cookie') S.cookie = (S.cookie || 0) + g.n; else if (g.k === 'etok') S.etok = (S.etok || 0) + g.n; else if (g.k === 'soul') S.soul = (S.soul || 0) + g.n; else S.mush[g.k] += g.n; };
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', HELP = '<svg viewBox="0 0 24 24"><path d="M9.5 9a2.5 2.5 0 114 2c-.9.7-1.5 1.2-1.5 2.5M12 17v.1"/></svg>';

  const EVENTS = [{
    id: 'login', kind: 'Login Event', name: 'Growth Support', get tag() { return 'D-' + left(); }, left, dot: claimable,
    draw(el) {
      const o = ev(), can = claimable(), done = o.n >= GIFTS.length;
      el.innerHTML = `<div class="evInfo"><small>Growth Support</small><h2>30-Day</h2><div class="evKind"><span>Login Event</span><button class="evQ" aria-label="Help">${HELP}</button></div><p>Check in daily to receive a gift for 30 days.</p><p class="evNote">${done ? 'You have claimed every gift.' : can ? 'Today\'s gift is ready.' : 'Come back tomorrow for the next gift.'}</p></div>
        <div class="evGrid">${GIFTS.map((g, i) => { const got = i < o.n, next = i === o.n && can;
          return `<div class="evDay${got ? ' got' : ''}${next ? ' next' : ''}" data-i="${i}"><span>${got ? 'Complete' : next ? 'Claim' : 'Day ' + (i + 1)}</span><div class="evTile"><img src="${ART[g.k]}" alt="${NAME[g.k]}"><i>${'<u></u>'.repeat(RAR[g.k])}</i><em>${g.n.toLocaleString('en-US')}</em>${got ? `<b class="evCk">${CHECK}</b>` : ''}</div></div>`; }).join('')}</div>
        <div class="evLeft"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>Event ${Math.max(0, left())} day(s) left</div>`;
    },
    click(e) {
      if (e.target.closest('.evQ')) return message('Login Event', 'Check in on the Event page once a day to claim the next gift. A day you miss is not lost: the same gift waits for you. When the days left run out, the gifts you have not claimed are gone.');
      const d = e.target.closest('.evDay'); if (!d) return;
      const i = +d.dataset.i, o = ev();
      if (d.classList.contains('next')) { const g = GIFTS[i]; give(g); o.n++; o.l = day(); save(); showStats(); tabDot(); render(); rewardPop([{ img: ART[g.k], n: g.n, r: RAR[g.k] }]); }
      else toast(i < o.n ? 'Already claimed.' : i === o.n && o.l === day() ? 'Come back tomorrow.' : `${NAME[GIFTS[i].k]} x${GIFTS[i].n.toLocaleString('en-US')}`);
    },
  }];
  const live = () => EVENTS.filter(x => x.left() > 0);
  let sel = 0, di = -1;
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-event';
  pg.innerHTML = '<div class="evList"></div><div class="evPanel"></div><div class="evCur"></div><div class="evToast"></div><p class="empty">No events right now.</p>';
  $('p-shop').before(pg);
  const list = pg.querySelector('.evList'), panel = pg.querySelector('.evPanel');
  function toast(t) { const e = pg.querySelector('.evToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => e.classList.remove('on'), 1800); }
  function render() {
    const es = live(); sel = Math.min(sel, Math.max(0, es.length - 1)); pg.classList.toggle('none', !es.length);
    list.innerHTML = es.map((x, i) => `<button class="evBan ${x.id}${x.cls ? ' ' + x.cls : ''}${i === sel ? ' on' : ''}"${x.style ? ` style="${x.style}"` : ''} data-i="${i}"><span class="evD">${x.tag}</span><b>${x.name}</b><small>${x.kind}</small>${x.dot() ? '<i class="evDot"></i>' : ''}</button>`).join('');
    const sc = (panel.querySelector('.evGrid') || {}).scrollTop || 0;
    if (es.length) { panel.className = 'evPanel ' + es[sel].id + (es[sel].cls ? ' ' + es[sel].cls : ''); panel.style.cssText = es[sel].style || ''; es[sel].draw(panel); const g = panel.querySelector('.evGrid'); if (g) g.scrollTop = sc; }
    const cu = pg.querySelector('.evCur'), cf = es[sel] && es[sel].cur; cu.innerHTML = cf ? cf() : ''; cu.classList.toggle('on', !!cf);
    di = day();
  }
  function tabDot() { const t = document.querySelector('.tab[data-p="event"]'); if (t) t.classList.toggle('dot', live().some(x => x.dot())); }
  list.onclick = e => { const b = e.target.closest('.evBan'); if (b) { sel = +b.dataset.i; render(); SFX('click_001'); } };
  panel.onclick = e => { const x = live()[sel]; if (x) x.click(e); };
  let was = false;
  new MutationObserver(() => { const on = pg.classList.contains('on'); if (on === was) return; was = on; if (on) { render(); const n = panel.querySelector('.evDay.next, .evDay:not(.got)'); if (n) n.scrollIntoView({ block: 'nearest' }); } }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  setInterval(() => { if (day() !== di && pg.classList.contains('on')) render(); tabDot(); }, 2000);
  window.evKit = { EVENTS, ART, NAME, RAR, give, day, ev, left, render, tabDot, toast, CHECK };      // shared with eventmission.js (and the next events)
  window.evDebug = { reset() { S.ev = null; save(); render(); tabDot(); }, nextDay() { ev().l -= 1; save(); render(); tabDot(); } };      // Debug window buttons
  tabDot();
})();
