// Free Roam input: thumbstick, action buttons and keyboard. Loaded before freeroam.js.
(function () {
  const JOY_RADIUS = 52;

  function create(env) {
  const { p, joyZone, joyEl, knobEl, btnAtk, btnSkill, btnDash, startAct, swap, close } = env;
  const keys = new Set();
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

  function readInput() {
    let ix = joy.dx, iy = joy.dy;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; }
    return { x: ix, y: iy };
  }

  // Responsive left-side virtual thumbstick
  function updateJoy(clientX, clientY) {
    let dx = clientX - joy.ox, dy = clientY - joy.oy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_RADIUS) { dx = dx / dist * JOY_RADIUS; dy = dy / dist * JOY_RADIUS; }
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.dx = Math.abs(dx / JOY_RADIUS) < 0.08 ? 0 : dx / JOY_RADIUS;
    joy.dy = Math.abs(dy / JOY_RADIUS) < 0.08 ? 0 : dy / JOY_RADIUS;
  }
  joyZone.addEventListener('pointerdown', e => {
    e.preventDefault();
    joy.id = e.pointerId;
    joyEl.classList.add('on');
    joyZone.setPointerCapture(e.pointerId);
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 88) {
      joy.ox = cx; joy.oy = cy;
    } else {
      joy.ox = e.clientX; joy.oy = e.clientY;
      joyEl.style.left = (e.clientX - 64) + 'px';
      joyEl.style.bottom = (env.H() - e.clientY - 64) + 'px';
    }
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  });
  const endJoy = e => {
    if (e.pointerId !== joy.id) return;
    joy.id = null; joy.dx = 0; joy.dy = 0;
    joyEl.classList.remove('on');
    knobEl.style.transform = 'translate(0, 0)';
    joyEl.style.left = '26px';
    joyEl.style.bottom = '26px';
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  // Action buttons
  const ATK_KEYS = ['KeyJ', 'KeyZ'];
  function hold(on) {
    if (p.held === on) return;
    p.held = on;
    env.held();
  }
  const bindAct = (el, kind) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.classList.add('down');
      const cooling = el.classList.contains('cd');      // read before the press starts a cooldown
      FRPress.press(el, startAct(kind) !== false && !(env.guest() && cooling));
      if (kind === 'attack') hold(true);      // after the press: a fresh swing still turns with the stick
    });
    const up = () => { el.classList.remove('down'); if (kind === 'attack') hold(false); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };
  bindAct(btnAtk, 'attack');
  bindAct(btnSkill, 'skill');
  bindAct(btnDash, 'dash');

  window.addEventListener('keydown', e => {
    if (!env.running()) return;
    if (FRPicker.isOpen()) { if (e.code === 'Escape') FRPicker.close(); return; }
    if (FRDebug.isOpen()) { if (e.code === 'Escape') FRDebug.close(); return; }
    if (FRNet.isOpen()) { if (e.code === 'Escape') FRNet.close(); return; }      // typing the room code is not playing
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (ATK_KEYS.includes(e.code)) { startAct('attack'); hold(true); }
    else if (e.code === 'KeyK' || e.code === 'KeyX') startAct('skill');
    else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') startAct('dash');
    else if (e.code === 'KeyQ') swap();
    else if (e.code === 'Escape') close();
  });
  window.addEventListener('keyup', e => { keys.delete(e.code); if (ATK_KEYS.includes(e.code) && !ATK_KEYS.some(k => keys.has(k))) hold(false); });
  window.addEventListener('blur', () => hold(false));
  return { joy, keys, read: readInput, hold };
  }
  window.FRInput = { create };
})();

// The press effect of Attack, Skill and Dash (FRPress): the button sinks, flashes and, when the press fired, sends out a ring
// shaped like the frame on the attack art. Colour: --press on #frBtns (the hero's `fxColor`, set by menus/controls.js).
// Attack's flash and ring follow its opacity (--op-atk).
(function () {
  const st = document.createElement('style');
  st.textContent = `
    body #frRoot :is(#frAtk, #frSkill, #frDash):is(.down, :active) { transform: scale(.86); }
    body #frRoot :is(#frAtk, #frSkill, #frDash)::after { content: ''; position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle, #fff, var(--press, #fff)); opacity: 0; pointer-events: none; }
    body #frRoot :is(#frAtk, #frSkill, #frDash) { --fl: .55; }
    body #frRoot #frAtk { --fl: calc(.55 * var(--op-atk, 1)); }
    body #frRoot :is(#frAtk, #frSkill, #frDash).flash::after { animation: frFlash .18s ease-out; }
    @keyframes frFlash { from { opacity: var(--fl); } to { opacity: 0; } }
    #frRoot .frRing { position: absolute; pointer-events: none; }
    #frRoot .frRing svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 0 4px var(--press, #fff)) drop-shadow(0 0 2px var(--press, #fff)); animation: frRingOut .32s ease-out forwards; }
    @keyframes frRingOut { from { opacity: 1; transform: scale(1) rotate(0); } 60% { opacity: .85; } to { opacity: 0; transform: scale(1.5) rotate(20deg); } }
  `;
  document.head.appendChild(st);

  const ART = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="none" stroke="var(--press, #fff)" stroke-width="2.6"/><circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>'
    + '<g fill="#fff" stroke="var(--press, #fff)" stroke-width="1"><path d="M50-6 54 2 50 10 46 2Z"/><path d="M50 90 54 98 50 106 46 98Z"/><path d="M-6 50 2 46 10 50 2 54Z"/><path d="M90 50 98 46 106 50 98 54Z"/></g></svg>';

  // fired = false: the press did nothing (cooling down, no target, down): it only sinks
  function press(btn, fired) {
    if (!fired) return;
    btn.classList.remove('flash'); void btn.offsetWidth; btn.classList.add('flash');
    const r = document.createElement('i'); r.className = 'frRing'; r.innerHTML = ART;
    Object.assign(r.style, { left: btn.offsetLeft + 'px', top: btn.offsetTop + 'px', width: btn.offsetWidth + 'px', height: btn.offsetHeight + 'px' });
    if (btn.id === 'frAtk') r.style.opacity = 'var(--op-atk, 1)';
    btn.parentNode.appendChild(r);
    setTimeout(() => r.remove(), 360);      // a timer: a hidden button never ends an animation
  }
  window.FRPress = { press };
})();
