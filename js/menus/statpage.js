// Stats page (page p-hstats): Combat Power on top, every stat of the viewed hero down the left (total, gold gain over his base stats, ?), his domain, role, attack type and range on the right. Opened by the ? on the hero screen: openHeroStats().
// Classic script, loaded after js/menus/growth.js and before js/menus/herosel.js.
(function () {
  // Combat Power [DRAFT]: the geometric mean of offense (the stronger attack x expected crit) and durability (HP over the share that gets through DEF / MDEF), x10. Display only.
  window.combatPower = h => {
    const b = heroBase(h), bl = x => x / (x + kNow()), off = Math.max(b.atk, b.mp) * (1 + Math.min(1, b.crit) * (b.critDmg - 1)),
      dur = b.maxhp / Math.max(.05, 1 - (bl(b.def) + bl(b.mdef)) / 2);
    return Math.round(10 * Math.sqrt(off * dur));
  };
  // Small line icons (24 x 24, drawn in the page text colour); a stat without one gets a dot.
  const ICON = {
    maxhp: '<path d="M12 20.5S4 15.6 4 9.8A4.3 4.3 0 0112 7.3a4.3 4.3 0 018 2.5c0 5.8-8 10.7-8 10.7z"/>',
    atk: '<path d="M5 19L19 5M15 5h4v4M7 13l4 4M4 20l3-3"/>',
    mp: '<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
    def: '<path d="M12 3l8 3v6c0 4.8-3.4 7.8-8 9-4.6-1.2-8-4.2-8-9V6z"/>',
    mdef: '<path d="M12 3l8 3v6c0 4.8-3.4 7.8-8 9-4.6-1.2-8-4.2-8-9V6z"/><path d="M12 8.5l1.3 2.7 2.7 1.3-2.7 1.3L12 16.5l-1.3-2.7L8 12.5l2.7-1.3z"/>',
    crit: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    critDmg: '<path d="M12 2l2.6 6.4L21 9.2l-5 4.4 1.6 7.4L12 17l-5.6 4 1.6-7.4-5-4.4 6.4-.8z"/>',
    spd: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    aspd: '<path d="M4 6l6 6-6 6M13 6l6 6-6 6"/>',
    pen: '<path d="M3 12h12M11 7l5 5-5 5M20 4v16"/>',
    dodge: '<path d="M3 8h10a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7"/>',
    hero: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
    range: '<path d="M3 12h15M13 6l6 6-6 6"/>',
    cp: '<path d="M4 4l16 16M20 4L4 20M4 4h4M4 4v4M20 4h-4M20 4v4"/>',
  };
  const ico = k => `<svg class="si" viewBox="0 0 24 24">${ICON[k] || '<circle cx="12" cy="12" r="3" class="dot"/>'}</svg>`;
  window.statIcon = ico;      // the Gear tab puts the same icons on its stat rows
  // text of the ? bubbles on this page (stats use their own entry in STATS)
  window.STAT_EXTRA = {
    cp: { k: 'cp', n: 'Combat Power', d: 'A rough strength number, display only: 10 x the square root of (offense x durability). Offense is the stronger of ATK and Magic Power x (1 + crit chance x (crit damage - 1)). Durability is HP / the share of damage that gets through DEF and MDEF.' },
    hero: { k: 'hero', n: 'Hero', d: 'The hero shown on this page. Viewing a hero does not make him the active one.' },
    dom: { k: 'dom', n: 'Domain', d: 'What the hero\'s power acts on: Matter, Biology, Electromagnetism, Mechanics, Energy & Thermodynamics or Spacetime. A second domain, if he has one, follows the first. No damage rule uses it yet.' },
    role: { k: 'role', n: 'Role', d: 'What the hero does in a fight.' },
    atk: { k: 'atk', n: 'Attack', d: 'Whether the basic attack hits as Physical (blocked by DEF), Magical (blocked by MDEF) or Hybrid.' },
    range: { k: 'range', n: 'Range', d: 'Ranged heroes attack from the back line; melee heroes step in.' },
  };
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-hstats';
  pg.innerHTML = '<h2>Stats</h2><div id="sCP" data-k="cp"></div><div id="sStats"></div><div id="sSide"></div>';
  $('p-shop').before(pg);
  const q = () => '<button class="sq" tabindex="-1" aria-label="What this is">?</button>';
  function baseNow(h) {          // his base at his current level: everything above it is the gold gain
    const p = heroRaw(h), lv = lvOf(h); p.maxhp *= (lv + 5) / 6; p.atk *= (lv + 10) / 11; p.mp *= (lv + 10) / 11; return p;
  }
  function render() {
    const h = viewedHero(), b = heroBase(h), role = (ROLES[h.role] || {}).n || '';
    const cp = combatPower(h).toLocaleString('en-US'); $('sCP').dataset.v = cp;
    $('sCP').innerHTML = `<span>Combat Power</span>${ico('cp')}<b>${cp}</b>${q()}`;
    $('sStats').innerHTML = statList(b, h, baseNow(h)).map(([g, l]) => `<i class="sg">${g}</i>` + l.map(r => { const pc = r.pen && penCell(r);      // Penetration: penCell (adventure.js)
      return `<p class="sr${r.z ? ' z' : ''}${pc && pc.ic ? ' ' + pc.ic : ''}"${pc && pc.ic === 'cy' ? ` style="${penDelay()}"` : ''} data-k="${r.k}" data-v="${r.v}"${r.t ? ` data-t="${r.t}"` : ''}>${ico(r.k)}<span>${r.s.n}</span><b${pc && pc.c ? ` class="${pc.c}"` : ''}>${pc ? pc.h : r.v}</b><em${pc && pc.c === 'cy' ? ' class="cy"' : ''}>${pc ? pc.gain : r.gs ? '(' + r.gs + ')' : ''}</em>${q()}</p>`; }).join('')).join('');
    const row = (k, i, n, v, cls) => `<p class="sr" data-k="${k}" data-v="${v.replace(/<[^>]*>/g, '')}">${i}<span>${n}</span><b${cls ? ` class="${cls}"` : ''}>${v}</b>${q()}</p>`;
    const at = b.atype === 'mag' ? 'Magical' : b.atype === 'hyb' ? 'Hybrid' : 'Physical';
    $('sSide').innerHTML = row('hero', ico('hero'), 'Hero', h.name) + row('dom', domIcons(h) || ico('hero'), 'Domain', domNames(h) || 'None', 'gold') + row('role', ico('hero'), 'Role', role)
      + row('atk', ico(b.atype === 'mag' ? 'mp' : 'atk'), 'Attack', at) + row('range', ico('range'), 'Range', h.ranged ? 'Ranged' : 'Melee');
    $('sStats').scrollTop = 0;
  }
  window.openHeroStats = () => {
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-hstats'));
    render(); SFX('click_001');
  };
})();
