// Mission events (BD2's Event Mission): the template for every event that has the same layout and claim rule with its own missions and rewards.
// missionEvent(cfg) builds the event record and puts it in evKit.EVENTS (js/menus/event.js). cfg:
//   id, name (banner title), kind (banner line), small (the line over the title), big ([line 1, line 2]), sub (the line under it),
//   art (the picture of the decorative coins), tint ([glow, mid, dark, frame, pill] colours), days (length from the start, default 40), pos (place in the banner list, default 0),
//   missions: [{ type, reward: { k, n }, id?, title?, desc?, goal? }]; type is a key of TYPES; id is needed only when a type appears twice; title / desc / goal override the type's.
// A new kind of mission is one entry in TYPES: { title, desc, goal, count() } (count() reads the daily tally `tally()`, or the draw log).
// The reward is any item of the shared table in event.js (ART / NAME / RAR / give). A claim pays at once and opens the reward pop-up; Receive all pays every finished row in one pop-up.
// Save: S.etok = Event Tokens; S.em = { d: local day, shop, kill, draw: today's counters (shared by every event), got: { eventId: { missionId: 1 } } }. All of it starts afresh when the day changes.
// Classic script, loaded after js/menus/event.js. evKill() is called from fight() in combat.js on every won fight.
(function () {
  const K = window.evKit; if (!K) return;
  const day = K.day;
  const tally = () => {
    let o = S.em;
    if (o && o.got && Object.values(o.got).some(v => v === 1)) o.got = { mission: o.got };       // the 7u save had one flat list of claims
    if (!o || o.d !== day()) o = S.em = { d: day(), shop: 0, kill: 0, draw: 0, got: {} };
    return o;
  };
  const midnight = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const TYPES = {
    login: { title: 'Daily Log in', desc: 'Log in to the game every day.', goal: 1, count: () => 1 },
    shop: { title: 'Visit the Shop', desc: 'Take a look at the Shop.', goal: 1, count: () => tally().shop },
    draw: { title: 'Try a Draw', desc: 'Make a draw.', goal: 1, count: () => tally().draw || (S.drawLog || []).some(l => l.t >= midnight()) ? 1 : 0 },
    kill: { title: 'Defeat Enemies', desc: 'Defeat the enemy in battle from any pack.', goal: 1, count: () => tally().kill },
  };
  const HAND = '<svg viewBox="0 0 32 32"><path d="M17 3v9M13 8.5l4 4 4-4"/><path d="M4 20h5c2 0 3 1 5 1h5.5c1.2 0 1.8 1.6.6 2.2L14 25.5H8M4 18v9"/><path d="M19 21.5l7-3.3c1.4-.6 2.6 1 1.5 2.2L20 27l-8 2.5"/></svg>';

  window.missionEvent = cfg => {
    const rows = cfg.missions.map(m => Object.assign({ id: m.type }, TYPES[m.type], m));
    const got = () => { const g = tally().got; return g[cfg.id] || (g[cfg.id] = {}); };
    const cnt = m => Math.min(m.goal, m.count());
    const state = m => got()[m.id] ? 'got' : cnt(m) >= m.goal ? 'ready' : 'wait';
    const ready = () => rows.filter(m => state(m) === 'ready');
    const left = () => (cfg.days || 40) - (day() - K.ev().s), t = cfg.tint || ['#3d6a49', '#2a4a36', '#101c15', '#a3231d', '#12372a'];
    const art = cfg.art || K.ART.etok;
    function pay(list) {
      const tot = {}; list.forEach(m => { tot[m.reward.k] = (tot[m.reward.k] || 0) + m.reward.n; got()[m.id] = 1; });
      Object.keys(tot).forEach(k => K.give({ k, n: tot[k] }));
      save(); showStats(); K.tabDot(); K.render();
      rewardPop(Object.keys(tot).map(k => ({ img: K.ART[k], n: tot[k], r: K.RAR[k] })));
    }
    const ev = {
      id: cfg.id, kind: cfg.kind, name: cfg.name, cls: 'mis', style: `--em-a:${t[0]};--em-b:${t[1]};--em-c:${t[2]};--em-edge:${t[3]};--em-pill:${t[4]}`,
      get tag() { return 'D-' + left(); }, left, dot: () => ready().length > 0,
      draw(el) {
        const can = ready().length > 0;
        el.innerHTML = `<div class="emArt"><img class="emC c1" src="${art}" alt=""><img class="emC c2" src="${art}" alt=""><img class="emC c3" src="${art}" alt="">
          <div class="emInfo"><small>${cfg.small}</small><h2>${cfg.big.join('<br>')}</h2><p>${cfg.sub}</p></div></div>
          <div class="emList">${rows.map(m => { const st = state(m), r = m.reward;
            return `<div class="emRow ${st}" data-id="${m.id}"><div class="emTile"><img src="${K.ART[r.k]}" alt="${K.NAME[r.k]}"><i>${'<u></u>'.repeat(K.RAR[r.k])}</i><em>${r.n.toLocaleString('en-US')}</em></div>
              <div class="emTxt"><b>${m.title} <span>${cnt(m)} / ${m.goal}</span></b><p>${m.desc}</p></div>
              <button class="emGo" aria-label="${st === 'got' ? 'Claimed' : 'Receive'}">${st === 'got' ? K.CHECK : HAND}</button></div>`; }).join('')}</div>
          <div class="evLeft emLeft"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>Event ${Math.max(0, left())} day(s) left</div>
          <button class="emAll${can ? '' : ' off'}">Receive all</button>`;
      },
      click(e) {
        if (e.target.closest('.emAll')) { const l = ready(); return l.length ? pay(l) : K.toast('Nothing to receive.'); }
        const row = e.target.closest('.emRow'); if (!row) return;
        const m = rows.find(x => x.id === row.dataset.id), st = state(m);
        if (st === 'ready') pay([m]); else K.toast(st === 'got' ? 'Already claimed.' : 'Not completed yet.');
      },
    };
    K.EVENTS.splice(cfg.pos || 0, 0, ev); K.tabDot();
    return ev;
  };

  missionEvent({ id: 'mission', name: 'Exchange Coin', kind: 'Event Mission', small: 'Exchange Coin', big: ['EVENT', 'MISSION'], sub: 'Complete missions and receive rewards!',
    missions: ['login', 'shop', 'draw', 'kill'].map(type => ({ type, reward: { k: 'etok', n: 30 } })) });      // 30 Event Tokens each (placeholder)

  window.evKill = () => { tally().kill++; save(); K.tabDot(); if (document.getElementById('p-event').classList.contains('on')) K.render(); };       // called by fight() on a win
  const shop = document.getElementById('p-shop'); let was = false;
  if (shop) new MutationObserver(() => { const on = shop.classList.contains('on'); if (on && !was) { tally().shop = 1; save(); K.tabDot(); } was = on; }).observe(shop, { attributes: true, attributeFilter: ['class'] });
  const redo = () => { save(); K.render(); K.tabDot(); };
  const dbg = window.evDebug || (window.evDebug = {});
  dbg.tokens = () => { S.etok = (S.etok || 0) + 100; save(); showStats(); };
  dbg.resetMissions = () => { S.em = null; tally(); redo(); };
  dbg.doneMissions = () => { const o = tally(); o.shop = 1; o.kill = 1; o.draw = 1; redo(); };
})();
