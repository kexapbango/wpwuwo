// [OLD ADVENTURE: off unless Debug turns it on. Nothing outside js/adventure/ may need this file: tools/check_adventure.py]
// ===== Step 3: idle adventure loop =====
// Turn-based fights (you -> enemy -> you ...), encounters (fights, events, creatures that talk), EXP + card picks, hunger, resting by a campfire (also offline), losing, arcs.
// All tuning numbers live in T so balancing is easy.
// ---------- UI ----------
const ICON = {
  '?': '?', event: '!', nothing: '·',
  npc: '<svg viewBox="0 0 20 20"><path d="M3 3h14a1 1 0 011 1v9a1 1 0 01-1 1H9l-4 4v-4H3a1 1 0 01-1-1V4a1 1 0 011-1z"/></svg>',
  fight: '<svg viewBox="0 0 20 20"><path d="M3 2l2 0 8 8-2 2-8-8zM17 2h-2l-8 8 2 2 8-8zM4 14l2 2-2 2-2-2zM16 14l-2 2 2 2 2-2z"/></svg>',
  loot:  '<svg viewBox="0 0 20 20"><path d="M2 8a8 5 0 0116 0zM2 9h16v8H2z"/></svg>',
  boss:  '<svg viewBox="0 0 20 20"><path d="M10 2a7 7 0 00-7 7c0 2.5 1.3 4.2 3 5v3h8v-3c1.7-.8 3-2.5 3-5a7 7 0 00-7-7zM7 8.5a1.6 1.6 0 110 3.2 1.6 1.6 0 010-3.2zm6 0a1.6 1.6 0 110 3.2 1.6 1.6 0 010-3.2z"/></svg>',
};
ICON.elite = ICON.boss;
const kindIcon = r => r === 'fight' || r === 'pack' || r === 'elite' || r === 'boss' || r === 'npc' || r === 'nothing' ? r : r === 'loot' ? 'loot' : 'event';
function drawTrack() {
  if (!run) return; const p = stats();
  $('tDay').textContent = run.day; $('day').textContent = run.day;
  $('nodes').innerHTML = run.plan.map((n, i) => {
    const show = n.t === '?' && (p.scout || n.seen) ? kindIcon(n.real) : n.t;
    return `<span class="node ${n.t === 'boss' ? 'boss' : n.t === 'elite' ? 'elite' : ''} ${i < run.node ? 'done' : i === run.node ? 'cur' : ''}">${ICON[show]}</span>`;
  }).join('');
}
function syncComp() {       // keeps the Meadow Companion on the street while the run lasts: appears with the run, HP bar follows run.comp, gone when he falls or the run ends
  const al = Scene._allies(), a = al[1], c = run && run.comp;
  if (c && c.hp > 0) { if (!a) Scene.addAlly(1, { fx: ALLIES.meadow.fx, sc: ALLIES.meadow.sc, hp: c.hp, max: c.max, comp: true }); else if (a.comp && !a.down) Scene.allyHp(1, c.hp, c.max); }
  else if (a && a.comp && !inFight) Scene.removeComp();       // (a fallen Companion stays lying until the fight is over)
}
// ATK / DEF / MDEF pills: read the stat modifier layer (js/heroes/statmods.js), the same numbers combat uses. In a fight: the fight's copy of your stats; outside: your stats with Berserk.
(function glue() { $('panel').style.top = (Scene.ground * 100) + '%'; requestAnimationFrame(glue); })();
function setBusy(b) { busy = b; $('next').disabled = b; $('rest').disabled = b; }
function setTitle() { const a = arcNow(); $('stageName').textContent = (a + 1) + '. ' + stage(a).name; Scene.setArc(a % STAGES.length, stage(a).theme); }

function setMode(m) {
  mode = m; document.body.classList.toggle('run', m === 'run'); document.body.classList.toggle('rest', m === 'rest'); Scene.setCamp(m === 'rest');
  Scene.setWalking(m === 'run' && !busy); Scene.setGround(m === 'run' ? T.GROUND_RUN : T.GROUND_IDLE);
  $('start').textContent = m === 'rest' ? 'CONTINUE · DAY ' + run.day : 'START';
  if (m === 'run') {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.p === 'adv'));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-adv'));
  }
  if (m === 'rest') $('restNote').textContent = 'Resting... events still find you, just slower.';
  setTitle(); showStats(); drawTrack();
}

// waits for a scene action (dash, shot, run-up); stops if the run was abandoned/lost meanwhile
async function sc(p) { const id = run && run.id, v = await p; if (!run || run.id !== id) throw 'abort'; return v; }

// ---------- day plan ----------
const fightMul = () => { const c = (run && run.cards) || {}; return (c.dtrouble ? 2 : 1) * (c.brutal ? .5 : 1); };        // Double Trouble x2, Brutal Expedition x0.5 fights
const FIGHT_KEYS = ['fight', 'pack', 'elite'], MAX_FIGHTS = () => T.DAY_FIGHTS.length - 1;
const pickW = keys => { let x = Math.random() * keys.reduce((s, k) => s + T.ENC[k], 0); for (const k of keys) if ((x -= T.ENC[k]) < 0) return k; return keys[0]; };
function rollFights(m) {                       // fights in one day: T.DAY_FIGHTS, times the card multiplier (a half is rounded by chance)
  let x = Math.random() * T.DAY_FIGHTS.reduce((s, w) => s + w, 0), k = 0;
  while (k < MAX_FIGHTS() && (x -= T.DAY_FIGHTS[k]) >= 0) k++;
  return Math.min(MAX_FIGHTS(), Math.floor(k * m + Math.random()));
}
function rollDay(n, fights) {                  // n '?' nodes holding exactly `fights` fights, redrawn until the day guardrails hold
  const quiet = Object.keys(T.ENC).filter(k => !FIGHT_KEYS.includes(k));
  const okDay = d => { const c = k => d.filter(r => r === k).length;
    if (c('npc') < T.DAY_MIN_NPC || c('elite') > T.DAY_MAX_ELITE) return false;
    for (let i = T.MAX_SAME_IN_ROW; i < d.length; i++) if (d.slice(i - T.MAX_SAME_IN_ROW, i + 1).every(r => r === d[i])) return false;
    return true; };
  let d; for (let t = 0; t < 500; t++) {
    const at = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - .5).slice(0, fights);
    d = Array.from({ length: n }, (_, i) => pickW(at.includes(i) ? FIGHT_KEYS : quiet)); if (okDay(d)) break; }
  return d;
}
const bossAhead = () => run.plan.some((n, i) => i > run.node && n.real === 'boss');
const fightRoom = () => (run.dayFights || 0) + (bossAhead() ? 1 : 0) < MAX_FIGHTS();   // may a talk or a place still start a fight today?
function countFight() {                        // called by fight(): counts it, then quiets planned fights that would pass the day's limit (never the boss)
  run.dayFights = (run.dayFights || 0) + 1;
  let over = run.dayFights + run.plan.filter((n, i) => i > run.node && (FIGHT_KEYS.includes(n.real) || n.real === 'boss')).length - MAX_FIGHTS();
  for (let i = run.plan.length - 1; i > run.node && over > 0; i--) if (FIGHT_KEYS.includes(run.plan[i].real)) { run.plan[i].real = 'nothing'; over--; }
}
function planDay() {
  // every node is a '?' (weighted roll from T.ENC) with guardrails; only the arc's last day ends with the (visible) boss
  const last = run.day >= daysInArc(), n = T.NODES_PER_DAY - (last ? 1 : 0), m = fightMul();
  const d = rollDay(n, Math.max(0, rollFights(m) - (last ? 1 : 0)));          // the boss is one of the last day's fights
  run.dayFights = 0;
  run.plan = d.map(real => ({ t: '?', real }));
  if (last) run.plan.push({ t: 'boss', real: 'boss' });
  valkPlan(); mythPlan();
}

// ---------- events ----------
const TRAVELERS = [
  { t: 'A traveling cook shares a hot meal. +20% ATK for the next 3 fights.', say: 'Hot meal? Eat up, friend!', stat: 'atk', mult: 1.2, fights: 3 },
  { t: 'A blacksmith polishes your armor. +30% DEF for the next 3 fights.', say: 'Let me polish that armor.', stat: 'def', mult: 1.3, fights: 3 },
  { t: 'You step in sticky mud. -15% DEF for the next 2 fights.', stat: 'def', mult: .85, fights: 2 },
  { t: 'A bee stings your sword hand. -10% ATK for the next 2 fights.', stat: 'atk', mult: .9, fights: 2 },
];
async function event(type) {
  const p = stats(), a = S.arc;
  if (type === 'treasure') {
    const c = Math.round(rnd(8, 16) * T.COIN_MUL * (1 + .5 * a) * p.coinMul), j = 1 + Math.floor(Math.random() * 2);
    gain(c, j); Scene.float('+' + c, '#ffd23f', 'hero'); GSFX('gem'); log(pick(EVENTS.treasure) + ` +${c} coins, +${j} scrap.` + (Math.random() < T.LOOT_FOOD ? ' ' + findFood(1) : '') + ' ' + findLoot(T.KEEP_TREASURE) + ' ' + findGear(T.GEAR_TREASURE));
  } else if (type === 'berries') {
    const got = findFood(1 + (Math.random() < .5 ? 1 : 0)); GSFX('magic'); log(pick(EVENTS.berries) + ' ' + got);
  } else if (type === 'trap') {
    const d = Math.max(1, Math.round(p.maxhp * .12)); S.hp = Math.max(1, S.hp - d);
    Scene.hurt('hero', true); Scene.float('-' + d, '#ff6b6b', 'hero'); GSFX('hurt'); log(pick(EVENTS.trap) + ` -${d} HP.`, 'warn');
  } else log(pick(EVENTS.nothing), 'muted');
  showStats(); await wait(600);
}
async function resolve(n) {
  if (n.real === 'fight' || n.real === 'elite') return fight(makeEnemy(pick(stage(S.arc).pool), n.real));
  if (n.real === 'pack') return fight(makePack());
  if (n.real === 'boss') {
    const out = {}, ok = await fight(makeBoss(), false, run.flags && run.flags.valk === 'helped' ? ['valkyrie'] : [], { keep: S.arc === 0 && !window.NO_INTRO, out });
    if (ok && S.arc === 0 && !window.NO_INTRO) await bossEnding(out);                                // Step 3.10d-3: the ending cutscene (js/adventure/encounters.js)
    return ok;
  }
  if (n.real === 'npc') return npcMeet();
  if (n.real === 'valk') return npcMeet('valk');
  if (n.real === 'place') return place();
  if (n.real === 'altar') { Scene.setWalking(false); await wait(250); return (await PLACE_H.altar.f()) !== false; }       // the Mythic altar (planned by mythPlan)
  await event(n.real === 'loot' ? 'treasure' : n.real); return true;
}

// ---------- creatures that talk instead of fight (hidden role: the look of a creature never tells what it wants) ----------
let talkRes = null;
function talk(who, text, choices) {          // text + buttons in the panel; resolves with the index of the chosen button (-1 if cancelled)
  $('talkTx').innerHTML = (who ? `<b>${who}:</b> ` : '') + text; $('talkBtns').innerHTML = '';
  choices.forEach((c, i) => { const b = document.createElement('button'); b.className = 'cbtn ' + (c.cls || 'green'); b.textContent = c.label; b.disabled = !!c.off; b.onclick = () => { SFX('click_001'); closeTalk(i); }; $('talkBtns').appendChild(b); });
  document.body.classList.add('talk'); SFX('open_001');
  return new Promise(res => { talkRes = res; });
}
function closeTalk(i) { document.body.classList.remove('talk'); const r = talkRes; talkRes = null; if (r) r(i === undefined ? -1 : i); }
const NPC_ROLES = [['merchant', 3], ['gift', 3], ['healer', 2], ['gambler', 2], ['shrine', 2], ['ambush', 2],
  ['hungry', 3], ['faith', 2], ['storyteller', 2], ['sleeper', 2], ['thief', 2], ['swapper', 2], ['fortune', 1], ['challenger', 2], ['riddler', 2], ['lost', 2], ['stare', 2]];   // Step 3.9 roles: handlers in js/adventure/encounters.js
const buff = (stat, mult, fights, text, src) => { run.effects.push({ stat, mult, fights, src }); log(text, 'good'); GSFX('magic'); };      // src = where it came from (shown when you tap the icon)
async function npcMeet(force) {                  // force = a role id, for testing
  const a = S.arc; run.cb = run.cb || []; run.flags = run.flags || {};
  let role = force, cb = null;
  if (!role) { const i = run.cb.findIndex(c => c.day <= run.day); if (i >= 0) { cb = run.cb.splice(i, 1)[0]; role = cb.id; } else role = rollRole(); }   // a callback that is due comes first
  if (role === 'valk') return valkMeet();                                                           // Step 3.10d (js/adventure/encounters.js)
  if (role === 'valkTeaser') { log(ln('valk', 'feather'), 'good'); await wait(1000); return true; }  // text only: a feather on the road
  if (!CB_ROLES.includes(role)) noteSeen(role);
  let c, key = null;
  if (POOL_ROLES.includes(role)) { key = pick(stage(a).pool); c = { fx: ENEMIES[key].fx, name: (NPCS.find(n => n.fx === ENEMIES[key].fx) || { name: ENEMIES[key].name.toLowerCase() }).name }; }
  else if (cb && cb.fx) c = NPCS.find(n => n.fx === cb.fx) || pick(NPCS);
  else c = pick(NPCS);
  const N = cap(c.name), p = stats();
  Scene.showEnemy({ fx: c.fx, npc: true, maxhp: 1 });
  const an = (/^[aeiou]/.test(c.name) ? 'an ' : 'a ') + c.name;
  log(pickNR((LINES[role] && LINES[role].meet) || LINES.meet).replace('{A}', cap(an)).replace('{a}', an));
  await sc(Scene.approach()); Scene.setWalking(false); await wait(300);
  if (!QUIET.includes(role)) await sc(Scene.greet(1.1));
  const bye = async (line, cls, quiet) => { if (line) log(line, cls || ''); showStats(); if (!quiet) Scene.say(pickNR(LINES.bye), 'enemy', 2); await wait(quiet ? 1100 : 1300); };
  if (NPC_H[role]) return (await NPC_H[role]({ N, c, p, a, key, bye, cb })) !== false;      // Step 3.9 roles (js/adventure/encounters.js); false = you lost a duel
  if (role === 'merchant') {
    const hg = Math.pow(.85, p.haggle || 0), meal = Math.round(8 * (1 + .5 * a) * hg), salve = Math.round(14 * (1 + .5 * a) * hg), more = p.haggle ? 1 : 0, sh = .35 + .1 * (p.haggle || 0);      // Haggler: prices -15% per level, a little extra
    Scene.say(ln('merchant', 'say'), 'enemy', 3);
    const i = await sc(talk(N, ln('merchant', 'ask') + ' <small>(Items and cards come later.)</small>',
      [{ label: `Fruit · ${meal} coins (${2 + more} to your fruit bag)`, off: S.coins < meal || !bagRoom() }, { label: `Salve · ${salve} coins (+${Math.round(sh * 100)}% HP)`, off: S.coins < salve }, { label: 'No thanks', cls: 'grey' }]));
    if (i === 0) { spend(meal); GSFX('coin'); await bye(`You buy fruit for ${meal} coins. ` + findFood(2 + more)); }
    else if (i === 1) { spend(salve); heal(p.maxhp * sh, p); Scene.float('+HP', '#7be07b', 'hero'); GSFX('magic'); await bye(`You buy a salve for ${salve} coins. +${Math.round(sh * 100)}% HP.`); }
    else await bye('You wave the merchant off.', 'muted');
  } else if (role === 'gift') {
    Scene.say(ln('gift', 'say'), 'enemy', 3);
    const i = await sc(talk(N, ln('gift', 'ask'), [{ label: 'A hot meal · +20% ATK (3 fights)' }, { label: 'Polished armor · +30% DEF (3 fights)' }, { label: 'A lesson · learn a skill' }]));
    if (i === 0) buff('atk', 1.2, 3, 'You eat well. +20% ATK for the next 3 fights.', 'Hot meal');
    else if (i === 1) buff('def', 1.3, 3, 'Your armor shines. +30% DEF for the next 3 fights.', 'Polished armor');
    else if (i === 2) await sc(chooseCard());
    await bye();
  } else if (role === 'healer') {
    const cost = Math.round(12 * (1 + .5 * a));
    Scene.say(ln('healer', 'say'), 'enemy', 3);
    const i = await sc(talk(N, ln('healer', 'ask'), [{ label: 'Accept help · free (+40% HP)' }, { label: `Full treatment · ${cost} coins (full HP, curses removed)`, off: S.coins < cost }, { label: 'No thanks', cls: 'grey' }]));
    if (i === 0) { heal(p.maxhp * .4, p); Scene.float('+HP', '#7be07b', 'hero'); GSFX('magic'); await bye('Warm hands, quick work. +40% HP.', 'good'); }
    else if (i === 1) { spend(cost); S.hp = p.maxhp; run.effects = run.effects.filter(x => x.mult >= 1); Scene.float('+HP', '#7be07b', 'hero'); GSFX('magic'); await bye(`Fully healed for ${cost} coins.`, 'good'); }
    else await bye('You decline politely.', 'muted');
  } else if (role === 'gambler') {
    const b1 = Math.round(10 * (1 + .5 * a)), b2 = b1 * 3;
    Scene.say(ln('gambler', 'say'), 'enemy', 3);
    const i = await sc(talk(N, ln('gambler', 'ask'), [{ label: `Bet ${b1} coins`, off: S.coins < b1 }, { label: `Bet ${b2} coins`, off: S.coins < b2 }, { label: 'Walk away', cls: 'grey' }]));
    if (i === 0 || i === 1) { const bet = i ? b2 : b1;
      if (Math.random() < .5) { gain(bet, 0); Scene.float('+' + bet, '#ffd23f', 'hero'); GSFX('coin'); await bye(`You win! +${bet} coins.`, 'good'); }
      else { spend(bet); Scene.float('-' + bet, '#ff6b6b', 'hero'); GSFX('hurt'); await bye(`You lose. -${bet} coins.`, 'warn'); } }
    else await bye('You walk away.', 'muted');
  } else if (role === 'shrine') {
    const coin = Math.round(18 * (1 + .5 * a));
    Scene.say(ln('shrine', 'say'), 'enemy', 3);
    const i = await sc(talk(N, ln('shrine', 'ask'), [{ label: 'Offer 20% HP · +25% ATK (4 fights)', off: S.hp <= p.maxhp * .25 }, { label: `Offer ${coin} coins · +25% DEF (4 fights)`, off: S.coins < coin }, { label: 'No thanks', cls: 'grey' }]));
    if (i === 0) { S.hp = Math.max(1, S.hp - Math.round(p.maxhp * .2)); Scene.hurt('hero', false); buff('atk', 1.25, 4, 'You pay in blood. +25% ATK for the next 4 fights.', 'Shrine'); await bye(); }
    else if (i === 1) { spend(coin); buff('def', 1.25, 4, `You pay ${coin} coins. +25% DEF for the next 4 fights.`, 'Shrine'); await bye(); }
    else await bye('You refuse the offer.', 'muted');
  } else {                                                         // ambush: friendly until you let your guard down
    Scene.say(ln('ambush', 'say'), 'enemy', 3);
    await sc(talk(N, ln('ambush', 'ask'), [{ label: 'Greet them' }, { label: 'Keep walking', cls: 'grey' }]));
    Scene.say(ln('ambush', 'turn'), 'enemy', 2.5); Scene.hurt('enemy', false); await wait(700);
    if (!fightRoom()) { await bye('They think better of it and walk away.', 'muted'); return true; }
    const e = makeEnemy(key, 'fight'); e.intro = `It was a trap! The ${c.name} attacks!`;
    return fight(e, true);
  }
  return true;
}

// ---------- run flow ----------
function newRun() { S.fd = null;
  run = S.run = { id: Date.now(), day: 1, node: 0, lv: 1, xp: 0, cards: {}, pity: 0, luck: 0, effects: [], coins: 0, junk: 0, starveOk: false, plan: [], arcDays: rollArcDays(S.arc), flags: {}, cb: [], recent: [], slots: {}, spent: {} };
  run.myth = { day: 1 + Math.floor(Math.random() * run.arcDays), n: 0 };       // the Mythic flow: the day of the guaranteed first Mythic is decided now (encounters.js, mythPlan)
  if (S.arc === 0) run.story = { id: 'valkyrie', day: 1 + Math.floor(Math.random() * (run.arcDays - 1)), done: false };       // Step 3.10d: she lies wounded on one random day before the boss day (Arc 1 only; old saves have no story)
  { const p0 = stats(); if (p0.arc && p0.arc.id === 'meadow') { const mx = Math.round(p0.maxhp * ((ROLES[hero().role] || {}).compHp || 1.75)); run.comp = { hp: mx, max: mx, v: p0.arc.v }; } }       // Meadow Companion: set when the run starts
  planDay(); $('log').innerHTML = '';
  log('Day 1. You set out down ' + stage(S.arc).name + '.'); if (stage(S.arc).story) log(stage(S.arc).story, 'warn'); log('Tap CONTINUE for the next encounter.', 'muted'); save();
}
async function startOrContinue() {
  if (busy) return;
  if (!advOn()) return message('Adventure', 'Adventure is unavailable for now.');
  if (!run && heroAway()) return message('Away', hero().name + ' is away on an expedition.');
  if (!run) newRun();
  else {
    if (S.hunger <= 0 && !await ask('Starving!', 'You have no hunger left. Every step will cost ' + Math.round(T.STARVE_HP * 100) + '% of your max HP until you eat or rest. Go anyway?', 'Go')) return;
    run.starveOk = S.hunger <= 0; log('You get back on the road.', 'muted');
  }
  if (visiting) Scene.clearEnemy();                        // a camp visitor is sent off when you get back on the road
  setMode('run'); SFX('open_001');
}
function newDay() {         // Fresh Start: heal at the start of every day
  const q = stats(); if (!q.dawn || S.hp <= 0) return;
  const h = Math.round(q.maxhp * q.dawn); heal(h, q); Scene.float('+' + h, '#7be07b', 'hero'); log(`Fresh Start: +${h} HP.`, 'good'); showStats();
}
async function nextStep() {
  if (mode !== 'run' || busy || paused || frozen || !run) return;
  setBusy(true); SFX('select_001');
  try {
    const p = stats();
    run.steps = (run.steps || 0) + 1;
    if (p.wayfarer && run.steps % p.wayfarer === 0) { log("Wayfarer's Rhythm: this step costs no hunger.", 'good'); Scene.float('Free step', '#7be07b', 'hero'); }      // Wayfarer's Rhythm
    else if (S.hunger > 0) S.hunger = Math.max(0, S.hunger - T.HUNGER_STEP * p.hungerMul);
    else { const l = Math.max(1, Math.round(p.maxhp * T.STARVE_HP)); S.hp = Math.max(1, S.hp - l); log('Starving... -' + l + ' HP.', 'warn'); Scene.float('-' + l, '#ff6b6b', 'hero'); }
    if (p.stepDrain) { const l = p.maxhp * p.stepDrain; S.hp -= l; Scene.float('-' + Math.max(1, Math.round(l)), '#ff6b6b', 'hero'); showStats(); if (S.hp <= 0) return await lose(); }      // Borrowed Power: every step costs life and can kill you
    if (run.comp && run.comp.hp > 0) run.comp.hp = Math.min(run.comp.max, run.comp.hp + run.comp.max * .002);       // Companion: +0.2% max HP per step
    showStats(); Scene.setWalking(true); await wait(700);
    const n = run.plan[run.node];
    if (!await resolve(n)) return await lose();          // `await`, so the finally below does not restart walking while the death message is open
    if (n.real === 'boss') return await arcCleared();
    if (owned('finaldest') && run.day < daysInArc()) { run.day = daysInArc(); run.node = 0; planDay(); consume('finaldest', 'used'); log(`Final Destination: you skip ahead. Day ${run.day} begins, the last day of this road.`, 'good'); newDay(); }      // Final Destination: the first adventure of the final day
    else {
      if (owned('finaldest')) consume('finaldest', 'already on the last day');
      run.node++;
      if (run.node >= T.NODES_PER_DAY) { run.day++; run.node = 0; planDay(); log('Day ' + run.day + ' begins.', 'muted'); newDay(); }
    }
    drawTrack(); Scene.setWalking(true); save();
    if (S.hunger <= 0 && !run.starveOk) { log('Too hungry to go on. You stop to rest.', 'warn'); setBusy(false); rest(); }       // rest() sends a creature you just talked to on its way
  } catch (e) { if (e !== 'abort') throw e; }
  finally { setBusy(false); if (mode === 'run') Scene.setWalking(true); }
}
function rest() { if (mode !== 'run' || busy) return; Scene.dismissNpc(); log('You stop to rest.', 'muted'); run.starveOk = false; { const c = stats().campfire; run.effects = run.effects.filter(x => x.tag !== 'campfire'); if (c) { run.effects.push({ stat: 'atk', mult: 1 + .15 * c, fights: 1, tag: 'campfire', src: 'Campfire Tales' }); log('Campfire Tales: +' + 15 * c + '% ATK for the next fight.', 'good'); } } setMode('rest'); save(); SFX('close_001'); }
async function lose() {
  const d = run.day, lv = run.lv; GSFX('hurt'); Scene.heroDie(); log('You fell...', 'warn');
  bookSync(); if (typeof recEnd === 'function') recEnd(false); run = S.run = null; const gearNote = gearHome(); S.hp = stats().maxhp;                 // for now a defeat brings HP back to full (gear from the loot bag moves to the equipment bag first)
  let lost = 0; S.bag.forEach(s => { for (let i = s.n; i > 0; i--) if (Math.random() < T.LOSE_FOOD) { s.n--; lost++; } }); S.bag = S.bag.filter(s => s.n > 0); renderBag();
  save(); await new Promise(r => setTimeout(r, 1000));
  await message('You fell!', `Day ${d} of ${stage(S.arc).name}, level ${lv}.<br>Your run level and skills are lost.<br>Coins and scrap you found are kept.` + (lost ? `<br>${lost} fruit fell out of your backpack.` : '') + gearNote, 'Back to Day 1');
  Scene.clearEnemy(); setMode('idle');
}
// ---------- arc skills (Step 4c-5a) ----------
async function markStrike(e, p, st) {               // Raider's Mark: every 4th round, 200% ATK (can crit) or 300% (cannot). Uses ATK or Magic Power, whichever is higher; your Penetration applies, nothing extra
  const t = pickFoe(e), id = t.id || 'enemy', brutal = p.arc.v === 1;
  Scene.float("Raider's Mark!", '#ff9f43', 'hero'); GSFX('magic'); await wait(220);
  let a = Math.max(p.atk, p.mp) * (brutal ? 3 : 2) * rnd(.9, 1.1); const crit = !brutal && Math.random() < p.crit; if (crit) a *= p.critDmg;
  const dm = Math.max(1, Math.round(reduceT(a, t.def, t.mdef, p.atype, penOf(p, p.atype)) * dealMul(p, t, e, true)));
  fdDmg(t, e, dm, 'skill', "Raider's Mark"); t.hp -= dm; Scene.hurt(id, false); GSFX('bump');
  if (t.id) Scene.minionHp(t.slot, t.hp, t.maxhp); else Scene.enemyHp(t.hp, t.maxhp);
  Scene.float(dm + (crit ? ' Crit' : ''), crit ? '#ffd23f' : DMG_COL[p.atype] || '#ff9f43', id);
  if (t.id && t.hp <= 0) { await wait(150); Scene.killMinion(t.slot); log(`You take down the ${t.name}!`, 'good'); }
  if (p.vamp) { heal(dm * p.vamp, p, 'sv'); showStats(); }      // Spellvamp
  await wait(260);
}
const arcCard = (id, btn) => { const d = ARCSK[id]; return `<div class="arcc"><b>${d.n}</b>${d.built === false ? ' <small>(effect comes in the next update)</small>' : ''}<div class="arcd">${d.d}</div>${d.vars.map(v => `<div class="arcd"><b>${v.n}:</b> ${v.d}</div>`).join('')}${btn || ''}</div>`; };
function arcPick() {                               // first Arc 1 clear: pick 1 of the Arc 1 arc skills
  return new Promise(res => {
    const ids = Object.keys(ARCSK).filter(i => ARCSK[i].arc === 1 && !S.asks.own.includes(i));
    $('arcPickList').innerHTML = ids.map(id => arcCard(id, `<button class="cbtn ${ARCSK[id].built === false ? 'grey' : 'green'}" data-ap="${id}" ${ARCSK[id].built === false ? 'disabled' : ''}>${ARCSK[id].built === false ? 'Coming soon' : 'Take'}</button>`)).join('');
    $('arcPickOv').classList.add('on');
    $('arcPickList').onclick = ev => { const b = ev.target.closest('[data-ap]'); if (!b || b.disabled) return; const id = b.dataset.ap; S.asks.own.push(id); if (!S.asks.eq) S.asks.eq = id; save(); $('arcPickOv').classList.remove('on'); SFX('click_001'); renderArcSkills(); res(); };
  });
}
const SK_ICON = { meadow: 'M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l8-8', ward: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', mark: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z' };
let skSel = null;
function renderArcSkills() {                       // Skills page: round buttons for the owned arc skills on the left, the hero in the middle, the picked skill and its variants on the right. Locked while an adventure is running
  const A = S.asks, lock = !!S.run, el = $('arcPanel'); if (!el) return;
  const art = portrait(hero().spr); if ($('skHero').getAttribute('src') !== art) $('skHero').src = art;
  if (!A.own.includes(skSel)) skSel = A.eq || A.own[0] || null;
  $('skRail').innerHTML = A.own.map(id => `<button data-sk="${id}" class="${id === skSel ? 'on' : ''}" aria-label="${ARCSK[id].n}"><svg viewBox="0 0 24 24"><path d="${SK_ICON[id] || 'M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4-5.6-3.5-5.6 3.5 1.6-6.4-5-4.3 6.5-.5z'}"/></svg></button>`).join('');
  if (!skSel) { el.innerHTML = '<div class="skn"><b>No arc skills yet</b><p>Clear Arc 1 to pick your first.</p></div>'; return; }
  const d = ARCSK[skSel], eq = A.eq === skSel, v = A.v[skSel] || 0, off = lock || d.built === false;
  el.innerHTML = `<div class="skh"><b>${d.n}</b>${eq ? '<span class="sktag">Equipped</span>' : ''}</div><p class="skd">${d.d}</p>` +
    d.vars.map((x, i) => `<label class="trow"><span><b>${x.n}</b><small>${x.d}</small></span><input type="radio" name="av_${skSel}" data-ak="${skSel}" data-v="${i}" ${i === v ? 'checked' : ''} ${off ? 'disabled' : ''}></label>`).join('') +
    `<div class="skf"><small>${lock ? 'Locked while you are on an adventure.' : ''}</small><button class="cbtn" data-ae="${skSel}" ${off ? 'disabled' : ''}>${d.built === false ? 'Unavailable' : eq ? 'Unequip' : 'Equip'}</button></div>`;
}
$('skRail').addEventListener('click', ev => { const b = ev.target.closest('[data-sk]'); if (!b) return; skSel = b.dataset.sk; SFX('click_001'); renderArcSkills(); });
$('arcPanel').addEventListener('click', ev => { if (S.run) return; const b = ev.target.closest('[data-ae]'); if (!b) return; S.asks.eq = S.asks.eq === b.dataset.ae ? null : b.dataset.ae; save(); renderArcSkills(); });
$('arcPanel').addEventListener('change', ev => { const r = ev.target.closest('[data-ak]'); if (!r || S.run) return; S.asks.v[r.dataset.ak] = +r.dataset.v; save(); renderArcSkills(); });
document.querySelector('.tab[data-p="skills"]').addEventListener('click', renderArcSkills); renderArcSkills();
async function arcCleared() {
  const name = stage(S.arc).name; GSFX('magic'); log(name + ' cleared!', 'good');
  bookSync(); if (typeof recEnd === 'function') recEnd(true); run = S.run = null; S.arc++; const gearNote = gearHome(); save();
  await message('Arc cleared!', `You beat ${name}!<br>` + (S.arc === 1 ? 'The Boar King is gone. The farms along Meadow Road are safe at last.<br>' : '') + `Next: ${stage(S.arc).name}.` + gearNote, 'Continue');
  Scene.clearEnemy(); setMode('idle');
  if (S.arc === 1 && !S.asks.own.length) await arcPick();       // the first Arc 1 clear: choose a permanent arc skill
}

// ---------- Boss Challenge (Step 4c-6): replay a cleared arc's boss for arc skills ----------
const CHAL_DIFF = [{ n: 'Easy', m: 1 }, { n: 'Medium', m: 1.5 }, { n: 'Hard', m: 2 }];
const CHAL_SKIP = ['slotscroll', 'wideoffer', 'forager', 'lucky', 'snack', 'scrap', 'scout', 'wellfed', 'pockets', 'cointoss', 'glutton', 'hoarder', 'haggler', 'trailblazer', 'campfire', 'fortune'];      // cards that do nothing in a single boss fight are not rolled
const chalOwned = () => Object.keys(ARCSK).filter(i => ARCSK[i].arc === 1 && S.asks.own.includes(i)).length;
const chalTotal = () => Object.keys(ARCSK).filter(i => ARCSK[i].arc === 1).length;
const chalForced = () => chalOwned() >= chalTotal() ? null : chalOwned() <= 1 ? 1 : 2;      // difficulty index while an arc skill is still to win: Medium, then Hard; null = free choice (no reward)
function chalMenu() {
  return new Promise(res => {
    const forced = chalForced(); let d = forced != null ? forced : 0;
    const draw = () => {
      $('chalArcs').innerHTML = STAGES.map((s, i) => `<button class="cbtn ${i === 0 ? 'yellow' : 'grey'}" disabled>${i + 1}. ${s.name}${i ? ' (locked)' : ''}</button>`).join('');
      $('chalDiff').innerHTML = (forced != null ? [forced] : [0, 1, 2]).map(i => `<button class="cbtn ${i === d ? 'green' : 'grey'}" data-d="${i}">${CHAL_DIFF[i].n}</button>`).join('');
      $('chalTx').innerHTML = forced != null ? `Fight the boss with ${CHAL_DIFF[forced].n === 'Medium' ? '+50%' : '+100%'} stats. Win to pick an arc skill you do not have yet.` : 'Fight the boss again. Easy is the normal boss; Medium has +50% stats and Hard +100%. There is no reward.';
    };
    draw(); $('chalOv').classList.add('on'); SFX('open_001');
    $('chalDiff').onclick = ev => { const b = ev.target.closest('[data-d]'); if (!b || forced != null) return; d = +b.dataset.d; draw(); };
    $('chalNo').onclick = () => { $('chalOv').classList.remove('on'); SFX('back_001'); res(null); };
    $('chalGo').onclick = () => { $('chalOv').classList.remove('on'); SFX('click_001'); res({ arc: 0, diff: d }); };
  });
}
function rollChalCards() {       // 3 Stat + 3 Unique + 3 Skill, normal rarity odds (rarity first, then a card of it)
  for (const t of ['stat', 'unique', 'skill']) for (let i = 0; i < 3; i++) {
    const pool = CARDS_ALL.filter(c => c.slot === t && !CHAL_SKIP.includes(c.id) && cardOk(c));
    const rs = ['common', 'rare', 'epic', 'legendary'].filter(r => pool.some(c => c.r === r)); if (!rs.length) break;
    const r = wpick(rs.map(x => ({ r: x })), o => RARITY[o.r].w).r;
    run.cards[pick(pool.filter(c => c.r === r)).id] = 1;
  }
}
function chalShowCards() {
  return new Promise(res => {
    const old = $('cardsClose').onclick; renderCards(); $('cardsNote').textContent = 'These are your cards for the fight.'; $('cardsClose').textContent = 'Next'; $('cardsOv').classList.add('on'); SFX('open_001');
    $('cardsClose').onclick = () => { $('cardsOv').classList.remove('on'); $('cardsClose').textContent = 'Close'; $('cardsClose').onclick = old; res(); };
  });
}
async function bossChallenge() {
  if (!advOn()) return message('Boss Challenge', 'Boss Challenge is unavailable for now.');
  if (heroAway()) return message('Boss Challenge', hero().name + ' is away on an expedition.');
  if (busy || run || S.run || mode !== 'idle' || S.arc < 1) return;
  const ch = await chalMenu(); if (!ch) return;
  const reward = chalForced() != null;
  setBusy(true);
  S.chalBak = { hp: S.hp, hunger: S.hunger, coins: S.coins, junk: S.junk, bag: JSON.parse(JSON.stringify(S.bag)), loot: JSON.parse(JSON.stringify(S.loot)) };      // a challenge changes none of these (also restored if the app closes)
  chal = { arc: ch.arc, mul: CHAL_DIFF[ch.diff].m, diff: ch.diff };
  let ok = null;
  try {
    run = S.run = { id: Date.now(), chal: true, day: 1, node: 0, lv: 1, xp: 0, cards: {}, pity: 0, luck: 0, effects: [], coins: 0, junk: 0, starveOk: false, plan: [], arcDays: 1, flags: {}, cb: [], recent: [], slots: {}, spent: {} };
    { const p0 = stats(); if (p0.arc && p0.arc.id === 'meadow') { const mx = Math.round(p0.maxhp * ((ROLES[hero().role] || {}).compHp || 1.75)); run.comp = { hp: mx, max: mx, v: p0.arc.v }; } }
    rollChalCards(); updateCardsBtn(); setTitle(); await chalShowCards();
    for (let i = 1; i <= 3 && upTargets('legendary').length; i++) await chooseCard({ legUp: true, n: i });
    S.hp = stats().maxhp; save();
    setMode('run'); Scene.setWalking(true); await wait(700);
    ok = await fight(makeBoss(), false, [], {});
    if (ok) { GSFX('magic'); log('Challenge won!', 'good'); }
    else { GSFX('hurt'); Scene.heroDie(); log('You fell...', 'warn'); await new Promise(r => setTimeout(r, 1000)); }
    await message(ok ? 'Challenge won!' : 'Defeated', ok ? `${stage(ch.arc).name}: the boss is beaten on ${CHAL_DIFF[ch.diff].n}.` + (reward ? '<br>Pick an arc skill.' : '') : 'Nothing is lost. Try again whenever you like.', ok && reward ? 'Choose' : 'OK');
  } catch (e) { if (e !== 'abort') throw e; ok = null; }
  finally {
    const b = S.chalBak; if (b) { S.hp = b.hp; S.hunger = b.hunger; S.coins = b.coins; S.junk = b.junk; S.bag = b.bag; S.loot = b.loot || S.loot; S.chalBak = null; }
    chal = null; run = S.run = null; syncComp(); Scene.clearEnemy(); setBusy(false); paused = false; frozen = false; syncPause(); setMode('idle'); renderBag(); updateCardsBtn(); save();
  }
  if (ok && reward) await arcPick();
}
$('mChal').onclick = () => { menuClose(); if (!advOn()) return message('Boss Challenge', 'Boss Challenge is unavailable for now.'); if (run) return message('Boss Challenge', 'Finish or abandon your run first.'); if (S.arc < 1) return message('Boss Challenge', 'Clear Arc 1 to unlock it.'); bossChallenge(); };

// ---------- resting (in the app and while it is closed) ----------
// each event: f(run) applies it and returns { t: log text, fl/col: floating text over the hero, say: override of the visitor's line }; vis = a creature walks up to the camp and says it
const REST_EVENTS = [
  { f: () => { const k = rollFood(), n = addFood(k, 1); return { t: n ? `You forage near your camp: 1 ${FOODS[k].name}.` : 'You find fruit, but your fruit bag is full.', fl: n ? '+1 ' + FOODS[k].name : '', col: '#7be07b' }; } },
  { vis: 'Rest well, friend. Here, take this.', f: () => { const c = Math.round(rnd(3, 8) * T.COIN_MUL * (1 + .5 * S.arc) * stats().coinMul); gain(c, 0); return { t: `A passing merchant tips you ${c} coins.`, fl: '+' + c, col: '#ffd23f' }; } },
  { f: () => { gain(0, 1); return { t: 'You find some scrap near your camp. +1 scrap.', fl: '+1 scrap', col: '#cfd8e3' }; } },
  { vis: true, f: r => { const t = pick(TRAVELERS.slice(0, 2)); r.effects.push({ stat: t.stat, mult: t.mult, fights: t.fights, src: 'Traveler' }); return { t: t.t, say: t.say }; } },
  { vis: 'Nice fire. Mind if I warm up a moment?', f: () => ({ t: 'A wanderer warms up at your fire, nods, and moves on.' }) },
];
function restFor(sec, evSec = T.REST_EVENT_SEC) {   // apply `sec` seconds of resting; returns event texts (and .ev with what to show for each)
  const p = stats();
  S.hunger = Math.min(100, S.hunger + sec / T.REST_HUNGER_SEC);
  if (run.comp && run.comp.hp > 0) run.comp.hp = Math.min(run.comp.max, run.comp.hp + run.comp.max * .01 * sec / 60);       // Companion: 1% max HP per minute while resting
  heal(p.maxhp * .01 * sec / T.REST_HP_SEC * (1 + .3 * (p.campfire || 0)), p);       // Campfire Tales: resting heals 30% more
  run.restT = (run.restT || 0) + sec; const out = []; out.ev = [];
  while (run.restT >= evSec) { run.restT -= evSec; const e = pick(REST_EVENTS), o = e.f(run); out.push(o.t); out.ev.push({ vis: o.say || (e.vis === true ? '' : e.vis), fl: o.fl, col: o.col }); }
  return out;
}
// live view of a rest event (only while the app is open on the Adventure page): a creature walks up to the camp, says its line, and leaves
let visiting = false;
async function restShow(m) {
  if (visiting || mode !== 'rest' || !run || !$('cv').offsetParent) return;
  if (!m.vis) { if (m.fl) Scene.float(m.fl, m.col, 'hero'); return; }
  visiting = true; const id = run.id, ok = () => mode === 'rest' && run && run.id === id;
  try {
    Scene.showEnemy({ fx: pick(NPCS).fx, npc: true, maxhp: 1 });
    await Scene.walkIn(800); if (!ok()) return;
    await Scene.greet(1); if (!ok()) return;
    Scene.say(m.vis, 'enemy', 3.4); if (m.fl) Scene.float(m.fl, m.col, 'hero');
    await wait(3400); if (!ok()) return;
    await Scene.walkOut();
  } catch (e) { if (e !== 'abort') throw e; }
  finally { visiting = false; if (mode === 'rest') Scene.clearEnemy(); }
}
let restSave = 0, lastTick = Date.now();
setInterval(() => {   // uses real elapsed time, so time with the app minimised counts too
  const now = Date.now(), sec = Math.min(T.OFFLINE_CAP_H * 3600, (now - lastTick) / 1000); lastTick = now;
  if (mode !== 'rest' || !run) return;
  const evs = restFor(sec); evs.forEach((t, i) => { log(t); $('restNote').textContent = 'Resting... ' + t; if (sec < 5) restShow(evs.ev[i]); });
  showStats(); if (++restSave % 5 === 0) save();
}, 1000);

// ---------- buttons ----------

$('start').onclick = startOrContinue;
$('next').onclick = nextStep;
$('rest').onclick = rest;
$('swapWarn').checked = !S.noSwapWarn; $('swapWarn').onchange = e => { S.noSwapWarn = !e.target.checked; save(); };
function setFreeze(on) { if (mode !== 'run' || paused) return; frozen = on; syncPause(); SFX(on ? 'open_001' : 'close_001'); }      // Freeze: the road and the fight stop, nothing else does
$('freezeBtn').onclick = () => setFreeze(!frozen);
function setPause(on) { if (mode !== 'run') return; paused = on; syncPause(); $('pauseOv').classList.toggle('on', on); SFX(on ? 'open_001' : 'close_001'); }
$('pauseBtn').onclick = () => setPause(!paused);
$('resume').onclick = () => setPause(false);
$('abandon').onclick = async () => {
  if (!await ask('Abandon run?', 'Your hero goes back to Day 1.', 'Yes')) return;
  if (!await ask('Are you sure?', 'Your run level and skills will be lost. Coins, scrap and equipment are kept.', 'Abandon')) return;
  bookSync(); run = S.run = null; const gearNote = gearHome(); save(); paused = false; frozen = false; syncPause(); $('pauseOv').classList.remove('on'); closeTalk(); Scene.clearEnemy(); setBusy(false); setMode('idle');
  if (gearNote) message('Equipment', gearNote.replace(/^<br>/, ''));
};

applyHero();

// ---------- boot: restore a saved run as resting, and count time spent away ----------
setTitle();
if (run && advOn()) {
  const away = Math.min(T.OFFLINE_CAP_H * 3600, (Date.now() - (S.t || Date.now())) / 1000);
  log('Welcome back. Day ' + run.day + '.', 'muted');
  setMode('rest');
  if (away > 60) {
    const c0 = S.coins, j0 = S.junk, h0 = S.hunger, ev = restFor(away, T.OFFLINE_EVENT_SEC);
    ev.slice(-5).forEach(t => log(t)); save(); showStats();
    const hm = Math.floor(away / 3600) + 'h ' + Math.floor(away % 3600 / 60) + 'm';
    message('While you were away', `You rested for ${hm}.<br>+${Math.round(S.hunger - h0)} hunger, +${S.coins - c0} coins, +${S.junk - j0} scrap.<br>${ev.length} small events happened.`, 'Nice');
  }
} else setMode('idle');

// ---------- fight speed (1x / 2x) ----------
function applySpeed() { const f = (S.speed || 1) > 1; $('speedBtn').textContent = f ? '2x' : '1x'; $('speedBtn').classList.toggle('fast', f); Scene.setSpeed(S.speed || 1); }
$('speedBtn').onclick = () => { S.speed = (S.speed || 1) > 1 ? 1 : 2; applySpeed(); save(); SFX('click_001'); };
applySpeed();
