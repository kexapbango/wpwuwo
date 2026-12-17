// Elements: Water, Fire, Wind, Dark, Light. Display only for now (icon, name, colour); no damage rule reads them yet (GAME_DESIGN 16).
// HEROES[].el holds a hero's element. `elIcon(el)` returns the round icon, `elName(el)` its name.
// Classic script, loaded after js/mainmenu.js and before js/charmenu.js.
const ELEMENTS = {
  water: { n: 'Water', c: '#4aa3e8', d: 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z' },
  fire:  { n: 'Fire',  c: '#e8553c', d: 'M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z' },
  wind:  { n: 'Wind',  c: '#3fc27a', d: 'M3 8h10a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h8a2.5 2.5 0 11-2.5 2.5', line: true },
  dark:  { n: 'Dark',  c: '#9a5ad8', d: 'M15 3a9 9 0 100 18 7 7 0 01-6-9 7 7 0 016-9z' },
  light: { n: 'Light', c: '#f2bd4a', d: 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z' },
};
const EL_ORDER = ['water', 'fire', 'wind', 'dark', 'light'];
const elName = e => (ELEMENTS[e] || {}).n || '';
const elIcon = e => { const x = ELEMENTS[e]; return x ? `<i class="el" title="${x.n}" style="--ec:${x.c}"><svg viewBox="0 0 24 24"${x.line ? ' class="ln"' : ''}><path d="${x.d}"/></svg></i>` : ''; };
