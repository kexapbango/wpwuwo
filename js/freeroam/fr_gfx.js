// Graphics level (High / Low, kept per device, not in the save), the soft glow sprites and the FPS counter.
(function () {
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let low = get('wb_gfx') === 'low', counter = null, frames = 0, since = 0;
  const halos = {};
  // a soft oval of one colour, drawn once (64 x 64 x 4 = 16 KB each) and stretched
  function halo(ctx, color, x, y, w, h) {
    let c = halos[color];
    if (!c) {
      c = halos[color] = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
      const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    }
    ctx.drawImage(c, x - w / 2, y - h / 2, w, h);
  }
  // Low: a pulsing ring under the feet in place of tinting the whole body
  function ring(ctx, color, a, x, y, sc) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, 110 * sc, 30 * sc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  function tick(ts) {
    if (!counter) return;
    frames++;
    if (ts - since >= 500) { counter.textContent = Math.round(frames * 1000 / (ts - since)) + ' FPS'; frames = 0; since = ts; }
  }
  function fps(root) {
    if (counter) { counter.remove(); counter = null; return false; }
    counter = document.createElement('div');
    counter.style.cssText = 'position:absolute;left:12px;top:96px;z-index:4;pointer-events:none;color:#fff;font:700 13px system-ui;text-shadow:0 1px 2px #000';
    root.appendChild(counter); return true;
  }
  window.FRGfx = { low: () => low, set: v => { low = v === 'low'; put('wb_gfx', low ? 'low' : ''); }, halo, ring, tick, fps };
})();
