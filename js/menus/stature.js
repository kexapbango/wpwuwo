// Height chart for the selected hero screen: every body is drawn to its listed height, feet on one line.
// The height is head-to-feet (CPROF `ht`, its first number). Ears, horns, hats, weapons, beasts and thrones don't count and may run off the screen.
// BODY[art name] = [head top, feet, body centre]: head and feet as % of the picture's height, centre as a share of its width. A new picture needs a line (without one it keeps the plain fit).
// Seated, kneeling and crouching art gets the head value it would have standing (it can be below 0).
// Classic script, loaded after js/menus/herosel.js.
(function () {
  const BODY = {
    ranger1: [9, 99, .40], ranger2: [10, 99.5, .58], ranger3: [5, 99, .49], dark_oracle3: [2, 99.5, .55],
    ph_gmd: [8, 98.5, .50], ph_gmd2: [7, 92, .40], ph_astro: [6.5, 96.5, .61], ph_blood: [12, 96.5, .55], ph_carni: [27, 94, .51],
    ph_debala: [16, 97, .50], ph_marug: [25, 95, .45], ph_ronin: [11.5, 98, .48], ph_ronin2: [-4, 93, .42],
    ph_fox: [11.5, 97.5, .50], ph_fox2: [12, 96, .45], ph_fox3: [10.5, 97.5, .50],
    ph_raven: [2, 99, .555], 'tap/ph_raven': [26, 99.5, .54], ph_raven2: [2, 98, .555],
    ph_hollow: [6, 99.5, .475], ph_hollow2: [9, 98, .50], ph_hollow3: [8, 98, .50],
    ph_scholar: [6.5, 97, .50], ph_rain: [9, 97, .50], ph_rain2: [-10, 96, .43],
    ph_alch: [4, 97.5, .41], ph_alch2: [35.5, 97.5, .51], ph_nun: [5.5, 97, .55], ph_sister: [13.5, 97, .43],
    ph_robot: [3.5, 97.5, .50], ph_robot2: [2, 97, .52], ph_hare: [16, 97.5, .47],
  };
  HEROES.forEach(h => h.body && (BODY[h.spr] = h.body));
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
