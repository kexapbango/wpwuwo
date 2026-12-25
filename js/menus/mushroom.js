// Mushrooms: hero EXP. Rules only; the Growth page (growth.js) draws the feeding and the Shop (shop.js) sells them. MUSH, lvNeed and LV_MAX are in js/data.js.
// A hero's level is S.up[id].lv = { b: levels above 1, u: the same, x: EXP toward the next level }; S.mush = mushrooms owned { y, b, r }.
// Classic script, loaded after js/adventure/adventure.js (S, upOf, save, showStats) and before js/menus/growth.js.
const MK = Object.keys(MUSH), LV_TOP = LV_MAX - 1;
// what feeding qty ({ y, b, r }) does to hero h: n = new levels above 1, x = EXP left over, add = EXP given, up = levels gained. Surplus carries over; nothing is kept at the cap
function feedPlan(h, qty) {
  const o = upOf(h.id, 'lv'); let n = o.b, x = o.x, add = 0;
  for (const k of MK) add += (qty[k] || 0) * MUSH[k].xp;
  x += add;
  while (n < LV_TOP && x >= lvNeed(n)) { x -= lvNeed(n); n++; }
  if (n >= LV_TOP) x = 0;
  return { n, x, add, up: n - o.b };
}
function feedRoom(h) {                      // EXP still missing to the level cap
  const o = upOf(h.id, 'lv'); let t = -o.x;
  for (let n = o.b; n < LV_TOP; n++) t += lvNeed(n);
  return Math.max(0, t);
}
function feedGo(h, qty) {                   // spends the mushrooms and gives the EXP; null if nothing can be fed
  const p = feedPlan(h, qty);
  if (!p.add || MK.some(k => (qty[k] || 0) > S.mush[k])) return null;
  for (const k of MK) S.mush[k] -= qty[k] || 0;
  S.up[h.id] = S.up[h.id] || {}; S.up[h.id].lv = { b: p.n, u: p.n, x: p.x };
  save(); showStats();
  return p;
}
