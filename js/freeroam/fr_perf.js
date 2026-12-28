// Performance test (Debug): runs Free Roam with one thing switched off at a time and lists the FPS.
(function () {
  const WARM = 1.5, RUN = 4, native = window.requestAnimationFrame.bind(window);
  // [name, enemies, switch]
  const CASES = [['Normal, 10 enemies', 10], ['Menu hidden and paused', 10, 'menu'], ['No background', 10, 'bg'], ['No characters', 10, 'chars'],
    ['No effects', 10, 'fx'], ['No buttons or HUD', 10, 'hud'], ['Nothing drawn', 10, 'draw'], ['0 enemies', 0], ['3 enemies', 3], ['6 enemies', 6],
    ['10 frozen (game logic off)', 10, 'freeze'], ['10 active, enemies not drawn', 10, 'unseen']];
  let o = null, box = null, i = -1, since = 0, last = 0, frames = 0, slow = 0, js = 0, out = [], held = null;
  const f = {};

  function menu(off) {
    const wrap = document.getElementById('wrap');
    if (off && !held) {
      held = [];
      window.requestAnimationFrame = cb => { held.push(cb); return 0; };
      if (wrap) wrap.style.display = 'none';
    } else if (!off && held) {
      window.requestAnimationFrame = native;
      held.forEach(cb => native(cb)); held = null;
      if (wrap) wrap.style.display = '';
    }
  }
  function apply() {
    const c = CASES[i];
    for (const k in f) delete f[k];
    if (c[2]) f[c[2]] = true;
    menu(!!f.menu);
    o.root.classList.toggle('noHud', !!f.hud);
    o.crowd(c[1]);
    since = last = frames = slow = js = 0;
    box.firstChild.textContent = `Testing ${i + 1}/${CASES.length}: ${c[0]}. Don't touch.`;
  }
  function end() {
    i = -1; for (const k in f) delete f[k];
    menu(false); o.root.classList.remove('noHud'); o.restore();
  }
  function close() { if (i >= 0) end(); if (box) box.remove(); box = null; }
  // once per frame from the Free Roam loop; ms = time its own code took
  function tick(ts, ms) {
    if (i < 0) return;
    o.refill();
    if (!since) since = ts;
    if (ts - since < WARM * 1000) return;
    if (last) { frames++; js += ms; if (ts - last > 20) slow++; }
    last = ts;
    const t = ts - since - WARM * 1000;
    if (t < RUN * 1000 || !frames) return;
    out.push(`<tr><td>${CASES[i][0]}</td><td>${Math.round(frames * 1000 / t)}</td><td>${Math.round(100 * slow / frames)}%</td><td>${(js / frames).toFixed(1)}</td></tr>`);
    if (++i < CASES.length) return apply();
    end();
    box.style.background = 'rgba(10,8,6,.94)';
    box.firstChild.innerHTML = `Graphics ${FRGfx.low() ? 'Low' : 'High'}, ${o.size()}<table style="margin:4px auto;border-spacing:10px 0;text-align:left"><tr><th>Test</th><th>FPS</th><th>Slow frames</th><th>Code ms</th></tr>${out.join('')}</table>`;
    box.lastChild.textContent = 'Close';
  }
  function start() {
    if (!o || box) return;
    box = document.createElement('div'); box.className = 'frPerf';
    box.style.cssText = 'position:absolute;inset:0;z-index:50;overflow:auto;text-align:center;color:#fff;font:600 12px system-ui;text-shadow:0 1px 2px #000;padding:56px 8px 8px;touch-action:pan-y';
    box.innerHTML = '<div></div><button type="button" style="margin-top:6px;padding:6px 18px">Stop</button>';
    box.lastChild.onclick = close;
    o.root.appendChild(box);
    if (o.shared()) { box.firstChild.textContent = 'Leave the two-player game first.'; box.lastChild.textContent = 'Close'; return; }
    out = []; i = 0; apply();
  }
  window.FRPerf = { f, mount: h => { o = h; }, start, close, tick, raf: cb => native(cb) };
})();
