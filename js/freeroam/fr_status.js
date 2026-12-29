// Free Roam, the effect icons of enemies (FREEROAM 2): a row of round icons, one per effect on him, drawn under his HP bar; the Boar King's sit under his bar at the top.
// Icons and colours come from EFFECTS / EFF_IC (js/data/effects.js). Classic script, loaded before freeroam.js.
const FRStatus = (() => {
  const LIST = [['parryT', 'parried'], ['stunT', 'foeStun'], ['vulnT', 'vuln'], ['paraT', 'para'], ['blindT', 'blind'], ['tauntT', 'taunted'], ['slowT', 'slow'], ['burn', 'burn']];
  const on = (tg, k) => k === 'burn' ? !!tg.burn : k === 'slowT' ? tg.slowT > 0 && tg.slow > 0 : tg[k] > 0;
  const of = tg => LIST.filter(([k]) => on(tg, k)).map(([k, id]) => ({ e: EFFECTS[id], d: EFF_IC[EFFECTS[id].ic], n: k === 'burn' ? tg.burn.n : 0 }));
  const paths = {};
  // the row centred on x, its top at y; z = the camera zoom, so the icons keep one size on screen
  function draw(ctx, tg, x, y, z) {
    const l = of(tg); if (!l.length) return;
    const r = 8.5 / z, step = 19 / z;
    ctx.save(); ctx.textAlign = 'center';
    l.forEach((s, i) => {
      const cx = x + (i - (l.length - 1) / 2) * step, cy = y + r;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = 'rgba(18,13,9,.82)'; ctx.fill(); ctx.lineWidth = 1.2 / z; ctx.strokeStyle = s.e.col; ctx.stroke();
      ctx.save(); ctx.translate(cx - r * .7, cy - r * .7); ctx.scale(r * .07, r * .07); ctx.fillStyle = s.e.col; ctx.fill(paths[s.d] || (paths[s.d] = new Path2D(s.d))); ctx.restore();
      if (s.n) { ctx.font = '900 ' + 9 / z + 'px system-ui, sans-serif'; ctx.lineWidth = 2.5 / z; ctx.strokeStyle = '#1b120d'; ctx.strokeText(s.n, cx + r * .8, cy + r); ctx.fillStyle = '#fff'; ctx.fillText(s.n, cx + r * .8, cy + r); }
    });
    ctx.restore();
  }
  const html = tg => of(tg).map(s => `<span style="color:${s.e.col}" title="${s.e.n}"><svg viewBox="0 0 20 20"><path d="${s.d}"/></svg>${s.n ? `<small>${s.n}</small>` : ''}</span>`).join('');
  return { draw, html, of };
})();
