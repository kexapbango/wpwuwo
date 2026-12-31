// Free Roam two players, inside the screen: the friend's view of the host's fight, and the host's handling of the friend.
// The room is fr_net.js, the state is fr_sync.js. Loaded before freeroam.js.
(function () {
  function create(env) {
  const { p, ally, fr, targets, fx, allyFx, pillars, bursts, crows, waves, lists, root, hud, setText, heroHud, parry, facesEnemy, readInput, teamSheets, readySheets, getHeroDef, playerName,
    btnAtk, btnSkill, btnDash, cmdEl, infoEl, hpFill, cdSkillEl, cdDashEl, dotsEl, comboEl, WORLD_LEN, LANE_TOP, LANE_BOT, MOVE_SPEED_X } = env;

  // co-op, the friend's screen (js/freeroam/fr_sync.js): it shows the host's fight and takes no input
  let guest = null, sentAt = 0, myHello = '';      // guest = { team, sheets, x, y } while watching
  const sync = FRSync.create({
    p, ally, fr, targets, fx, allyFx, pillars, bursts, crows, waves, lists,
    screen: env.screen,
    walk: { x: MOVE_SPEED_X, top: LANE_TOP, bot: LANE_BOT, len: WORLD_LEN },
    echo: () => friend && !friend.away ? [friend.n || 0, Math.round(performance.now() - friend.at), ally.fight.haste(), env.VH()] : null,
    setScreen: env.setScreen,
    team: () => guest ? { hero: env.ctrl() } : { hero: getHeroDef(), name: playerName(), lv: FRDebug.heroLv(getHeroDef().id), sheets: teamSheets(), friend: !!friend, pal: friend && friend.def.pname },
    setTeam(t) {
      const seat = (id, net) => Object.assign({}, HEROES.find(h => h.id === id), { net });
      env.setCtrl(seat(t.hero, t.weapons[0]));
      ally.on = !!t.mate; ally.remote = t.mate ? { def: seat(t.mate, t.weapons[1]) } : null; if (t.mate) ally.id = t.mate;
      guest.lv = t.lv; guest.mate = !!t.friend; guest.mine = t.friend && !guest.watch; guest.host = t.name;
      if (t.friend && ally.remote) ally.remote.def.pname = guest.watch ? t.pal : playerName();
      if (guest.sheets !== String(t.sheets)) { guest.sheets = String(t.sheets); readySheets(t.sheets); }
    },
  });
  function watch(text) {
    if (!guest) {
      const me = JSON.parse(myHello || hello());
      guest = { x: p.x, y: p.y, sheets: '', me, presses: [0, 0, 0], sent: '', at: 0, n: 0 };
      guest.watch = FRNet.watching();
      for (const e of [btnAtk, btnSkill, btnDash, cmdEl]) e.classList.add('frWatchHide');
      root.classList.add('guest'); root.classList.toggle('watching', guest.watch);
      const { joy, keys } = env.input();
      joy.id = null; joy.dx = joy.dy = 0; keys.clear(); p.act = null; p.held = false; p.legs = null;
      FRDebug.close(); FRPicker.close(); FRNet.close();
    }
    sync.apply(text);
  }
  function stopWatching() {
    if (!guest) return;
    const at = guest; guest = null; ally.remote = null; sync.reset();
    root.classList.remove('guest', 'watching'); camBtn.hidden = true;
    env.restock();
    lists.dust.length = lists.ghosts.length = 0; p.x = at.x; p.y = at.y;
    env.setup();
  }
  // a press on the friend's screen goes to the host
  function sendPress(kind) {
    guest.saw = FRBoss.seenBy(targets, ally);      // whether his screen showed the flash
    guest.presses[PRESS.indexOf(kind)]++; sendPad(true);
  }
  // the stick and the press counts: at once on a change (20 a second at most), and every 0.4 s so the host knows we are here
  function sendPad(press) {
    const inp = readInput(), now = performance.now();
    const state = JSON.stringify([+inp.x.toFixed(2), +inp.y.toFixed(2), ...guest.presses, +p.held]);
    if (!press && !(state !== guest.sent && now - guest.at >= 50) && now - guest.at < 400) return;
    guest.sent = state; guest.at = now;
    FRNet.sendPad(state.slice(0, -1) + ',' + ++guest.n + ',' + (guest.saw ?? -1) + ']');      // the number makes every message a new value
    sync.sentPad(guest.n);
  }
  { const st = document.createElement('style'); st.textContent = '.watching .frWatchHide, .watching #frJoy, .watching #frJoyZone, .frTog[hidden] { display: none !important; }'; document.head.appendChild(st); }      // watching: no controls
  const camBtn = document.createElement('button');
  camBtn.type = 'button'; camBtn.className = 'frTog'; camBtn.textContent = 'Switch view'; camBtn.hidden = true;
  camBtn.style.cssText = 'position:absolute;z-index:8;left:12px;bottom:56px';
  camBtn.onclick = () => { if (guest) guest.eye = !guest.eye; };
  root.appendChild(camBtn);
  function guestFrame(dt) {
    const mine = guest.mine && ally.on;
    const alive = sync.view(dt, mine && !FRNet.status() ? { ...readInput(), spd: guest.me.p.spd, held: p.held, lock: p.held && facesEnemy(ally.def(), ally), atk: typeof attackAnim === 'function' ? attackAnim(ally.def()) : 'attack' } : null);
    if (!guest.watch) sendPad();
    const other = mine || (guest.watch && guest.eye && ally.on);      // whom the camera follows
    camBtn.hidden = !(guest.watch && guest.mate);
    const me = other ? ally : p, def = other ? ally.def() : env.ctrl(), f = other ? ally.fight : fr;
    env.follow(me, dt);
    setText(infoEl, !alive || FRNet.status() ? FRNet.status() || 'Waiting for the host…' : def.name);
    heroHud(def, mine ? guest.me.lv : guest.lv, f.hp, f.p.maxhp);
    hpFill.style.width = (100 * f.hp / f.p.maxhp) + '%';
    Controls.attack(btnAtk, def, f.enhT > 0);
    const kit = FRSkills.of(guest.me.p), label = kit ? kit.skill.label : '', cd = ally.fight.skillCd || 0;
    btnSkill.style.display = label ? '' : 'none';
    if (btnSkill.firstChild.nodeValue !== label) btnSkill.firstChild.nodeValue = label;
    btnSkill.classList.toggle('cd', cd > 0); cdSkillEl.textContent = cd > 0 ? cd.toFixed(1) : '';
    const max = FRDebug.tune('dashN', 3), gap = ally.gap > 0 ? ally.gap : 0;
    btnDash.classList.toggle('cd', gap > 0); cdDashEl.textContent = gap > 0 ? gap.toFixed(1) : '';
    dotsEl.textContent = '●'.repeat(Math.max(0, max - (ally.dashes || 0))) + '○'.repeat(Math.min(max, ally.dashes || 0));
    const { combo } = env.screen();
    comboEl.classList.toggle('on', combo > 0);
    if (combo > 0) comboEl.textContent = `${combo} HIT`;
  }

  // ---- co-op, the host's side: the friend's hero takes the companion slot (FREEROAM 7) ----
  let friend = null, friendLost = false;      // friend = { def, p, seen, at, away } = his hero with his weapon, his build, the presses already done, when we last heard
  const PRESS = ['attack', 'dash', 'skill'];
  const hello = () => JSON.stringify({ id: Date.now(), name: playerName(), hero: getHeroDef().id, weapon: heroHeld(getHeroDef()).it, p: fr.p, lv: FRDebug.heroLv(getHeroDef().id) });
  function friendIn(text) {
    FRPicker.close();      // his hero takes the companion's place
    const m = JSON.parse(text), h = HEROES.find(h => h.id === m.hero);
    if (!h) return;
    friend = { def: Object.assign({}, h, { net: m.weapon, pname: String(m.name || '').slice(0, 14) }), p: m.p, seen: null, at: performance.now(), away: false };
    env.seatAlly(); hud();
  }
  function friendPad(text) {
    if (!friend) return;
    const [x, y, ...n] = JSON.parse(text);
    friend.seen = friend.seen || n.slice(0, 3);      // the first message only sets the count: an old press is not replayed
    friend.at = performance.now(); friend.n = n[4];
    ally.pad = { x, y }; ally.held = !!n[3];
    PRESS.forEach((kind, i) => { if (n[i] > friend.seen[i] && !FRDebug.isOpen() && !FRPicker.isOpen() && !FRNet.isOpen()) { if (!ally.fight.down && (kind === 'attack' || kind === 'skill' && !(ally.fight.skillCd > 0))) parry('ally', n[5]); ally.press(kind); } friend.seen[i] = n[i]; });
  }
  // lost = the database saw him drop; silent = his game stopped sending (app in the background)
  function friendCheck() {
    const away = friendLost || performance.now() - friend.at > 5000;
    if (away !== friend.away) { friend.away = away; ally.buf = false; ally.foe = null; }
    if (away || performance.now() - friend.at > 1500) { ally.pad = { x: 0, y: 0 }; ally.held = false; }      // quiet for a moment: he stands still
  }
  function friendOut() { friendLost = false; if (!friend) return; friend = null; env.seatAlly(); hud(); }

  // the host: watch for a silent friend; after a step, send the state
  const hostSend = (ts, paused) => { if (ts - sentAt >= 1000 / 15 && FRNet.wantsState()) { sentAt = ts; FRNet.send(sync.pack(paused)); } };
  // another hero picked on the friend's screen: tell the host
  function newPick() {
    const shown = env.ctrl(); env.setCtrl(null);      // hello() is about the hero just picked, not the one on screen
    fr.reset(getHeroDef(), []);
    const text = hello(); env.setCtrl(shown); guest.me = JSON.parse(text); FRNet.sendHello(text);
  }
  function mount() {
  FRNet.mount({ root, bar: document.getElementById('frRightHud'), before: document.getElementById('frExit'), onState: watch, onEnd: () => { stopWatching(); friendOut(); },
    hello: () => (myHello = hello()), onFriend: friendIn, onEmote: FREmote.show, onPad: friendPad, onGone: friendOut, onAway: lost => { friendLost = lost; } });
  }
  return { get guest() { return guest; }, get friend() { return friend; }, sync, mount, sendPress, sendPad, guestFrame, friendCheck, hostSend, newPick,
    test: on => { guest = on ? { sheets: '' } : null; if (!on) ally.remote = null; } };
  }
  window.FRCoop = { create };
})();
