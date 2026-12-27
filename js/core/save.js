// Tuning T, small helpers, the save (S) and its migrations, upgrade levels, run state. Loaded after js/adventure/fightdata.js, before js/core/stats.js.
const T = {
  NODES_PER_DAY: 7,
  HUNGER_STEP: 5,          // hunger used per CONTINUE (100 = full)
  STARVE_HP: .08,          // HP lost per step when starving (share of max HP); starving never kills (stops at 1 HP)
  REST_HUNGER_SEC: 8,      // resting: +1 hunger every N seconds
  REST_HP_SEC: 10,         // resting: +1% max HP every N seconds
  REST_EVENT_SEC: 45,      // resting: a small event finds you every N seconds (app open)
  OFFLINE_EVENT_SEC: 300,  // ...and every N seconds while the app is closed
  OFFLINE_CAP_H: 8,        // resting while the app is closed counts up to N hours
  TURN_MS: 420,            // pause between turns in a fight
  DEF_K: 60, K_ARC: 1,               // damage reduction = DEF / (DEF + K); K = DEF_K x K_ARC^arc (1 = the same K in every arc, so DEF points do not inflate)
  GROUND_IDLE: .86, GROUND_RUN: .86,
  SPEED_ON: true,   // Speed system: false = every fighter acts once per round (the old rules); the Speed stat is hidden too
  BLIND_MISS: .4,   // Blinded: chance each turn that the enemy cannot attack
  ARC_DAYS: [[3, 6], [5, 10], [6, 12]],   // arc length is random (min..max days, inclusive), rolled per run, per arc (index = stage); looped arcs reuse it
  // what a '?' node turns out to be (weights). quiet = nothing happens. Fights per day come from DAY_FIGHTS; fight / pack / elite here only pick the kind.
  ENC: { fight: 28, pack: 8, npc: 22, loot: 10, berries: 6, trap: 6, elite: 4, nothing: 11, place: 12 },   // place = Step 3.9: nobody talks (crossroads, bridge, well...)
  RECENT_N: 3, LUCKY: .03,   // the same role/place never shows twice within the last RECENT_N; 3% of coin rewards are Lucky (x3)
  DAY_FIGHTS: [12, 40, 38, 8, 2], DAY_MIN_NPC: 1,   // DAY_FIGHTS: weight of 0, 1, 2, 3, 4 fights in a day (a day never has more)
   DAY_MAX_ELITE: 1, MAX_SAME_IN_ROW: 2,
  // enemy strength (GAME_DESIGN 4): share of the average base hero (hp, atk). d1 = HP share on day 1, rising to 1 on the day before the arc's longest last day; atk = ATK share per HP share;
  // arcHp / arcAtk = added per arc; boss = [HP, ATK] share of bosses in arcs 1, 2, 3; pack = share of each unit [no leader, with leader], by pack size
  // normal enemies: HP = lvHp x day x (level + 5) / 6, ATK = lvAtk x day x (level + 10) / 11; day rises from hpDay1 / atkDay1 to 1. Each arc has lvPerArc levels. hp, atkRef, arcHp, arcAtk are used by bosses only
  ENEMY: { lvHp: 25.2, lvAtk: 4.125, hpDay1: .83, atkDay1: .545, lvPerArc: 20, hp: 105, atkRef: 15, elite: 2, arcHp: 1, arcAtk: 1.2, boss: [[3, 1], [3.5, 1.5], [4, 2]], three: .25, lead: .5,
    pack: { 2: [[.7, .7], [1, .4]], 3: [[.6, .6, .6], [1, .4, .4]] } },
  XP_ARC: 30,   // EXP from a fight x XP_ARC / (arc length in days - .5), so a short and a long arc both reach about level 10 at the boss
  COIN_MUL: 3,             // Step 3.8c: all coin income (fights, treasure, camp tips) x3 to match the cheaper upgrade costs
  COIN_ARC: .5,            // normal fights pay +50% per arc (Arc 2 x1.5, Arc 3 x2); bosses have their own numbers in data.js
  BAG_SLOTS: 8, BAG_STACK: 5, LOOT_SLOTS: 50, LOOT_STACK: 10,   // backpack: slots, items per stack (each food type stacks on its own)
  LOOT_FIGHT: .22, LOOT_ELITE: .5, KEEP_DROP: .08, KEEP_BOSS: .3, KEEP_TREASURE: .2,   // Step 5b: chance a fight / an elite drops an item (a boss always does), chance of a keepsake with it
  FOOD_DROP: .15, LOOT_FOOD: .4, // chance an enemy drops a fruit / a treasure also holds one
  EQUIP_SLOTS: 50, EQUIP_STEP: 50, EQUIP_MAX: 200, EQUIP_STACK: 9,   // equipment bag: first slots, slots per extension, most slots, items per stack (the same item and rarity stack); extension prices: GBAG_PRICE in js/heroes/gear.js
  GEAR_FIGHT: .05, GEAR_ELITE: .2, GEAR_TREASURE: .1,   // Step 5d: chance a fight / an elite / a treasure find drops a piece of gear (a boss always drops one)
  EXP_SEC: 3600, EXP_ROLLS: 3, EXP_P: .4,               // gear expedition: seconds a hero is away, tries per trip, chance of gear per try
  EXP_MATS: { ore: [4, 8], timber: [4, 8] },            // materials a trip always brings, lowest and highest [placeholders]
  LOSE_FOOD: .25,           // defeated: each carried fruit has this chance to be lost             // fewer fights per day since Step 3.5, so each fight gives more EXP
};
const rollArcDays = a => { const r = T.ARC_DAYS[a % STAGES.length] || T.ARC_DAYS[T.ARC_DAYS.length - 1]; return r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)); };
const daysInArc = () => (run && run.arcDays) || 3;   // old saves without arcDays: 3 days
const xpNeed = lv => 15 + lv * 10;
const stage = a => STAGES[a % STAGES.length];
const tier = a => Math.floor(a / STAGES.length); // after the last arc the list loops, tougher
const rnd = (a, b) => a + Math.random() * (b - a);
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
const GSFX = n => { try { const a = new Audio('assets/sfx/sfx_' + n + '.ogg?v=' + VER); a.volume = .35; a.play().catch(() => {}); } catch (e) {} };

const DBG = { win: false, ally: null, cc: null };      // ally = an ALLIES id that joins the NEXT fight (debug menu)
// ---------- save ----------
const SAVE_KEY = 'wanderblade_v3';
let S = null; try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
S = S || { coins: 0, junk: 2000, arc: 0, run: null, t: Date.now() };
potMig();                                        // js/heroes/potential.js
// HP and hunger are permanent (not part of a run) since Step 3.6; old saves take them from the run in progress
if (S.hunger == null) S.hunger = S.run && S.run.hunger != null ? S.run.hunger : 100;
if (S.hp == null) S.hp = S.run && S.run.hp != null ? S.run.hp : null;   // null = full (set in showStats)
S.bag = S.bag || [];
S.book = S.book || {};      // Card Book: ids of cards used in an adventure
S.loot = S.loot || [];      // loot bag: [{id,n}], see LOOT in data.js
S.gear = S.gear || { bag: [], eq: {} };      // equipment bag and what each hero wears, see js/heroes/gear.js
gearMigrate();
S.up = S.up || {};
mstMig();                                        // js/heroes/mastery.js
S.shop = S.shop || {};      // shop purchases { id: { n: bought, p: period key } } (js/menus/shop.js)
S.mush = Object.assign({ y: 0, b: 0, r: 0 }, S.mush);      // mushrooms owned (EXP items, MUSH in data.js)
for (const u of Object.values(S.up)) for (const k of ['hp', 'atk', 'def']) if (u[k]) {      // 5v: the separate HP / ATK / DEF upgrades are gone: give their coins back
  for (let n = 0; n < u[k].b; n++) S.coins += Math.round(UP_COST.core.base * Math.pow(UP_COST.core.grow, n));
  delete u[k];
}
if (!S.abMig) { S.abMig = 1; if (S.arc > 0 || S.coins > 0 || S.run || Object.keys(S.up).length) for (const h of HEROES.slice(0, 3)) { S.up[h.id] = S.up[h.id] || {}; if (!S.up[h.id].ab) S.up[h.id].ab = { b: 1, u: 1 }; } }      // Step 4d-4a: every hero's ability starts at rank 0; saves that already played keep the rank 1 the first three heroes used to own
S.asks = S.asks || { own: [], eq: null, v: {} };      // arc skills (Step 4c-5): own = ids, eq = the equipped one, v = chosen variant per id
const hero = () => HEROES.find(h => h.id === S.hero) || HEROES[0];       // the selected hero (Equip tab)
const abMin = hid => { const h = HEROES.find(x => x.id === hid); return h && h.abStart != null ? h.abStart : 0; };      // the rank a hero starts with: 0 for every hero (rank 0 does nothing; rank 1 is bought)
const upOf = (hid, key) => {                    // b = levels bought, u = levels switched on (key 'lv': levels above 1)
  const o = ((S.up[hid] || {})[key]) || (key === 'ab' ? { b: abMin(hid), u: abMin(hid) } : { b: 0, u: 0 });
  return key === 'lv' ? { b: o.b, u: o.b, x: o.x || 0 } : o;      // the level is EXP now: no switching levels off, x = EXP toward the next level
};
const upLocked = () => !!run;                    // Step 3.8b: while a run is active (adventuring OR resting) you can buy, but not switch levels off/on
const advOn = () => !!S.advOn;                                            // Adventure and Boss Challenge are off unless Debug turns them on (S.advOn)
let chal = null;                                                          // Boss Challenge in progress: { arc, mul, diff } (Step 4c-6)
const arcNow = () => chal ? chal.arc : S.arc;                               // the arc being played (a challenge plays an earlier arc)
const kNow = () => T.DEF_K * Math.pow(T.K_ARC, arcNow() || 0);             // K of the arc being played (K_ARC per arc; enemy DEF is scaled by the same factor, so blocked shares never depend on it)
let resetting = false;
function bookSync() { if (S.run && S.run.cards && !S.run.chal) for (const id in S.run.cards) S.book[id] = 1; }      // cards of the current run go into the Card Book (called before a run is cleared too)
function save() { if (resetting) return; bookSync(); collScan(); S.t = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

if (S.chalBak) { const b = S.chalBak; S.hp = b.hp; S.hunger = b.hunger; S.coins = b.coins; S.junk = b.junk; S.bag = b.bag; S.loot = b.loot || S.loot; S.chalBak = null; if (S.run && S.run.chal) S.run = null; }      // the app closed during a Boss Challenge: put everything back
let run = S.run, mode = 'idle', paused = false, frozen = false, busy = false;      // `paused` = the pause window, `frozen` = the Freeze button (everything stops, every window and button still works)
if (run) { run.flags = run.flags || {}; run.cb = run.cb || []; run.recent = run.recent || []; run.slots = run.slots || {}; run.spent = run.spent || {}; if (run.cards.openmind) { delete run.cards.openmind; run.slots.skill = 1; } if (!run.myth && !run.chal) { const dl = daysInArc(); run.myth = { day: Math.min(dl, run.day + 1 + Math.floor(Math.random() * Math.max(1, dl - run.day))), n: 0 }; } }     // old saves (Step 3.9 fields; the Mythic flow)

// The fight in progress (old Adventure sets these; empty otherwise). Read by the stat layer and the menus.
let inFight = false, curFoe = null, curSt = null, curP = null, curTeam = [];      // the enemy and allies of the fight in progress (read by the Stats window); curP = the fight's own copy of your stats
const r1 = x => Math.round(x * 10) / 10;
