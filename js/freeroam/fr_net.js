// Free Roam co-op (signed in through js/core/account.js): a two-player room, the ping, and the host's state on its way to the friend (packed by fr_sync.js).
// Database: rooms/CODE = { host, ver, guest, ping: { q, a, ms }, s, pad: { me, in } }. The guest writes q, the host copies it to a; s = the state;
// me = the friend's hero and build, in = his stick and presses, ack = the number of the last state he got (all written by the guest only).
// s is compressed. The host stops sending while the friend is behind, so a weak line drops states instead of piling them up.
// A lost connection does not end the room: the database sets away (host) or pad/away (guest), and coming back clears it.
// Only Leave room / Exit removes things. The room is also remembered on the device, so a reloaded page can rejoin for GRACE.
(function () {
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // no O/0, I/1
  const LEN = 6, EVERY = 1000, LOST = 3500;
  const GRACE = 60000, SAVE = 'wb_coop';      // [DRAFT] how long a lost host is waited for
  const WAIT = 300, GIVEUP = 5000;      // host: how far behind its usual answer time the friend may fall; when an unanswered state is forgotten
  // a state travels as "number:packed text"
  const through = (data, T) => new Response(new Blob([data]).stream().pipeThrough(new T('deflate-raw')));
  const squeeze = async text => btoa(String.fromCharCode(...new Uint8Array(await through(text, CompressionStream).arrayBuffer())));
  const unsqueeze = b64 => through(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), DecompressionStream).text();
  const remember = v => { try { v ? localStorage.setItem(SAVE, JSON.stringify(v)) : localStorage.removeItem(SAVE); } catch (e) {} };
  const recall = () => { try { const v = JSON.parse(localStorage.getItem(SAVE)); return v && Date.now() - v.at < GRACE ? v : null; } catch (e) { return null; } };

  const st = document.createElement('style');
  st.textContent = `
    #frNet { position: absolute; inset: 0; z-index: 30; display: none; justify-content: center; align-items: flex-start; padding-top: 12px; background: rgba(8,6,4,.6); }
    #frNet.on { display: flex; }
    #frNetBox { width: min(380px, 86%); max-height: calc(100% - 24px); overflow: auto; padding: 14px 16px; border-radius: 14px; background: #1b140d; border: 1px solid #d4a84f; color: #f6e7c1; font-size: 13px; display: flex; flex-direction: column; gap: 10px; text-align: center; }
    #frNetBox b.code { font-size: 26px; letter-spacing: .2em; user-select: text; -webkit-user-select: text; }
    #frNetBox input { width: 9em; font: 700 18px system-ui; letter-spacing: .15em; text-transform: uppercase; text-align: center; padding: 6px; border-radius: 8px; border: 1px solid #d4a84f; background: #120d09; color: #fff6de; user-select: text; -webkit-user-select: text; touch-action: auto; }
    #frNetBox .row { display: flex; gap: 8px; justify-content: center; align-items: center; flex-wrap: wrap; }
    #frNetBox .frTog:disabled { opacity: .45; }
    #frNetBtn { white-space: nowrap; }
    #frNetErr { color: #ff9a84; }
    #frNetBox .friend { justify-content: space-between; flex-wrap: nowrap; }
    #frNetBox .friend .row { flex: none; flex-wrap: nowrap; }
    #frNetBox .friend span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `;
  document.head.appendChild(st);

  let root = null, btn = null, box = null;
  let db = null, user = null;
  let room = null;          // { code, host, ref, offs: [], timer, peer, ms, heard, sent: Map, n }
  let msg = '', err = '', busy = false, typed = '', hooks = null, pending = 0;

  const load = () => Account.load().then(() => { db = Account.db; user = Account.user; });
  Account.on(u => { user = u; db = Account.db; paint(); });

  const why = e => /permission.denied/i.test(e.code || e.message) ? 'Refused by the database rules.'
    : e.message || String(e);

  // one action at a time, with its error shown in the panel
  async function run(fn) {
    if (busy) return;
    busy = true; err = ''; paint();
    try { await fn(); } catch (e) { err = why(e); }
    busy = false; paint();
  }

  function enter(code, host) {
    const ref = db.ref('rooms/' + code);
    const r = room = { code, host, me: host ? '' : hooks.hello(), ref, offs: [], timer: 0, beat: 0, offline: false, peerAway: false, awayAt: 0, peer: false, ms: null, heard: 0, sent: new Map(), n: 0, seq: 0, flying: new Map(), base: Infinity, sentLast: 0, out: Promise.resolve(), in: Promise.resolve() };
    if (!host) Online.cancel();
    const on = (path, fn) => { const at = path.startsWith('.') ? db.ref(path) : ref.child(path), cb = at.on('value', s => { if (room === r) fn(s.val()); }, e => { err = why(e); paint(); }); r.offs.push(() => at.off('value', cb)); };
    // Firebase drops our entry when the connection is lost (the app was in the background): write it again on every connect
    on('.info/connected', async up => {
      r.offline = !up;
      if (!up) { msg = 'Connection lost, reconnecting…'; paint(); return; }
      msg = '';
      try {
        // the rules want the room to exist before anything is set to happen on disconnect
        if (host) {
          await ref.update({ host: user.uid, ver: VER });
          if (room !== r) return;
          await ref.child('away').remove(); await ref.child('away').onDisconnect().set(true);
        } else {
          if ((await ref.child('host').get()).val() === null) throw new Error('The host left the room.');
          await claim(ref);
          if (room !== r) return;
          await ref.child('pad/away').onDisconnect().set(true);
          await ref.child('pad/away').remove(); await ref.child('pad/me').set(r.me);
        }
      } catch (e) { if (room === r) { leave(); err = why(e); } }
      paint();
    });
    // emoji: each side writes its own path; what was there before we listened is not replayed
    let old = true;
    on(host ? 'pad/emo' : 'emo', v => { if (!old && v != null) hooks.onEmote(host ? 'friend' : 'host', v % 10); old = false; });
    let oldChat = true;
    on(host ? 'pad/chat' : 'chat', v => { if (!oldChat && v) { const [, name, ...text] = String(v).split('\n'); FRChat.add(name, text.join('\n')); } oldChat = false; });
    crowd(r, on);
    if (host) {
      on('guest', g => { r.peer = !!g; if (g) Online.cancel(); if (!g) { r.ms = null; hooks.onGone(); } paint(); });
      on('pad/me', s => { if (s) hooks.onFriend(s); });
      on('pad/in', s => { if (s) hooks.onPad(s); });
      on('pad/away', a => { r.peerAway = !!a; hooks.onAway(!!a); paint(); });
      on('ping/q', n => { if (n != null && r.peer) ref.child('ping/a').set(n).catch(() => {}); });
      on('ping/ms', ms => { r.ms = ms; paint(); });
      on('pad/ack', n => {
        const t = r.flying.get(n);
        if (t === undefined) return;
        r.base = Math.min(performance.now() - t, r.base + .5);      // the usual answer time; rises slowly if the line changes
        for (const k of r.flying.keys()) if (k <= n) r.flying.delete(k);
      });
    } else {
      on('away', a => {
        r.peerAway = !!a; r.awayAt = a ? performance.now() : 0;
        msg = a ? 'The host lost connection, waiting…' : ''; paint();
      });
      on('host', h => { if (h) { r.peer = true; paint(); } else if (r.peer) ended('The host left the room.'); });
      on('ping/a', n => {
        const t = r.sent.get(n);
        if (t === undefined) return;
        r.sent.delete(n); r.heard = performance.now(); r.ms = Math.round(r.heard - t);
        ref.child('ping/ms').set(r.ms).catch(() => {});
        paint();
      });
      on('s', s => {
        if (!s) return;
        const cut = s.indexOf(':');
        ref.child('pad/ack').set(+s.slice(0, cut)).catch(() => {});
        r.in = r.in.then(async () => { const text = await unsqueeze(s.slice(cut + 1)); if (room === r) hooks.onState(text); }).catch(e => { err = why(e); paint(); });
      });
      r.heard = performance.now();
      r.timer = setInterval(() => {
        const now = performance.now(), n = Date.now();      // a new number even after rejoining
        if (r.awayAt && !r.offline && now - r.awayAt > GRACE) { ended('The host did not come back.'); return; }
        r.sent.set(n, now);
        for (const [k, t] of r.sent) if (now - t > 10000) r.sent.delete(k);
        ref.child('ping/q').set(n).catch(() => {});
        if (now - r.heard > LOST && r.ms !== null) { r.ms = null; paint(); }
      }, EVERY);
    }
    const beat = () => remember({ code, host, at: Date.now() });
    beat(); r.beat = setInterval(beat, EVERY);
    paint();
  }

  // a page that was reloaded or closed a moment ago goes back into its room
  async function resume() {
    const v = recall();
    if (!v || room || typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG) return;
    try {
      await load();
      if (!user || room) return;
      const d = (await db.ref('rooms/' + v.code).get()).val();
      if (room) return;
      if (!d || d.ver !== VER || (v.host ? d.host !== user.uid : !d.host || (d.guest && d.guest !== user.uid))) { remember(null); return; }
      enter(v.code, v.host);
    } catch (e) { err = why(e); paint(); }
  }

  // take the one guest place, or keep it if it is already ours
  async function claim(ref) {
    const res = await ref.child('guest').transaction(g => (g === null || g === user.uid ? user.uid : undefined), undefined, false);
    if (!res.committed) throw new Error('This room already has two players.');
  }

  const create = () => run(async () => {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(LEN)), b => CHARS[b % CHARS.length]).join('');
    await db.ref('rooms/' + code).set({ host: user.uid, ver: VER });
    enter(code, true);
  });

  const join = () => run(() => joinRoom(typed.trim().toUpperCase()));
  async function joinRoom(code) {
    if (code.length !== LEN || [...code].some(c => !CHARS.includes(c))) throw new Error(`A room code is ${LEN} letters and numbers.`);
    const ref = db.ref('rooms/' + code), d = (await ref.get()).val();
    if (!d || !d.host) throw new Error('No room with that code.');
    if (d.ver !== VER) throw new Error(`Different builds: host ${d.ver}, you ${VER}. Reload both.`);
    if (Object.keys(d.watch || {}).filter(id => id !== user.uid).length >= 2) throw new Error('This room is full.');
    await claim(ref);
    enter(code, false);
  }

  // host: invite a friend who is online, making the room first if there is none
  async function invite(to) {
    if (room && (!room.host || room.peer || room.eyes >= 2)) return;
    if (!room) await create();
    const r = room;
    if (!r) return;
    try { err = ''; await Online.send(to, r.code); } catch (e) { err = why(e); }
    paint();
  }
  // ask a friend who is playing to let us into their fight; Online calls accept() when they do
  async function ask(to) {
    try { err = ''; await Online.send(to, '', 'ask'); } catch (e) { err = why(e); paint(); }
  }
  // host: a friend's request was accepted. No panel, so the fight goes on
  async function host(to) {
    try {
      await load();
      if (room && (!room.host || room.peer)) return;
      if (!room) await create();
      if (room) await Online.grant(to, room.code);
    } catch (e) { err = why(e); }
    if (err) { open(); err = err || 'Could not let your friend in.'; paint(); }
  }
  // from a friend's card: go to Free Roam, open this panel and invite
  async function inviteFrom(to) {
    show();
    try { await load(); } catch (e) { err = why(e); paint(); return; }
    await invite(to);
  }
  // an accepted invite: leave any room of our own and go straight into theirs
  async function accept(code) {
    leave(); remember(null);      // before Free Roam opens, so it does not rejoin an old room
    show();
    try { await load(); } catch (e) { err = why(e); paint(); return; }
    await run(() => joinRoom(code));
    if (room && room.code === code) close();
  }
  function show() {
    if (!FreeRoam.isOpen()) FreeRoam.open();
    open();
  }

  // the room ended on the other side: say why, even with the panel closed
  function ended(text) { leave(); err = text; root.classList.add('on'); paint(); }

  function leave() {
    const r = room;
    if (!r) return;
    room = null; msg = ''; pending = 0;
    remember(null); clearInterval(r.beat);
    if (bar) bar.remove(); bar = null;
    FRChat.clear();
    Online.cancel();
    hooks.onEnd();
    clearInterval(r.timer); r.offs.forEach(f => f());
    if (r.watch) { const w = r.ref.child('watch/' + user.uid); w.onDisconnect().cancel().catch(() => {}); w.remove().catch(() => {}); paint(); return; }
    const mine = r.host ? r.ref : r.ref.child('guest');
    if (!r.host) r.ref.child('pad').remove().catch(() => {});      // while we are still the guest
    mine.onDisconnect().cancel().catch(() => {});
    r.ref.child(r.host ? 'away' : 'pad/away').onDisconnect().cancel().catch(() => {});
    mine.remove().catch(() => {});
    paint();
  }

  // ---- watching: a watcher only reads the state. rooms/CODE/ok/UID (host) lets him write rooms/CODE/watch/UID, which holds his place ----
  const places = r => (r.peer ? 1 : 0) + (r.eyes || 0);
  const canWatch = () => !room || (room.host && places(room) < 2);
  async function watchAsk(to) {
    try { err = ''; await Online.send(to, '', 'watch'); } catch (e) { err = why(e); paint(); }
  }
  async function letWatch(to) {
    try {
      await load();
      if (!canWatch()) return;
      if (!room) await create();
      if (!room) return;
      await room.ref.child('ok/' + to).set(true);
      await Online.grant(to, room.code);
    } catch (e) { err = why(e); open(); paint(); }
  }
  const nameNow = () => typeof profileName === 'function' ? profileName() : 'Wanderer';
  // every player and watcher hears the watchers: watch/UID = { name, emo, chat, join, yes }. What was there before is not replayed
  function crowd(r, on) {
    const seen = {};
    let first = true;
    on('watch', w => {
      w = w || {};
      r.eyes = Object.keys(w).length;
      for (const [id, v] of Object.entries(w)) {
        const old = seen[id] || {};
        seen[id] = v;
        if (first || id === user.uid || (r.host && r.hide)) continue;
        if (v.emo && v.emo !== old.emo) FREmote.feed(v.name, v.emo % 10);
        if (v.chat && v.chat !== old.chat) { const [, name, ...text] = String(v.chat).split('\n'); FRChat.add(name, text.join('\n')); }
      }
      first = false;
      if (r.host) asked(r, Object.entries(w).find(([, v]) => v.join && !v.yes));
      paint();
    });
  }
  // host: a watcher wants to play
  let bar = null;
  function asked(r, who) {
    if (bar) bar.remove(); bar = null;
    if (!who || r.peer) return;
    const [id, v] = who;
    bar = el('div'); bar.id = 'frAsk';
    bar.style.cssText = 'position:absolute;z-index:8;left:50%;top:60px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;padding:7px 10px;border-radius:30px;background:#1b140d;border:1px solid #d4a84f;color:#f6e7c1;font:600 13px system-ui;white-space:nowrap';
    bar.append(el('span', String(v.name).slice(0, 14) + ' wants to join'),
      button('Accept', () => { r.ref.child('watch/' + id + '/yes').set(true).catch(() => {}); }),
      button('Decline', () => { r.ref.child('watch/' + id + '/join').remove().catch(() => {}); }));
    root.parentNode.appendChild(bar);
  }
  // watcher: the Join button, bottom left
  function joinButton(r, on) {
    const b = button('Join', () => { r.ref.child('watch/' + user.uid + '/join').set(Date.now()).catch(e => { err = why(e); }); });
    b.style.cssText = 'position:absolute;z-index:8;left:12px;bottom:12px';
    root.parentNode.appendChild(b);
    r.offs.push(() => b.remove());
    let taken = false, waiting = false;
    const show = () => { b.hidden = taken; b.disabled = waiting; b.textContent = waiting ? 'Asked…' : 'Join'; };
    on('guest', g => { taken = !!g; show(); });
    on('watch/' + user.uid, v => {
      if (v && v.yes) { const code = r.code; leave(); run(() => joinRoom(code)); return; }
      waiting = !!(v && v.join); show();
    });
  }
  async function spectate(code) {
    leave(); remember(null); show();
    try {
      await load();
      const ref = db.ref('rooms/' + code), d = (await ref.get()).val();
      if (!d || !d.host) throw new Error('The room is gone.');
      if (d.ver !== VER) throw new Error(`Different builds: host ${d.ver}, you ${VER}. Reload both.`);
      const mine = ref.child('watch/' + user.uid);
      await mine.onDisconnect().remove(); await mine.set({ name: nameNow() });
      const r = room = { code, host: false, watch: true, ref, offs: [], peer: false, ms: null, flying: new Map(), in: Promise.resolve() };
      const on = (path, fn) => { const at = ref.child(path), cb = at.on('value', s => { if (room === r) fn(s.val()); }, e => { err = why(e); paint(); }); r.offs.push(() => at.off('value', cb)); };
      on('host', h => { if (!h) ended('The host left the room.'); });
      on('s', s => {
        if (!s) return;
        r.in = r.in.then(async () => { const text = await unsqueeze(s.slice(s.indexOf(':') + 1)); if (room === r) hooks.onState(text); }).catch(e => { err = why(e); paint(); });
      });
      for (const [path, side] of [['emo', 'host'], ['pad/emo', 'friend']]) { let old = true; on(path, v => { if (!old && v != null) hooks.onEmote(side, v % 10); old = false; }); }
      for (const path of ['chat', 'pad/chat']) { let old = true; on(path, v => { if (!old && v) { const [, name, ...text] = String(v).split('\n'); FRChat.add(name, text.join('\n')); } old = false; }); }
      crowd(r, on);
      joinButton(r, on);
      close();
    } catch (e) { err = why(e); }
    paint();
  }

  // host: is there a friend to send to, is our own line free (3 on their way at most), and is he keeping up
  function wantsState() {
    const r = room;
    if (!r || !r.host || !(r.peer || r.eyes) || pending >= 3) return false;
    if (!r.peer) return true;      // watchers do not answer
    const now = performance.now();
    for (const [n, t] of r.flying) if (now - t > GIVEUP) r.flying.delete(n);
    const oldest = r.flying.values().next().value;
    return oldest === undefined || now - oldest < Math.min(r.base, 1500) + WAIT || now - r.sentLast > 2000;
  }
  function send(text) {
    const r = room, n = ++r.seq;
    pending++;
    r.sentLast = performance.now();
    if (r.peer) r.flying.set(n, r.sentLast);
    const done = () => { if (room === r) pending--; }, fail = e => { err = why(e); };
    // packed one after another, so they leave in order
    r.out = r.out.then(async () => {
      const packed = await squeeze(text);
      if (room === r) r.ref.child('s').set(n + ':' + packed).catch(fail).finally(done);
    }).catch(e => { fail(e); done(); });
  }

  const sendPad = text => { if (room && !room.host && !room.watch) room.ref.child('pad/in').set(text).catch(e => { err = why(e); }); };

  // returns whose hero it belongs to, or '' when there is nobody to send to
  function emote(i) {
    if (!talk()) return '';
    room.ref.child(room.watch ? 'watch/' + user.uid + '/emo' : room.host ? 'emo' : 'pad/emo').set(Date.now() * 10 + i).catch(e => { err = why(e); });      // a new value each time
    return room.watch ? 'watch' : room.host ? 'host' : 'friend';
  }

  function chat(name, text) {
    if (!talk()) return false;
    room.ref.child(room.watch ? 'watch/' + user.uid + '/chat' : room.host ? 'chat' : 'pad/chat').set([Date.now(), name, text].join('\n')).catch(e => { err = why(e); });
    return true;
  }
  const talk = () => !!room && !!(room.peer || room.eyes || room.watch);

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const button = (text, fn, off) => { const b = el('button', text, 'frTog'); b.type = 'button'; b.disabled = !!off; b.onclick = fn; return b; };
  const line = (...kids) => { const d = el('div', '', 'row'); d.append(...kids); return d; };

  function paint() {
    if (!root) return;
    const ping = room && room.peer && room.ms !== null ? room.ms + ' ms' : '';
    btn.textContent = (ping || (room ? '2P …' : '2P')) + (room && room.eyes ? ' 👁' + room.eyes : '');
    btn.classList.toggle('on', !!room);
    if (!isOpen()) return;
    const kids = [el('b', 'Two players')];
    if (typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG) kids.push(el('div', 'Firebase is not set up yet (js/data/firebase_config.js).'));
    else if (!db) kids.push(el('div', err ? '' : 'Loading…'), line(button('Try again', open)));
    else if (!user) kids.push(el('div', 'Sign in first: main menu, ETC, Account. Both players need to.'));
    else if (!room) {
      const input = el('input'); input.maxLength = LEN; input.placeholder = 'CODE'; input.value = typed; input.autocomplete = 'off';
      input.oninput = () => { typed = input.value; };
      kids.push(el('div', 'Signed in as ' + (user.displayName || user.email)), line(button('Create room', create, busy)), line(input, button('Join', join, busy)), ...inviteList());
    } else {
      if (room.host) kids.push(el('div', 'Send this code to your friend'), el('b', room.code, 'code'), el('div', !room.peer ? 'Waiting for your friend…' : room.peerAway ? 'Friend lost connection. The AI plays their hero.' : 'Friend joined.'));
      else kids.push(el('div', (room.watch ? 'Watching room ' : 'Joined room ') + room.code));
      if (room.host && !room.peer) kids.push(...inviteList());
      if (room.peer) kids.push(el('div', ping ? 'Ping ' + ping : 'No answer yet (is the other game on screen?)'));
      if (room.host && room.eyes) kids.push(line(button(room.hide ? 'Show watchers' : 'Hide watchers', () => { room.hide = !room.hide; paint(); })));
      kids.push(line(button('Leave room', leave)));
    }
    if (msg) kids.push(el('div', msg));
    if (err) { const e = el('div', err); e.id = 'frNetErr'; kids.push(e); }
    kids.push(line(button('Close', close)));
    // keep the code field's focus when only the text around it changes
    const had = box.querySelector('input'), focus = had && document.activeElement === had;
    box.replaceChildren(...kids);
    if (focus) box.querySelector('input')?.focus();
  }

  function inviteList() {
    const rows = Online.list().map(f => {
      const eye = f.state ? [Online.button(f.uid, 'frTog', watchAsk, 'watch')] : [];
      const acts = f.state === 'full' ? [el('small', 'In a room'), ...eye] : [...(f.state === 'roam' ? [Online.button(f.uid, 'frTog', ask, 'ask')] : []), ...eye, Online.button(f.uid, 'frTog', invite)];
      const d = line(el('span', f.name + (f.state === 'roam' ? ' · In Free Roam' : '')), line(...acts)); d.classList.add('friend'); return d;
    });
    return [el('b', 'Friends online'), ...(rows.length ? rows : [el('div', 'None right now.')])];
  }
  Online.on(() => paint());

  const isOpen = () => !!root && root.classList.contains('on');
  function open() {
    root.classList.add('on'); err = ''; paint();
    if (typeof FIREBASE_CONFIG !== 'undefined' && FIREBASE_CONFIG) load().then(paint, e => { err = why(e); paint(); });
  }
  function close() { if (root) root.classList.remove('on'); }

  // o = { root: the Free Roam screen, bar: its top-right HUD, before: the button it goes before, onState(text), onEnd(),
  //       hello() -> text (the friend's hero), onFriend(text), onPad(text), onGone() (host: the friend left), onAway(lost) (host) }
  function mount(o) {
    hooks = o;
    btn = el('button', '2P', 'frTog'); btn.type = 'button'; btn.id = 'frNetBtn'; btn.onclick = open;
    o.bar.insertBefore(btn, o.before);
    root = el('div'); root.id = 'frNet';
    box = el('div'); box.id = 'frNetBox';
    root.appendChild(box); o.root.appendChild(root);
  }

  const status = () => msg;

  const sendHello = text => { if (room && !room.host && !room.watch) { room.me = text; room.ref.child('pad/me').set(text).catch(e => { err = why(e); }); } };
  window.FRNet = { sendHello, ping: () => room && room.ms, mount, open, close, isOpen, leave, accept, inviteFrom, ask, host, emote, chat, watchAsk, letWatch, canWatch, spectate, talk, watcherName: nameNow, watching: () => !!room && !!room.watch, full: () => !!room && room.peer, wantsState, send, sendPad, resume, status };
})();
