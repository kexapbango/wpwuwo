// Draw page (main menu, Draw tab): a gacha for the costumes of the placeholder heroes. Classic script, loaded after js/menus/lobby.js.
// Save: S.own = ['<hero id>:<costume id>'] (owns / heroOwned in roster.js), S.pity = draws since the last 5-star, S.soul = Golden Souls,
// S.cookie = Fortune Cookies, S.drawLog = newest first {t, k: '<hero id>:<costume id>', r: stars, nw: true when new, w: wish}.
// A draw: pick the cost (cookies first, then Scrap), the wish window (skippable), the pull, then the result screen.
(function () {
  const RATE = { 5: .05, 4: .25, 3: .70 }, PITY = 50, COST = 200, LOG = 200;      // [DRAFT] placeholders
  const STAR = { raven: 5, gmd: 5, ronin: 5, fox3: 5, gmd2: 4, blood2: 4, ronin2: 4, fox2: 4, robot2: 5, alch2: 4, dark_oracle3: 5 };      // costume id -> stars, the rest are 3 [DRAFT]
  HEROES.forEach(h => h.stars && (STAR[costumesOf(h)[0].id] = h.stars));
  const FORTUNA = [      // [DRAFT] what Fortuna says before a 5-star
    'Ah, there you are. I have been waiting for this one.', 'The cookie cracked, and the fortune was kind. Take it.', 'Some wishes are answered late. This one was worth the wait.',
    'My, my... even I did not see this coming.', 'Keep it close. A fortune like this does not come twice.', 'The stars did say you would be lucky today.'];
  window.costumeStars = c => STAR[c.id] || 3;      // the Character menu shows the same stars
  const POOL = [];
  drawPool().forEach(e => POOL.push(Object.assign(e, { r: STAR[e.c.id] || 3 })));
  S.own = S.own || []; S.pity = S.pity || 0; S.soul = S.soul || 0; S.cookie = S.cookie || 0; S.drawLog = S.drawLog || [];

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const art = e => portrait(cosArt(e.h, e.c)), key = e => e.h.id + ':' + e.c.id;
  const pic = f => `<img src="assets/items/${f}?v=${VER}" alt="">`;
  const stars = n => '★'.repeat(n);
  const num = n => n.toLocaleString('en-US');
  const pg = document.createElement('div'); pg.className = 'page drw'; pg.id = 'p-draw'; $('p-shop').before(pg);
  pg.innerHTML = `<nav id="dRail"><button class="on"><svg viewBox="0 0 24 24"><path d="M12 4a2 2 0 1 1 2 2c-1 .4-2 1-2 2v1M12 9L3 16h18z"/></svg>Costume</button></nav>
    <button class="dpill" id="dRec">Draw Record <b>+</b></button><div id="dPills"></div>
    <div id="dList"><div class="dent on"><img src="assets/portraits/fortuna.webp?v=${VER}" alt=""><span><b>Fortuna</b><em id="dOwn"></em></span></div></div>
    <section id="dBan"><img src="assets/portraits/fortuna.webp?v=${VER}" alt=""><button class="dpill" id="dProb">Probability <b>+</b></button>
      <div id="dTxt"><small>Wishing Pickup</small><h2>Fortune Draw</h2><div class="dst">${stars(5)}</div>
        <p>Wish on a Fortune Cookie. The costumes of the heroes you don't have yet are here, from ${stars(3)} to ${stars(5)}. A ${stars(5)} is guaranteed within ${PITY} draws.</p>
        <div id="dPity"></div><div id="dSoul"></div></div></section>
    <div id="dBtns"><button id="dOne" class="dbuy"><b>1 Draw</b><span></span></button><button id="dTen" class="dbuy"><b>10 Draws</b><span></span><u>${stars(1)} 4 or Higher</u></button></div>
    <div id="dRes"></div>`;

  // ---------- rules ----------
  const cost = n => { const c = Math.min(S.cookie, n); return { cookie: c, junk: (n - c) * COST }; };
  const can = n => cost(n).junk <= S.junk;
  const roll = r => { const l = POOL.filter(e => e.r === r); return l[Math.floor(Math.random() * l.length)]; };
  function pull() {               // one draw: a 5-star on the PITY-th draw without one
    const x = Math.random(); let r = x < RATE[5] ? 5 : x < RATE[5] + RATE[4] ? 4 : 3;
    if (S.pity + 1 >= PITY) r = 5;
    S.pity = r === 5 ? 0 : S.pity + 1;
    return roll(r);
  }
  function drawN(n, wish) {
    const c = cost(n); if (c.junk > S.junk) return null;
    S.cookie -= c.cookie; S.junk -= c.junk;
    const got = []; for (let i = 0; i < n; i++) got.push(pull());
    if (n === 10 && !got.some(e => e.r >= 4)) got[9] = roll(4);          // a ten-draw gives at least one 4-star
    const res = got.map(e => {      // an owned costume becomes 1 Golden Soul
      const nw = !S.own.includes(key(e));
      if (nw) S.own.push(key(e)); else S.soul++;
      S.drawLog.unshift({ t: Date.now(), k: key(e), r: e.r, nw, w: wish || '' }); S.drawTotal = (S.drawTotal || 0) + 1; if (e.r >= 5) S.star5 = (S.star5 || 0) + 1;      // totals for Achievement (the log keeps only 200)
      return { e, nw };
    });
    S.drawLog.length = Math.min(S.drawLog.length, LOG);
    save(); showStats(); return res;
  }
  window.drawDebug = { drawN, POOL, RATE, PITY };      // for tools/smoke.py

  // ---------- page ----------
  const buyText = n => { const c = cost(n); return (c.cookie ? `${pic('fortune_cookie.svg')}${c.cookie} ` : '') + (c.junk ? `${pic('scrap.png')}${num(c.junk)}` : ''); };
  function render() {
    $('dPills').innerHTML = `<span>${pic('scrap.png')}${num(S.junk)}</span><span>${pic('fortune_cookie.svg')}${num(S.cookie)}</span>`;
    $('dOwn').textContent = `Owned ${POOL.filter(e => owns(e.h, e.i)).length}/${POOL.length}`;
    $('dPity').innerHTML = `<span class="pt">${stars(1)}</span>${S.pity}/${PITY}<i id="dQ">?</i>`;
    $('dSoul').innerHTML = `${pic('golden_soul.svg')}<span>Golden Soul</span><b>${num(S.soul)}</b>`;
    for (const [id, n] of [['dOne', 1], ['dTen', 10]]) { $(id).querySelector('span').innerHTML = buyText(n); $(id).classList.toggle('off', !can(n)); }
  }
  const ov = id => { let o = document.getElementById(id); if (o) return o; o = document.createElement('div'); o.className = 'ov'; o.id = id; $('msgOv').parentNode.appendChild(o); return o; };
  const open = o => { o.classList.add('on'); SFX('open_001'); }, close = o => { o.classList.remove('on'); SFX('close_001'); };
  const win = (o, title, body, foot, cls) => { o.innerHTML = `<div class="box win ${cls || 'dlg'}"><div class="wh"><h3>${title}</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">${body}</div>${foot ? `<div class="wf">${foot}</div>` : ''}</div>`; o.querySelector('.wx').onclick = () => close(o); o.onclick = e => { if (e.target === o) close(o); }; };

  function probability() {
    const o = ov('probOv'), row = r => { const l = POOL.filter(e => e.r === r); return `<h4><span>${stars(r)}</span><b>${(RATE[r] * 100).toFixed(0)}%</b></h4>` + l.map(e => `<div class="pr"><span>${esc(e.c.n)}<em>${esc(heroNm(e.h))}</em></span><b>${(RATE[r] * 100 / l.length).toFixed(2)}%</b></div>`).join(''); };
    win(o, 'Probability', `${row(5)}${row(4)}${row(3)}<p>A ${stars(5)} is guaranteed on the ${PITY}th draw without one. A ten-draw gives at least one ${stars(4)} or higher. A costume you already own turns into 1 Golden Soul.</p>`, '', 'dlg tall');
    open(o);
  }
  function record() {
    const o = ov('recOv'), when = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
    win(o, 'Draw Record', S.drawLog.map(l => { const e = POOL.find(x => key(x) === l.k); return e ? `<div class="pr rec"><span>${stars(l.r)} ${esc(e.c.n)}<em>${esc(heroNm(e.h))}${l.w ? ' · “' + esc(l.w) + '”' : ''}</em></span><b>${l.nw ? 'NEW' : '+1 Soul'}<em>${when(l.t)}</em></b></div>` : ''; }).join('') || '<p class="dim">No draws yet.</p>', '', 'dlg tall');
    open(o);
  }

  // ---------- the wish ----------
  function wish(n) {
    const o = ov('wishOv'); let inked = false;
    o.innerHTML = `<div class="box win wide"><div class="wh"><h3>Make a wish</h3><button class="cbtn grey" id="wSkip">Skip</button></div>
      <div class="wb"><div class="slip"><canvas id="wCv" width="560" height="190"></canvas><p id="wHint">Draw your wish on the slip, or type it below.</p></div><input id="wIn" maxlength="40" placeholder="Type your wish here" autocomplete="off"></div>
      <div class="wf"><button class="cbtn grey" id="wClr">Clear</button><button class="cbtn" id="wCancel">Cancel</button><button class="cbtn yellow" id="wGo">${n === 1 ? 'Draw' : '10 Draws'}</button></div></div>`;
    const cv = o.querySelector('#wCv'), cx = cv.getContext('2d'); cx.lineWidth = 5; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = '#3a2718';
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    let down = false;
    cv.onpointerdown = e => { down = true; inked = true; cv.setPointerCapture(e.pointerId); const [x, y] = at(e); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + .1, y); cx.stroke(); o.querySelector('#wHint').style.visibility = 'hidden'; };
    cv.onpointermove = e => { if (!down) return; const [x, y] = at(e); cx.lineTo(x, y); cx.stroke(); };
    cv.onpointerup = cv.onpointercancel = () => { down = false; };
    o.querySelector('#wClr').onclick = () => { cx.clearRect(0, 0, cv.width, cv.height); inked = false; o.querySelector('#wHint').style.visibility = ''; o.querySelector('#wIn').value = ''; };
    const go = skip => { const w = skip ? '' : o.querySelector('#wIn').value.trim() || (inked ? 'drawn wish' : ''); o.classList.remove('on'); reveal(n, drawN(n, w)); };
    o.querySelector('#wSkip').onclick = () => go(true); o.querySelector('#wGo').onclick = () => go(false);
    o.querySelector('#wCancel').onclick = () => close(o);
    open(o);
  }
  function start(n) { if (!can(n)) { SFX('back_001'); return message('Draw', 'Not enough Scrap. Fortune Cookies pay for draws first, then Scrap (200 each).'); } wish(n); }

  // ---------- the reveal: face-down row, tap through each card, then the summary ----------
  let tm = 0, auto = false;
  const stop = () => { clearTimeout(tm); tm = 0; };
  const mode = m => { document.body.classList.toggle('rvl', m === 'rvl'); document.body.classList.toggle('rvs', m === 'rvs'); };      // rvl: pulling, no top strip; rvs: summary, back and currency only (as BD2)
  const sparks = k => '<div class="sp">' + Array.from({ length: k }, () => `<b style="left:${Math.random() * 100}%;--z:${(.25 + Math.random() * .45).toFixed(2)}em;--t:${(3 + Math.random() * 4).toFixed(1)}s;--d:-${(Math.random() * 6).toFixed(1)}s;--x:${(Math.random() * 6 - 3).toFixed(1)}em"></b>`).join('') + '</div>';
  const snd = n => { try { if (typeof GSFX === 'function') GSFX(n); } catch (e) {} };
  const ICON = { auto: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v4h-4"/><path d="M10 9l5 3-5 3z"/></svg>', skip: '<svg viewBox="0 0 24 24"><path d="M5 5l8 7-8 7zM12 5l8 7-8 7zM21 5v14"/></svg>' };
  function reveal(n, res) {
    if (!res) return;
    stop(); auto = false;
    const r = $('dRes'); r.className = 'on rv'; r.dataset.n = n; mode('rvl'); render();
    let i = -1, skipping = false, inScene = false, nxt = () => step();
    const isKey = x => x.nw && x.e.r === 5;      // a new 5-star is never skipped
    const later = () => { stop(); if (auto) tm = setTimeout(() => nxt(), i < 0 ? 900 : 1900); };
    function row() {
      r.innerHTML = `<div class="stg"><div class="frow">${res.map(({ e }, j) => `<div class="fd s${e.r}" style="--i:${j}"><u class="bm"></u><b class="dm"><img src="assets/items/fortune_cookie.svg?v=${VER}" alt=""></b></div>`).join('')}</div><p class="rtap">Tap to reveal</p></div>${tools()}`;
      SFX('select_001'); wire(); later();
    }
    const tools = () => `<div class="rtop"><button class="ricon${auto ? ' on' : ''}" id="rAuto" aria-label="Auto">${ICON.auto}</button><button class="ricon" id="rSkip" aria-label="Skip">${ICON.skip}</button></div>`;
    function wire() {
      r.querySelector('.stg').onclick = () => nxt();
      r.querySelector('#rAuto').onclick = e => { e.stopPropagation(); auto = !auto; r.querySelector('#rAuto').classList.toggle('on', auto); later(); };
      r.querySelector('#rSkip').onclick = e => { e.stopPropagation(); skipping = true; auto = false; stop(); if (inScene && isKey(res[i])) nxt(); else step(); };
    }
    const nextKey = () => { for (let j = i + 1; j < n; j++) if (isKey(res[j])) return j - 1; return n - 1; };
    function step() {
      stop(); i = skipping ? nextKey() + 1 : i + 1;
      if (i >= n) return summary(n, res);
      res[i].e.r === 5 ? scene(res[i]) : splash(res[i]);
    }
    function scene(x) {      // Fortuna, before every 5-star card (Skip passes the owned ones)
      inScene = true; nxt = () => splash(x);
      r.innerHTML = `<div class="stg fsc"><i class="fbm"></i><img class="fcl" src="assets/portraits/fortuna_close.webp?v=${VER}" alt="">${sparks(26)}<div class="ft"><b>Fortuna</b><p>${esc(FORTUNA[Math.floor(Math.random() * FORTUNA.length)])}</p><span class="fch"></span></div></div>${tools()}`;
      snd('magic'); wire(); later();
    }
    function splash({ e, nw }) {
      inScene = false; nxt = () => step();
      const el = domsOf(e.h).length ? `${domIcons(e.h)}<b>${esc(domNames(e.h, true))}</b>` : '';
      r.innerHTML = `<div class="stg spl s${e.r}">${e.r >= 4 ? sparks(e.r === 5 ? 22 : 14) : ''}<div class="sart"><i style="background-image:url(${art(e)})"></i></div>
        <div class="stx"><h3>${esc(e.c.n)}</h3><div class="sst">${stars(e.r)}</div><small>DOMAIN</small><div class="sel">${el}</div><div class="shr">${esc(heroNm(e.h))}</div>
        <div class="sgt ${nw ? 'nw' : ''}">${nw ? 'NEW' : `${pic('golden_soul.svg')}+1 Golden Soul`}</div></div><p class="rtap">Tap to continue</p></div>${tools()}`;
      if (e.r >= 4) snd('gem'); else SFX('click_001');
      wire(); later();
    }
    row();
  }
  function summary(n, res) {
    stop(); auto = false;
    const r = $('dRes'); r.className = 'on sm'; r.dataset.n = n; mode('rvs');
    r.innerHTML = `<div class="rrow">${res.map(({ e, nw }, j) => `<div class="rc s${e.r}${nw ? ' nw' : ''}" style="--i:${j}"><i style="background-image:url(${art(e)})"></i>${nw ? '<em class="tg">NEW</em>' : ''}<span class="nm"><small>${esc(e.c.n)}</small><b>${esc(heroNm(e.h))}</b></span>${nw ? '' : `<span class="gs">${pic('golden_soul.svg')}<b>1</b></span>`}<div class="rs">${stars(e.r)}</div></div>`).join('')}</div>
      <div class="rbot"><span class="dpity"><span class="pt">${stars(1)}</span>${S.pity}/${PITY}</span><button class="cbtn grey" id="rAgain"><span>${n === 1 ? '1 Draw' : '10 Draws'}</span><em>${buyText(n)}</em></button><button class="cbtn yellow" id="rOk">Confirm</button></div>`;
    $('rOk').onclick = () => { r.classList.remove('on'); mode(''); render(); SFX('click_001'); };
    $('rAgain').classList.toggle('off', !can(n));
    $('rAgain').onclick = () => { r.classList.remove('on'); mode(''); render(); start(n); };
    SFX('select_001'); render();
  }

  $('dOne').onclick = () => start(1); $('dTen').onclick = () => start(10);
  $('dRec').onclick = record; $('dProb').onclick = probability;
  $('dPity').onclick = () => message('Draw', `A ${stars(5)} is guaranteed on the ${PITY}th draw without one. Draws since the last ${stars(5)}: ${S.pity}.`);
  new MutationObserver(() => { if (pg.classList.contains('on')) render(); else { $('dRes').classList.remove('on'); stop(); mode(''); } }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  render();
})();
