// Reward pop-up (BD2's "REWARD / N type(s) acquired" band): rewardPop([{ img, n, r }]) shows the tiles of what was just received; a tap anywhere closes it.
// img = item picture, n = amount, r = 1-4 rarity diamonds (optional). Classic script, loaded after js/menus/inbox.js; used by js/menus/event.js.
// The band is drawn live on a Canvas 2D (procedural-visual-craft, tier 2): chevron trains slide in from both screen edges to the centre, a flash and a ring of light fire as they meet, a slow pause, then it repeats. A faint chevron field drifts under it; sparkles float. The loop runs only while the pop-up is open.
(function () {
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'rwdOv';
  ov.innerHTML = '<canvas class="rwFx"></canvas><div class="rwBox"><b class="rwT">REWARD</b><span class="rwN"></span><div class="rwBand"><div class="rwRow"></div></div><small>Touch the screen to go to the previous screen.</small></div>';
  $('msgOv').before(ov);
  const cv = ov.querySelector('.rwFx'), cx = cv.getContext('2d'), band = ov.querySelector('.rwBand');
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CYCLE = 5.2, TRAIN = 6, DUR = 1.8, GAP = .15;      // seconds: one loop, chevrons per side, one chevron's trip, stagger
  const rnd = (i, n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  const SP = Array.from({ length: 34 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2), s: .5 + rnd(i, 3), p: rnd(i, 4) * 6.28, v: .015 + rnd(i, 5) * .03 }));
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let raf = 0, t0 = 0;
  function frame(now) {
    if (!ov.classList.contains('on')) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000 * (REDUCE ? .5 : 1), ct = t % CYCLE, W = ov.clientWidth, H = ov.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.shadowBlur = 0; cx.clearRect(0, 0, W, H);
    const r = band.getBoundingClientRect(), o = ov.getBoundingClientRect(), top = r.top - o.top, h = r.height, mid = top + h / 2, C = W / 2;
    if (h < 4) return;
    // light: a bump around each pair's arrival at the centre (the first pair is the strongest)
    let fl = 0; for (let k = 0; k < TRAIN; k++) { const arr = k * GAP + DUR, dt = ct - arr, b = Math.exp(-Math.pow(dt / (dt < 0 ? .4 : .55), 2)) * (k ? .3 : 1); fl = Math.max(fl, b); }
    // band: deep blue, lighter in the middle, darker at its top and bottom edges
    let g = cx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0c3a6a'); g.addColorStop(.5, '#16609f'); g.addColorStop(1, '#0c3a6a');
    cx.fillStyle = g; cx.fillRect(0, top, W, h);
    g = cx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, '#0008'); g.addColorStop(.25, '#0000'); g.addColorStop(.75, '#0000'); g.addColorStop(1, '#0008'); cx.fillStyle = g; cx.fillRect(0, top, W, h);
    cx.save(); cx.beginPath(); cx.rect(0, top, W, h); cx.clip();
    const dp = h * .5, th = h * .42;
    const chev = (x, dir, a, col) => { cx.beginPath(); cx.moveTo(x - dir * dp, top); cx.lineTo(x, mid); cx.lineTo(x - dir * dp, top + h); cx.lineTo(x - dir * (dp + th), top + h); cx.lineTo(x - dir * th, mid); cx.lineTo(x - dir * (dp + th), top); cx.closePath(); cx.globalAlpha = a; cx.fillStyle = col; cx.fill(); };
    const both = (x, a, col) => { chev(x, 1, a, col); chev(W - x, -1, a, col); };
    const S = h * .95, off = (t * h * .1) % S;      // slow base: a faint field drifting toward the centre
    for (let x = -S * 2 + off; x < C - S * .4; x += S) both(x, .11, '#58b4f2');
    cx.shadowColor = '#69c0ff'; cx.shadowBlur = h * .12;
    for (let k = 0; k < TRAIN; k++) {      // the arriving trains
      const u = clamp((ct - k * GAP) / DUR, 0, 1); if (u <= 0 || u >= 1) continue;
      const x0 = -dp - th - h * .2, x1 = C - h * .05, x = x0 + (x1 - x0) * ease(u);
      both(x, (u < .12 ? u / .12 : 1) * (u > .85 ? (1 - u) / .15 : 1) * (.55 + .3 * fl), '#a4dcff');
    }
    cx.restore(); cx.shadowBlur = 0; cx.globalAlpha = 1;
    cx.strokeStyle = '#9bd6ff'; cx.lineWidth = 1.5; cx.shadowColor = '#4aa8ff'; cx.shadowBlur = 8; cx.globalAlpha = .7;      // rim
    cx.beginPath(); cx.moveTo(0, top); cx.lineTo(W, top); cx.moveTo(0, top + h); cx.lineTo(W, top + h); cx.stroke(); cx.shadowBlur = 0; cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'lighter';      // light spills past the band
    const rad = (rr, c0, a) => { const q = cx.createRadialGradient(C, mid, 0, C, mid, rr); q.addColorStop(0, `rgba(${c0},${a})`); q.addColorStop(1, `rgba(${c0},0)`); cx.fillStyle = q; cx.fillRect(C - rr, mid - rr, rr * 2, rr * 2); };
    cx.fillStyle = `rgba(110,190,255,${fl * .14})`; cx.fillRect(0, top, W, h);      // the whole band brightens on arrival
    rad(h * 3.2, '90,180,255', .16 + .1 * Math.sin(t * .9) + fl * .45); rad(h * 1.5, '255,255,255', .03 + fl * .42);
    if (!REDUCE && fl > .02) {
      const sw = Math.max(3, h * .09), sg = cx.createLinearGradient(0, mid - h * 1.4, 0, mid + h * 1.4); sg.addColorStop(0, 'rgba(190,230,255,0)'); sg.addColorStop(.5, `rgba(255,255,255,${fl * .6})`); sg.addColorStop(1, 'rgba(190,230,255,0)'); cx.fillStyle = sg; cx.fillRect(C - sw / 2, mid - h * 1.4, sw, h * 2.8);
      const rt = clamp((ct - DUR) / 1.3, 0, 1); if (rt > 0 && rt < 1) { cx.globalAlpha = (1 - rt) * .85; cx.strokeStyle = '#d4eeff'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(C, mid, W * .02 + W * .38 * ease(rt), h * (.2 + .5 * rt), 0, 0, 6.2832); cx.stroke(); cx.globalAlpha = 1; }
    }
    for (const s of SP) {      // sparkles drift up around the band and twinkle
      const y = mid + (((s.y - t * s.v) % 1 + 1) % 1 - .5) * h * 2.8, a = Math.max(0, .5 + .5 * Math.sin(t * 1.6 + s.p)) * .8, sz = h * .03 * s.s, x = s.x * W;
      cx.globalAlpha = a; cx.fillStyle = '#d6edff'; cx.beginPath(); cx.arc(x, y, sz, 0, 6.2832); cx.fill();
      cx.strokeStyle = '#d6edff'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x - sz * 3, y); cx.lineTo(x + sz * 3, y); cx.moveTo(x, y - sz * 3); cx.lineTo(x, y + sz * 3); cx.stroke();
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  window.rewardPop = list => {
    ov.querySelector('.rwN').textContent = `${list.length} type(s) acquired`;
    ov.querySelector('.rwRow').innerHTML = list.map(t => `<div class="rwTile${t.wide ? ' wide' : ''}"><img src="${t.img}" alt="">${t.r ? `<i>${'<u></u>'.repeat(t.r)}</i>` : ''}${t.n == null ? '' : `<em>${Number(t.n).toLocaleString('en-US')}</em>`}</div>`).join('');
    ov.classList.add('on'); SFX('open_001'); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
  };
  ov.onclick = () => { ov.classList.remove('on'); SFX('close_001'); };
})();
