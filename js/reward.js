// Reward pop-up (BD2's "REWARD / N type(s) acquired" band): rewardPop([{ img, n, r }]) shows the tiles of what was just received; a tap anywhere closes it.
// img = item picture, n = amount, r = 1-4 rarity diamonds (optional). Classic script, loaded after js/inbox.js; used by js/event.js.
(function () {
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'rwdOv';
  ov.innerHTML = '<div class="rwBox"><b class="rwT">REWARD</b><span class="rwN"></span><div class="rwBand"><div class="rwRow"></div></div><small>Touch the screen to go to the previous screen.</small></div>';
  $('msgOv').before(ov);
  window.rewardPop = list => {
    ov.querySelector('.rwN').textContent = `${list.length} type(s) acquired`;
    ov.querySelector('.rwRow').innerHTML = list.map(t => `<div class="rwTile"><img src="${t.img}" alt="">${t.r ? `<i>${'<u></u>'.repeat(t.r)}</i>` : ''}<em>${Number(t.n).toLocaleString('en-US')}</em></div>`).join('');
    ov.classList.add('on'); SFX('open_001');
  };
  ov.onclick = () => { ov.classList.remove('on'); SFX('close_001'); };
})();
