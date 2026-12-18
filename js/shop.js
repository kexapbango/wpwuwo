// Shop screen (page p-shop): the goods are the three mushrooms for now (EXP items, MUSH in data.js). Tap a card to buy one.
// Classic script, loaded after js/bagpage.js (it uses MK, S, spend, save, showStats, GSFX).
(function () {
  const pg = $('p-shop'), grid = $('sGrid'), on = () => pg.classList.contains('on');
  function draw() {
    grid.innerHTML = MK.map(k => `<button class="sc buy" data-k="${k}" ${S.coins < MUSH[k].price ? 'disabled' : ''} aria-label="Buy ${MUSH[k].name}"><img src="${MUSH[k].icon}?v=${VER}" alt=""><b>${MUSH[k].name}</b><small>+${MUSH[k].xp} EXP<br>Owned ${S.mush[k].toLocaleString('en-US')}</small><em>${MUSH[k].price.toLocaleString('en-US')} coins</em></button>`).join('') + '<div class="sc"></div>'.repeat(5);
    $('sSpeech').innerHTML = `Mushrooms for your heroes' growth.`;
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('.buy'); if (!b || b.disabled) return;
    const m = MUSH[b.dataset.k]; if (S.coins < m.price) return;
    spend(m.price); S.mush[b.dataset.k]++; GSFX('coin'); save(); showStats(); draw();
  });
  new MutationObserver(() => { if (on()) draw(); }).observe(pg, { attributes: true, attributeFilter: ['class'] });
})();
