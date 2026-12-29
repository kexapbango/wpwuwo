// The press effect of Attack, Skill and Dash (FRPress): the button sinks, flashes and, when the press fired, sends out a ring
// shaped like the frame on the attack art. Colour: --press on #frBtns (the hero's `fxColor`, set by menus/controls.js).
// Attack's flash and ring follow its opacity (--op-atk). Classic script, loaded before freeroam.js.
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
