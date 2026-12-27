// Who of your friends is online, and invites or join requests for a Free Roam room (UI: Friends cards, the 2P panel, a banner). Needs Account and firebase.rules.json.
// Database: users/UID/online/CONN = true | 'roam' (in Free Roam alone) | 'full' (two in a room), only while the game is on screen (yourself and friends may read);
//           invites/TO/FROM = { code, at (server time), kind: 'ask' (a request to join TO; code '' until TO accepts), no: 'no' | 'busy' | 'gone' }.
//           FROM writes and removes it; TO answers it (no, or code) or removes it.
(function () {
  const LIFE = 60000, COOL = 10000;      // [DRAFT] how long an invite lasts; the wait after a no
  const subs = [], friends = new Map(), out = new Map(), cool = new Map();      // friends: uid -> { name, on, off }
  let db = null, uid = null, conn = '', offs = [], skew = 0, incoming = {}, shown = '', told = true;      // told = the status last written
  const answered = new Set();      // requests accepted here, so their banner does not come back
  const ref = p => db.ref(p), now = () => Date.now() + skew;
  const changed = () => subs.forEach(f => f());
  const listen = (path, fn, fail) => { const at = ref(path), cb = at.on('value', s => fn(s.val()), fail || (() => {})); return () => at.off('value', cb); };

  // ---------- your own status ----------
  const mine = () => ref('users/' + uid + '/online/' + conn);
  const full = () => !!(window.FRNet && FRNet.full()), roaming = () => !!(window.FreeRoam && FreeRoam.isOpen());
  const status = () => full() ? 'full' : roaming() ? 'roam' : true;
  function show() { if (uid && conn) { told = status(); (document.hidden ? mine().remove() : mine().set(told)).catch(() => {}); } }
  document.addEventListener('visibilitychange', show);

  // ---------- friends ----------
  function follow(ids) {
    for (const [id, f] of friends) if (!ids.includes(id)) { f.off(); friends.delete(id); drop(id); }
    for (const id of ids) {
      if (friends.has(id)) continue;
      const f = { name: 'Friend', on: false };
      friends.set(id, f);
      f.off = listen('users/' + id + '/online', v => { const all = Object.values(v || {}); f.on = !!v; f.state = !v ? '' : all.includes('full') ? 'full' : all.includes('roam') ? 'roam' : 'on'; changed(); });
      ref('users/' + id + '/profile/name').get().then(s => { if (s.val()) { f.name = String(s.val()); changed(); banner(); } }, () => {});
    }
    changed(); banner();
  }

  // ---------- invites you send ----------
  function drop(to) {
    const o = out.get(to);
    if (!o) return;
    out.delete(to); o.off(); clearTimeout(o.timer);
    o.ref.onDisconnect().cancel().catch(() => {});
    o.ref.remove().catch(() => {});
  }
  const cancel = () => { for (const to of [...out.keys()]) drop(to); changed(); };
  async function send(to, code, kind = 'invite') {
    if (!uid || out.has(to) || wait(to)) return;
    const at = ref('invites/' + to + '/' + uid), o = { ref: at, kind, off: () => {}, timer: 0, until: Date.now() + LIFE };
    out.set(to, o); changed();
    try {
      await at.onDisconnect().remove();
      await at.set({ code, kind, at: firebase.database.ServerValue.TIMESTAMP });
    } catch (e) { drop(to); changed(); throw e; }
    if (out.get(to) !== o) { at.remove().catch(() => {}); return; }      // cancelled while it was on its way
    o.timer = setTimeout(() => { drop(to); changed(); }, LIFE);
    o.off = listen('invites/' + to + '/' + uid, v => {
      const yes = !!v && !v.no && kind !== 'invite' && !!v.code;      // they let us in
      if (out.get(to) !== o || (v && !v.no && !yes)) return;
      if (v && v.no) cool.set(to, { until: Date.now() + COOL, kind, label: v.no === 'busy' ? 'Busy' : v.no === 'gone' ? 'Not playing' : 'Declined' });
      drop(to); changed();
      if (yes) FRNet[kind === 'watch' ? 'spectate' : 'accept'](String(v.code));
    });
  }
  function wait(to) { const c = cool.get(to); return c && c.until > Date.now() ? c : null; }

  // the Invite and Join buttons: they keep their own label up to date
  function label(b) {
    const id = b.dataset.invite, kind = b.dataset.kind, o = out.get(id), c = wait(id), left = t => Math.max(1, Math.ceil((t - Date.now()) / 1000)) + 's';
    const text = o && o.kind === kind ? (kind === 'invite' ? 'Invited ' : 'Asked ') + left(o.until) : c && c.kind === kind ? c.label + ' ' + left(c.until) : kind === 'ask' ? 'Join' : kind === 'watch' ? 'Watch' : 'Invite';
    if (b.textContent !== text) b.textContent = text;
    b.disabled = !!(o || c);
  }
  function button(id, cls, fn, kind = 'invite') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.dataset.invite = id; b.dataset.kind = kind; label(b);
    b.onclick = e => { e.stopPropagation(); fn(id); };
    return b;
  }

  // ---------- invites you get ----------
  const st = document.createElement('style');
  st.textContent = `
    #invite { position: fixed; z-index: 9500; left: 50%; top: calc(env(safe-area-inset-top, 0px) + 74px); transform: translateX(-50%); display: none; align-items: center; gap: 10px; max-width: 90%; padding: 7px 8px 7px 14px; border-radius: 30px; background: #1b140d; border: 1px solid #d4a84f; color: #f6e7c1; font: 600 13px system-ui, sans-serif; white-space: nowrap; box-shadow: 0 4px 14px #000a; }
    #invite.on { display: flex; }
    #invite span { overflow: hidden; text-overflow: ellipsis; }
    #invite button { flex: none; padding: 6px 14px; border: 0; border-radius: 20px; font: 700 13px system-ui, sans-serif; background: #e8e2d4; color: #23252c; }
    #invite button.join { background: #d4a84f; }
  `;
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'invite';
  const text = document.createElement('span'), yes = document.createElement('button'), no = document.createElement('button');
  yes.type = no.type = 'button'; yes.className = 'join'; yes.textContent = 'Join'; no.textContent = 'Decline';
  box.append(text, yes, no); document.body.appendChild(box);
  const fresh = () => Object.entries(incoming).filter(([k, v]) => v && (v.kind !== 'invite' ? !v.code && !answered.has(k + v.at) : v.code) && !v.no && now() - v.at < LIFE).sort((a, b) => b[1].at - a[1].at);
  const answer = (from, why) => ref('invites/' + uid + '/' + from + '/no').set(why).catch(() => {});
  function banner() {
    let top = uid ? fresh()[0] : null;
    const eye = !!top && top[1].kind === 'watch', ask = eye || (!!top && top[1].kind === 'ask');
    if (top && (eye ? !FRNet.canWatch() : full())) { answer(top[0], 'busy'); top = null; }      // already playing with someone
    else if (ask && !roaming()) { answer(top[0], 'gone'); top = null; }      // a request to join, but we left Free Roam
    shown = top ? top[0] : '';
    box.classList.toggle('on', !!top);
    if (!top) return;
    const f = friends.get(top[0]);
    text.textContent = (f ? f.name : 'A friend') + (eye ? ' wants to watch' : ask ? ' wants to join' : ' invites you');
    yes.textContent = ask ? 'Accept' : 'Join';
  }
  no.onclick = () => { if (shown) answer(shown, 'no'); SFX('close_001'); };
  yes.onclick = () => {
    const v = incoming[shown];
    if (!v) return;
    if (v.kind !== 'invite') { const from = shown; answered.add(from + v.at); banner(); SFX('open_001'); FRNet[v.kind === 'watch' ? 'letWatch' : 'host'](from); return; }
    ref('invites/' + uid + '/' + shown).remove().catch(() => {});
    delete incoming[shown]; banner(); SFX('open_001');
    FRNet.accept(String(v.code));
  };
  setInterval(() => {
    document.querySelectorAll('[data-invite]').forEach(label);
    if (uid && conn && !document.hidden && status() !== told) show();
    if (shown) banner();
  }, 500);

  // ---------- account ----------
  function stop() {
    if (!uid) return;
    cancel();
    mine().onDisconnect().cancel().catch(() => {}); mine().remove().catch(() => {});
    offs.forEach(f => f()); offs = [];
    for (const f of friends.values()) f.off();
    friends.clear(); cool.clear(); answered.clear(); incoming = {}; uid = null; conn = '';
    banner(); changed();
  }
  Account.on(u => {
    if (u && u.uid === uid) return;
    stop();
    if (!u) return;
    db = Account.db; uid = u.uid; conn = ref('users/' + uid + '/online').push().key;
    offs = [
      listen('.info/serverTimeOffset', v => { skew = v || 0; }),
      listen('.info/connected', up => { if (up) mine().onDisconnect().remove().then(show, () => {}); }),
      listen('friends/' + uid, v => follow(Object.keys(v || {}))),
      listen('invites/' + uid, v => { incoming = v || {}; banner(); }),
    ];
  });

  window.Online = { send, cancel, stop, button, on: f => subs.push(f), is: id => !!(friends.get(id) || {}).on, state: id => (friends.get(id) || {}).state || '',
    grant: (from, code) => ref('invites/' + uid + '/' + from + '/code').set(code),
    list: () => [...friends].filter(([, f]) => f.on).map(([id, f]) => ({ uid: id, name: f.name, state: f.state })) };
})();
