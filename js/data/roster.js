// Roster helpers: names, costumes, ownership, what is playable. The data is in js/data/heroes.js (ROSTER); profiles and lines are in js/data/profiles.js.
// Naming: a hero has a hero name (`hn`) and one or more costumes; the first costume is the base outfit. For a hero without `costumes` the first costume name is `name`.
// Classic script, loaded after the other data files and before js/menus/charmenu.js.
window.COS = {};                                                    // chosen costume index per hero id (kept only while the game is open)
const allHeroes = () => ROSTER.filter(h => !h.legacy);
const heroNm = h => h.hn || h.name;                             // hero name (bold on cards); h.name is the base costume name
const costumesOf = h => h.costumes || [{ id: h.spr, n: h.name, stars: h.stars }];
window.costumeStars = c => c.stars || 3;
const cosArt = (h, c) => c.art || h.spr;      // the portrait name of a costume
const costumeIx = h => Math.min(COS[h.id] || 0, costumesOf(h).length - 1);
const costumeOf = h => costumesOf(h)[costumeIx(h)];
const artOf = h => portrait(cosArt(h, costumeOf(h)));
// a costume can be used (fight, gear, growth, Collection) when its hero is playable; a costume after the first also needs its own `playable`
const usable = (h, c = costumeOf(h)) => !!h.playable && (c.playable ?? c.id === costumesOf(h)[0].id);
const abOf = (h, c = costumeOf(h)) => usable(h, c) ? h.ab : null;
const lvOf = h => h.ph ? 1 : 1 + upOf(h.id, 'lv').u;
// Ownership (Draw): a costume marked `draw` is owned once drawn (S.own = ['<hero id>:<costume id>', ...]); the others are always owned.
const owns = (h, i) => !costumesOf(h)[i].draw || (S.own || []).includes(h.id + ':' + costumesOf(h)[i].id);
const heroOwned = h => costumesOf(h).some((c, i) => owns(h, i));
const drawPool = () => allHeroes().flatMap(h => costumesOf(h).map((c, i) => ({ h, i, c })).filter(e => e.c.draw));      // every costume the Draw can give
