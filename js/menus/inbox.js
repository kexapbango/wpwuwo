// Notifications and Mail pages (main menu, top right bell and envelope). Classic script, loaded after js/menus/collpage.js.
// Notifications: one card per build (CHANGELOG, newest first); a tap opens the build as a full post on the right. Read marks: S.nRead = ids ('u:<version>').
// Mail: S.mail = [{id, t, b, from, r: {coins, junk, cookie} | null, at, exp, read, got}] (got = time the reward was received). Other systems send mail with sendMail().
// A tap on a mail opens it as a page of its own (sender, date, text, time left, reward, Receive); the top back arrow closes it (inboxBack, called from mainmenu.js).
(function () {
  const DAY = 864e5, CAP = 100, KEEP = 30;      // mailbox size (unreceived mail); days a received mail stays in Records
  const CLOCK = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>';
  const GIFT = '<svg viewBox="0 0 24 24"><path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10 4 7 4 7 6s3 1 5 1zm0 0c2-3 5-3 5-1s-3 1-5 1z"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const RW = { coins: ['Coins', 'assets/items/goods/genericItem_color_159.png'], junk: ['Scrap', 'assets/items/goods/scrap.png'], cookie: ['Fortune Cookie', 'assets/items/goods/fortune_cookie.svg'] };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ymd = t => { const d = new Date(t); return d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0'); };
  let mTab = 'box', mOpen = null, nOpen = null;

  const mk = (id, html) => { const pg = document.createElement('div'); pg.className = 'page ibx'; pg.id = 'p-' + id; pg.innerHTML = html; $('p-shop').before(pg); return pg; };
  const pN = mk('notif', '<nav class="itabs"></nav><div class="ilist"></div><article class="ipost"></article>');
  const pM = mk('mail', '<nav class="itabs"></nav><div class="ilist"></div><footer class="ifoot"><span></span><b></b><button class="cbtn" id="mAll">Receive all</button></footer><article class="iopen"></article><div class="itoast"></div>');

  // ---------- read marks ----------
  const items = () => CHANGELOG.map(r => ({ id: 'u:' + r.v, t: r.t || 'Build ' + r.v, lines: r.lines, recap: r.recap }));
  const readSet = () => S.nRead || (S.nRead = CHANGELOG.slice(1).map(r => 'u:' + r.v));      // first time: only the newest build is new
  const unreadN = () => items().filter(i => !i.recap && !readSet().includes(i.id));

  // ---------- mail ----------
  const live = () => S.mail || (S.mail = []);
  const purge = () => {
    const now = Date.now(), n = live().length;
    S.mail = live().filter(m => m.got ? m.got + KEEP * DAY > now : m.exp > now);
    return S.mail.length !== n;
  };
  const box = () => live().filter(m => !m.got).sort((a, b) => b.at - a.at);
  const rec = () => live().filter(m => m.got).sort((a, b) => b.got - a.got);
  const unreadM = () => box().filter(m => !m.read || m.r);
  window.sendMail = m => {      // {t: title, b: text, from: sender (default Wanderblade), r: {coins, junk, cookie} (optional), days: how long it stays (default 7)}; false when the mailbox is full
    purge(); if (box().length >= CAP) return false;
    live().push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: m.t, b: m.b || '', from: m.from || 'Wanderblade', r: m.r || null, at: Date.now(), exp: Date.now() + (m.days || 7) * DAY, read: false, got: 0 });
    save(); dots(); return true;
  };
  const left = m => { const ms = m.exp - Date.now(); return ms >= DAY ? `${Math.ceil(ms / DAY)} day(s) left` : `${Math.max(1, Math.ceil(ms / 36e5))} hour(s) left`; };
  const rwText = r => Object.keys(RW).filter(k => r && r[k]).map(k => `${r[k].toLocaleString('en-US')} ${RW[k][0]}`).join(', ');
  const give = m => { for (const k in RW) if (m.r && m.r[k]) S[k] = (S[k] || 0) + m.r[k]; m.got = Date.now(); m.read = true; };
  const toast = t => { const e = pM.querySelector('.itoast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => e.classList.remove('on'), 2200); };
  const after = () => { showStats(); save(); dots(); drawMail(); };
  const tiles = m => Object.keys(RW).filter(k => m.r && m.r[k]).map(k => `<div class="iw${m.got ? ' got' : ''}"><img src="${RW[k][1]}" alt="${RW[k][0]}"><em>${m.r[k].toLocaleString('en-US')}</em>${m.got ? `<span class="ck">${CHECK}</span>` : ''}</div>`).join('');

  // ---------- drawing ----------
  const tabs = (nav, list, cur, fn) => {
    nav.innerHTML = list.map(([k, n, d]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${n}${d ? '<i></i>' : ''}</button>`).join('');
    nav.querySelectorAll('button').forEach(b => b.onclick = () => { fn(b.dataset.k); SFX('click_001'); });
  };
  function drawNotif() {
    const cur = nOpen && items().find(i => i.id === nOpen); if (nOpen && !cur) nOpen = null;
    pN.classList.toggle('opened', !!cur);
    tabs(pN.querySelector('.itabs'), [['update', 'Update', unreadN().length]], 'update', () => { nOpen = null; drawNotif(); });
    if (cur) {
      pN.querySelector('.ipost').innerHTML = `<div class="oh"><span class="tag">Update</span></div><h3>${esc(cur.t)}</h3><div class="ob">${cur.lines.map(l => `<p>- ${esc(l)}</p>`).join('')}</div>`;
      return;
    }
    const el = pN.querySelector('.ilist');
    el.innerHTML = items().map(i => `<div class="icard nt" data-id="${i.id}"><div class="im"><div class="it"><span class="tag">Update</span><b>${esc(i.t)}</b></div><p>${esc(i.lines[0])}</p></div>${i.recap || readSet().includes(i.id) ? '' : '<i class="idot"></i>'}</div>`).join('');
    el.querySelectorAll('.icard').forEach(c => c.onclick = () => {
      nOpen = c.dataset.id; if (!readSet().includes(nOpen)) { S.nRead.push(nOpen); save(); dots(); }
      drawNotif(); SFX('click_001');
    });
  }
  function drawMail() {
    if (purge()) save();
    const m = mOpen && live().find(x => x.id === mOpen); if (mOpen && !m) mOpen = null;
    pM.classList.toggle('opened', !!m);
    if (m) { drawOpen(m); return; }
    const list = mTab === 'box' ? box() : rec(), el = pM.querySelector('.ilist');
    tabs(pM.querySelector('.itabs'), [['box', 'Mailbox', unreadM().length], ['rec', 'Records', 0]], mTab, k => { mTab = k; drawMail(); });
    el.innerHTML = list.length ? list.map(x => `<div class="icard ml" data-id="${x.id}"><div class="im"><div class="it">${GIFT}<b>${esc(x.t)}</b></div><p>${esc(x.b.split('\n')[0])}</p><small class="tm">${x.got ? CHECK + 'Received on ' + ymd(x.got) + '.' : CLOCK + left(x)}</small></div><div class="ir">${tiles(x)}</div>${!x.got && (!x.read || x.r) ? '<i class="idot"></i>' : ''}</div>`).join('') : `<p class="iempty">${mTab === 'box' ? 'No mail has been received.' : 'No records yet.'}</p>`;
    el.querySelectorAll('.icard').forEach(c => c.onclick = () => {
      const x = live().find(y => y.id === c.dataset.id); if (!x) return;
      mOpen = x.id; if (!x.read) { x.read = true; save(); dots(); }
      drawMail(); SFX('click_001');
    });
    const foot = pM.querySelector('.ifoot');
    foot.querySelector('span').textContent = mTab === 'box' ? 'Expired mail is deleted automatically.' : `Postal records are kept for ${KEEP} days.`;
    foot.querySelector('b').textContent = mTab === 'box' ? box().length + '/' + CAP : rec().length;
    pM.querySelector('#mAll').style.display = mTab === 'box' ? '' : 'none';
    pM.querySelector('#mAll').disabled = !box().some(x => x.r);
  }
  function drawOpen(m) {
    const el = pM.querySelector('.iopen');
    el.innerHTML = `<div class="oh"><div><div class="it">${GIFT}<b>${esc(m.t)}</b></div><p class="sd">Sender: ${esc(m.from || 'Wanderblade')}</p></div><span class="dt">${ymd(m.at)}</span></div><div class="ob">${esc(m.b)}</div><div class="obt"><div><small class="tm">${m.got ? CHECK + 'Received on ' + ymd(m.got) + '.' : CLOCK + left(m)}</small><div class="ir">${tiles(m)}</div></div>${m.r && !m.got ? '<button class="cbtn" id="mGet">Receive</button>' : ''}</div>`;
    const get = el.querySelector('#mGet');
    if (get) get.onclick = () => { give(m); toast('Received ' + rwText(m.r)); SFX('open_001'); mOpen = null; after(); };
  }
  $('mAll').onclick = () => {
    const ms = box().filter(m => m.r); if (!ms.length) return;
    const sum = {}; ms.forEach(m => { for (const k in RW) if (m.r[k]) sum[k] = (sum[k] || 0) + m.r[k]; give(m); });
    toast('Received ' + rwText(sum)); SFX('open_001'); after();
  };
  window.inboxTitle = p => p === 'notif' ? 'Notifications' : mTab === 'rec' ? 'Records' : 'Mailbox';
  window.inboxBack = id => {      // the top back arrow: true when it closed an opened mail or post, false when the page itself should close
    if (id === 'p-mail' && mOpen) { mOpen = null; drawMail(); return true; }
    if (id === 'p-notif' && nOpen) { nOpen = null; drawNotif(); return true; }
    return false;
  };

  // ---------- red dots on the main menu icons ----------
  function dots() {
    const set = (id, on) => { const b = document.querySelector(`#hIcons [data-go="${id}"]`); if (b) b.classList.toggle('dot', on); };
    set('tNotif', unreadN().length > 0); set('tMail', unreadM().length > 0);
  }
  [[pN, drawNotif, () => { nOpen = null; }], [pM, drawMail, () => { mOpen = null; }]].forEach(([pg, fn, reset]) => {
    let was = false;
    new MutationObserver(() => { const on = pg.classList.contains('on'); if (on === was) return; was = on; if (on) fn(); else reset(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  });
  setInterval(() => { if (purge()) save(); dots(); }, 30000);
  dots();
})();
