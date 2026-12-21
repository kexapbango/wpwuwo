// Mission page (BD2's Daily Mission / Weekly Mission): page p-mission (stubs.js no longer makes it). Left: tabs Daily Mission and Weekly Mission (each with a red "!"). Right: the Section Reward bar (rewards at 1, 3 and 5 claimed missions),
// the mission rows, the time left and Obtain all. A claim pays at once and opens the reward pop-up (js/reward.js). Items, art and giving come from evKit (js/event.js).
// Save: S.ms = { d: local day, w: first day of the week (Monday), c: today's counters { shop, kill, feed }, wc: this week's { days: [days logged in], kill, feed, dclaim: Daily Missions claimed },
//   got: { daily: { id: 1 }, weekly: { id: 1 } }, sec: { daily: { 1: 1, 3: 1, 5: 1 }, weekly: {...} } (claimed Section Rewards), nt: { daily: { id: 1 }, weekly: {...} } (rows already announced) }. Daily parts restart when the day changes, weekly parts on Monday.
// Draws are counted from S.drawLog. A row with `off` is dimmed and cannot be claimed while Adventure is off (advOn()). The "Complete ..." row counts the other rows that are not dimmed.
// compToast(label, text): the pink banner at the top ("Daily Mission  Visit the Shop 1 / 1 Completed!"), queued; it waits while a run is on screen. Other systems (Achievement) call it too.
// Classic script, loaded after js/eventexchange.js. window.missionKit = { DAILY, WEEKLY, SECTION, state, dot }; Debug: missionDebug.reset / done.
(function () {
  const K = window.evKit; if (!K) return;
  const day = K.day;
  const weekStart = () => { const d = day(); return d - ((d + 3) % 7); };                    // day 0 (1970-01-01) was a Thursday
  const dayMs = n => { const d = new Date(n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime(); };
  const blank = () => ({ d: day(), w: weekStart(), c: { shop: 0, kill: 0, feed: 0 }, wc: { days: [], kill: 0, feed: 0, dclaim: 0 }, got: { daily: {}, weekly: {} }, sec: { daily: {}, weekly: {} }, nt: { daily: {}, weekly: {} } });
  function tally() {
    let o = S.ms;
    if (!o) o = S.ms = blank();
    if (o.w !== weekStart()) { o.w = weekStart(); o.wc = { days: [], kill: 0, feed: 0, dclaim: 0 }; o.got.weekly = {}; o.sec.weekly = {}; o.nt.weekly = {}; }
    if (o.d !== day()) { o.d = day(); o.c = { shop: 0, kill: 0, feed: 0 }; o.got.daily = {}; o.sec.daily = {}; o.nt.daily = {}; }
    if (!o.wc.days.includes(day())) o.wc.days.push(day());
    return o;
  }
  const drawsSince = ms => (S.drawLog || []).filter(l => l.t >= ms).length;
  const G = (k, n) => ({ k, n });
  const dim = () => !advOn();

  // goal may be a number or a function; count() reads the tally; off = needs Adventure; all = counts the other rows of the tab that are not dimmed
  const DAILY = [
    { id: 'login', title: 'Daily Log in', desc: 'Log in to the game every day.', goal: 1, count: () => 1, reward: G('coins', 500) },
    { id: 'shop', title: 'Visit the Shop', desc: 'Take a look at the Shop.', goal: 1, count: () => tally().c.shop, reward: G('junk', 50) },
    { id: 'draw', title: 'Try a Draw', desc: 'Make a draw.', goal: 1, count: () => drawsSince(dayMs(day())) + (tally().c.dx || 0) > 0 ? 1 : 0, reward: G('cookie', 1) },
    { id: 'feed', title: 'Feed a Hero', desc: 'Feed mushrooms to a hero.', goal: 1, count: () => tally().c.feed, reward: G('y', 3) },
    { id: 'kill', title: 'Battle in Adventure', desc: 'Win a battle in Adventure.', goal: 1, count: () => tally().c.kill, reward: G('junk', 100), off: true },
    { id: 'all', title: 'Complete Daily Missions', desc: 'Complete the other Daily Missions.', all: true, reward: G('b', 1) },
  ];
  const WEEKLY = [
    { id: 'login', title: 'Weekly Log in', desc: 'Log in on 5 different days.', goal: 5, count: () => tally().wc.days.length, reward: G('coins', 3000) },
    { id: 'draw', title: 'Draw 10 Times', desc: 'Make 10 draws.', goal: 10, count: () => drawsSince(dayMs(weekStart())) + (tally().wc.dx || 0), reward: G('junk', 300) },
    { id: 'feed', title: 'Feed 10 Times', desc: 'Feed mushrooms to heroes 10 times.', goal: 10, count: () => tally().wc.feed, reward: G('b', 3) },
    { id: 'dclaim', title: 'Daily Missions Done', desc: 'Claim 15 Daily Missions.', goal: 15, count: () => tally().wc.dclaim, reward: G('soul', 1) },
    { id: 'kill', title: 'Win Battles in Adventure', desc: 'Win 50 battles in Adventure.', goal: 50, count: () => tally().wc.kill, reward: G('r', 1), off: true },
    { id: 'all', title: 'Complete Weekly Missions', desc: 'Complete the other Weekly Missions.', all: true, reward: G('cookie', 3) },
  ];
  const SECTION = { daily: { 1: G('junk', 100), 3: G('cookie', 1), 5: G('soul', 1) }, weekly: { 1: G('coins', 2000), 3: G('cookie', 3), 5: G('soul', 3) } };
  const KINDS = { daily: { rows: DAILY, name: 'Daily Mission' }, weekly: { rows: WEEKLY, name: 'Weekly Mission' } };
  const TOP = 5;                                                                         // the bar's end: claimed missions

  const on = (kind, m) => !(m.off && dim());                                             // false = dimmed
  const others = (kind, m) => KINDS[kind].rows.filter(x => x !== m && on(kind, x));
  const goal = (kind, m) => m.all ? others(kind, m).length : m.goal;
  const count = (kind, m) => m.all ? others(kind, m).filter(x => count(kind, x) >= goal(kind, x)).length : Math.min(goal(kind, m), m.count());
  const got = kind => tally().got[kind];
  function state(kind, m) {
    if (got(kind)[m.id]) return 'got';
    if (!on(kind, m)) return 'dim';
    return count(kind, m) >= goal(kind, m) ? 'ready' : 'wait';
  }
  const points = kind => Math.min(TOP, KINDS[kind].rows.filter(m => got(kind)[m.id]).length);
  const secOpen = kind => Object.keys(SECTION[kind]).filter(n => points(kind) >= +n && !tally().sec[kind][n]);
  const dot = kind => KINDS[kind].rows.some(m => state(kind, m) === 'ready') || secOpen(kind).length > 0;

  function pay(kind, rows) {
    const tot = {}, add = r => { tot[r.k] = (tot[r.k] || 0) + r.n; };
    S.mtotal = (S.mtotal || 0) + rows.length;                                            // claimed missions in all (Achievement)
    rows.forEach(m => { got(kind)[m.id] = 1; add(m.reward); if (kind === 'daily') tally().wc.dclaim++; });
    secOpen(kind).forEach(n => { tally().sec[kind][n] = 1; add(SECTION[kind][n]); });
    Object.keys(tot).forEach(k => K.give({ k, n: tot[k] }));
    save(); showStats(); render(); tabDot();
    rewardPop(Object.keys(tot).map(k => ({ img: K.ART[k], n: tot[k], r: K.RAR[k] })));
  }

  const msLeft = kind => (kind === 'daily' ? dayMs(day() + 1) : dayMs(weekStart() + 7)) - Date.now();
  const leftText = kind => {
    const m = Math.max(0, Math.ceil(msLeft(kind) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
    return (d ? `${d}d ${h}h` : h ? `${h}h ${mi}m` : `${mi}m`) + ' left';
  };

  const HAND = '<svg viewBox="0 0 32 32"><path d="M17 3v9M13 8.5l4 4 4-4"/><path d="M4 20h5c2 0 3 1 5 1h5.5c1.2 0 1.8 1.6.6 2.2L14 25.5H8M4 18v9"/><path d="M19 21.5l7-3.3c1.4-.6 2.6 1 1.5 2.2L20 27l-8 2.5"/></svg>';
  const tile = (r, cls) => `<div class="msTile${cls ? ' ' + cls : ''}"><img src="${K.ART[r.k]}" alt="${K.NAME[r.k]}"><i>${'<u></u>'.repeat(K.RAR[r.k])}</i><em>${r.n.toLocaleString('en-US')}</em></div>`;

  let kind = 'daily';
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-mission';
  pg.innerHTML = '<div class="msTabs"></div><div class="msSec"></div><div class="msList"></div><div class="msFoot"><span class="msLeft"></span><button class="msAll">Obtain all</button></div>';
  $('p-shop').before(pg);
  const tabs = pg.querySelector('.msTabs'), sec = pg.querySelector('.msSec'), list = pg.querySelector('.msList'), all = pg.querySelector('.msAll'), lt = pg.querySelector('.msLeft');
  const CLOCK = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>';

  const put = (el, html) => { if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } };      // a changed markup only: keeps the list's scroll and any press in progress
  function render() {
    tally();
    put(tabs, Object.keys(KINDS).map(k => `<button class="${k === kind ? 'on' : ''}" data-k="${k}">${KINDS[k].name}${dot(k) ? '<i class="msDot"></i>' : ''}</button>`).join(''));
    const pts = points(kind), S5 = SECTION[kind];
    put(sec, `<b class="msSecT"><svg viewBox="0 0 24 24"><path d="M7 3h10v18l-5-4-5 4z"/></svg>Section<br>Reward</b><div class="msTrack"><u style="width:${pts / TOP * 100}%"></u></div>`
      + Object.keys(S5).map(n => { const done = tally().sec[kind][n], can = !done && pts >= +n, p = +n / TOP * 100;
        return `<button class="msStep ${done ? 'got' : can ? 'ready' : ''}" data-n="${n}" style="left:${p}%">${tile(S5[n])}${done ? `<b class="msCk">${K.CHECK}</b>` : ''}<span>${n}</span></button>`; }).join(''));
    const rows = KINDS[kind].rows;
    put(list, rows.map(m => { const st = state(kind, m), r = m.reward;
      return `<div class="msRow ${st}" data-id="${m.id}">${tile(r)}<div class="msTxt"><b>${m.title} <span>${count(kind, m)} / ${goal(kind, m)}</span></b><p>${m.desc}</p></div>
        <button class="claimGo" aria-label="${st === 'got' ? 'Claimed' : 'Obtain'}">${st === 'got' ? K.CHECK : HAND}</button></div>`; }).join(''));
    const can = rows.some(m => state(kind, m) === 'ready') || secOpen(kind).length > 0;
    all.classList.toggle('off', !can);
    put(lt, CLOCK + leftText(kind));
  }
  function tabDot() { const t = document.querySelector('.tab[data-p="mission"]'); if (t) t.classList.toggle('dot', dot('daily') || dot('weekly')); }
  function toast(t) { const e = $('msToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => e.classList.remove('on'), 1800); }

  tabs.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.k !== kind) { kind = b.dataset.k; render(); SFX('click_001'); } };
  list.onclick = e => {
    const row = e.target.closest('.msRow'); if (!row) return;
    const m = KINDS[kind].rows.find(x => x.id === row.dataset.id), st = state(kind, m);
    if (st === 'ready') pay(kind, [m]);
    else toast(st === 'got' ? 'Already claimed.' : st === 'dim' ? 'Adventure is unavailable for now.' : 'Not completed yet.');
  };
  sec.onclick = e => {
    const b = e.target.closest('.msStep'); if (!b) return; const n = b.dataset.n;
    if (b.classList.contains('ready')) pay(kind, []);
    else toast(b.classList.contains('got') ? 'Already claimed.' : `Claim ${n} Mission${+n > 1 ? 's' : ''} to receive this reward.`);
  };
  all.onclick = () => { const l = KINDS[kind].rows.filter(m => state(kind, m) === 'ready'); if (l.length || secOpen(kind).length) pay(kind, l); else toast('Nothing to obtain.'); };

  // the pop-up message line of the page (a toast of its own, so it never sits behind the reward band)
  const tp = document.createElement('div'); tp.id = 'msToast'; tp.className = 'evToast'; pg.appendChild(tp);

  // ----- the pink banner "Daily Mission  Visit the Shop 1 / 1 Completed!" -----
  const bn = document.createElement('div'); bn.id = 'compToast'; bn.innerHTML = '<span><b>!</b><em></em></span><strong></strong>'; $('msgOv').before(bn);
  const q = []; let busy = false;
  function pump() {
    if (busy || !q.length) return;
    const b = document.body.classList; if (b.contains('run') || b.contains('rest') || b.contains('cut')) return;
    const t = q.shift(); busy = true;
    bn.querySelector('em').textContent = t.label; bn.querySelector('strong').textContent = t.text; bn.classList.add('on');
    setTimeout(() => { bn.classList.remove('on'); setTimeout(() => { busy = false; pump(); }, 350); }, 2600);
  }
  window.compToast = (label, text) => { q.push({ label, text }); pump(); };
  function announce() {
    const o = tally(); let any = false;
    for (const k in KINDS) KINDS[k].rows.forEach(m => {
      if (state(k, m) === 'ready' && !o.nt[k][m.id]) { o.nt[k][m.id] = 1; any = true; compToast(KINDS[k].name, `${m.title} ${goal(k, m)} / ${goal(k, m)} Completed!`); }
    });
    if (any) save();
  }

  // ----- counters -----
  const bump = what => { const o = tally(); o.c[what] = (o.c[what] || 0) + 1; if (what !== 'shop') o.wc[what] = (o.wc[what] || 0) + 1; save(); tick(); };
  const evKill = window.evKill; window.evKill = () => { if (evKill) evKill(); bump('kill'); };      // fight() calls evKill on a won fight
  const feed = window.feedGo; if (feed) window.feedGo = (h, qty) => { const r = feed(h, qty); if (r) bump('feed'); return r; };
  const shop = $('p-shop'); let was = false;
  if (shop) new MutationObserver(() => { const s = shop.classList.contains('on'); if (s && !was) bump('shop'); was = s; }).observe(shop, { attributes: true, attributeFilter: ['class'] });

  let shown = false;
  function tick() { announce(); tabDot(); if (pg.classList.contains('on')) render(); }
  new MutationObserver(() => { const s = pg.classList.contains('on'); if (s && !shown) render(); shown = s; }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  setInterval(tick, 1000);
  window.missionTitle = () => KINDS[kind].name;                                           // the title bar (mainmenu.js)

  window.missionKit = { DAILY, WEEKLY, SECTION, state, dot };
  window.missionDebug = {
    reset() { S.ms = null; tally(); save(); tick(); },
    done() { const o = tally(); o.c.shop = 1; o.c.kill = 1; o.c.feed = 1; o.wc.feed = 10; o.wc.kill = 50; o.wc.dclaim = 15; o.wc.days = [0, 1, 2, 3, day()]; o.c.dx = 1; o.wc.dx = 10; save(); tick(); },
  };
  tick();
})();
