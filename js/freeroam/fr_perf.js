// Performance test (Debug): runs Free Roam with one thing switched off at a time and lists the FPS.
(function () {
  const WARM = 1.5, RUN = 4, native = window.requestAnimationFrame.bind(window);
  // [name, enemies, switch]
  const CASES = [['Normal, 10 enemies', 10], ['Menu hidden and paused', 10, 'menu'], ['No background', 10, 'bg'], ['No characters', 10, 'chars'],
    ['No effects', 10, 'fx'], ['No buttons or HUD', 10, 'hud'], ['Nothing drawn', 10, 'draw'], ['0 enemies', 0], ['3 enemies', 3], ['6 enemies', 6],
    ['10 frozen (game logic off)', 10, 'freeze'], ['10 active, enemies not drawn', 10, 'unseen'],
    ['10 enemies, hero idle', 10, 'idle']];
  const CASTS = [.3, 2, 3.8];      // seconds into each run
  let o = null, box = null, i = -1, since = 0, last = 0, frames = 0, slow = 0, js = 0, out = [], held = null, prev = 0, longest = 0, skip = 0, casts = 0, deaths = 0, due = 0, first = 0;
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
    since = last = frames = slow = js = prev = longest = casts = due = deaths = 0; skip = 2;
    box.firstChild.textContent = `Testing ${i + 1}/${CASES.length}: ${c[0]}. Keep a finger moving on the screen.`;
  }
  function end() {
    i = -1; for (const k in f) delete f[k];
    menu(false); o.root.classList.remove('noHud'); o.restore();
  }
  function close() { if (i >= 0) end(); if (box) box.remove(); box = null; }
  // before each step: hold the enemies in reach and alive, attack, and cast at the same moments
  function drive(ts) {
    if (i < 0) return;
    deaths += o.pin();
    if (f.idle || !since) return;
    const t = (ts - since) / 1000, at = CASTS[due];
    if (t < at || due >= CASTS.length) return o.attack();
    if (o.cast()) { casts++; due++; } else if (t > at + .8) due++;      // no skill, or it cannot be cast: go on attacking
  }
  // once per frame from the Free Roam loop; ms = time its own code took
  function tick(ts, ms) {
    if (i < 0) return;
    o.refill();
    if (!since) since = ts;
    if (skip) skip--; else if (prev) longest = Math.max(longest, ts - prev);      // the two frames that place the enemies are left out
    prev = ts;
    if (ts - since < WARM * 1000) { if (!i) first = longest; return; }
    if (last) { frames++; js += ms; if (ts - last > 20) slow++; }
    last = ts;
    const t = ts - since - WARM * 1000;
    if (t < RUN * 1000 || !frames) return;
    out.push(`<tr><td>${CASES[i][0]}</td><td>${Math.round(frames * 1000 / t)}</td><td>${Math.round(100 * slow / frames)}%</td><td>${(js / frames).toFixed(1)}</td><td>${Math.round(longest)}</td><td>${casts}</td><td>${deaths}</td></tr>`);
    if (++i < CASES.length) return apply();
    end();
    box.style.background = 'rgba(10,8,6,.94)';
    box.firstChild.innerHTML = `Graphics ${FRGfx.low() ? 'Low' : 'High'}, ${o.size()}<table style="margin:4px auto;border-spacing:10px 0;text-align:left"><tr><th>Test</th><th>FPS</th><th>Slow frames</th><th>Code ms</th><th>Longest ms</th><th>Casts</th><th>Deaths</th></tr>${out.join('')}</table>First attack and cast: longest frame ${Math.round(first)} ms`;
    box.style.touchAction = 'pan-y';
    box.lastChild.textContent = 'Close';
  }
  function start() {
    if (!o || box) return;
    box = document.createElement('div'); box.className = 'frPerf';
    box.style.cssText = 'position:absolute;inset:0;z-index:50;overflow:auto;text-align:center;color:#fff;font:600 12px system-ui;text-shadow:0 1px 2px #000;padding:56px 8px 8px;touch-action:none';
    box.innerHTML = '<div></div><button type="button" style="margin-top:6px;padding:6px 18px">Stop</button>';
    box.lastChild.onclick = close;
    o.root.appendChild(box);
    if (o.shared()) { box.firstChild.textContent = 'Leave the two-player game first.'; box.lastChild.textContent = 'Close'; return; }
    out = []; i = 0; apply();
  }
  window.FRPerf = { f, mount: h => { o = h; }, start, close, drive, tick, raf: cb => native(cb) };
})();
// Live readout (Debug): FPS and code time while you play, and the three worst half seconds (longest frame first) with what was going on.
(function () {
  let box = null, o = null, since = 0, last = 0, n = 0, logic = 0, draw = 0, long = 0, seen = {}, worst = [];
  const clear = () => { since = last = n = logic = draw = long = 0; seen = {}; };
  const line = w => `${w.fps} FPS (longest frame ${w.long} ms) · code: logic ${w.logic}, drawing ${w.draw} ms<br>&nbsp;&nbsp;${w.what}`;
  const names = s => Object.keys(s).filter(k => s[k] && k !== 'enemies').map(k => s[k] > 1 ? `${k} ${s[k]}` : k).join(', ');
  function toggle() {
    if (box) { box.remove(); box = null; return false; }
    box = document.createElement('div'); box.className = 'frLive';
    box.style.cssText = 'position:absolute;left:12px;top:118px;z-index:4;padding:3px 6px;background:rgba(0,0,0,.6);border-radius:6px;color:#fff;font:600 11px system-ui';
    box.textContent = 'Live readout: play normally. Tap here to reset.';
    box.onclick = () => { worst = []; clear(); };
    o.root.appendChild(box); worst = []; clear(); return true;
  }
  // once per frame; a, b = ms of logic and drawing
  function tick(ts, a, b, paused) {
    if (!box) return;
    if (paused || document.hidden) return clear();
    if (!last) { since = last = ts; return; }
    long = Math.max(long, ts - last); last = ts; n++; logic += a; draw += b;
    const now = o.info();
    for (const k in now) seen[k] = Math.max(seen[k] || 0, now[k]);
    if (ts - since < 500) return;
    const w = { fps: Math.round(n * 1000 / (ts - since)), long: Math.round(long), logic: (logic / n).toFixed(1), draw: (draw / n).toFixed(1),
      what: `${seen.enemies} enemies; ${names(seen) || 'no effects'}` };
    if (w.fps < 55 || w.long > 40) worst = [...worst, w].sort((x, y) => y.long - x.long || x.fps - y.fps).slice(0, 3);
    box.innerHTML = `Now ${line(w)}<br><b>Worst: under 55 FPS or a frame over 40 ms</b> (${FRGfx.low() ? 'Low' : 'High'})<br>${worst.map(line).join('<br>') || 'none yet'}`;
    since = ts; n = logic = draw = long = 0; seen = {};
  }
  window.FRLive = { mount: h => { o = h; }, toggle, tick, on: () => !!box };
})();
