// The parts of the Smite that must reach past a flipbook's box (GAME_DESIGN 15): the soft rays of light and the screen flash.
// Used by scene.js (battles) and freeroam.js. Loaded before both.
(function () {
  let rays = null;
  function sprite() {                       // a half fan of soft beams, origin at the bottom middle; fades out before its edge
    const c = Object.assign(document.createElement('canvas'), { width: 1000, height: 500 }), g = c.getContext('2d');
    const fade = g.createRadialGradient(500, 500, 20, 500, 500, 500);
    fade.addColorStop(0, 'rgba(255,205,100,.34)'); fade.addColorStop(.55, 'rgba(255,175,50,.13)'); fade.addColorStop(1, 'rgba(255,160,40,0)');
    g.fillStyle = fade;
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i + .5) / 26 * Math.PI + Math.sin(i * 12.9) * .05, w = .018 + .03 * Math.abs(Math.sin(i * 7.3));
      for (const k of [1, 2.2]) {          // twice, the wider one softens the edges
        g.beginPath(); g.moveTo(500, 500);
        g.lineTo(500 + 700 * Math.cos(a - w * k), 500 + 700 * Math.sin(a - w * k));
        g.lineTo(500 + 700 * Math.cos(a + w * k), 500 + 700 * Math.sin(a + w * k));
        g.fill();
      }
    }
    return c;
  }
  // a = seconds since the hit; (x, y) = the point struck; vw x vh = the view to light up
  function draw(ctx, judge, a, x, y, vw, vh) {
    if (a < 0 || a > 1.5) return;
    ctx.save();
    const glow = Math.min(1, 1.5 - a * 1.05) * (judge ? 1 : .5);
    if (glow > 0) {
      const w = vw * (judge ? 2.4 : 1.6);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = glow;
      ctx.drawImage(rays || (rays = sprite()), x - w / 2, y - w / 2, w, w / 2);
    }
    const flash = (judge ? .55 : .28) * (1 - a / (judge ? .3 : .18));
    if (flash > 0) {
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = flash;
      ctx.fillStyle = '#fff0c0'; ctx.fillRect(-20, -20, vw + 40, vh + 40);
    }
    ctx.restore();
  }
  // the Judgement's hard shafts (tools/fx_src/judgement_rays.py); u = screen px per flipbook px, a as above
  let hard = null;
  function shafts(ctx, a, x, y, u) {
    if (!hard) { hard = new Image(); hard.src = 'assets/fx/judgement_rays.webp?v=' + VER; }
    const q = Math.max(0, Math.min(1, (a * .75 - .1) / 1));
    if (a < 0 || q >= 1 || !hard.complete || !hard.naturalWidth) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5 * (1 - q * q * (3 - 2 * q));
    ctx.drawImage(hard, x - 300 * u, y - 300 * u, 600 * u, 300 * u);
    ctx.restore();
  }
  // seconds from the cast to the hit: frame 21 and frame 39 of the two 24 fps sheets
  window.SmiteFX = { draw, shafts, HIT: { smite: 21 / 24, judge: 39 / 24 } };
})();
