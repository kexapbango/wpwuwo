// The Google account (UI: Settings): sign-in, your profile online, and a backup of the save. The Firebase SDK is loaded when
// Settings or the 2P panel is opened, or shortly after start on a device that is signed in; otherwise the game stays offline.
// Database: users/UID/profile = { name, pid, msg, title, power, show, at } (any signed-in player may read it);
//           users/UID/save = { at, ver, data } (only you). Paths need firebase.rules.json.
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  const FLAG = 'wb_acct', EVERY = 15000;
  const configured = () => typeof FIREBASE_CONFIG !== 'undefined' && !!FIREBASE_CONFIG;
  const flag = v => { try { if (v === undefined) return !!localStorage.getItem(FLAG); v ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch (e) {} return false; };

  let ready = null, auth = null, db = null, user = null;
  let busy = false, err = '', note = '', armed = '', published = '', backupAt = null;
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
    user = u; published = ''; backupAt = null;
    if (u) { flag(true); publish(); lookUp(); }
    subs.forEach(f => f(u));
    paint();
  }

  // your profile as others will see it; written only when something in it changed
  async function publish() {
    if (!user) return;
    const p = { name: profileName(), pid: profileId(), msg: S.pmsg || '', title: typeof achTitle === 'function' ? achTitle() : 'Newcomer', power: profilePower(), show: JSON.stringify(S.pshow || []) };
    const text = JSON.stringify(p);
    if (text === published) return;
    published = text;
    try { await mine('profile').set(Object.assign(p, { at: Date.now() })); } catch (e) { published = ''; err = why(e); paint(); }
  }

  async function lookUp() {
    try { backupAt = (await mine('save/at').get()).val(); } catch (e) { err = why(e); }
    paint();
  }

  // one action at a time, with its error shown
  async function run(fn) {
    if (busy) return;
    busy = true; err = note = ''; paint();
    try { await fn(); } catch (e) { err = why(e); }
    busy = false; paint();
  }

  const signIn = () => run(() => auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()));
  const signOut = () => run(async () => {
    if (window.FRNet) FRNet.leave();
    flag(false); await auth.signOut();
  });
  const backUp = () => run(async () => {
    save();
    const at = Date.now();
    await mine('save').set({ at, ver: VER, data: JSON.stringify(S) });
    backupAt = at; note = 'Backed up.';
  });
  const restore = () => run(async () => {
    const d = (await mine('save').get()).val();
    if (!d || !d.data) throw new Error('There is no backup yet.');
    JSON.parse(d.data);
    resetting = true;      // save.js: the game must not write its old save over this one while reloading
    localStorage.setItem(SAVE_KEY, d.data);
    location.reload();
  });

  const st = document.createElement('style');
  st.textContent = `
    #acct { padding: .75em 0; border-top: .1em solid #fff1; display: flex; flex-direction: column; gap: .5em; }
    #acct .row { display: flex; gap: .5em; flex-wrap: wrap; }
    #acct small { opacity: .65; font-size: .8em; }
    #acct .err { color: #ff9a84; font-size: .85em; }
    #acct .cbtn:disabled { opacity: .45; }
  `;
  document.head.appendChild(st);

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const button = (text, fn, cls) => { const b = el('button', text, 'cbtn ' + (cls || 'grey')); b.type = 'button'; b.disabled = busy; b.onclick = fn; return b; };
  // a button that replaces something: the first tap asks, the second does it
  const sure = (key, label, ask, fn) => button(armed === key ? ask : label, () => { if (armed === key) { armed = ''; fn(); } else { armed = key; paint(); } });
  const line = (...kids) => { const d = el('div', '', 'row'); d.append(...kids); return d; };
  const date = at => new Date(at).toLocaleString();

  let box = null;
  function paint() {
    if (!box) return;
    const kids = [el('b', 'Google account')];
    if (!configured()) kids.push(el('small', 'Firebase is not set up yet (js/data/firebase_config.js).'));
    else if (!db) kids.push(el('small', err ? '' : 'Loading…'), line(button('Try again', open)));
    else if (!user) kids.push(el('small', 'Sign in to play with a friend, keep your profile online and back up your save.'), line(button('Sign in with Google', signIn, 'green')));
    else {
      kids.push(el('small', 'Signed in as ' + (user.displayName || user.email)),
        el('small', backupAt ? 'Last backup: ' + date(backupAt) : 'No backup yet.'),
        line(backupAt ? sure('backup', 'Back up save', 'Tap again to replace the backup', backUp) : button('Back up save', backUp, 'green'),
          ...(backupAt ? [sure('restore', 'Restore backup', 'Tap again to replace this save', restore)] : []),
          button('Sign out', signOut)));
    }
    if (note) kids.push(el('small', note));
    if (err) kids.push(el('div', err, 'err'));
    box.replaceChildren(...kids);
  }

  function open() {
    err = note = armed = ''; paint();
    if (configured()) load().then(paint, e => { err = why(e); paint(); });
  }

  const body = document.querySelector('#setOv .wb');
  if (body) { box = el('div'); box.id = 'acct'; body.appendChild(box); }
  const gear = document.getElementById('mSet');
  if (gear) gear.addEventListener('click', open);

  setInterval(publish, EVERY);
  document.addEventListener('visibilitychange', () => { if (document.hidden) publish(); });
  if (flag() && configured()) setTimeout(() => load().catch(() => {}), 2000);

  // on(fn): fn(user) at every sign-in and sign-out
  window.Account = { load, on: f => subs.push(f), get db() { return db; }, get user() { return user; }, configured };
})();
