// [OLD ADVENTURE: off unless Debug turns it on. Nothing outside js/adventure/ may need this file: tools/check_adventure.py]
// Fight data: what each fight did, for the Fight data window. It only records; nothing here changes combat.
// S.fd = { v, last, total } of the current (or latest) run. fdDmg is called BEFORE the target loses the HP, so overkill is not counted.
const FD_V = 5;
let fdCur = null, fdTab = 'last', fdSel = null;
// hero damage by source: basic, skill, thorns, dot (burn / poison), misc; excess = what a hit had left after the target's HP; main / others = the HP damage by target (recorded, not shown)
// attacks, dodged, stunned, blinded, immune, ccResist are counts, not amounts (attacks = enemy attacks that were made; stunned / blinded ones never were)
const FD_KEYS = ['rounds', 'main', 'others', 'basic', 'skill', 'thorns', 'dot', 'misc', 'ally', 'taken', 'self', 'bDef', 'bDr', 'bBlock', 'bShield', 'attacks', 'dodged', 'stunned', 'blinded', 'immune', 'ccResist', 'excess', 'ls', 'sv', 'heal', 'team', 'over'];
const fdNew = name => Object.assign({ name, fights: 1, by: { basic: {}, skill: {} } }, ...FD_KEYS.map(k => ({ [k]: 0 })));
function fdAdd(k, v) { if (fdCur && v > 0) fdCur[k] += v; }
function fdDmg(t, e, dm, src, as) {           // src: 'basic' | 'skill' | 'thorns' | 'dot' | 'misc' | 'ally'; as: the attack or skill name
  const v = Math.min(dm, Math.max(0, t.hp));
  fdAdd(src, v); if (fdCur && as && fdCur.by[src] && v > 0) fdCur.by[src][as] = (fdCur.by[src][as] || 0) + v;
  if (src !== 'ally') { fdAdd(t === e ? 'main' : 'others', v); fdAdd('excess', dm - v); }
}
function fdBlock(raw, p, st, et, blocked) {   // how much of an enemy hit each layer stopped, in the order enemyAttack applies them
  if (!fdCur) return;
  const a = reduceT(raw, p.def, p.mdef, et, 0), b = a * p.dmgTaken * (1 - p.dr) * (1 - (st.rnd === 1 ? p.isk1 : p.isk2)), blk = blocked ? b * .5 : 0;
  fdAdd('bDef', raw - a); fdAdd('bBlock', blk); fdAdd('bDr', a - b + (p.lastStand && S.hp < p.maxhp * .5 ? (b - blk) * p.lastStand : 0));
}
function fdStart(e) { fdCur = fdNew(e.name); }
function fdEnd() {
  if (!fdCur) return;
  fdCur.rounds = curSt ? curSt.t + 1 : 0;
  const fd = S.fd && S.fd.v === FD_V ? S.fd : (S.fd = { v: FD_V, last: null, total: Object.assign(fdNew('Whole run'), { fights: 0 }) });
  for (const k of FD_KEYS) fd.total[k] += fdCur[k];
  for (const src in fdCur.by) for (const as in fdCur.by[src]) fd.total.by[src][as] = (fd.total.by[src][as] || 0) + fdCur.by[src][as];
  fd.total.fights++; fd.last = fdCur; fdCur = null;
}
// the window: one bar per topic, three parts each; tapping a bar shows that bar alone, with what is inside it (zeros hidden)
const FD_BARS = [
  { id: 'dmg', n: 'Damage', col: ['#c9372c', '#f07b5f', '#f6c3b5'], parts: [['Basic attack', ['basic']], ['Skill', ['skill']], ['Other', ['thorns', 'dot', 'misc', 'excess']]] },
  { id: 'tk', n: 'Damage taken', col: ['#2461b8', '#4f9be8', '#b9d8f6'], parts: [['Taken', ['taken', 'self']], ['Blocked', ['bDef', 'bDr', 'bBlock', 'bShield']], ['Other', []]], counts: ['dodged', 'stunned', 'blinded', 'immune'] },
  { id: 'hl', n: 'Heal', col: ['#2f8a34', '#6cc24a', '#c4e8b0'], parts: [['Received', ['ls', 'sv', 'heal']], ['To team', ['team']], ['Other', ['over']]] }];
const FD_NAMES = { basic: 'Basic attack', skill: 'Skill', thorns: 'Thorns', dot: 'Burn and poison', misc: 'Other effects', excess: 'Excess damage', taken: 'From enemies', self: 'Your own cards', bDef: 'DEF', bDr: 'Damage reduction',
  bBlock: 'Block', bShield: 'Shield', dodged: 'Evaded', stunned: 'Stunned', blinded: 'Blinded', immune: 'Immune', ccResist: 'CC resisted', ls: 'Lifesteal', sv: 'Spellvamp', heal: 'Skills and regen', team: 'Allies healed', over: 'Excess healing' };
function renderFd() {
  const fd = S.fd && S.fd.v === FD_V ? S.fd : null, live = fdTab === 'last' && fdCur, d = fdTab === 'last' ? fdCur || (fd && fd.last) : fd && fd.total;
  for (const t of ['last', 'total']) $('fdTab_' + t).className = 'cbtn ' + (fdTab === t ? 'green' : 'grey');
  if (!d) { $('fdBody').innerHTML = '<p>No fight yet.</p>'; return; }
  const sum = keys => keys.reduce((s, k) => s + d[k], 0), n = Math.round;
  const line = (label, v, sub) => `<div style="display:flex;justify-content:space-between;${sub ? 'padding-left:.9em;opacity:.8' : 'margin-top:.4em;font-weight:bold'}"><span>${label}</span><span>${v}</span></div>`;
  const bar = b => {
    const v = b.parts.map(x => sum(x[1])), all = v.reduce((s, x) => s + x, 0);
    return `<b>${b.n}</b><div style="display:flex;height:.9em;border-radius:.45em;overflow:hidden;background:#0002;margin:.25em 0">${v.map((x, i) => `<i style="width:${all ? 100 * x / all : 0}%;background:${b.col[i]}"></i>`).join('')}</div>`;
  };
  const allies = b => b.id === 'dmg' && n(d.ally) ? line('Allies and summons', n(d.ally)) : '';
  const overview = () => FD_BARS.map(b => `<div data-fd="${b.id}" style="cursor:pointer;margin:0 0 .9em;text-align:left">${bar(b)}<div style="display:flex">`
    + b.parts.map((x, i) => `<span style="flex:1"><i style="display:inline-block;width:.6em;height:.6em;margin-right:.3em;background:${b.col[i]}"></i>${x[0]}<br><b>${n(sum(x[1]))}</b></span>`).join('')
    + `</div>${allies(b)}</div>`).join('') + '<p style="opacity:.7">Tap a bar for details.</p>';
  const detail = b => {
    const parts = b.parts.map(x => {
      const keys = x[1].filter(k => n(d[k])), total = n(sum(x[1]));
      const by = x[1].length === 1 && d.by[x[1][0]];           // Basic attack / Skill: listed by name
      const inner = by ? Object.entries(by).sort((a, c) => c[1] - a[1]).map(([as, v]) => line(as, n(v), 1)).join('') : x[1].length === 1 && x[0] !== 'Other' ? '' : keys.map(k => line(FD_NAMES[k], n(d[k]), 1)).join('');
      return total ? line(x[0], total) + inner : '';
    }).join('');
    const stopped = sum(b.counts || []);        // enemy attacks that did nothing, out of all it had
    const counts = (stopped ? line('Enemy attacks stopped', stopped + ' of ' + (d.attacks + d.stunned + d.blinded)) + b.counts.filter(k => d[k]).map(k => line(FD_NAMES[k], '×' + d[k], 1)).join('') : '')
      + (b.counts && d.ccResist ? line(FD_NAMES.ccResist, '×' + d.ccResist) : '');
    const body = parts + allies(b) + counts;
    return `<div style="text-align:left;margin-bottom:.9em">${bar(b)}${body || '<p>Nothing yet.</p>'}</div><button class="cbtn grey" id="fdBack" style="margin-bottom:.4em">Back</button>`;
  };
  const sel = FD_BARS.find(b => b.id === fdSel);
  $('fdBody').innerHTML = `<p>${fdTab === 'last' ? d.name : d.fights + ' fights'} · ${live ? (curSt ? curSt.t + 1 : 0) : d.rounds} rounds</p>` + (sel ? detail(sel) : overview());
  for (const el of $('fdBody').querySelectorAll('[data-fd]')) el.onclick = () => { fdSel = el.dataset.fd; renderFd(); };
  if (sel) $('fdBack').onclick = () => { fdSel = null; renderFd(); };
}
$('fdBtn').onclick = () => { fdSel = null; renderFd(); $('fdOv').classList.add('on'); SFX('open_001'); };
$('fdClose').onclick = () => $('fdOv').classList.remove('on');
for (const t of ['last', 'total']) $('fdTab_' + t).onclick = () => { fdTab = t; renderFd(); };
