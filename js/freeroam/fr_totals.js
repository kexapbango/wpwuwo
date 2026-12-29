// Free Roam, total damage numbers (FREEROAM 4): every hit of one attack or one skill adds up in one number per enemy, and its healing in one green number.
// A `group` is a plain object made for one attack, one skill cast or one enemy blow (fr_combat.js); the next one gets a new group, so nothing carries over.
// Setting "Damage numbers" (S.dmgMode: '' = total, 'each' = every hit on its own). Classic script, loaded before fr_combat.js.
const FRTotals = (() => {
  const KEEP = .9;      // s a number stays after its latest hit, once it is a total
  // who = the enemy hit, or 'heal'. amt = the number inside text. add(text, color, big) puts a new number on screen and returns it
  function show(group, who, amt, text, color, big, add) {
    if (!group || S.dmgMode === 'each') { add(text, color, big); return; }
    const all = group.m || (group.m = new Map());
    let e = all.get(who);
    if (!e) { all.set(who, { sum: amt, crit: big === 'crit', big: !!big, f: add(text, color, big) }); return; }
    e.sum += amt; e.crit = e.crit || big === 'crit'; e.big = e.big || !!big;
    let out = String(text).replace(String(amt), String(e.sum));
    if (e.crit && !out.includes('!')) out = out.replace(String(e.sum), e.sum + '!');
    const size = e.crit ? 'crit' : e.big, f = e.f;
    if (f && f.t < f.dur) {      // still on screen: it grows where it is
      Object.assign(f, { text: out, color, big: size, t: 0, dur: Math.max(f.dur, KEEP) });
      if (who !== 'heal') Object.assign(f, { x: who.x, yNorm: who.y - .09 });
    } else { e.f = add(out, color, size); if (e.f) e.f.dur = Math.max(e.f.dur, KEEP); }
  }
  return { show };
})();
