// The Google account (UI: ETC > Account): sign-in, your profile online, and the online save. The Firebase SDK is loaded when
// Account or the 2P panel is opened, or shortly after start on a device that is signed in; otherwise the game stays offline.
// Database: users/UID/profile = { name, pid, msg, title, power, show, at } (any signed-in player may read it);
//           users/UID/save = { at, ver, data, prev: { at, ver, data } } (only you). Paths need firebase.rules.json.
// S.cloud = { uid, at, h }: the online save this phone last made or took (at) and what it held (h). An online save with another
// `at` is from elsewhere: nothing is uploaded until the player picks a side (state 'ask').
// S.cloud.sent = [{ uid, at, h }]: uploads sent but not yet confirmed. An online save with one of these stamps is this phone's own.
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const FLAG = 'wb_acct', EVERY = 15000, GAP = 60000;
  const configured = () => typeof FIREBASE_CONFIG !== 'undefined' && !!FIREBASE_CONFIG;
  const flag = v => { try { if (v === undefined) return !!localStorage.getItem(FLAG); v ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch (e) {} return false; };

  let ready = null, auth = null, db = null, user = null;
  let busy = false, err = '', note = '', armed = '', published = '';
  let state = null, backupAt = null, prevAt = null, lastTry = 0, syncing = false, seenAt = 0;      // state: null (not checked yet) | 'ok' | 'ask'
  const subs = [];

  const script = name => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = SDK + name; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Could not load Firebase. Check your internet.')); };
    document.head.appendChild(s);
  });
  function load() {
    if (ready) return ready;
    ready = (async () => {
      if (!window.firebase) { await script('firebase-app-compat.js'); await Promise.all([script('firebase-auth-compat.js'), script('firebase-database-compat.js')]); }
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      auth = firebase.auth(); db = firebase.database();
      await new Promise(ok => auth.onAuthStateChanged(u => { changed(u); ok(); }));
    })().catch(e => { ready = null; throw e; });
    return ready;
  }

  const why = e => /permission.denied/i.test(e.code || e.message) ? 'Refused by the database rules. Publish the new firebase.rules.json.'
    : e.code === 'auth/unauthorized-domain' ? 'This web address is not in Firebase’s Authorized domains.'
    : e.code === 'auth/popup-blocked' ? 'The sign-in window was blocked. Tap again.'
    : e.message || String(e);
  const mine = path => db.ref('users/' + user.uid + '/' + path);

  function changed(u) {
    user = u; published = ''; state = null; backupAt = prevAt = null; lastTry = 0; seenAt = 0;
    if (u) { flag(true); tick(); }
    subs.forEach(f => f(u));
    paint();
  }

  // the save without the parts that change by themselves, as a short fingerprint
  function print(o) {
    const text = JSON.stringify(Object.assign({}, o, { t: 0, cloud: 0 }));
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return text.length + ':' + (h >>> 0);
  }
  const seen = () => (S.cloud && user && S.cloud.uid === user.uid ? S.cloud : null);
  function mark(at, h) { S.cloud = { uid: user.uid, at, h }; save(); }

  // noted before sending: the app can be closed or the line can drop after the server took the save
  function note_(at, h) {
    S.cloud = Object.assign({}, S.cloud, { sent: ((S.cloud && S.cloud.sent) || []).slice(-4).concat({ uid: user.uid, at, h }) });
    save();
  }
  function own(at) {      // an online save this phone sent without hearing back: take it as its own
    const s = ((S.cloud && S.cloud.sent) || []).find(x => x.uid === user.uid && x.at === at);
    if (s) { mark(at, s.h); state = 'ok'; }
    return !!s;
  }

  // does the online save still belong to this phone?
  async function check() {
    const uid = user.uid;
    const at = (await mine('save/at').get()).val(), old = (await mine('save/prev/at').get()).val();
    if (!user || user.uid !== uid) return;
    backupAt = at; prevAt = old;
    if (!at || (seen() && seen().at === at)) { state = 'ok'; return; }
    if (own(at)) return;
    const d = (await mine('save/data').get()).val();
    save();
    if (d && print(JSON.parse(d)) === print(S)) { mark(at, print(S)); state = 'ok'; return; }      // the same save: nothing to ask
    ask_();
  }
  function ask_() {
    const first = state !== 'ask';
    state = 'ask'; armed = '';
    if (first) show(); else paint();
  }

  // Writes this phone's save online, only if the online one is still the one stamped `expect` (atomic, also after being offline).
  // keepOld: the replaced one becomes the previous save.
  async function upload(expect, keepOld) {
    save();
    const at = Date.now(), data = JSON.stringify(S), h = print(S);
    note_(at, h);
    const res = await mine('save').transaction(cur => {
      if (cur && cur.at !== expect) return;      // changed elsewhere: write nothing
      const next = { at, ver: VER, data };
      const prev = cur && (keepOld ? { at: cur.at, ver: cur.ver, data: cur.data } : cur.prev);
      if (prev) next.prev = prev;
      return next;
    }, undefined, false);
    // not committed, yet the online stamp is this very one: it arrived before the line dropped
    const now = res.snapshot.child('at').val();
    if (!res.committed && now !== at) { backupAt = now; if (!own(now)) ask_(); return false; }
    const v = res.snapshot.val();
    backupAt = at; prevAt = v && v.prev ? v.prev.at : null;
    mark(at, h); state = 'ok';
    return true;
  }

  // your profile as others will see it
  const profile = () => ({ name: profileName(), pid: profileId(), msg: S.pmsg || '', title: typeof achTitle === 'function' ? achTitle() : 'Newcomer', power: profilePower(), show: JSON.stringify(S.pshow || []), av: typeof profileAvatar === 'function' ? profileAvatar().split('?')[0] : '',
    avn: heroNm(hero()), avc: lobbyKit.costumes(hero())[0].n, card: JSON.stringify(cardKit.share()), rec: JSON.stringify(cardKit.rows()) });
  async function publish() {
    if (window.Friends) await Friends.claim().catch(e => { err = why(e); });      // the account's unique ID goes in the profile
    const p = profile(), text = JSON.stringify(p);
    if (text === published) return;
    await mine('profile').set(Object.assign(p, { at: Date.now(), seen: Date.now() }));
    seenAt = Date.now();
    published = text;
  }

  // Automatic: a changed save goes online at most once a minute, and when the app is left. The profile follows, never before the check.
  async function tick(leaving) {
    if (!user || busy || syncing || resetting || state === 'ask') return;
    syncing = true;
    try {
      if (!state) { await check(); paint(); }
      if (state === 'ok') {
        save();
        const due = print(S) !== (seen() && seen().h) && (leaving || Date.now() - lastTry >= GAP);
        if (due) {
          lastTry = Date.now();
          if (await upload(seen() ? seen().at : backupAt, false)) { await publish(); paint(); }
        } else if (JSON.stringify(profile()) !== published) { await check(); if (state === 'ok') await publish(); }
        // 'last seen' for friends
        if (state === 'ok' && !document.hidden && Date.now() - seenAt >= 300000) { seenAt = Date.now(); await mine('profile/seen').set(seenAt); }
      }
    } catch (e) { err = why(e); paint(); }
    syncing = false;
  }

  // one action at a time, with its error shown
  async function run(fn) {
    if (busy) return;
    busy = true; err = note = ''; paint();
    try { await fn(); } catch (e) { err = why(e); }
    busy = false; paint();
    tick().then(paint);      // a sign-in or an action may leave something to upload
  }

  const signIn = () => run(() => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()));
  const signOut = () => run(async () => {
    if (window.FRNet) FRNet.leave();
    if (window.Online) Online.stop();
    flag(false); await auth.signOut();
  });
  const backUp = () => run(async () => {
    await check();
    if (state === 'ok' && await upload(seen() ? seen().at : backupAt, false)) note = 'Backed up.';
  });
  // the clash: keep this phone's save; the online one becomes the previous save
  const keepMine = () => run(async () => {
    if (await upload(backupAt, true)) { await publish(); note = 'This phone’s save is online now. The other one is kept as the previous save.'; }
  });
  function load_(d, at) {
    const o = JSON.parse(d);
    o.cloud = { uid: user.uid, at, h: print(o) };
    resetting = true;      // save.js: the game must not write its old save over this one while reloading
    localStorage.setItem(SAVE_KEY, JSON.stringify(o));
    location.reload();
  }
  const restore = () => run(async () => {
    const d = (await mine('save').get()).val();
    if (!d || !d.data) throw new Error('There is no backup yet.');
    load_(d.data, d.at);
  });
  // the previous save and the online one swap places, so this can be undone
  const restorePrev = () => run(async () => {
    const at = Date.now();
    let data = null;
    const res = await mine('save').transaction(cur => {
      if (!cur) return cur;
      if (!cur.prev) return;
      data = cur.prev.data;
      return { at, ver: cur.prev.ver, data, prev: { at: cur.at, ver: cur.ver, data: cur.data } };
    }, undefined, false);
    if (!res.committed || !res.snapshot.val()) throw new Error('There is no previous save.');
    load_(data, at);
  });

  const st = document.createElement('style');
  st.textContent = `
    #acct { display: flex; flex-direction: column; gap: .6em; padding-top: .8em; overflow-y: auto; min-height: 0; }
    #acct .row { display: flex; gap: .5em; flex-wrap: wrap; }
    #acct small { opacity: .65; font-size: .8em; }
    #acct .err { color: #ff9a84; font-size: .85em; }
    #acct .cbtn { padding: .45em 1.1em; }
    #acct .cbtn:disabled { opacity: .45; }
  `;
  document.head.appendChild(st);

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const button = (text, fn, cls) => { const b = el('button', text, 'cbtn ' + (cls || 'grey')); b.type = 'button'; b.disabled = busy; b.onclick = fn; return b; };
  // a button that replaces something: the first tap asks, the second does it
  const sure = (key, label, ask, fn) => button(armed === key ? ask : label, () => { if (armed === key) { armed = ''; fn(); } else { armed = key; paint(); } });
  const line = (...kids) => { const d = el('div', '', 'row'); d.append(...kids); return d; };
  const date = at => new Date(at).toLocaleString();

  const ov = el('div', '', 'ov'); ov.id = 'acctOv';
  ov.innerHTML = '<div class="box win"><div class="wh"><h3>Account</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb" id="acct"></div></div>';
  document.getElementById('msgOv').before(ov);      // under the message box
  const box = ov.querySelector('#acct');
  ov.querySelector('.wx').onclick = () => { ov.classList.remove('on'); SFX('close_001'); };
  function paint() {
    const kids = [];
    const out = () => button('Sign out', signOut);
    if (!configured()) kids.push(el('small', 'Firebase is not set up yet (js/data/firebase_config.js).'));
    else if (!db) kids.push(el('small', err ? '' : 'Loading…'), line(button('Try again', open)));
    else if (!user) kids.push(el('small', 'Sign in to play with a friend, keep your profile online and back up your save.'), line(button('Sign in with Google', signIn, 'green')));
    else {
      kids.push(el('small', 'Signed in with Google as ' + (user.displayName || user.email)));
      if (!state) kids.push(el('small', 'Checking your online save…'), line(button('Try again', open), out()));
      else if (state === 'ask') kids.push(el('b', 'Which save do you want to keep?'),
        el('div', 'Your online save' + (backupAt ? ' from ' + date(backupAt) : '') + ' is not the one this phone last had. Automatic backup is paused until you choose.'),
        el('small', 'Online save: replaces the progress on this phone. This phone: the online save is kept as the previous save.'),
        line(sure('use', 'Use online save', 'Tap again to replace this phone', restore), sure('keep', 'Keep this phone’s', 'Tap again to replace online', keepMine), out()));
      else kids.push(el('small', (backupAt ? 'Last backup: ' + date(backupAt) : 'No backup yet.') + ' Backs up by itself.'),
        line(backupAt ? sure('backup', 'Back up save', 'Tap again to replace the backup', backUp) : button('Back up save', backUp, 'green'),
          ...(backupAt ? [sure('restore', 'Restore backup', 'Tap again to replace this save', restore)] : [])),
        ...(prevAt ? [el('small', 'Previous save: ' + date(prevAt)), line(sure('prev', 'Restore previous', 'Tap again to replace this save', restorePrev))] : []),
        line(out()));
    }
    if (note) kids.push(el('small', note));
    if (err) kids.push(el('div', err, 'err'));
    box.replaceChildren(...kids);
  }

  function show() { ov.classList.add('on'); paint(); }
  function open() {
    err = note = armed = ''; show();
    if (configured()) load().then(() => tick().then(paint), e => { err = why(e); paint(); });
  }

  setInterval(tick, EVERY);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return void tick(true);
    if (user && state === 'ok' && !busy && !syncing) {      // back in the app: another phone may have played
      syncing = true;      // no upload while looking
      check().then(paint, () => {}).finally(() => { syncing = false; });
    }
  });
  if (flag() && configured()) setTimeout(() => load().catch(() => {}), 2000);

  // on(fn): fn(user) at every sign-in and sign-out
  window.Account = { load, sync: () => tick(), get ready() { return state === 'ok'; }, open: () => { SFX('open_001'); open(); }, on: f => subs.push(f), get db() { return db; }, get user() { return user; }, configured };
})();
