// Friends (UI: main menu, Friends) and the account's unique player ID. Needs Account (js/core/account.js) and firebase.rules.json.
// Database: ids/ID = uid (claimed once, never freed by the game); users/UID/id = { v, used }; users/UID/idmax (console only, default 1);
//   requests/TO/FROM = { at }; sent/FROM/TO = at; friends/UID/OTHER = at.
(function () {
  const MAXF = 60, MAXR = 20, LIFE = 7 * 864e5;
  const TABS = [['list', 'Friends'], ['find', 'Find'], ['received', 'Received'], ['sent', 'Sent']];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const me = () => Account.user.uid, ref = p => Account.db.ref(p), get = async p => (await ref(p).get()).val();
  const why = e => /permission.denied/i.test(e.code || e.message) ? 'Refused by the database rules. Publish the new firebase.rules.json.' : e.message || String(e);
  const random = () => String(10000000 + Math.floor(Math.random() * 89999999));

  // ---------- ID ----------
  let claimed = '', rec = null;
  async function take(id) {      // true = the ID is now this account's
    const owner = await get('ids/' + id);
    if (owner) return owner === me();
    try { await ref('ids/' + id).set(me()); } catch (e) { if (await get('ids/' + id)) return false; throw e; }
    return true;
  }
  async function claim() {
    const uid = me();
    if (claimed === uid) return;
    rec = await get('users/' + uid + '/id');
    if (!rec) {
      let id = profileId(), n = 0;
      while (!(await take(id))) { if (++n > 5) throw new Error('Could not get a free ID. Try again.'); id = random(); }
      rec = { v: id, used: 0 };
      await ref('users/' + uid + '/id').set(rec);
    }
    if (S.pid !== rec.v) { S.pid = rec.v; save(); }
    claimed = uid;
  }

  // ---------- windows ----------
  function win(id, cls) {      // an overlay moved to the end, so it lies over whatever opened it
    let o = document.getElementById(id);
    if (!o) { o = el('div', 'ov ' + (cls || '')); o.id = id; }
    $('setOv').parentNode.appendChild(o); o.classList.add('on'); SFX('open_001');
    return o;
  }
  const shut = o => { o.classList.remove('on'); SFX('close_001'); };
  function dialog(id, title) {
    const o = win(id), box = el('div', 'box win'), head = el('div', 'wh'), x = el('button', 'wx', '✕'), body = el('div', 'wb frd');
    x.onclick = () => shut(o); head.append(el('h3', '', title), x); box.append(head, body); o.replaceChildren(box);
    return body;
  }
  const button = (text, fn, cls) => { const b = el('button', 'cbtn ' + (cls || 'grey'), text); b.type = 'button'; b.onclick = e => { e.stopPropagation(); fn(b); }; return b; };
  const sure = (text, fn) => button(text, b => { if (b.dataset.sure) fn(); else { b.dataset.sure = 1; b.textContent = 'Tap again'; } });

  async function editId(done) {
    const body = dialog('idOv', 'Change ID'), say = t => body.replaceChildren(el('p', '', t));
    if (!window.Account || !Account.user) return say('Sign in first: ETC, Account.');
    say('Loading…');
    try {
      await claim();
      const left = ((await get('users/' + me() + '/idmax')) || 1) - rec.used;
      if (left <= 0) return say('Your ID is locked.');
      const inp = el('input', 'cin'), msg = el('p', 'err');
      inp.maxLength = 12; inp.placeholder = '4–12 letters and numbers'; inp.autocomplete = 'off';
      const go = sure('Change ID', async () => {
        const id = inp.value.trim().toUpperCase();
        try {
          if (!/^[A-Z0-9]{4,12}$/.test(id)) msg.textContent = 'Use 4–12 letters and numbers.';
          else if (id === rec.v) msg.textContent = 'That is already your ID.';
          else if (!(await take(id))) msg.textContent = 'That ID is taken.';
          else {
            const next = { v: id, used: rec.used + 1 };
            await ref('users/' + me() + '/id').set(next);
            rec = next; S.pid = id; save(); shut($('idOv')); if (done) done(); return;
          }
        } catch (e) { msg.textContent = why(e); }
        go.textContent = 'Change ID'; delete go.dataset.sure;
      });
      inp.oninput = () => { go.textContent = 'Change ID'; delete go.dataset.sure; };
      body.replaceChildren(el('p', '', `Your ID is ${rec.v}. Changes left: ${left}. Capitals don’t matter.`), inp, msg, go);
    } catch (e) { say(why(e)); }
  }

  // ---------- friends ----------
  let tab = 'list', data = { list: [], received: [], sent: [] }, found = null, note = '', typed = '', busy = false, seq = 0;
  const face = p => /^assets\/(?!.*(\.\.|alt\/))[\w\/.-]+$/.test(p.av || '') ? p.av + '?v=' + VER : '';

  async function load() {
    const uid = me(), [f, r, s] = await Promise.all([get('friends/' + uid), get('requests/' + uid), get('sent/' + uid)]);
    const old = at => Date.now() - at > LIFE, drop = {};
    const rs = Object.entries(r || {}).filter(([k, v]) => { if (old(v.at)) drop['requests/' + uid + '/' + k] = null; return !old(v.at); });
    const ss = Object.entries(s || {}).filter(([k, at]) => { if (old(at)) drop['sent/' + uid + '/' + k] = drop['requests/' + k + '/' + uid] = null; return !old(at); });
    if (Object.keys(drop).length) await ref().update(drop);
    const people = ids => Promise.all(ids.map(async id => ({ uid: id, p: (await get('users/' + id + '/profile')) || { name: 'Unknown' } })));
    data = { list: await people(Object.keys(f || {})), received: await people(rs.map(x => x[0])), sent: await people(ss.map(x => x[0])) };
    dot(data.received.length);
  }
  async function act(fn) {      // one change at a time, then the lists are read again
    if (busy) return;
    busy = true; note = '';
    try { await fn(); await load(); } catch (e) { note = why(e); }
    busy = false; paint();
  }
  const has = (k, id) => data[k].some(x => x.uid === id);
  const clear = (from, to) => ({ ['requests/' + to + '/' + from]: null, ['sent/' + from + '/' + to]: null });
  const befriend = id => act(async () => {
    if (data.list.length >= MAXF) throw new Error('Your friend list is full.');
    const uid = me(), at = Date.now();
    await ref().update(Object.assign({ ['friends/' + uid + '/' + id]: at, ['friends/' + id + '/' + uid]: at }, clear(id, uid), clear(uid, id)));
  });
  const add = id => has('received', id) ? befriend(id) : act(async () => {
    if (data.sent.length >= MAXR) throw new Error('You have 20 requests waiting already.');
    if (data.list.length >= MAXF) throw new Error('Your friend list is full.');
    const uid = me(), at = Date.now();
    await ref().update({ ['requests/' + id + '/' + uid]: { at }, ['sent/' + uid + '/' + id]: at });
    note = 'Request sent.';
  });
  const decline = id => act(() => ref().update(clear(id, me())));
  const cancel = id => act(() => ref().update(clear(me(), id)));
  const remove = id => act(() => ref().update({ ['friends/' + me() + '/' + id]: null, ['friends/' + id + '/' + me()]: null }));

  async function search() {
    const id = typed.trim().toUpperCase();
    if (!id) return;
    found = null; note = '';
    try {
      const uid = /^[A-Z0-9]{4,12}$/.test(id) && await get('ids/' + id), p = uid && await get('users/' + uid + '/profile');
      if (!p || p.pid !== id) note = 'No player has that ID.';
      else if (uid === me()) note = 'That is you.';
      else found = { uid, p };
    } catch (e) { note = why(e); }
    paint();
  }

  const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const ICON = {
    add: 'M10 5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM4 20c0-4 3-6 6-6s6 2 6 6M18 8v6M15 11h6',
    bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
    no: 'M6 6l12 12M18 6L6 18',
    pair: 'M9 5a3 3 0 100 6 3 3 0 000-6zM3 20c0-4 3-6 6-6s6 2 6 6M16 6a3 3 0 010 5M18 14c2 1 3 3 3 6',
  };
  // what can be done with a player: shown as round buttons on the card and as text buttons on their profile
  const actions = x => has('list', x.uid) ? [{ label: 'Delete Friend', icon: 'bin', sure: true, fn: () => remove(x.uid) }]
    : tab === 'received' ? [{ label: 'Accept', icon: 'add', gold: true, fn: () => befriend(x.uid) }, { label: 'Decline', icon: 'no', fn: () => decline(x.uid) }]
    : has('sent', x.uid) ? [{ label: 'Cancel request', icon: 'bin', sure: true, fn: () => cancel(x.uid) }]
    : [{ label: has('received', x.uid) ? 'Accept' : 'Add friend', icon: 'add', fn: () => add(x.uid) }];
  const ago = t => { const m = Math.max(1, Math.floor((Date.now() - t) / 6e4)); return m < 60 ? m + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ago' : Math.floor(m / 1440) + 'd ago'; };
  const view = x => openFriend(x.p, actions(x));

  function card(x) {      // only the portrait and the + open the profile
    const c = el('div', 'fcard'), im = el('button', 'fpic'), txt = el('span', 'ftxt'), name = el('div', 'fname'), plus = el('button', 'fplus', '+'), side = el('div', 'fside'), two = el('div', 'ftwo'), btns = el('div', 'fbtns');
    im.setAttribute('aria-label', 'Profile'); plus.setAttribute('aria-label', 'Profile');
    if (face(x.p)) im.style.backgroundImage = `url(${face(x.p)})`;
    im.onclick = plus.onclick = () => view(x);
    name.append(el('b', '', x.p.name), plus);
    txt.append(name, el('em', '', x.p.title || 'Newcomer'), el('span', '', x.p.msg || ''), el('small', '', Online.is(x.uid) ? ({ roam: 'In Free Roam', full: 'In a room' }[Online.state(x.uid)] || 'Online') : x.p.seen ? ago(x.p.seen) : ''));
    let show = []; try { show = JSON.parse(x.p.show) || []; } catch (e) {}
    for (const i of [0, 1]) { const s = show[i] && window.lobbyKit.spec(show[i]), o = el('i'); if (s) o.style.backgroundImage = `url(${window.lobbyKit.art(s.h, s.c)})`; two.append(o); }
    for (const a of actions(x)) {
      const b = el('button', a.gold ? 'gold' : ''); b.innerHTML = svg(ICON[a.icon]); b.setAttribute('aria-label', a.label);
      b.onclick = () => { if (a.sure && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; } else a.fn(); };
      btns.append(b);
    }
    side.append(two, btns); const st = has('list', x.uid) ? Online.state(x.uid) : '';
    if (st) btns.prepend(Online.button(x.uid, 'finv', FRNet.watchAsk, 'watch'));
    if (st && st !== 'full') btns.prepend(...(st === 'roam' ? [Online.button(x.uid, 'finv', FRNet.ask, 'ask')] : []), Online.button(x.uid, 'finv', FRNet.inviteFrom));
    c.append(im, txt, side);
    return c;
  }

  function paint() {
    const o = document.getElementById('friendOv');
    if (!o || !o.classList.contains('on')) return;
    const back = el('button', 'pfback', '‹'), head = el('div', 'fhead'), h2 = el('h2'), count = el('span'), nav = el('nav'), main = el('div', 'flist');
    const title = TABS.find(t => t[0] === tab)[1];
    back.onclick = () => shut(o); back.setAttribute('aria-label', 'Back');
    h2.innerHTML = svg(ICON.pair); h2.append(title);
    count.textContent = tab === 'list' ? `My Friend | ${data.list.length}/${MAXF}` : tab === 'received' ? `Received Friend Request | ${data.received.length}/${MAXR}` : tab === 'sent' ? `Sent Friend Request | ${data.sent.length}/${MAXR} · a request lasts 7 days` : 'Your ID | ' + profileId();
    head.append(h2, count);
    for (const [k, name] of TABS) { const b = el('button', tab === k ? 'on' : '', name); if (k === 'received' && data.received.length) b.append(el('u')); b.onclick = () => { tab = k; note = ''; SFX('click_001'); paint(); }; nav.append(b); }
    if (!Account.user) main.append(el('p', '', 'Sign in first: ETC, Account.'));
    else if (claimed !== me()) main.append(el('p', '', note || 'Loading…'), button('Try again', open));
    else {
      if (tab === 'find') {
        const row = el('div', 'ffind'), inp = el('input', 'cin');
        inp.placeholder = 'Search by ID'; inp.maxLength = 12; inp.value = typed; inp.autocomplete = 'off';
        inp.oninput = () => { typed = inp.value; }; inp.onkeydown = e => { if (e.key === 'Enter') search(); };
        row.append(inp, button('Search', search, 'green')); main.append(row);
      }
      const rows = tab === 'find' ? (found ? [found] : []) : tab === 'list' ? [...data.list].sort((a, b) => Online.is(b.uid) - Online.is(a.uid)) : data[tab];
      main.append(...rows.map(card));
      if (!rows.length && tab !== 'find') main.append(el('p', 'fempty', 'The list is empty'));
      if (note) main.append(el('p', '', note));
    }
    const at = o.querySelector('.flist'), top = at ? at.scrollTop : 0;
    o.replaceChildren(back, head, nav, main);
    main.scrollTop = top;
  }
  async function open() {
    const mine = ++seq;
    win('friendOv', 'frs'); found = null; note = ''; paint();
    if (!Account.configured()) return;
    try {
      await Account.load();
      if (Account.user) { await Account.sync(); if (!Account.ready) throw new Error('Choose which save to keep first: ETC, Account.'); await claim(); await load(); }
    } catch (e) { note = why(e); }
    if (mine === seq) paint();
  }

  // repaint the list only when somebody came, went or started playing, so a half-done tap is not undone
  let online = '';
  Online.on(() => { const s = data.list.map(x => Online.state(x.uid)).join(); if (s !== online) { online = s; if (tab === 'list') paint(); } });

  // a red dot on the main menu button while requests wait
  function dot(n) { const b = document.querySelector('#hRound [data-go="friends"]'); if (b) b.classList.toggle('new', n > 0); }
  let watched = null;
  Account.on(u => {
    if (watched) watched.off(); watched = null; data = { list: [], received: [], sent: [] }; claimed = ''; dot(0);
    if (u) { watched = ref('requests/' + u.uid); watched.on('value', s => dot(Object.values(s.val() || {}).filter(v => Date.now() - v.at <= LIFE).length), () => {}); }
    paint();
  });

  const st = document.createElement('style');
  st.textContent = `
    .ov.frs.on { display:grid; grid-template-columns:11em minmax(0,1fr); grid-template-rows:auto minmax(0,1fr); align-items:stretch; justify-content:stretch; gap:.5em 2em; padding:.6em var(--sg,7%) .4em; background:#171a22; color:var(--text); text-align:left; }
    .fhead { grid-column:1 / -1; display:grid; grid-template-columns:11em 1fr; gap:2em; align-items:center; min-height:2.6em; } .fhead h2 { display:flex; align-items:center; gap:.4em; margin:0; font-size:1.35em; white-space:nowrap; } .fhead span { font-size:.9em; opacity:.85; }
    .frs svg { width:1.3em; height:1.3em; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
    .frs nav { display:flex; flex-direction:column; padding-top:.3em; } .frs nav button { position:relative; padding:.9em .8em; border:0; border-bottom:.1em solid #fff1; background:none; color:var(--text); font:inherit; font-weight:700; text-align:left; opacity:.4; }
    .frs nav button.on { opacity:1; border-bottom-color:#fff8; text-shadow:0 0 .6em #fff; background:radial-gradient(ellipse at 30% 55%, #fff2, transparent 60%); }
    .frs u, #hRound button.new::after { content:''; position:absolute; top:.3em; right:.3em; width:.6em; height:.6em; border-radius:50%; background:#d4483c; }
    #hRound button { position:relative; }
    .flist { min-height:0; overflow-y:auto; display:flex; flex-direction:column; justify-content:flex-start; gap:.6em; } .flist p { margin:.4em 0; } .fempty { text-align:center; opacity:.6; margin-top:4em !important; }
    .flist > .cbtn { align-self:flex-start; }
    .fcard { flex:none; display:flex; align-items:stretch; gap:.9em; height:7.6em; background:#ffffff0d; border-radius:.5em; overflow:hidden; }
    .fpic { flex:none; width:8em; border:0; padding:0; background:#0004 top center / 165% no-repeat; cursor:pointer; -webkit-mask-image:linear-gradient(90deg, #000 75%, transparent); mask-image:linear-gradient(90deg, #000 75%, transparent); }
    .ftxt { flex:1; min-width:0; display:flex; flex-direction:column; justify-content:center; gap:.2em; } .fname { display:flex; align-items:center; gap:.4em; font-size:1.15em; }
    .fplus { width:1.3em; height:1.3em; padding:0; border:0; border-radius:50%; background:var(--paper); color:#23252c; font:700 .9em/1 inherit; cursor:pointer; }
    .ftxt em { align-self:flex-start; min-width:11em; padding:.1em 1em; border-radius:2em; text-align:center; font-style:normal; font-size:.8em; font-weight:700; background:linear-gradient(#e0483c, #8f1f1c); box-shadow:inset 0 0 0 .1em #ffd7a066; }
    .ftxt > span { font-size:.9em; min-height:1.2em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .ftxt small { color:var(--gold); min-height:1.2em; }
    .fside { display:flex; flex-direction:column; align-items:flex-end; justify-content:space-between; padding:.5em .8em; } .ftwo, .fbtns { display:flex; gap:.5em; }
    .ftwo i { width:3.2em; height:3.2em; border-radius:50%; border:.12em solid #fff3; background:#0006 top center / 230% no-repeat; }
    .fbtns button { display:grid; place-items:center; min-width:2.7em; height:2.7em; padding:0 .2em; border:0; border-radius:2em; background:var(--paper); color:#23252c; font:700 .9em inherit; cursor:pointer; } .fbtns button.finv { padding:0 .9em; background:var(--gold); white-space:nowrap; } .fbtns button.finv:disabled { opacity:.55; }
    .fbtns button.gold { background:var(--gold); } .fbtns button[data-sure] { background:#d4483c; color:#fff; }
    .ffind { display:flex; gap:.5em; } .ffind .cbtn, .frd .cbtn, .flist > .cbtn { padding:.4em 1em; }
    .ffind .cin { flex:1; min-width:0; text-transform:uppercase; } .frd .cin { width:100%; box-sizing:border-box; text-transform:uppercase; } .frd .err { color:#ff9a84; min-height:1.2em; }
  `;
  document.head.appendChild(st);

  window.Friends = { claim, editId, open };
})();
