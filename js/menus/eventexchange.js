// Exchange events (BD2's Event Exchange): spend Event Tokens on random prizes from a limited set. The template for every exchange event.
// exchangeEvent(cfg) builds the event record and puts it in evKit.EVENTS (js/menus/event.js). cfg:
//   id, name (banner title), kind (banner line), small (line over the title), title (gold title), art (the big picture on the left), tint ([glow, mid, dark, frame, pill]),
//   days (length from the start, default 40), pos (place in the banner list), cost (Event Tokens per exchange),
//   sets: [[{ k, n, lim, key? }]] = prize sets, 20 prizes each (k = item of the shared table in event.js, n = amount per exchange, lim = how many times it can be won, key = key item).
// A round uses sets[(round - 1) % sets.length]. An exchange picks one of the prizes still left at random (every unit left counts the same) and pays at once; the pop-up shows what came.
// When every prize is won the next round starts by itself. When all key items are won, Renew Now starts the next round at once and the prizes not won are gone (it asks first).
// Save: S.exch = { eventId: { r: round, got: [times won per prize] } }. Tokens are S.etok. Classic script, loaded after js/menus/event.js and js/menus/eventmission.js.
(function () {
  const K = window.evKit; if (!K) return;
  const st = id => { const o = S.exch || (S.exch = {}); return o[id] || (o[id] = { r: 1, got: [] }); };
  const KEY = '<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="3.6"/><path d="M11.6 12H21M17 12v3.5M20.5 12v2.5"/></svg>';
  const REN = '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 11-2.4-5.3M19 4v4.5h-4.5"/></svg>', HELP = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.5 2.5 0 114 2c-.9.7-1.5 1.1-1.5 2.4M12 17v.1"/></svg>';
  const num = n => Number(n).toLocaleString('en-US');

  const help = document.createElement('div'); help.className = 'ov'; help.id = 'exHelpOv';
  help.innerHTML = '<div class="box exh"><button class="wx" aria-label="Close">&#10005;</button><h3>Help</h3><div class="exhB"><h4>Event Exchange</h4><p>You can exchange Event Tokens for random prizes on the event page. Once all prizes are claimed, they automatically switch to the next set of prizes.</p><h4>Key Item</h4><p>Once you exchange all key items, you may immediately renew to the next round even if you haven\'t claimed all the prizes. Any unclaimed prizes will disappear.</p><h4>Where to Get</h4><p>Event Tokens are given by the Event Mission.</p></div></div>';
  $('msgOv').before(help);
  help.onclick = e => { if (e.target === help || e.target.closest('.wx')) { help.classList.remove('on'); SFX('close_001'); } };

  window.exchangeEvent = cfg => {
    const cost = cfg.cost || 1, t = cfg.tint || ['#4a3a63', '#2a2038', '#0f0b16', '#b9e36b', '#2f4a2f'], art = cfg.art || K.ART.etok;
    const s = () => st(cfg.id), set = () => cfg.sets[(s().r - 1) % cfg.sets.length], got = i => s().got[i] || 0;
    const total = () => set().reduce((a, p) => a + p.lim, 0), left = () => set().reduce((a, p, i) => a + p.lim - got(i), 0);
    const keys = () => set().map((p, i) => p.key ? i : -1).filter(i => i >= 0), keyDone = () => keys().filter(i => got(i) >= set()[i].lim).length;
    const canRenew = () => keys().length > 0 && keyDone() === keys().length;
    const dayLeft = () => (cfg.days || 40) - (K.day() - K.ev().s);
    const next = () => { const o = s(); o.r++; o.got = []; };
    const pick = () => { let r = Math.floor(Math.random() * left()); const p = set(); for (let i = 0; i < p.length; i++) { r -= p[i].lim - got(i); if (r < 0) return i; } return 0; };
    const nFor = n => Math.min(n, left());

    function exchange(n) {
      n = nFor(n); if (!n) return;
      if ((S.etok || 0) < n * cost) return K.toast('Not enough Event Tokens.');
      S.etok -= n * cost; const tot = {};
      for (let k = 0; k < n; k++) { const i = pick(), p = set()[i]; s().got[i] = got(i) + 1; tot[p.k] = (tot[p.k] || 0) + p.n; K.give({ k: p.k, n: p.n }); }
      if (left() === 0) next();
      save(); showStats(); K.tabDot(); K.render();
      rewardPop(Object.keys(tot).map(k => ({ img: K.ART[k], n: tot[k], r: K.RAR[k] })));
    }
    async function renew() {
      if (!canRenew()) return K.toast('Exchange all key items first.');
      if (left() > 0 && !(await ask('Renew', 'Start the next round now? The prizes you have not won will disappear.', 'Renew'))) return;
      next(); save(); K.render();
    }
    const btn = n => { const m = nFor(n); return `<button class="exX" data-n="${n}"><b>Exchange x ${n}</b><span><img src="${K.ART.etok}" alt="">${num(m * cost)}</span></button>`; };

    const ev = {
      id: cfg.id, kind: cfg.kind, name: cfg.name, cls: 'mis ex', style: `--em-a:${t[0]};--em-b:${t[1]};--em-c:${t[2]};--em-edge:${t[3]};--em-pill:${t[4]}`,
      get tag() { return 'D-' + dayLeft(); }, left: dayLeft, dot: () => (S.etok || 0) >= cost && left() > 0,
      cur: () => `<img src="${K.ART.etok}" alt="Event Tokens">${num(S.etok || 0)}`,
      draw(el) {
        const p = set(), kd = keyDone(), kn = keys().length;
        el.innerHTML = `<div class="exL"><button class="exHelp">${HELP}Help</button><img class="exCoin" src="${art}" alt="">
          <div class="exT"><small>${cfg.small}</small><h2>${cfg.title}</h2></div>
          <div class="evLeft exDays"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>Event ${Math.max(0, dayLeft())} day(s) left</div>
          <div class="exBtns">${btn(1)}${btn(100)}</div></div>
          <div class="exR"><div class="exHd"><div><b>Round ${s().r}</b><small>Remaining : ${left()}/${total()}</small></div>
            <div class="exKey"><u>${KEY}</u>${kd}/${kn}<button class="exRenew${canRenew() ? '' : ' off'}">${REN}Renew Now</button></div></div>
          <div class="exGrid">${p.map((q, i) => { const w = got(i), done = w >= q.lim;
            return `<div class="exTile${done ? ' done' : ''}${q.key ? ' key' : ''}" data-i="${i}"><span class="exQ">${w}/${q.lim}</span>${q.key ? `<b class="exK">${KEY}</b>` : ''}<img src="${K.ART[q.k]}" alt="${K.NAME[q.k]}">${q.n > 1 ? `<em>${num(q.n)}</em>` : ''}${done ? `<s>${K.CHECK}</s>` : ''}</div>`; }).join('')}</div></div>`;
      },
      click(e) {
        if (e.target.closest('.exHelp')) { help.classList.add('on'); return SFX('open_001'); }
        const x = e.target.closest('.exX'); if (x) return exchange(+x.dataset.n);
        if (e.target.closest('.exRenew')) return renew();
        const tl = e.target.closest('.exTile'); if (!tl) return;
        const q = set()[+tl.dataset.i]; K.toast(`${K.NAME[q.k]} x${num(q.n)}${q.key ? ' (key item)' : ''}`);
      },
    };
    K.EVENTS.splice(cfg.pos == null ? K.EVENTS.length : cfg.pos, 0, ev); K.tabDot();
    return ev;
  };

  const P = (k, n, lim, key) => ({ k, n, lim, key });
  const A = [P('r', 1, 3, 1), P('cookie', 1, 4), P('soul', 1, 3), P('coins', 2500, 3), P('b', 5, 3),
    P('coins', 1000, 8), P('junk', 300, 4), P('y', 30, 4), P('junk', 100, 8), P('y', 10, 8),
    P('b', 2, 6), P('coins', 500, 10), P('junk', 50, 10), P('y', 5, 10), P('etok', 10, 6),
    P('etok', 5, 10), P('coins', 1500, 5), P('junk', 150, 5), P('b', 1, 10), P('y', 15, 6)];       // placeholder prizes
  const B = A.map(p => p.k === 'coins' ? Object.assign({}, p, { n: p.n * 2 }) : p.k === 'r' ? Object.assign({}, p, { n: 2 }) : p);
  exchangeEvent({ id: 'exchange', name: 'Exchange Coin', kind: 'Event Exchange', small: 'Exchange Coin', title: 'Exchange Event', pos: K.EVENTS.length ? 1 : 0, cost: 2, sets: [A, B] });

  const dbg = window.evDebug || (window.evDebug = {});
  dbg.resetExchange = () => { S.exch = null; save(); K.render(); K.tabDot(); };
  dbg.exchangeKeys = () => { const o = st('exchange'), p = (S.exch && o) ? [A, B][(o.r - 1) % 2] : A; p.forEach((q, i) => { if (q.key) o.got[i] = q.lim; }); save(); K.render(); };
})();
