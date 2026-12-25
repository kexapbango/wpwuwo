// Tap art: a second picture for some costumes, toggled by tapping the art on the hero screen and the main menu.
// S.tapOn = { <art name>: true }; S.tapMode = 'orig' | 'tap' | unset (as tapped). Files: assets/portraits/tap/<name>.webp
const TAP_ART = ['ph_raven', 'ph_hollow', 'ph_sister'];
const TAP_K = { ph_raven: 1.317 };      // tap pictures on a taller canvas: drawn this much bigger, feet in place, so the person keeps his size
const tapArt = n => TAP_ART.includes(n) && (S.tapMode === 'tap' || (S.tapMode !== 'orig' && !!(S.tapOn || {})[n])) ? `assets/portraits/tap/${n}.webp?v=${VER}` : portrait(n);
const tapCan = n => TAP_ART.includes(n) && !S.tapMode;
function tapShow(el, n) {      // puts the art of `n` on the image and makes it tappable if it has tap art
  const src = tapArt(n); el.dataset.art = n; el.classList.toggle('tappable', tapCan(n));
  if (el.getAttribute('src') !== src) el.src = src;
  const k = src.includes('/tap/') && TAP_K[n]; el.classList.toggle('zoom', !!k); el.style.setProperty('--k', k || 1);
  if (TAP_ART.includes(n)) new Image().src = `assets/portraits/tap/${n}.webp?v=${VER}`;      // preload, so the first tap does not blink
}
async function tapFade(el, n) {      // a quarter-second crossfade from the old picture to the new one
  const old = el.cloneNode(); old.classList.remove('tappable'); old.style.pointerEvents = 'none';
  const next = new Image(); next.src = tapArt(n); try { await next.decode(); } catch (e) {}
  if (el.dataset.art !== n) return;
  el.after(old); tapShow(el, n);
  el.animate([{ opacity: 0 }, { opacity: 1 }], 250);
  old.animate([{ opacity: 1 }, { opacity: 0 }], 250).onfinish = () => old.remove();
}
document.addEventListener('click', e => {
  const el = e.target.closest('img.tappable'); if (!el) return;
  const n = el.dataset.art; S.tapOn = S.tapOn || {}; S.tapOn[n] = !S.tapOn[n]; save(); SFX('click_001'); tapFade(el, n);
});
