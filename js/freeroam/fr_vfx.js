// Free Roam, effect flipbooks (FREEROAM 2 and 4): stun chicks, parry, parry warning flash, the Scout's stealth mist, the Warden's heal tick.
// Sheets in assets/fx/, made by the scripts in tools/fx_src/ (mist and parry are stored at half size). Classic script, loaded before freeroam.js.
const FRVfx = (() => {
  const S = {      // cell w, h, columns, frames, fps
    heal_tick: [256, 256, 5, 10, 25], mist_back: [128, 160, 8, 48, 16], mist_front: [128, 160, 8, 48, 16],
    parry: [256, 256, 4, 20, 50], stun_chicks: [512, 256, 4, 24, 20], parry_flash: [512, 256, 4, 16, 50],
  };
  const images = {};
  const image = n => images[n] || (images[n] = Object.assign(new Image(), { src: `assets/fx/${n}.png?v=${VER}` }));
  // frame f of sheet n, w x h with its middle-x at x and its top at y; flip = mirrored
  function put(ctx, n, f, x, y, w, h, flip) {
    const [cw, ch, cols] = S[n], im = image(n);
    if (!im.complete || !im.naturalWidth) return;
    ctx.save(); ctx.translate(x, 0); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(Sheets.pic(im), (f % cols) * cw, Math.floor(f / cols) * ch, cw, ch, -w / 2, y, w, h);
    ctx.restore();
  }
  const loop = n => Math.floor(performance.now() / 1000 * S[n][4]) % S[n][3];
  // over a stunned enemy's head: (x, top) = the top of his head, h = his height
  function stun(ctx, x, top, h) { const w = Math.max(90, h); put(ctx, 'stun_chicks', loop('stun_chicks'), x, top + w * .1 - w / 4, w, w / 2); }
  // the Scout while hidden: call with 'back' before he is drawn and 'front' after. (x, y) = his feet
  function mist(ctx, layer, x, y, h) { const k = h / 218, n = 'mist_' + layer; put(ctx, n, loop(n), x, y - 285 * k, 256 * k, 320 * k); }
  // left = seconds left of the Warden's tick (TICK when it starts); the second side follows a moment later
  const TICK = .5;
  function heal(ctx, left, x, y, h) {
    if (!(left > 0)) return;
    const s = h * 1.8;
    [0, .1].forEach((late, i) => { const f = Math.floor((TICK - left - late) * S.heal_tick[4]); if (f >= 0 && f < S.heal_tick[3]) put(ctx, 'heal_tick', f, x, y - h / 2 - s / 2, s, s, i === 1); });
  }
  // a parry at (x, y); t = seconds since; flip = the attacker is on the left
  const PARRY = .4;
  function parry(ctx, x, y, t, sc, flip) { const f = Math.floor(t * S.parry[4]), s = 240 * sc; if (f >= 0 && f < S.parry[3]) put(ctx, 'parry', f, x, y - s / 2, s, s, flip); }
  // the warning flash, t = seconds since the window opened, w = half its width
  function flash(ctx, x, y, t, w) { const f = Math.floor(t * S.parry_flash[4]); if (f >= 0 && f < S.parry_flash[3]) put(ctx, 'parry_flash', f, x, y - w / 2, w * 2, w); }
  return { sheets: () => Object.keys(S).map(image), stun, mist, heal, parry, flash, TICK, PARRY };
})();
