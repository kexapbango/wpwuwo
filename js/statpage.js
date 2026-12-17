// Stats page (page p-hstats): every stat of the viewed hero, plus his element, role, attack type and range. Opened by the ? on the hero screen: openHeroStats().
// Classic script, loaded after js/growth.js and before js/herosel.js.
(function () {
  // Combat Power [DRAFT]: the geometric mean of offense (the stronger attack x expected crit) and durability (HP over the share that gets through DEF / MDEF), x10. Display only.
  window.combatPower = h => {
    const b = heroBase(h), bl = x => x / (x + kNow()), off = Math.max(b.atk, b.mp) * (1 + Math.min(1, b.crit) * (b.critDmg - 1)),
      dur = b.maxhp / Math.max(.05, 1 - (bl(b.def) + bl(b.mdef)) / 2);
    return Math.round(10 * Math.sqrt(off * dur));
  };
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-hstats';
  pg.innerHTML = '<h2>Stats</h2><div id="sStats" class="statsheet"></div><div id="sSide"></div>';
  $('p-shop').before(pg);
  function render() {
    const h = viewedHero(), b = heroBase(h), role = (ROLES[h.role] || {}).n || '';
    $('sStats').innerHTML = statSheet(b, h);
    const row = (n, v) => `<p><span>${n}</span><b>${v}</b></p>`;
    $('sSide').innerHTML = row('Combat Power', combatPower(h).toLocaleString('en-US')) + row('Hero', h.name) + row('Element', elIcon(h.el) + elName(h.el)) + row('Role', role)
      + row('Attack', b.atype === 'mag' ? 'Magical' : b.atype === 'hyb' ? 'Hybrid' : 'Physical') + row('Range', h.ranged ? 'Ranged' : 'Melee');
  }
  window.openHeroStats = () => {
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-hstats'));
    render(); SFX('click_001');
  };
})();
