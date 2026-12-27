// Two players: emoji reactions. A button under the top-right HUD opens a fan; the emoji rises from the sender's hero on both screens.
// Sent through FRNet.emote; freeroam.js draws them over the heroes ('host' = the host's hero, 'friend' = the friend's).
(function () {
  const LIST = ['😡', '👍', '😂', '😹'];
  const SHOW = 1500, COOL = 2000, RISE = 80, R = 95;      // ms, ms, pixels climbed, fan radius. [DRAFT] the wait between two
  const live = { host: null, friend: null };      // { i, at }
  let box = null, main = null, sentAt = -COOL;

  const show = (side, i) => { if (LIST[i]) live[side] = { i, at: performance.now() }; };
  function draw(ctx, side, x, y) {
    const e = live[side];
    if (!e) return;
    const u = (performance.now() - e.at) / SHOW;
    if (u >= 1) { live[side] = null; return; }
    ctx.save();
    ctx.globalAlpha = u < .5 ? 1 : (1 - u) * 2;
    ctx.font = `${Math.round(30 * Math.min(1, .6 + u * 4))}px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.fillText(LIST[e.i], x, Math.max(18, y - RISE * u));
    ctx.restore();
  }

  // watchers' emoji: name and emoji left of the button, newest two, 2 s
  let list = null;
  function feed(name, i) {
    if (!list || !LIST[i]) return;
    const d = document.createElement('div'); d.textContent = String(name).slice(0, 14) + ' ' + LIST[i];
    list.appendChild(d);
    while (list.children.length > 2) list.firstChild.remove();
    setTimeout(() => d.remove(), 2000);
  }
  function mount(root) {
    const st = document.createElement('style');
    st.textContent = `
      #frEmote { position: absolute; z-index: 6; right: calc(env(safe-area-inset-right, 0px) + 12px); top: 58px; width: 38px; height: 38px; display: none; }
      #frEmote.on { display: block; }
      #frEmote button { position: absolute; left: 0; top: 0; width: 38px; height: 38px; padding: 0; border-radius: 50%; border: 1px solid #d4a84f; background: rgba(18,13,9,.84); color: #f5d98e; font-size: 20px; line-height: 1; touch-action: none; cursor: pointer; }
      #frEmote button.pick { visibility: hidden; transition: transform .12s ease; }
      #frEmote.open button.pick { visibility: visible; transform: translate(var(--x), var(--y)); }
      #frEmote button.wait { opacity: .45; }
    `;
    document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'frEmote';
    const button = (text, label, fn) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', label);
      // on touch down, so it works while the other thumb holds the stick
      b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); fn(); };
      return b;
    };
    LIST.forEach((emoji, i) => {
      const b = button(emoji, 'Send ' + emoji, () => send(i)), a = (93 + i * 24) * Math.PI / 180;      // from below the button to its left
      b.className = 'pick'; b.style.setProperty('--x', Math.round(Math.cos(a) * R) + 'px'); b.style.setProperty('--y', Math.round(Math.sin(a) * R) + 'px');
      box.appendChild(b);
    });
    list = document.createElement('div');
    list.style.cssText = 'position:absolute;right:46px;top:4px;text-align:right;white-space:nowrap;pointer-events:none;color:#fff;font:600 13px system-ui;text-shadow:0 1px 2px #000';
    box.appendChild(list);
    main = button('☺', 'Emoji', () => box.classList.toggle('open'));
    box.appendChild(main); root.appendChild(box);
    setInterval(() => {
      const on = FRNet.talk();      // only with a friend in the room
      box.classList.toggle('on', on);
      if (!on) { box.classList.remove('open'); live.host = live.friend = null; }
      main.classList.toggle('wait', performance.now() - sentAt < COOL);
    }, 250);
  }
  function send(i) {
    box.classList.remove('open');
    if (performance.now() - sentAt < COOL) return;
    const side = FRNet.emote(i);
    if (!side) return;
    sentAt = performance.now(); main.classList.add('wait');
    if (side === 'watch') feed(FRNet.watcherName(), i); else show(side, i);
  }

  window.FREmote = { mount, show, feed, draw, showing: side => (live[side] ? LIST[live[side].i] : '') };
})();
