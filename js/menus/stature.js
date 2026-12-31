// Height chart for the selected hero screen: every body is drawn to its listed height, feet on one line.
// The height is head-to-feet (CPROF `ht`, its first number). Ears, horns, hats, weapons, beasts and thrones don't count and may run off the screen.
// `body` (a hero's or costume's entry) = [head top, feet, body centre]: head and feet as % of the picture's height, centre as a share of its width. A new picture needs a line (without one it keeps the plain fit).
// Seated, kneeling and crouching art gets the head value it would have standing (it can be below 0).
// Classic script, loaded after js/menus/heroview.js.
(function () {
  const BODY = { 'tap/ph_raven': [26, 99.5, .54] };      // tap art; the others are `body` in js/data/heroes.js
  allHeroes().forEach(h => costumesOf(h).forEach((c, i) => { const b = c.body || (i === 0 && h.body); if (b) BODY[c.art || h.spr] = b; }));
  const NO_HT = 150;                       // a costume whose height is not a number (Skitter)
  const MID = 170, SOFT = .7, TALLEST = 215;      // differences are softened: shown = MID + (height - MID) x SOFT
  const BIG = .86, FLOOR = .02, CENTRE = .35;     // the tallest body fills BIG of the screen; feet FLOOR above the bottom; body centre across the page
  const soft = h => MID + (h - MID) * SOFT;
  const img = $('hsArt'), page = $('p-hero');
  const PROPS = ['left', 'top', 'bottom', 'width', 'height', 'maxWidth', 'transform', 'objectFit'];

  function fit() {
    const m = (img.getAttribute('src') || '').match(/portraits\/(?:alt\/)?((?:tap\/)?\w+)\./);
    const art = m && m[1], name = art && art.replace('tap/', ''), b = art && !img.classList.contains('cg') && (BODY[art] || BODY[name]);
    img.classList.toggle('stature', !!b);
    if (!b) { PROPS.forEach(p => img.style[p] = ''); return; }
    const W = page.clientWidth, H = page.clientHeight, over = parseFloat(getComputedStyle(page).borderTopWidth) || 0, F = H + over;
    if (!W || !img.naturalWidth) return;
    const cm = parseInt((CPROF[name.replace('ph_', '')] || {}).ht, 10) || NO_HT;
    const h = F * BIG * soft(cm) / soft(TALLEST) / ((b[1] - b[0]) / 100), w = h * img.naturalWidth / img.naturalHeight;
    Object.assign(img.style, { width: w + 'px', height: h + 'px', maxWidth: 'none', objectFit: 'fill', transform: 'none', bottom: 'auto',
      left: (W * CENTRE - w * b[2]) + 'px', top: (H - F * FLOOR - h * b[1] / 100) + 'px' });
  }
  img.addEventListener('load', fit);
  new MutationObserver(fit).observe(img, { attributes: true, attributeFilter: ['src'] });
  new ResizeObserver(fit).observe(page);
  window.statureFit = fit;
})();
