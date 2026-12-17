# Wanderblade — GAME DESIGN (how the game works now, and what the user decided)

Rules, numbers and decisions. Unbuilt items are marked [PLANNED], [IDEA] or [OPEN].

## 1. The game and design intent

- **Audience and tone:** a personal project; the user is the only player, and it is not a kids' game. Theme and dialogue can be darker and more mature. Write original lines.
- **Wanderblade:** a landscape 2D idle adventure in HTML/JS for a 2436×1080 phone, fullscreen. The hero runs right on a looping street. Scene left, dialogue / log right; pause and day progress on the top bar. The main menu leads to **Character, Upgrade, Skills, Shop, Adventure**; the other pages show them as a left rail.
- Runs: **arcs → days → nodes**; each arc ends with a **boss**. Steps cost hunger; level-ups give cards.
- **An adventure, not a fighting game:** you never know what comes next, **a creature's look never tells what it wants**, and not every encounter pays out.
- **Persistence:** collected things are kept through resting, abandoning, winning and clearing. A defeat costs only a little. HP and hunger are permanent (a defeat sets HP to full for now). Run cards last one run; real progression is the Upgrade tab.
- **Story creatures** are the game's identity: their choices change the adventure (10). Choices are plain actions that don't tell the outcome.
- **Heroes:** Warden = tank who defends weaker allies, Archer = glass cannon, Scout = many small hits + dodge counter, 3rd Oracle = staff mage who calls the Smite down. Balance is the early baseline; don't retune unprompted.
- **Allies are real support.** Bosses are the hard part and rank Arc 1 < 2 < 3.

## 2. Heroes and stats

### Roles
Everyone < role < hero. Everyone: Speed 100, threat 1.5.

| Role | HP | ATK | DEF/MDEF | Other |
|---|---|---|---|---|
| Tank | 145 | 9 | 15/15 | block 10%, threat 2.5, guard .3, Speed 90 |
| Fighter | 125 | 14 | 11/11 | crit 5%, block 5%, threat 2, guard .15 |
| Ranger | 90 | 21 | 3.2/3.2 | crit 10% |
| Assassin | 105 | 11 | 3.2/3.2 | crit 15%, combo 20% (max 1), evasion 15%, Speed 110 |
| Mage | 80 | 0 (Magic Power 20) | 4/9 | crit 5%, magical |
| Support | 110 | 8 | 8/8 | resilience 10%, threat 1.2 |

- Crit damage is extra damage on top of a normal hit: Archer 100%, Scout and Oracle 75%, Warden 50%.
- Fighter, Mage and Support are templates with no hero.

### Heroes
| Hero | Role, weapon | Specials | Ability |
|---|---|---|---|
| Forest Archer | ranger, bow | Crit Damage, Penetration, Opening Shot | Eagle Eye |
| Knife Scout | assassin, knives | Combo, Crit, Evasion | Shadow Step |
| Blade Warden (base ATK 8) | tank, spear | Block, Last Stand, Second Wind | Iron Resolve |
| Old Wanderer | legacy | | |

- **3rd Oracle** (`dark_oracle3`) [DRAFT numbers]: Mage, ranged, staff, Magic Power attack with the Default Orb, base Magic Power 18.
- New heroes start at 0.

**Specials** (10 levels; values per level):

| Special | Per level | Max |
|---|---|---|
| Crit Damage | +5% | Archer 250% total |
| Penetration | ignores +2% DEF, +3% more on charged arrows | 20% / 50% |
| Opening Shot | +10% | 100% |
| Combo | +3% | Scout 50% |
| Crit | +1.5% | Scout 30% |
| Evasion | +2.5% | Scout 40% |
| Block | +3% | Warden 40% |
| Last Stand | -2% damage taken below 50% HP | |
| Second Wind | 10% + 3% chance, when hit or dodging, to heal 50% of the raw hit | 40% chance |
| Magic Penetration (Oracle) | +3% | |
| Spellvamp (Oracle) | +0.3% on every skill, +0.3% more on the Smite | |
| Skill Damage (Oracle) | +1% every skill, +2% Smite, +3% Judgement Smite (added layers) | |

**Abilities** (ranks 0-5, start at 0; each row shows a "Rank 5:" line):
- **Eagle Eye:** every 3rd shot (2nd at rank 5) is a charged arrow that always crits, +10% damage per rank; counts combo shots; stacks with Third Strike.
- **Shadow Step:** after a dodge, 1-2 knives (2-4 at rank 5), 45% ATK at rank 1, +10% per rank (85% at rank 5). Free shots: no shot count, combo, opening or card extras.
- **Iron Resolve:** each hit taken or dodged adds rank% hybrid DEF this fight (10 stacks); reflects 10% of damage taken per rank (adds to Thorns, no cap); rank 5 heals half your Thorns damage. The Warden must not out-hit the Archer.
- **Smite** (150% to 250% Magic Power [CONFIRMED]):
  - Every 3 rounds (2 with the hero card), before his normal attack. The main enemy takes it all and is stunned a turn; others take 75% (2 enemies) or 50% (3).
  - 30% are **Judgement Smites**: before the hit, Exposed, Paralyzed and Blinded on the main enemy for 2 of its turns.
  - Rank 5: a Smite that is not a Judgement makes the next one certain.
  - The timer and that count live in the run.
  - Hero card [DRAFT]: Final Verdict.
- Saves that already played keep the free rank 1 of the first three heroes.

### Hero level (per hero)
- 1 to 100, not tied to arcs, one purchase.
- HP = base x (level + 5) / 6; ATK and Magic Power = base x (level + 10) / 11 [DRAFT].
- Costs [DRAFT placeholder]: level 15 x 1.10^n, special 30 x 1.12^n, ability ranks 50 / 100 / 200 / 400 / 800.
- Buying switches a level on if all were on. - / + switch levels off / on free, no refund (one level off = that level's HP and ATK).
- Same - or + twice within 0.7 s: ±5 / ±10 chips for 3.5 s.
- During an adventure you can buy but not switch.
- Saves with the old HP / ATK / DEF upgrades get their coins back.

### DEF
- Blocked share = DEF / (DEF + K), K = 60 in every arc (`K_ARC` 1); enemy DEF uses the same K.
- DEF is not bought: hero base plus gear and cards. The stat sheet shows `33% (32)`: share (points).
- **From cards and gear** it is a blocked percent: total = 1 - (1 - base) x (1 - cards) x (1 - gear). Every DEF effect reads the total. No role rules or hard cap for gear. Light armor: small block plus evasion.
- Accuracy (`acc`, heroes 0) is subtracted from the hero's evasion by an enemy's `acc` (no enemy has any; enemies have no evasion).
- [IDEA] From Arc 4, each arc's levels add a percent of the current total (about x1.5 per arc).

### Stat rules
- Evasion, Resilience, Damage Reduction, DEF blocked and Penetration combine multiplicatively (diminishing returns, no caps).
- Crit chance, Combo, Accuracy, Block, Crit damage, Speed and Thorns add, uncapped.
- Lifesteal and Spellvamp are capped at 20%.
- Magic Power is the attack of magical heroes.
- The stat sheet shows every basic stat (Core / Offense / Defense / Hero); tapping one opens a short bubble.
- [PLANNED] Stats below 0: DEF and Evasion are clamped at 0 until a floor is designed (e.g. negative DEF raises damage by at most 1.5-2x).

### Stat modifiers
- Anything that changes ATK or DEF, however briefly, goes through one modifier list, read by combat, pills and the Stats window. Damage-only effects (Eagle Eye, Momentum, Third Strike, Echo, Archmage, Loaded Dice, Counter Stance, Spellblade, Finisher) stay out.
- Final = (base + flat + borrowed) x (1 + sum of all "+X%", never below 0) x each "X% more". All current buffs are "+X%"; no "more" effect exists.
- Run effects (events, weather, travelers, Glutton, Campfire Tales) last N fights and count outside fights; ATK raises ATK and Magic Power, DEF raises both DEFs.
- Shield Bash borrows from current DEF and MDEF, so stacks and percent buffs scale it, and Echo and Archmage scale it with ATK. Fresh Legs also applies to counters.
- Max HP, speed and the "damage blocked" cards (Plating, Warding, Toughness) are outside the list; percent DEF buffs scale the points they leave.

### Skill stats (3rd Oracle only)
`skdmg` (every skill), `smdmg` (Smite), `jgdmg` (Judgement Smite), `smvamp` (Smite Spellvamp). Stat sheet rows show running totals: Smite dmg includes Skill dmg, Judgement dmg includes both, Smite vamp includes Spellvamp.

### Buff types
1. **Stat buffs** change the stat:
   - flat;
   - percent (Berserk, Fresh Legs, Underdog, Coin Toss, Iron Resolve, run effects, Well Fed, Heavy Pockets, Veteran, Hoarder, Fortify, Might, Glass Cannon, Endless Combo, Borrowed Power);
   - borrowed (Shield Bash);
   - converted (no card yet): the source, read after its own buffs, loses all or a share and the target gains amount x rate as flat (10 DEF + 10 MDEF at x2 = +40 ATK).
2. **Damage bonuses** change a hit: Echo, Archmage, Momentum, Eagle Eye, Third Strike, Counter Stance, Spellblade, Loaded Dice, Finisher, Chain Combo, Parry counter (50%), Phoenix blast (250% ATK).
3. **Own stats:** crit, crit damage, evasion, accuracy, resilience, combo, penetrations, block, Damage Reduction, Lifesteal, Spellvamp, max HP.

## 3. Damage

- **Defense:** reduction = DEF / (DEF + K), no cap; a landed hit does at least 1. Physical DEF and Magical DEF (MDEF); anything that changes "DEF" changes both.
- Enemies have `def`, optional `mdef` (default = def) and a damage type phys / mag / hyb (all current enemies are physical).
- **Hybrid** = half of each; anything using both defenses, attacks or penetrations is called "hybrid". Damage numbers: red physical, purple magical, pink hybrid.
- **Penetration** shrinks the enemy's DEF before the hit (40%: DEF 10 counts as 6). Normal attacks use your attack type's: Physical Pen vs DEF (Archer, Scout, Warden), Magic Pen vs MDEF (magic heroes), the average for hybrid.
- **Skill damage** [type per skill PLANNED]:
  - Power = the higher of ATK and Magic Power x the skill's %.
  - The skill's damage type (magic unless the skill says otherwise) decides the defense hit and the penetration.
  - **Skill penetration** = the skill's own ignore (Starfall's half MDEF), the arc skill's bonus and your penetration for that type, multiplied together.
  - Every card skill is magic today, so card skills need Magic Pen; which skill gets which type is not decided.
  - Raider's Mark uses your attack type and its penetration.
  - Burn and poison are always magic: MDEF, Magic Pen.
- **Speed** (always on):
  - Stat `spd` (see Roles; gear gives it on boots and accessories, no card does; always on stat sheets).
  - Enemies are fixed (default 100; goblin 120, orc 90, ogre 80, golems 70; boss 100; placeholders).
  - A round stays the unit. Each round the faster side's meter gains its speed / the other's (capped at 2); it acts once per whole point and keeps the remainder (1.5 gives 1, 2, 1, 2). The slower side acts once.
  - An action = a full basic turn (hits and combos); the enemy's extra actions are extra hits with their own combo roll.
  - Skills, Raider's Mark and every-Nth-round effects stay per ROUND. Overdrive adds one extra turn on top.
  - Packs: every unit has its own speed and meter (a slower unit still acts once); your extra actions follow the pack leader's speed.
  - Boss minions hit once a round. Stun / Frozen skip your whole turn. A log line shows both speeds when they differ.

## 4. Combat

### Turns
- Turn-based, no cooldowns. A round = your turn, then the enemy's.
- Order: hero (combo chain up to the combo max), each living ally once, enemy (combo chance).

### Status effects
- **Enemy effects**: set only by the Judgement Smite, on the main enemy for 2 of its turns; at rank 5 also on the others for 1 turn (no stun, each can resist). Counted at the end of each enemy turn (a stunned turn counts).
  - **Exposed:** takes 20% more damage from your skills, not basic attacks.
  - **Paralyzed:** deals 20% less damage, 20% less Speed.
  - **Blinded:** at the start of each of its turns, 40% chance (`T.BLIND_MISS`) it can't attack (no attack, no combo). Skills and boss moves still work. Not CC and not a stat; your Evasion still applies when it attacks.
- **Burn / poison:** stacks of % of enemy MAX HP per round (cap 5, half on bosses), cut by Magic DEF, Magic Pen applies, no crit.
- **Crowd control on the hero:** Stun (skip your turn; Resilience can resist), Frozen and Suppress (skip your turn, Resilience can't; only the look differs). Bosses use a CC entry (none yet).

### Allies
- Support. Story allies are shares of the enemy's BASE stats (before Enrage); summons are shares of the HERO's.
- Max 2: story ally (slot 0) joins at a set moment for the whole fight; summon (slot 1) joins each fight from a card, the newer replaces the older.
- Attack the enemy's Physical DEF, no crits, one hit per round. No levels, no HP carried between fights, no abilities, not in the Upgrade tab.
- Valkyrie: 50% HP, 75% ATK, 50% DEF / MDEF of the boss, threat .6.
- **Targeting** (only when an ally stands): each enemy hit (combos roll again) picks hero or ally by weighted threat (hero 1.5; Warden 2.5; no position rule on purpose).
- **Guard:** the Warden (.3) steps in when an ally is chosen ('Guard!').
- A downed ally is skipped until the fight ends and gets up after a win (only ever knocked out).
- Normal fights have one enemy; the Archer's fragility could come from targeting later.

### Bosses
- **Heavy blow:** every Nth round 'Winds up...', and the FIRST hit that round does x the damage (a combo hit is normal; may hit an ally).
- **Enrage:** once, below an HP share, ATK up, 'Enraged!'.
- Only the Arc 1 boss has abilities. Arc 2 / 3 bosses get theirs when the arc is built (keep Arc 1 < 2 < 3; Arc 3 Stone Colossus: all that plus a shield phase or magic damage). The Arc 2 Lich plan replaces the Ogre Chief (13).
- **Minions:**
  - One appears ('Backup!') when boss HP falls under the next threshold (checked once per round, so max one per round).
  - ATK 50% of the boss's BASE ATK, DEF / MDEF 0, no combo, HP = a share of the boss's base HP (Boar King: goblin 20% = 63 HP, ogre 30% = 95 HP).
  - An ally-only unit (the ogre) comes only when you fight WITH an ally: solo you get one goblin, at 66%.
  - Hits once per round after the boss and picks its target by the same threat weights (Guard works).
  - **While a minion lives, EVERYONE hits it first** (hero, Shadow Step counters, ally).
  - Minions vanish when the boss dies or you lose.
  - [IDEA] Spill-over damage from a minion kill to the boss.

### Packs [CONFIRMED]
- 2 (75%) or 3 (25%) enemies from the arc's pool, with or without a leader (50 / 50).
- Share of a normal enemy's HP and ATK:

  | Enemies | No leader | With leader |
  |---|---|---|
  | 2 (total 140%) | 70 + 70 | 100 + 40 |
  | 3 (total 180%) | 60 + 60 + 60 | 100 + 40 + 40 |

- Each unit has its own DEF, threat 1, combo, speed and burn / poison / slow / stun. You hit by threat, they pick hero or allies by threat.
- You must kill ALL; each pays full EXP and coins. Boss fights have minions instead.

### EXP
- Fight EXP x 30 / (arc length - 0.5) (`T.XP_ARC`): about level 10 at the boss for any arc length, a lucky run 13 to 15. Each pack unit pays its own.
- A level-up heals 10%; no free healing after a win.
- **Bosses give no EXP and no skill pick** (coins stay).

### Enemies
- Arc 1 Meadow Road pool: goblin, satyr, satyr2, satyr3, orc, golem.
- **Boar King:** DEF 40 and MDEF 40 (40% blocked), Resilience and Effect Resistance 50%, combo .1, 60 coins.
  - Heavy blow every 4th round x2.
  - Enrage below 50% HP: +20% ATK, +20 Speed, heals 5% of the damage it deals (enemy `steal`, set by `abil.enrage.steal`).
  - Minions at 66% and 33% (goblin 20%, ogre 30% only with an ally; shout 'Bring out the big one!').
- Arcs 2 and 3 have placeholder bosses: Ogre Chief (DEF 15), Stone Colossus (DEF 20), both Resilience and Effect Resistance 50% [DRAFT]. The user wants them renamed to fit the art.

### Enemy levels and day curve [numbers DRAFT; `T.ENEMY`]
- A normal enemy has a level, 20 per arc (1-20, 21-40, 41-60), rising with the day. Bosses have none.
- HP = 25.2 x day x (level + 5) / 6; ATK = 4.125 x day x (level + 10) / 11.
- `day` rises from 0.83 (HP) / 0.545 (ATK) on day 1 to 1 on the last day of the arc's longest run.

  | Arc 1 day | 1 | 2 | 3 | 4 | 5 | 6 |
  |---|---|---|---|---|---|---|
  | Normal HP / ATK % | 20 / 15 | 40 / 30 | 60 / 45 | 80 / 60 | 100 / 75 | 120 / 90 |
  | Elite HP / ATK % | 40 / 30 | 80 / 60 | 120 / 90 | 160 / 120 | 200 / 150 | 240 / 180 |

- Elite = twice the day's normal.
- Each normal enemy rolls a role (Tank, Fighter, Assassin; `FOE_ROLES` in js/data.js) that multiplies HP, ATK, DEF and speed; level and role show under it.
- Boss HP / ATK totals, arc bonus included: Arc 1 300 / 100%, Arc 2 450 / 270%, Arc 3 600 / 440% (HP [CONFIRMED]; ATK [DRAFT]). Other boss stats are capped the same way if ridiculous next to a hero.
- If ATK is still too high: 0.6 of HP instead of 3/4.
- **Win-rate target** [CONFIRMED]: 50% on Arc 1 for a base hero (no upgrades, gear or cards), the boss left alone.

### Enemy resistances
- `resil` resists a stun (hero Stun, Smite, Time Stop); `eres` resists each other debuff (burn, poison, slow, Exposed, Paralyzed, Blinded).
- Rolled for each effect that lands (Judgement rolls its three separately), 0 to .8, default 0, set in `ENEMIES` / `STAGES`. Shown on the enemy Stats tab above 0.
- A resisted stun does not slow the enemy for Time Stop. Frozen and Suppress ignore Resilience.
- Heroes have no Effect Resistance (no enemy debuffs them).
- [DRAFT values] resil / eres:

  | Enemy | resil / eres |
  |---|---|
  | goblin | 0 / 0 |
  | Satyr Scout | 0 / .1 |
  | Satyr Raider | .1 / .1 |
  | Satyr Brute | .2 / .2 |
  | Orc | .2 / .1 |
  | Golems (Ancient) | .5 / .4 (.6 / .5) |
  | Ogre | .3 / .3 |
  | every boss | .5 / .5 |

### Planned and ideas
- **Enemy stats [IDEA, not built]**, in order; numbers wait for balance data:
  1. the other mirrored stats (evasion, Damage Reduction, crit, penetration, Physical / Magical DEF split per creature);
  2. boss abilities for Arcs 2 and 3, including a boss stun (`ab.cc` exists, unused);
  3. real Arc 2 / 3 pools and a per-arc multiplier for normal enemies (none before the arc list loops).
- **[IDEA]** Teams. Enemies that summon MORE THAN ONE creature are wanted. Max 3 units per side counting the hero / main enemy; cards that would add a 3rd ally are hidden from offers; the enemy side mirrors the ally lanes.

## 5. Run structure

### Arcs and days
- Each day has **7 nodes**. The arc's last day = 6 '?' nodes + the boss (skull icon, the only visible node).
- **Arc length is random per run:** 3-6 days (Arc 1), 5-10 (Arc 2), 6-12 (Arc 3); looped arcs reuse it; re-rolled after a defeat; the track shows only "Day N".
- Level, XP and cards are per arc: clearing an arc resets the run and opens the next.
- Hero swap (Equip tab) only between runs.

### Nodes and fights
- **'?' node weights:** fight 28, pack 8, npc 22, loot 10, berries 6, trap 6, elite 4, nothing 11, place 12.
- **Fights per day** [DRAFT weights]: 0 / 1 / 2 / 3 / 4 at 12 / 40 / 38 / 8 / 2% (average about 1.5), max 4. Fight, pack, elite and boss each count as one.
- A planned fight [CONFIRMED]: single 70%, pack 20%, elite 10%.
- A talk or place can add a fight while there is room; a planned fight that would then pass 4 turns quiet.
- At least 1 npc, at most 1 elite, no more than 2 of the same kind in a row.
- The Scout card reveals icons: fight / elite / boss, speech bubble for npc, `·` quiet, `!` berries or trap, chest loot.
- **Mythic cards:** Double Trouble doubles the day's rolled fights (still max 4), Brutal Expedition halves them (a half rounded by chance), both cancel out. A card taken during a day changes the plan from the NEXT day.

### XP, defeat, hunger
- XP need = 15 + 10 x level, x1.5 gain.
- **Defeat in Arc N:** back to Day 1 of Arc N, HP full (for now), each carried fruit has a 25% chance to be lost. Abandon run: pause menu, double confirm.
- **Hunger:** each step costs 5 (100 = full). At 0 you auto-rest, or choose to continue (each step then costs 8% max HP, with a warning; never kills, stops at 1 HP). The node finishes before the auto-rest; the next CONTINUE starts the NEXT node.
- **REST** (campfire): +1 hunger per 8 s, +1% max HP per 10 s, a small event every 45 s (app open). App closed: counts up to 8 h, a text-only event every 300 s, "While you were away" summary.

### Controls
- **Speed toggle** 1x / 2x, saved. Fights pause between turns.
- **Freeze button:** top right of the scene, on the road or in a fight. Stops the walk, fight, Hourglass sand and every wait, greys out Continue; menu, stats, bags, Cards window and Rest still work (resting is not frozen). Separate from the Pause window. Off outside an adventure.

### Boss Challenge
- Off for now (17); Debug turns it on.
- Unlocked after the first Arc 1 clear. The menu button is always listed; with an adventure running or before that clear it only says why it can't open.
- Only Arc 1 is usable.
- Difficulty (all boss stats): forced while an Arc 1 arc skill is missing: Medium (+50%) owning 0-1, Hard (+100%) owning 2. With all three: choose Easy (base) / Medium / Hard, no reward.
- A win on a forced difficulty lets you pick a missing arc skill.
- No cutscenes, no Valkyrie; Arc 1 DEF scaling; start at full HP; a defeat costs nothing; HP, hunger, coins, scrap and backpack are restored afterwards (also after an app close).
- Entry: 9 random cards (3 Stat + 3 Unique + 3 Skill, normal rarity odds, no adventure-only cards), shown in the Cards window, then 3 Legendary Upgrade picks.
- Boss HP / ATK / DEF / MDEF are multiplied; minions follow through the boss base stats.

## 6. Economy and bags

- **Coins:** fights, chests and camp tips pay x3; normal fights +50% per arc (Arc 2 x1.5, Arc 3 x2). Boss coins after x3: 180 / 300 / 450 in Arc 1 / 2 / 3.
  - A full clear of fights + boss pays about 378 / 861 / 1,615 (mid upgrades about 4.6 Arc-1 clears, max about 24.6; chests and events on top).
  - Target: mid in about 4 runs, max in 15-20 Arc-1 equivalents.
- **Scrap** (`junk` in code): no use yet; selling is part of the shop.
- **HP and hunger are permanent:** only adventuring, resting and eating / healing change them (null HP = full).
- **Fruit bag:** 8 slots, stacks of 5, saved outside the run, opening does NOT pause, eating is manual (disabled at 100 hunger).
  - Hunger: Blueberries 8, Strawberry 10, Apple 15, Orange 18, Banana 22, Avocado 28, Golden Apple 50 (rare).
  - Sources: berries node 1-2 fruit, treasure 40%, enemies 15%, bosses always 2, merchant 'Fruit (2)', camp forage 1.
- **Loot bag:** next to the Fruit bag, 50 slots, stacks of 10, viewable any time (grid scrolls, buttons stay), never lost on a defeat.
  - **Junk** is sold for coins (the lower value) or turned into scrap; **keepsakes** and adventure-only items are kept or discarded; a toggle picks one item or the stack.
  - **Drops** (DRAFT numbers, `T` in adventure.js): a fight drops a junk item 22% (Elite 50%, boss always); every treasure find (loot node, crossroads coin path, searched camp) holds one; a keepsake comes with a drop 8% (boss 30%, treasure 20%).
  - Junk weights: Rusty Nail 50, Torn Cloth 35, Cracked Pot 15. Only keepsake: Strange Feather. A full bag says so and the item is lost. Items are placeholders.
  - Gear drops are separate (12).
- **Shop:** planned, not designed; scrap's use is decided with it.

## 7. Cards

### 7.1 Card intent
- **Unique** = "can be anything": conditional, scaling, rule-bending; affects stats, skills, hero abilities (think Slay the Spire relics, Balatro jokers, Vampire Survivors).
- Cards may give an ally (Stray Companion, Shadow Clone) or depend on enemy groups (special encounters only).
- Old cards may be cut or retuned.
- Hero-only cards must be BIG (like Eagle Eye / Shadow Step / Iron Resolve, not "+1 knife").
- **Draft a few, measure, then add more.** The user playtests and tunes by hand.

### 7.2 Spec (agreed)

**Types and slots**
- **Skill** (magic with a trigger; mostly magic damage), **Unique** (conditional, scaling, rule-bending, run-layer), **Stat** (plain power; also the fallback).
- 3 different cards per type per run.
- **Legendary** has no slot of its own (competes inside its type).
- **Mythic** has no slot limit or slot rules: from the black altar, not level-ups; Mythics stack endlessly (7.5).

**Rarity per type**
- Skill and Unique: Common, Rare, Epic, Legendary.
- Stat: Common and Rare for plain families; Epic / Legendary for stat cards with a twist (Legendary: Berserk, Fortify, Chain Combo).
- Mythic: event-only rule-breaker with a hard cost.

**Type test**
- A Unique that can be rewritten as "+X% ATK" without losing anything is a Stat card.
- **Skill** = makes its own hit of damage (physical or magic). A card that only changes stats or how normal attacks hit is Stat or Unique.
- Healing cards are Unique unless they also deal damage (then Skill).
- Thorns, Parry and Last Word stay as they are.

**Upgrades:** not "the same card again". A separate **Upgrade card** ("pick one of your cards to upgrade it") with its own rarity, targeting only cards of its rarity or lower; the higher it is above, the more levels.

| Upgrade card | On Common | On Rare | On Epic | On Legendary |
|---|---|---|---|---|
| Common | +1 | no | no | no |
| Rare | +2 | +1 | no | no |
| Epic | +3 | +2 | +1 | no |
| Legendary | +3 | +3 | +2 | +1 |

- Never overshoot a card's max. Max levels: Common 3, Rare 3, Epic 3, **Legendary 2** (level 1 must already be complete), **rule-changers (Wide Offer, Overdrive...) and Mythic 1**.
- No Upgrade card when nothing can be upgraded; max-level cards are not targets; show the result before the pick ("Spark: 50% -> 70%").
- Stat cards can be upgraded too. Run cards KEEP their Upgrade cards.

**Offers**
- A level-up shows **3 cards**, **random and equal** among eligible cards, at least 2 types.
- **Slot weighting:** a type with empty slots shows MORE often, a full type LESS (it can still show, for swaps); all full = equal again (the user knows this makes runs longer; tune with pacing numbers).
- **Upgrade card:** at most ONE per offer; LESS often with few cards or no full type, MORE as slots fill.
- **Skip:** always available, small reward (coins or similar; amount OPEN).
- **Swap:** only when the type's slots are full; pick, then choose the card to replace. Replacing an **Epic or higher shows a warning** (with the lost level), can be turned off in Settings.
- **Rarity:** a hidden **pity counter** (each offer without Rare+ raises better-rarity weights, resets when one shows) and a hidden **Luck** (`run.luck` multiplies Rare+ weights; never a number; a non-numeric tell; capped or fading; sources: NPC blessing via callbacks, a shrine, a clover...). Numbers OPEN.

**Mythic altar**
- A black altar on a hidden '?' node (planned by the flow in 7.5, never a random place).
- Price: -30% max HP, or coins 25 x (1 + .5 x arc), or 30 hunger; then choose 1 of 3 Mythics you don't own.
- Each Mythic held raises every price 50% (placeholder).
- Walking away is free: the altar moves to a later node (lost on the last day). Never offered when no Mythic is left.

**Arc cards** [CONFIRMED]: once-per-arc arc skills (e.g. Meadow Companion). No upgrades, always scale with the hero's stats, feel like a playstyle, Legendary-tier power.

**Skill triggers**
- Each skill declares one trigger from a small fixed set: every Nth attack, cooldown in rounds (counter on the icon), on crit, any skill cast, on dodge or block, round start, HP threshold once, on death, once per fight.
- A triggered cast does NOT count as a cast for other triggers (no chains).
- Decide whether combo hits count as attacks.
- Keep skill animations short and queued so fights stay readable on a phone.
- Statuses, shield, revive and unique state exist (ARCHITECTURE).

### 7.3 Offers, rarity and card rules

**Offers**
- At least 2 of 3 types; no family lock, so stat cards stack freely.
- Slot weighting 1.6 (free slots), .5 (full).
- At most one Upgrade card.
- **Rarity first:** rolled by weight (55 / 28 / 12 / 5), then a card of that rarity, so adding cards never changes odds.
- Rare+ pity +25% per offer without one. Hidden Luck (`run.luck`, no source yet).
- **Legendary pity** (placeholder, unmeasured): +60% Legendary weight per offer without one; after 6 misses the next offer must hold one (about 87% of 6-offer runs see one; runs have about 4-6 level-ups).
- Swap has the Epic+ warning. The Mythic altar offers 3.

**Card text:** numbers that change per level are highlighted (offers show level 1, an upgrade pick "5% -> 10%", the Cards window the next level); mechanic words use stat colours; only for cards with a level list (stat families, Thorns; others when reworked). An offer shows the type as a bold tag.

**Card rules**
- Lifesteal and Spellvamp stay plain Stat families.
- **Counter Stance:** only offered to the Knife Scout or when you own Parry.
- **Veteran:** counts fights won while owned, so an upgrade re-counts them at the new rate (cap +100% ATK).
- **Hoarder** (placeholder numbers): +1% ATK per 10 coins held, cap 30% / 45% / 60%, +20% coins from fights.
- **Scavenger:** every scrap gain x1.3 (the fraction is a chance).
- **Stray Companion** / **Shadow Clone:** copy 25% / 75% of ALL your stats (HP, ATK, DEF, MDEF).
- **Parry:** adds diminishing evasion; every dodge counterattacks for 50% ATK (Shadow Step knives and Parry counters both count as counterattacks).
- **Chain Combo:** a combo hit may hit once more for 50% damage (30% per level).
- **Iron Skin:** stacks per level like another copy (Damage Reduction in round 1 / after).

**Card windows**
- **Card Book** (menu): every card, "???" until used in an adventure (not Boss Challenge); a card from the end of an adventure counts. Debug can reveal all / clear.
- **Card text strip:** tapping a card in the Book, Cards window or Upgrade / Replace pick shows its text at the bottom (tap it to close; another card swaps the text).
- Upgrade and Replace screens list tiles by type, scroll, and need a button press; the 3-card offer shows text on the cards and picks on tap.
- **Cards window:** Stats | Unique | Skills columns + Mythic row, type tag on every tile, tap = description; cards past a slot count (debug) are dashed and the header turns red.

**Stat cards**
- Plain families (HP, ATK, DEFs, crit, evasion, accuracy, resilience, combo, crit damage, penetrations, block, Damage Reduction, Lifesteal, Spellvamp): Common / Rare, three levels (values in the ledger). Twist cards (Epic / Legendary) are in the ledger.
- ATK cards raise the higher of ATK and Magic Power. DEF cards: total blocked = 1 - (1 - upgrades) x (1 - cards).
- **Shield Bash** adds a share of EACH defense to ATK before multipliers and crits (20 ATK, 10 DEF, 10 MDEF at 5% = +1 ATK); never replaces ATK.

**Run-layer cards**
- **Brutal Expedition:** normal and pack enemies 1.5x HP, ATK, DEF, MDEF (Elites 1.2x); bosses, minions, EXP and coins unchanged.
- **Final Destination:** after the current node, jump to the first node of the arc's last day; the card is spent; skipped days give nothing (the Valkyrie's day too). Not offered on the last day.
- Double Trouble, Brutal Expedition and Final Destination have no second cost on purpose.
- **Fresh Start:** heals at the start of every day (also after Final Destination).
- **Quick Study:** EXP from fights only.
- **Second Helping:** more hunger from fruit eaten from the bag.
- **Bounty Hunter:** coins and scrap from Elite and boss fights.
- **Wayfarer's Rhythm:** counts this run's steps; a free step also skips starving damage.
- **Forager's Luck:** rolls once after every win, besides the normal fruit drop.

**Consumables**
- A card with a consume rule removes itself when it fires: `save` (it saved you), `use` (instant), `hit` (you take a hit), `fight` (after n wins; no card uses `hit` or `fight`).
- A spent card leaves its slot, is not offered again this adventure, has no levels and is never an Upgrade target.
- Built: Phoenix Rebirth (revives once), Slot Scroll (instant: +1 slot for Skill / Unique / Stat, max +1 per type, hidden once all three have it), Wide Offer (4 cards per offer), First-Round Ward (no damage in round 1 of every fight).

### 7.4 Card ledger (what is in the game now)
`max` = levels. Numbers are level 1 unless the line says otherwise. **Not confirmed by the user** = added by Claude on its own. Update this ledger whenever a card changes.

**Mythic**
- Twin Blades (`twin`, max 1): Attack twice every turn, but take 30% more damage (each of the two attacks rolls its own combo)
- Glass Cannon (`glass`, max 1): +120% ATK, but -20% max HP and -10% physical and magical damage blocked
- Bulwark (`bulwark`, max 1): +50% hybrid damage blocked, but you deal 20% less damage (all damage: attacks, skills, Thorns, burn / poison)
- Endless Combo (`endless`, max 1): +50% combo chance and every combo hit strikes once more for 50% damage, but -30% ATK
- Vampire (`vamp`, max 1): Heal 8% of damage dealt, but -30 Speed
- Starfall (`starfall`, max 1): Every 3 rounds: 600% ATK. Your other skills deal half damage in the first 3 rounds of a fight. -10% Spellvamp (negative Spellvamp costs HP for skill damage, never kills)
- Double Trouble (`dtrouble`, max 1): Fights happen twice as often
- Brutal Expedition (`brutal`, max 1): Fights happen half as often. Enemies have 1.5x stats (Elites 1.2x, bosses unchanged)
- Final Destination (`finaldest`, max 1): Skip ahead to the first adventure of the final day
- Borrowed Power (`borrowed`, max 1): +200% ATK, but you lose 1% max HP every round and 0.2% with every step. It can kill you
- Time Stop (`timestop`, max 1): Once per fight: enemies lose their first 2 turns and have 0 Speed during them (you act at the top Speed rate, 2 actions a round). -20% Accuracy
- Echo (`echo`, max 1): The first time each skill is cast in a fight, it casts twice. Basic attacks deal 50% damage in the first 3 rounds
- Archmage (`archmage`, max 1): Skill damage x2.5, normal attacks -50%
- Overclock (`overclock`, max 1): Every turn, a random skill of yours is cast without waiting for its trigger (not once-per-fight skills). Each cast costs 2% of your current HP
- Reaper's Mark (`reaper`, max 1): Normal enemies under 25% HP die instantly. Elites and bosses under 25% HP take 50% more damage. Enemies strike first (one free hit each before round 1). You take 30% more damage
- Hourglass (`hourglass`, max 1): A 3-second hourglass runs in every fight. Sand falls: deal 50% of an enemy's max HP (Elite 30%, boss 20%, ignores DEF). Sand sticks: lose 50% of your current HP. Even odds (Luck raises them); if the fight ends first, nothing happens. The sand runs on the fight clock: pause stops it, Speed x2 halves it

**Skill common**
- Spark (`spark`, max 3): Every 3rd attack: lightning for 50% ATK
- Frost Shard (`frost`, max 3): Every 3 rounds: ice for 40% ATK, enemy ATK -6% for 2 rounds
- Ember (`ember`, max 3): Every 2nd attack: fire for 25% ATK
- Wisp (`wisp`, max 3): Every round start: arcane for 12% ATK
- Rockfall (`rockfall`, max 3): Once per fight, in the first round: earth for 100% ATK
- Siphon (`siphon`, max 3): Every 4 rounds: shadow for 40% ATK, healing what it deals

**Skill rare**
- Fireball (`fireball`, max 3): Every 3rd attack: fire for 70% ATK, then burns for 1.5% of its max HP per round (3 rounds, stacks up to 5)
- Venom Bloom (`venom`, max 3): Every 3 rounds: poison, 1% of its max HP per round for 4 rounds (stacks up to 5)
- Chain Lightning (`chainlight`, max 3): Whenever a skill is cast: lightning for 35% ATK
- Vine Lash (`vine`, max 3): On a dodge or block: nature for 60% ATK
- Thunderclap (`thunderclap`, max 3): On a crit: lightning for 120% ATK
- Ashen Wave (`ashwave`, max 3): Once per fight, in the first round: fire for 150% ATK, then burns for 1.5% of its max HP per round (3 rounds, stacks up to 5); counts as fire
- Last Spark (`lastspark`, max 3): Once per fight, below 50% HP: light for 150% ATK, healing 8% of your max HP

**Skill epic**
- Meteor (`meteor`, max 3): Every 5 rounds: 160% ATK fire, the enemy loses its next turn
- Soul Drain (`drain`, max 3): On a crit: shadow for 50% ATK, healing what it deals
- Blizzard (`blizzard`, max 3): Every 4 rounds: ice for 80% ATK, slows the boss and its minions
- Third Strike (`triple`, max 2): Every 3rd attack deals +100% damage

**Skill legendary**
- Arcane Barrage (`barrage`, max 3): Every 2nd attack: 4 missiles for 34% ATK each
- Storm Caller (`storm`, max 2): Whenever a skill is cast: 50% chance of a free lightning for 50% ATK
- Tempest (`tempest`, max 2): Every 3rd round: storm for 150% ATK, resets all cooldowns
- Inferno Ground (`inferno`, max 2): Every round start: fire for 40% ATK; your fire damage +50%

**Stat common**
- Vitality (`s_hp_c`, max 3): +5% max HP
- Might (`s_atk_c`, max 3): +5% to your highest attack
- Plating (`s_defp_c`, max 3): +3% physical damage blocked
- Warding (`s_defm_c`, max 3): +3% magical damage blocked
- Toughness (`s_defh_c`, max 3): +2% hybrid damage blocked
- Precision (`s_crit_c`, max 3): +3% crit chance
- Brutality (`s_cdmg_c`, max 3): +10% crit damage
- Nimble (`s_dodge_c`, max 3): +3% evasion
- Focus (`s_acc_c`, max 3): +3% accuracy
- Steadfast (`s_resil_c`, max 3): +3% resilience
- Flurry (`s_combo_c`, max 3): +3% combo chance
- Piercing (`s_ppen_c`, max 3): +5% physical penetration
- Spellpiercing (`s_mpen_c`, max 3): +5% magical penetration
- Shieldwall (`s_block_c`, max 3): +5% block chance
- Stoneskin (`s_dr_c`, max 1): 10% less damage taken

**Stat rare**
- Vitality (`s_hp_r`, max 3): +10% max HP
- Might (`s_atk_r`, max 3): +10% to your highest attack
- Plating (`s_defp_r`, max 3): +6% physical damage blocked
- Warding (`s_defm_r`, max 3): +6% magical damage blocked
- Toughness (`s_defh_r`, max 3): +4% hybrid damage blocked
- Precision (`s_crit_r`, max 3): +6% crit chance
- Brutality (`s_cdmg_r`, max 3): +20% crit damage
- Nimble (`s_dodge_r`, max 3): +6% evasion
- Focus (`s_acc_r`, max 3): +6% accuracy
- Steadfast (`s_resil_r`, max 3): +6% resilience
- Flurry (`s_combo_r`, max 3): +6% combo chance
- Piercing (`s_ppen_r`, max 3): +10% physical penetration
- Spellpiercing (`s_mpen_r`, max 3): +10% magical penetration
- Shieldwall (`s_block_r`, max 3): +10% block chance
- Stoneskin (`s_dr_r`, max 1): 20% less damage taken
- Lifesteal (`s_steal_r`, max 3): Heal 1% of basic attack damage
- Spellvamp (`s_vamp_r`, max 3): Heal 1% of skill damage
- Well Fed (`wellfed`, max 3) (not confirmed): +15% ATK above 70 hunger, -15% below 30
- Heavy Pockets (`pockets`, max 3) (not confirmed): +2% ATK and max HP per fruit in the bag (up to 8 fruit)
- Coin Toss (`cointoss`, max 3) (not confirmed): At the start of each fight: heads +50% ATK, tails +50% DEF
- Glutton (`glutton`, max 3) (not confirmed): Eating fruit also heals 5% of your lost HP and gives +15% ATK for your next 2 fights

**Stat epic**
- Divine Shield (`dshield`, max 3): Once, below 40% HP: shield worth 25% max HP
- Iron Skin (`iron`, max 2): Damage Reduction: 50% in the first round, 20% for the rest of the fight
- Thorns (`thorns`, max 2): Reflect 40% of damage taken (80% at level 2)
- Fresh Legs (`fresh`, max 3): +50% ATK in the first 2 rounds of a fight
- Counter Stance (`counter`, max 1): After a counterattack, your next attack deals +50% damage, and your counterattacks deal 30% more
- Momentum (`momentum`, max 2): Each attack in a fight deals 9% more than the last (max +90%)
- Finisher (`execute`, max 2): +40% damage to an enemy below half HP (Elite 20%, Boss 10%)
- Parry (`parry`, max 2): +15% evasion; a dodge counterattacks for 50% of your attack
- Veteran (`veteran`, max 3): +1% ATK per fight won this run (max 100%)
- Underdog (`underdog`, max 3): +25% ATK and DEF against bosses and elites
- Spellblade (`spellblade`, max 3): After a skill cast, your next attack deals +50%
- Shield Bash (`shieldbash`, max 2): Adds 5% of your Physical DEF and 5% of your Magical DEF to your ATK (10% each at level 2); +30% DEF
- Hoarder (`hoarder`, max 3) (not confirmed): +1% ATK per 10 coins held (max 30%) and +20% coins from fights

**Stat legendary**
- Berserk (`berserk`, max 2): +80% ATK while below 50% HP
- Fortify (`fort`, max 2): +50% hybrid DEF and +30% max HP
- Chain Combo (`chain`, max 2): A combo hit has a 30% chance to hit once more, for 50% damage

**Unique common**
- Mending Light (`mending`, max 3): Every 4 rounds: heal 6% max HP
- Fresh Start (`dawn`, max 3): At the start of each day, heal 10% max HP (15% / 20%)
- Quick Study (`study`, max 3): +15% EXP from fights (25% / 35%)
- Second Helping (`seconds`, max 3): Eating fruit restores 50% more hunger (75% / 100%)
- Light Eater (`forager`, max 3) (not confirmed): Steps use 12% less hunger
- Lucky Pouch (`lucky`, max 3) (not confirmed): +15% coins
- Haggler (`haggler`, max 3) (not confirmed): Shop prices -15%, and merchants give a little extra

**Unique rare**
- Victory Snack (`snack`, max 3): Heal 6% max HP after each win
- Bounty Hunter (`bounty`, max 3): Elites and bosses pay +50% coins and +50% scrap (75% / 100%)
- Wayfarer's Rhythm (`wayfarer`, max 3): Every 5th step costs no hunger (4th / 3rd)
- Forager's Luck (`fruitluck`, max 3): After a win, 10% chance to find a fruit (15% / 20%)
- Scavenger (`scrap`, max 1) (not confirmed): +30% scrap from every source
- Stray Companion (`stray`, max 1): A small ally with 25% of your stats joins each fight
- Trailblazer (`trailblazer`, max 3) (not confirmed): ? nodes are revealed, and a place gives a free reward the first time you enter it
- Campfire Tales (`campfire`, max 3) (not confirmed): Resting heals 30% more and gives +15% ATK for the next fight

**Unique epic**
- Scout (`scout`, max 1): Reveal what ? encounters are
- Loaded Dice (`dice`, max 3): Each attack rolls 1-6: a 6 deals triple damage, a 1 misses
- First-Round Ward (`fward`, max 1): You take no damage in the first round of every fight
- Last Word (`lastword`, max 3) (not confirmed): Once per fight, if you would die: survive at 1 HP and deal all the damage you took this fight

**Unique legendary**
- Phoenix Rebirth (`phoenix`, max 1): When you would die, revive at 50% HP and blast for 250% ATK. Vanishes after saving you
- Overdrive (`overdrive`, max 1): Every 2nd round you get a free extra turn
- Wide Offer (`wideoffer`, max 1): Card offers show 4 cards
- Slot Scroll (`slotscroll`, max 1): Choose a card type: it gets 1 more slot for this adventure
- Fortune's Favourite (`fortune`, max 2): +50% coins, 10% of wins give a free card pick
- Shadow Clone (`clone`, max 1): A copy of you with 75% of your stats fights beside you
- Dead Eye (`deadeye`, max 1, archer only): +50% crit damage and +30% charged arrow damage
- Shadow Dancer (`shadowdancer`, max 1, scout only): +20% crit chance; Shadow Step throws more knives and they deal 5% more
- Unbreakable (`unbreakable`, max 1, warden only): +30% max HP and 5 more Iron Resolve stacks
- Final Verdict (`verdict`, max 1, 3rd Oracle only) [DRAFT]: The Smite comes every 2 rounds, and 60% of Smites are Judgement Smites


### 7.5 Mythic flow and notes
- Thorns has no diminishing returns; the Warden's self-heal has no cap. More Common / Rare Skill and Unique cards may follow.

**Mythic flow**
- Every run is guaranteed at least one Mythic. The first one's day is decided at run start (node hidden; if that day is skipped, the first day planned after it).
- After each Mythic the next day rolls for another: 50% after the first, 25% after the second, 12.5% after the third... (halves per Mythic held). A success places an altar that day; a fail ends the chain.
- Per run: about 50% exactly 1, 37.5% 2, 11% 3, 1.5% 4.
- Saved in `run.myth`, so closing the app can't reroll.
- The altar replaces a quiet node (nothing, place, loot, berries, trap) first, never a fight, the Valkyrie or the boss.
- Old saves get a day after the current one. Prices: 7.2.

**Open to tune**
- Twin Blades: each attack rolls its own combo (3+ attacks possible).
- Time Stop: 0 Speed gives you 2 actions a round while frozen.
- Accuracy has no use yet (no enemy has Evasion), so Time Stop's cost does nothing.
- Vampire's -30 Speed: you act less often than any faster enemy (Archer 70, Scout 80, Warden 60 vs enemy 70-120).

**Arc 2 / Arc 3 bosses must be harder:** a Lv. 20 core stat hero with NO cards cleared the Arc 2 boss easily and took about 50% off the Arc 3 boss. Those results predate hero levels 1-100 and the current boss HP: re-test first.

**Real-time cooldown** (idea, careful): like the Hourglass; tie it to the fight clock and Speed, pause it while any window or menu is open.

### 7.6 Open numbers
- Skip reward, Luck strength, altar price scaling, slot-weight formula, Upgrade chance, level-ups per run.
- Sizing (idea): Common about 3-5 upgrade levels of its stat, Rare 6-8, Epic 10-15.
- Card values are relative to the hero (percent of a stat).
- A card style tag (melee / throw / shoot) only once a generalist exists.

## 8. Arc skills and the Meadow Companion

**Arc skills**
- Permanent picks: one equipped, each with variants chosen in the Skills tab (all locked during an adventure).
- The first Arc 1 clear opens a pick of 1 (unbuilt ones greyed).
- Arc 1 has THREE; Arc 2 will have ONE (and can't be revisited).
- They grow with the hero (no upgrades), feel like a playstyle, Legendary-tier power.

**Arc 1** (round = your turn then the enemy's; fights only):

| Skill | Variants / effect |
|---|---|
| Verdant Ward | Renew: 10% max HP shield at fight start, +1% max HP each round start while under 10%. Bastion: 20% shield at fight start. Grey layer over the HP bar |
| Raider's Mark | every 4th round (combos don't count). Steady: 200% ATK, can crit. Brutal: 300% ATK, no crit. Highest attack stat, your attack type's penetration, no DEF ignore; Spellvamp applies |
| Meadow Companion | see below |

**Meadow Companion**
- Lasts the whole adventure, never revives.
- HP = role factor (tank 1.25, fighter 1.5, others 1.75) x your max HP, set at run start; your DEF / MDEF; threat 5.0; no ATK.
- Healer: heals himself 1% every 2nd round, you 5% max HP after a fight.
- Caster: each round a random owned skill at 50% power (a 20% basic hit if none).
- Both: +0.2% HP per Continue, 1% per minute while resting only; +10% hunger while he lives.
- Takes summon slot 1, so Stray / Shadow Clone are hidden from offers.
- Walks beside the hero all run, own HP bar, leaves the scene when he falls.

**[IDEA]** Regrowth: heal each round (1% max HP, 1.5% under half HP at last numbers). Careful: any heal-every-round effect broke balance.

## 9. NPCs, places and events

**Meetings**
- Roles are hidden and independent of the creature's look; not every encounter pays out.
- A creature stands in the road, the hero runs up, it greets, you pick from 2-3 buttons; it stays behind when you walk on.

**Roles**

| Role | What it does |
|---|---|
| merchant | hot meal / salve |
| gift | ATK buff / DEF buff / card pick |
| healer | |
| gambler | fair 50/50 |
| shrine | pay HP for ATK or coins for DEF, 4 fights |
| ambush | turns hostile, fight |
| hungry | gives the least filling fruit; half the time just thanks |
| faith | Yes / No, nothing for either; answer remembered |
| storyteller | |
| sleeper | wake: gift 45 / fight 35 / nothing 20 |
| thief | |
| swapper | only if the bag has food |
| fortune | marks the next '?' |
| challenger | duel, extra coins |
| riddler | |
| lost | left / right |
| stare | |

- The same role or place never shows twice within the last 3.
- Coin rewards have a spread and a 3% Lucky chance (x3).

**Callbacks**
- Feeding the hungry NPC: 50% the SAME creature returns 2-4 days later (big gift).
- Faith asker: 40% back 3-5 days later ("Still think so?", gives nothing).
- A due callback replaces the next random creature node.
- Flags, callbacks and recent picks are lost when the run ends.

**Places** (a node where nobody talks): crossroads (3 blind paths), bridge / fallen tree (long way -12 hunger, push through -10% HP), abandoned camp, old well, weather (+-10-15% ATK / DEF for 2 fights), footprints (vague hint).

**Events:** treasure, berries, trap, nothing (many lines). Travelers give buffs / nerfs to gift NPCs and camp visitors.

**Camp visitors:** during rest a creature may walk up, say a line and leave; CONTINUE sends it away; offline visits are text only.

## 10. Story: Arc 1, the Boar King and the Valkyrie

**Premise:** the Boar King's raiders terrorize the farms along Meadow Road (Day 1 logs the story text); fortune / hint lines name him; the clear message says the farms are safe at last. **Choices must not tell the outcome.**

**Meeting her** (Arc 1 only)
- On one random day (1 to arc length - 1) one node (preferably place / nothing / npc) is her meeting.
- She lies wounded; her lines only explain the scene (she came to hunt the Boar King and was ambushed).
- **Exactly three plain buttons, costs shown, no outcome hint, no scrap option:**

| Button | Rule |
|---|---|
| `Share a fruit (<least filling fruit>)` | hidden when the bag is empty |
| `Let her draw your strength (-N HP)` | N = 15% of CURRENT HP (never kills); disabled with 'you are too weak' when N < 1 |
| `Walk on` | grey, free; closing the panel counts |

- Either help = **helped**: she rises, thanks you (no promise, no boss hint), runs off; the next day a teaser node logs a feather line.
- Walk on = **ignored**: she is left lying.

**Boss intro**
- The Arc 1 boss fight opens with a cutscene (helped: she joins as an ally). He stands in the road mid-boast, raiders running behind him; he does not know you.
- Beats: boss far off, 3 raiders, black bars, camera to a standoff, boast, notice line.
  - Ignored: hero reply, maybe a mention of the winged woman (40%), the call.
  - Helped: hero cut-off line, she arrives by a fast bolt (dust, revealed), he recognises her, her reply, the call.
- Raiders run off, bars out, fight.
- 2-3 variants per line, no repeats in a row.
- **Skip** jumps to the fight (if she had not arrived she runs in normally).
- Waits are REAL-TIME (not scaled by game speed; pausing pauses them).

**Ending**
- No skill pick or reward (her help IS the gift). Same look as the intro.
- `S.valk` ('friend' / 'knocked' / 'ignored') is saved in the MAIN save at the START of the ending (Skip counts) and survives the run reset.
- No return in Arcs 2 / 3; don't build one unless asked.

| What happened | What you see |
|---|---|
| She stood at the end (`friend`) | She couldn't have beaten him without you; she's on your side ("I won't forget this. If our roads cross again, I'll be glad of it."). Runs off |
| She was knocked out (`knocked`) | She rises, sorry she was too weak, but you two killed it together ("Next time I'll stand beside you properly. Until then, thank you.") |
| You ignored her (`ignored`) | Alone; a feather drifts onto a fence post, caption only; nothing said about her |
| Never met her | No ending |
| You lose the fight | Run ends, story resets |

## 11. UI and text rules

- **Descriptions:**
  - Say only what the thing does; never repeat its name.
  - No development words ("for now", "not built yet"), no formulas / caps / stacking (those go in the Glossary).
  - Never list what it does NOT do; keep a "can" / "cannot" line only when the player would assume the opposite (skills can't crit, so Raider's Mark says it can).
- **Highlight colours:** red attack / damage, purple magic, blue defense, green health / healing, gold crit / luck; evasion and other utility use the default. Bold = upgraded number; at max it glows. Core rows: HP green, ATK red, Magic Power purple.
- **Menu** (top left, every entry always listed): Fruit bag, Loot bag, Expedition, Card Book, Glossary, Changelog, Settings, Stats, Boss Challenge.
- **Stats window:**
  - Tabs You / each ally / the enemy (fights only), same sheet for all.
  - Card-only stats (Thorns, lifesteal, spellvamp, accuracy, resilience, effect resistance) show only above 0.
  - The enemy tab lists its abilities. Tap the right half of the scene for the enemy, the left for you / an ally.
  - Enemy and ally sheets show real values, including Speed.
- **Effect strip** (under the top bar): yours left (temporary ATK / DEF / max HP buffs and nerfs with fights left, Iron Resolve stacks, Shield, Ward, Stunned, Frozen, Suppressed), the enemy's right (Burning and Poisoned with stacks, Slowed, Stunned, Exposed, Paralyzed, Blinded). Same-kind buffs merge into one icon with count and summed %. Tap an icon for its sources.
- **Settings:** Warn before replacing an Epic+ card; Screen shake (on by default; off stops every shake).
- **Glossary:** from the Growth page and menu; holds the details kept out of descriptions. A new term or mechanic gets an entry.
- **Debug menu:** 5 quick taps on the top bar, or on an empty part of the main menu (ARCHITECTURE). It turns Adventure and Boss Challenge on or off and can abandon a saved run.
- **My Equipment drawer** (Equip tab): tap the title bar to flip it up (stats hidden) or down (stats shown); dragging snaps up or down; remembered.
- **Changelog:** menu entry, versions newest first; tapping one shows its short plain lines and closes the other. Every step adds its lines.

## 12. Gear

### Slots and heroes [CONFIRMED]
- 6 slots: weapon, off-hand, head, armor, boots, accessory. Off-hand: a visible shield or an invisible item (quiver, tome, charm).
- A hero or weapon may override any default, never a fixed rule: families (`fams`), shield (role), attack style, weapon grip / angle / size (family, design or rig), slash and throw look (rig).
- Attack style, one per hero: **ranged** (bow, staff, magic), **melee**, **throw**. `ranged` in hero data only means he stands back and fires.
- Hero ids `ranger1`-`ranger3`.
- One weapon family per hero; every weapon is named after its family: Archer bow, Scout dagger, Oracle staff, Warden spear.
  - Info lines: Melee · spear, Throw · dagger.
  - The `iron_sword` item is a spear; it keeps its id and the name 'Iron Sword'.
  - Warden: no shield (hero `shield: false` overrides the Tank role).

### Off-hand [CONFIRMED]
| Role | Off-hand |
|---|---|
| Tank | Shield; Stone if the hero has no shield |
| Fighter | Shield; Combat Bracer if no shield |
| Ranger (the whole role, a future Gunner too) | Quiver |
| Assassin | Badge (family `emblem`) |
| Mage | Tome |
| Support | Orb |

- Every role can also use the Charm: slightly lower stats than the role's own off-hand, rolled main (see Stats).
- A hero never holds both a Shield and the Stone / Bracer.

Items [DRAFT numbers, Common Arc 1]. "Small stats" are those of an old item without rolls; new items roll from Pools.

| Item | Main | Small stats |
|---|---|---|
| Wooden Shield | DEF 2.5% | Block, Evasion |
| Stone | DEF 2.5% | Magic DEF, Resilience |
| Combat Bracer | DEF 2.5% | ATK points, Combo |
| Leather Quiver | Crit dmg 8% | Crit, Phys Pen |
| Badge | Combo 3% | Crit dmg, Evasion |
| Tome | Magic Pen 3% | ATK, Crit |
| Orb | Resilience 3% | HP, Block |
| Lucky Charm | rolled | the rest of its group |

### Weapon art [CONFIRMED]
- Only weapon and shield change the sprite. Funny or misleading looks are welcome. The user reports bad art; fix only that. A placeholder icon beats forced bad art.
- Look follows the STARTING rarity: images 1-4 = Common to Legendary, image 5 = Magical. A merged weapon keeps its look until Magical.
- Weapon type is a data tag set in the fit screen, never the part name (all are "Sword"). Creature weapon folders may be wrong; fix there. Call them "creature melee weapons".
- Standard rig boxes: weapons swap in as images; odd pairs hang on the hand with fit numbers. One fit per design.
- Looks of one design are equally long; designs may differ. A dropped weapon or shield has one of its arc's designs; ghosts and creatures use design 1.
- Spears are lengthened to 470 px, by shaft only. Axes keep their pack length (about 290 px, 80% of a sword).
- Blade [DRAFT]: points right, edge down; curved blades smile (`FLIPV`).
- **Hold** [CONFIRMED]: hand on the middle of the grip, guard in front. Fit screen has Hold shift.
  - Melee families use the sword grip (`gx .11, dx 37`), except saber (own) and spear.
  - Spear: the Warden's placement, butt 52 px behind the hand, showing a little below it (wanted); extra length goes in front.
  - Creature melee weapons [OPEN]: decided with the first creature special (about 80 px too deep now).
- **Gear pictures** [AI placeholder art]: head, armor, accessory (necklaces), boots, quiver, stone, bracer, badge (`emblem`), tome, orb, charm.
  - `assets/items/gear/<kind>_<tier>.png`, 128 x 128, tier 0 Common to 4 Magical; the tier is the item's starting rarity.

### Ghost weapon
- Shown when the weapon slot is empty. Not an item: no stats, can't be dropped, sold, scrapped or merged.
- Archer: his own bow part (Forest Ranger bow and arrow [DRAFT]).
- Scout: the plainest dagger (design 1 Common).
- Warden [CONFIRMED]: his own spear part, never another design. Shaft only is stretched from 344 to 470 px (`assets/weapons/ghost_spear.png`, `tools/ghost_spear.py`).
- Always drawn in the hand. Equip: the empty slot shows the family icon faded; the preview shows the hero holding it.

### Weapon pool [CONFIRMED]
- 8 designs per family; arc n drops designs 1 to n; after arc 8 variety comes from specials.
- Design never changes stats (rarity and arc tier do).
- Mixed merge: the first copy sets the look. [DRAFT] Only copies of the same arc merge. The item shows its arc.
- [DRAFT] The arc's new design drops about 3x as often. Past arc 8 an item counts as arc 8.
- **Specials:** extra pool items with own single art, normal stat rules plus per-item exceptions, only in listed arcs (can be relisted).
  - [DRAFT] One fixed rarity, normal merging.
  - Source: scythe, umbrella, green onion, alien long thing, creature unique / rod weapons, sabers among swords, pixel swords.

### Rig types and attacks
- **Rig types** [CONFIRMED]:

  | Type | Rigs |
  |---|---|
  | chibi (one shared skeleton) | the 3 heroes, Valkyrie, most enemies |
  | tiny (own proportions) | satyrs, golems |
  | four-directional | Boar King only; one view used |

  Chibi and tiny both stay and will grow.
- **Motions** [CONFIRMED]: every humanoid rig, current or future, plays every weapon motion with no motion work. The Boar and the NPCs have none.

  | Motion | ms | Action |
  |---|---|---|
  | slash | 400 | top to bottom, hits at the middle |
  | thrust | 400 | pull back, jab, hold, back; no slash arc |
  | draw (bow) | 300 | |
  | cast (staff) | 300 | raise, point; projectile leaves at the middle |
  | throw | 400 | |

- **Which motion** [CONFIRMED]: the held weapon's family picks it (equipped, else the family of the rig's own part): sword and other melee slash, spear thrust, bow draw, staff cast. A hero's `fams` and attack style only set his default. The Scout throws whatever he holds.
- **Fit screen:** "attack" = the rig's packed attack (bow draw for Archer and Scout); "In-game attack" = the real one; "Weapon motion" = the selected family's, on any hero.
- **Attack sources** [DRAFT], for future heroes:
  - Own attack (packed in his `.scml`, named by `atkAnim`): plays whatever he holds. Today only the Scout's throw.
  - Otherwise: the weapon-family motion, the same for everyone.
  - A hero's version of a standard motion is packed under the standard name and kept; the default is built only where a rig has none.
  - A weapon can't have its own motion.
  - The equipped weapon is always drawn in the hand [DRAFT].
- **Enemy weapons:** the family's design 1, Common. Own tags [DRAFT]: goblin axe, orc cudgel, ogre axe, Valkyrie sword.
- **Motion masters** [CONFIRMED]: one master per motion, copied by part name onto rigs of its own type, never across types [DRAFT].
  - Copied: the master's joint angles, offsets scaled to the rig. Pictures stay the rig's own; the weapon picture is never copied.

    | Motion | Master |
    |---|---|
    | slash (sword, axe, dagger, saber, cudgel [DRAFT]) | Warden's slash |
    | thrust (spear) | Warden's thrust |
    | draw | Archer's draw |
    | throw | native Throwing (same on all three heroes) |
    | cast | built once on the Warden: arm raised 10-15 degrees, hold 150-230 ms, no Body move |

  - A rig's own packed motion wins over the copy. Tiny rigs keep derived motions until they get masters.
- **Cast:** thrust and cast are the approved baseline.
  - [DRAFT] New default cast for every staff user: staff raised slightly toward the enemy and held, no Body lean, then back; the orb flies straight (flight and art are Polish). Only a handful of heroes get a special cast.
  - [OPEN, not built] The default cast looks stiff (staff moving up and down). Idea: pull the staff back (left) slightly, then thrust slightly forward. Open: 3 staff animations, or 6 counting hero side and weapon side separately.
- [OPEN] Slash arc on rigs without a SlashFX part: none until Polish, or borrow the Warden's arc picture sooner.
- [OPEN, future] Derived thrust and slash tilt Body and head forward fast; ease or reduce later.

### Throw, projectiles, shield
- **Throw** [CONFIRMED]: every weapon can be thrown (staff and bow too), the shield can't. One body motion; spin or point-first is one data line per family. It spins, except the spear (point-first).
- Thrown flight [DRAFT]: the held weapon (equipped or ghost), 0.4 s lob: up fast, hangs, falls onto the enemy.
- Arrows: 0.2 s, small arch.
- **Default Orb:** `default_orb` (`HEROES[].proj`), the 3rd Oracle's; any ranged hero may use it. Straight, 0.2 s, spinning.
- Effects come last: thrust, arrow and orb flight. Fancier slash for natural Epic / Legendary is optional (prototype from stock slash / orb art).
- Slash uses the rig's effect, scaled by weapon length (0.6-1.15).
- **Scout's dagger** [DRAFT]: reversed, blade pointing back, in front of his far arm and behind his body (fit `ranger2:dagger`: angle 180, `over: 'Left Arm'`).
- **Shield** [CONFIRMED]: on the rear Right Hand, in front, replaces no part.
  - Grip: centre of the 160×160 cell (.5 / .5; x 59.2, y 63.9).
  - Tilt 19.1° (the Valkyrie's) [DRAFT].

### Inventory
- [CONFIRMED] One shared equip bag; loadout saved per hero; the Equip view shows usable items.
- [CONFIRMED] Adventure gear goes to the loot bag (kind `gear`, no sell / scrap) and moves to the equip bag when the run ends; if full, it waits. Boss Challenge moves nothing. Expedition gear goes straight to the equip bag. Merge only in Equip.
- [CONFIRMED] Equip bag size:
  - 50 slots (`T.EQUIP_SLOTS`), stack 9 (draft, `T.EQUIP_STACK`), grid scrolls.
  - +50 slots for 1,000 / 5,000 / 10,000 coins (`GBAG_PRICE`, [DRAFT] prices), cap 200 (`T.EQUIP_MAX`).
  - Button on the My Equipment drawer: asks first, works any time, also in a run.
  - `equipSlots()`; bought extensions `S.eqBuy`.
- [DRAFT] Equip, unequip and merge only between runs; bags viewable any time. [OPEN] Allow at campfire rest (only while resting).

### Stats
- [CONFIRMED] Gear adds to total stats and is not upgradable: a small extra that grows with rarity and arc. DEF is blocked percent only.
- [CONFIRMED] Mains are percentages, except Speed (points). ATK points and HP points are small stats only.

  | Slot | Main |
  |---|---|
  | Head | HP % |
  | Weapon | ATK % (Magic Power for mages) |
  | Armor | DEF blocked % |
  | Off-hand | per item |
  | Boots | Speed |
  | Accessory | any, fixed per design |

- [CONFIRMED] **Small stats:** one main and up to three small stats: Common 1, Rare 2, Epic / Legendary / Magical 3 (higher values). Mythic by hand.
  - **Rolled** when the item reaches the equipment bag (a bag copy of the loot bag item, an expedition find or a debug gift). The loot bag shows only the main.
  - An item from before the rolls keeps its old list (`GEAR[].mini`).
- [CONFIRMED] **Categories (10, 22 stats).** A roll picks a category of the item's pool with equal odds, then a stat in it the item doesn't have (never its main).

  | Category | Stats |
  |---|---|
  | Atk | ATK %, ATK points |
  | Hp | HP %, HP points |
  | Def | DEF (hybrid), Physical DEF, Magical DEF |
  | Def x | Damage Reduction, Block |
  | Agi | Speed, Combo |
  | Crit | Crit, Crit damage |
  | Pen | Physical Pen, Magic Pen |
  | Finesse | Evasion, Resilience, Accuracy |
  | Leech | Lifesteal, Spellvamp |
  | Heal | Regen, Ally heal |

  - Speed: boots and accessories only, swaps included.
  - Thorns: cards only. Lifesteal and Spellvamp are on cards too.
  - **Regen** heals a share of your max HP, **Ally heal** of each living ally's max HP, at the start of your turn (`fightCore`).
- [DRAFT] **Pools** (`GPOOL`, `GEAR[].pool`, `GCHARM[].pool`):

  | Item | Categories |
  |---|---|
  | Weapon | Atk, Crit, Pen, Agi, Finesse, Leech |
  | Head, Armor, Stone | Hp, Def, Def x, Finesse, Heal |
  | Boots | all but Heal |
  | Accessory | all |
  | Quiver | Atk, Crit, Pen, Finesse |
  | Badge | Atk, Crit, Pen, Finesse, Agi |
  | Shield | Hp, Def, Def x, Finesse |
  | Tome | Atk, Pen, Finesse, Leech |
  | Orb | Hp, Def, Finesse, Heal |
  | Combat Bracer | Atk, Hp, Def, Def x, Crit, Pen, Agi, Finesse, Leech |
  | Lucky Charm, Crit or Atk main | Atk, Crit, Pen, Finesse |
  | Lucky Charm, HP or DEF main | Hp, Def, Def x, Finesse |

  - A stat the hero can't use (Magic Pen on a bow) can still roll; swapping fixes it.
  - [OPEN] Magical's cap (once Legendary is tuned); whether Heal belongs on defensive gear.
- [CONFIRMED] **Yardstick:** a Common Arc 1 main = **one upgrade level** of that stat, so a natural Legendary (10 x) = a **full Arc 1 upgrade** (10 levels). A small stat = **10% of its main**, same curve. All values [DRAFT]:

  | Stat | Common main (one level) | Legendary | Common small stat |
  |---|---|---|---|
  | ATK % | 12% (Archer 21 ATK: +2.5) | 120% | 1.2% |
  | HP % | 10% | 100% | 1% |
  | DEF hybrid / Physical or Magical DEF | 2.5% / 5% | 25% / 50% (gear cap) | 0.25% / 0.5% |
  | Crit / Crit dmg | 2% / 8% | 20% / 80% | 0.2% / 0.8% |
  | Combo, Resilience, Magic Pen | 3% | 30% | 0.3% |
  | Phys Pen (no main yet) | 2% | 20% | 0.2% |
  | Speed | +2 | +20 | +0.2 |
  | Lifesteal, Spellvamp, Regen / Ally heal (per turn) | 0.5% | 5% | 0.05% |
  | ATK points / HP points (share of base, small only) | none | none | 0.6% / 0.5% |
  | Block, Damage Reduction, Evasion, Accuracy (small only) | none | none | 0.1% / 0.05% / 0.05% / 0.05% |

  - Mains: weapons ATK; head and Iron Helm HP; vest, shirt, Shield, Stone, Bracer hybrid DEF; boots Speed; Quiver Crit dmg; Badge Combo; Tome Magic Pen; Orb Resilience; Copper Ring Crit; Bone Amulet Lifesteal.
  - Lucky Charm: main and small stats x0.8 (`GCHARM_X`): Crit 1.6%, HP 8%, ATK 9.6%, DEF 2%.
  - Upgrade levels (`UP_SPECIAL`): HP +10%, ATK +12%, Crit +1.5%, Crit dmg +5%, Combo +3%, Phys Pen +2%, Magic Pen +3%.
  - A DEF upgrade level is only about 0.2% blocked; the higher DEF gear cap is on purpose.
- [CONFIRMED] **Rarity and arc curve** (`gearMul`, `GARC_MUL`), one for every stat:
  - Arc tier, Arcs 1 to 8 then the last: x1 / 1.15 / 1.3 / 1.5 / 1.75 / 2 / 2.5 / 3.
  - Common x1, Rare x1.5, Epic x2.2, all times the tier.
  - Natural Legendary: 10 x the Common Arc 1 value, or Epic x1.67 if more (Arc 8 on).
  - ATK: +12 / 18 / 26 / 120% in Arc 1; Legendary 120% in Arcs 4 to 7, 132% in Arc 8.
  - **Magical:** twice a natural Legendary of the same arc, main and small stats [DRAFT].
  - The origin scale (`GSCALE`) multiplies on top.
  - [OPEN] Crit chance and Combo have no cap: check stacking in play.
- [CONFIRMED] **ATK is either / or:** ATK and ATK points raise only the higher of ATK and Magic Power.
- [CONFIRMED] **Swapping:** Reforge Stones (1 per swap [DRAFT]; debug only until the shop) change one small stat of one copy into **any stat of the whole gear pool**.
  - The main never changes; no stat twice; one standard value per small stat (`GMINI`).
  - Picking a still locked stat makes the two trade places. Only between runs.
- [CONFIRMED] **Lucky Charm:** rolls its main at drop (Crit, HP, ATK or DEF); the x0.8 is its intended drawback. Charms with different mains merge; the tapped one keeps its main.
- [CONFIRMED] **Copies:** a bag stack holds copies with different small stats.
  - Stacks split by item, rarity, origin, arc, design and Charm main.
  - Tapping a stack lists its copies; equip, swap and merge use the lit one.

### Rarity, merge, origin
- [CONFIRMED] Common, Rare, Epic, Legendary, Mythic.
- [CONFIRMED] **Mythic gear:** hand-made, event only, no merging, weak or strong, tradeoff only on some.
- [PLANNED] Merge is removed in the gear rework (16).
- [CONFIRMED] **Merge** the same item and rarity into the next; the tapped copy is the base (origin, small stats). Legendary and Mythic can't merge.
  - Natural base: 3 Common → Rare, 4 Rare → Epic, 5 Epic → Legendary.
  - Upgraded base: as many copies as its origin's rarity needs (Common 3, Rare 4, Epic 5) [DRAFT].
- [CONFIRMED] **Origin:** stats come from current rarity, scaled by starting rarity (natural = full; lower start = weaker, no floor; one data table). Old saves load as natural.
  - The item gets `o` only when upgraded. [DRAFT] Stacks split by origin; upgraded items get a mark.
  - `GSCALE` [DRAFT numbers], natural = 1:

    | Origin | to Rare | to Epic | to Legendary |
    |---|---|---|---|
    | Common | .9 | .8 | .7 |
    | Rare | | .9 | .8 |
    | Epic | | | .9 |

  - Marks: ▲ on the bag cell and worn slot; "Upgraded from X (stats ×n)" in the item text; A2, A3... for later arcs.
- [CONFIRMED] Natural Epic, Legendary and Mythic weapons get a minor ability; merged ones none. [OPEN] No ability designed.
- **Magical** (above Legendary) [numbers DRAFT]: never drops, cannot merge further.
  - Made from 3 Legendary copies (same item, origin and arc; designs may differ) + 1 Aether Shard.
  - Stats x2 a natural Legendary (`GMAG_X`); x1 from a Legendary origin, x0.9 per step lower. Uses the fifth picture.
  - Name, currency, cost and copies: `GMAGIC`.
  - [OPEN] How Aether Shards are earned (debug only now); effect on Mythic gear.

### Drops
- [CONFIRMED] Rarity by arc in % (`GEAR_DROP`; Arc 9+ repeats Arc 8, [OPEN]):

  | Arc | Common | Rare | Epic | Legendary |
  |---|---|---|---|---|
  | 1 | 95 | 5 | 0 | 0 |
  | 2 | 89 | 10 | 1 | 0 |
  | 3 | 75 | 20 | 5 | 0 |
  | 4 | 59 | 30 | 10 | 1 |
  | 5 | 43 | 40 | 15 | 2 |
  | 6 | 27 | 50 | 20 | 3 |
  | 7 | 16 | 60 | 20 | 4 |
  | 8 | 0 | 75 | 20 | 5 |

- [CONFIRMED] Every item drops from the start, even if no hero can use it.
- [DRAFT] Chance (`T`), separate from junk: fight 5%, Elite 20%, boss always, treasure 10%. To the loot bag (full = lost, with a message). Boss Challenge drops none.
- Item pick: newest item tier at or below the arc; the drop takes the current arc (and a design, for weapons and shields). [PLANNED] Evenly from the arc's items. Only Arc 1 items exist.
- [CONFIRMED] Gear farming is an idle event, not a fight.
- [DRAFT] **Expedition** (menu): one hero (not the one on a run), 60 minutes, also while closed.
  - 3 tries at 40%, rarity of the arc you were in; Collect to the equip bag (overflow waits).
  - One trip at a time. The away hero can be edited but can't start a run or Boss Challenge. The menu shows ! when done.

### Items
- [DRAFT] Arc 1 Common, 25 items (numbers and icons are placeholders):
  - Weapons: Bow, Dagger, Spear (`iron_sword`, `spear`), Axe, Cudgel, Saber, Staff (the 3rd Oracle's), Sword.
  - Off-hand: Wooden Shield, Stone, Combat Bracer, Leather Quiver, Badge, Tome, Orb, Lucky Charm.
  - 2 each of head, armor, boots, accessory.
- [CONFIRMED] Add gear for testing now; family stat profiles and specialist vs generalist balance later. All numbers are placeholders.
- [OPEN] Weapon stats per family; mastery bonus; later designs as arc tiers (first version: one per family per arc); flat HP / ATK and Damage Reduction sizes; later-arc items (hand-made or generated); Mythic gear events and count.

## 13. Arcs 2 and 3: ideas, not planned (NOTHING BUILT; the user decides everything)
(DRAFT) = proposed by Claude, not approved; (OPEN) = undecided.

### Principles
- **Arc 1 stays as built.** **No four-directional bosses in future arcs:** bosses are chibi / tiny rigs scaled up.
- Early arcs are standalone episodes. A bigger story comes later: do NOT build `S.dots` or any reveal; avoid hard-to-undo lore. No length limit on cutscene text.
- **The Valkyrie does not return.** Normal citizens / villagers: a few in Arc 1, rarer later so they feel special.
- Needs a loopable road / ground per scene and layered backdrops in `scene.js`.
- Magic enemies arrive (wraiths / shamans / fallen angels, `dtype:'mag'`); creatures with different Physical / Magical DEF bases are wanted. Enemy counters (pierce, armor shred, poison, unavoidable hits): not decided.

### Arc 2: Gloomwater Marsh (working name; swamp, undead, magic)
**Pool** (DRAFT; Arc 2 absolute numbers, day scaling on top; tier scaling only after the loop):

| Enemy | HP | ATK | DEF-MDEF | Note |
|---|---|---|---|---|
| Zombie Villager | 80 | 11 | 4-4 | |
| Ghoul | 70 | 14 | 3-3 | combo .3 |
| Skeleton Warrior | 95 | 13 | 10-3 | |
| Skeleton Crusader | 120 | 14 | 16-6 | |
| Mummy | 130 | 12 | 8-12 | |
| Wraith | 85 | 16 | 20-4 | mag |
| Necromancer of Shadow | 75 | 18 | 5-14 | mag |
| Bloody Alchemist | 90 | 15 | 6-6 | hyb |

- Magic enemies use `dtype:'mag'` and split the DEFs on purpose. Optional later: wasp, mosquito, larva (fliers need a scene height offset).
- **Intro lines** (examples): zombie "looking for his keys", skeleton "his jaw falls off, he puts it back on", mummy "a long way", wraith "moaning mostly about the weather", necromancer "I am in the middle of raising someone".
- **Texts** (DRAFT):
  - Day 1 `STAGES[1].story`: "A cold fog hangs over the marsh road. Something old is waking the dead. The frogs are being weird about it."
  - Boss hint / fortune: "a silence, and a crown in the dark."
  - Footprints: "The frogs have stopped croaking. Everything has."
  - NPC hint: "Don't go to the end of the marsh. The frogs don't."
- **Running gag** (DRAFT): a frog that stares at you in marsh places and does nothing; gone on boss day.
- **Weird events** (DRAFT, existing roles only): Drowned Farmer (Villager rig, hungry: "Have you seen my cow?"), Old Hero (storyteller, a bear tale, no lore), lost Fairy (lost / gambler), Sleeping Mummy (sleeper: "Is it Tuesday?"), blob merchant (static blob; needs a code-made bounce), optional Mimic ambush.
- **Places,** swamp re-skins: crossroads, abandoned camp (a boat), well (a staring frog), weather (fog).
- **Art:**
  - `assets/scene/arc2/` uses the Arc 1 file names (missing files fall back to Arc 1 tinted by `theme`).
  - The environment pack has no loopable road: tint the Arc 1 road. Backdrop: `environment2` #3 (night forest).
  - Props from `swamp environment`: houses / stump houses → house_a/b, skull sign → sign, reeds / lily pads → grass, trees / planks → trees / fences, rocks / lantern → crates / barrels.

### Arc 3 (OPEN)
- Bone ruins / wasteland: `rocky` objects, `environment/game_background_1` or `_3`, desert / canyon rocks, dead trees.
- Minotaur, reaper, fallen angels, bats, lizards, golem v2.
- Boss undecided: giant Minotaur, Skeleton King, Demon of Darkness, Medusa or Forest Guardian.
- The wake-up after the Lich happens here.

### The Lich (Arc 2 boss): AGREED shape
**Character:** the embodiment of death who wants everything dead; a scholar of endings; calm, unhurried, never loud; PLAYING with the hero (deliberate, leaves a question unanswered; never confirm he let the hero win). He fights ALONE (trusts nobody): no minions or allies. No Heavy Blow, Enrage or staged loss.

1. **Entrance cutscene:** the background darkens, ALL UI disappears, the hero is frozen, only the Lich on screen (wide shot). He says "Fall." The hero drops and can't move. A little talk. Then a NORMAL fight.
2. **Phase 1:** completely normal (he takes and deals damage).
3. **Below 80% HP:** hits harder, damage is a percentage of the hero's current HP (can't kill by itself), dodging doesn't work (OPEN: 'Dodge!' shows but damage lands, vs fully unavoidable). Scout / Warden notice they can't dodge.
4. **"Cease"** (some time later): the fight PAUSES, UI disappears, black background, only hero and Lich; the camera ZOOMS into the Lich as he does / says something (OPEN; draft idea: a question the hero can't answer). The hero falls and can't move; then the fight resumes. (New code: camera zoom in `scene.js`.)
5. **Green fog** builds on the battlefield, draining the hero (DRAFT: about 1% max HP per round rising to about 4%, until he dies; tune with the sim).
6. **The Lich CAN be defeated.** He disappears. Silent marsh, no celebration, a shiver; then a VOICE in the hero's mind questions it ("you thought you killed me?", can be longer; draft idea: ask instead of declare, so the game never says whether he is dead or let the hero win). The hero wakes up in Arc 3.
7. **After the wake-up the game continues NORMALLY:** congratulations, then the arc skill pick (Arc 2 has ONE arc skill). The kill is never confirmed in text; the voice is a future hook. Flag (DRAFT): `S.lich = 'beaten'` in the main save, like `S.valk`.

- **Rig:** the Lich, Mummy, Ghoul and Fairy rigs are being remade, NOT done; do not pack the old ones. Stand-in: stock Reaper Man (about 1.3 scale).
- Draft stats (OPEN, tune with sim): HP 620, ATK 19, DEF 8, MDEF 16, dtype mag.
- Draft lines, short commands (not approved): "Cease." / "Life is a loan. I only collect." / "I would like to watch you fall twice." / voice: "Did you think a thing like you could end a thing like me?"
- Arc 2 can't be revisited (no Boss Challenge for it). OPEN: the loop skips Arc 2, or brings the Lich back as a rematch.

### Rigs for these arcs
Rig stock and the user's experiment rigs: ARCHITECTURE, Assets. Chibi is the main style; about 8-10 more sheets are enough for Arcs 2 and 3.

### Boss Challenge lore (user's idea)
- The challenge works through a magic device that can't take you back to Arc 2. It comes from a FIXED event in Arc 3; the challenge unlocks after that event.
- Claude's suggestion (OPEN): the **Echo Bell**, a cracked bell that rings an arc's echo; Arc 2's note comes out flat and dead (a clue about the Lich). Alternative: a map of walked roads whose Arc 2 line is blank.
- OPEN: skip or replay the intro / ending cutscenes; whether the Valkyrie joins.

## 14. Known small issues (don't chase unless asked)
- Arc recolouring is a placeholder; internal names still say `junk`.
- Walk animation speed isn't matched to scroll speed (feet slide a little); doesn't matter.
- The Boar King's death is a front-view animation (accepted).

## 15. New adventure mode (not built)
- Not part of the current steps. When built, it is the main mode, and the current gameplay becomes its own mode that gets no updates for now [CONFIRMED].
- **Play:**
  - Landscape, like the whole game (16). [CONFIRMED]
  - Side-scrolling real-time fights with basic attack and skills, like Zombie Age and Honkai Gakuen 2. [DRAFT]
  - You control one hero with 1-2 auto-attacking teammates and can swap control. [DRAFT]
- **World:**
  - No numbered stages: NPCs, story and mundane events, not only bosses. [CONFIRMED]
  - Keep exploring right, rest anywhere. [DRAFT]
- **Look:** today's is a placeholder; characters keep their original art. [CONFIRMED]
- **Open:**
  - What keeps the road from being boring (regions, towns that remember you, forks, a goal ahead, camp risk).
  - Free walking, or auto-walk until a fight.
  - One big goal, or wandering.

## 16. Rework plan (not built; order in ROADMAP)
[CONFIRMED] the user's choice, [DRAFT] proposed, [OPEN] undecided.

### Enemy levels and roles
- Built (4). Ranger, Mage and Support are in the role table, off until their behavior is written [CONFIRMED].

### Elements
- Every hero and enemy gets one: Water, Fire, Wind, Dark, Light [CONFIRMED].
- Scout Dark, Oracle Light [CONFIRMED]; Archer Wind, Warden Water [DRAFT].
- [DRAFT] Fire beats Wind, Wind beats Water, Water beats Fire; Light and Dark oppose. +50% damage on a winning matchup (bonuses add). Resist 50% for Fire / Wind / Water against one element, 0% for Light and Dark. Enemy element is random.
- [OPEN] No hero is Fire, so none has an advantage over Wind.

### Gear (after elements) [DRAFT]
- [CONFIRMED] Merge is removed.
- Upgrade stones to +5 (x1, 1.32, 1.64, 1.96, 2.28, 2.6, no failure). Rarity steps 40 / 60 / 80 / 100% of Legendary.
- Main stats stay percentages. +0 / +5:

  | Stat | Common | Legendary |
  |---|---|---|
  | ATK | 10/26 | 25/65 |
  | HP | 12/31 | 30/78 |
  | DEF | 3/8 | 9/23 |
  | Crit | 3.3/8.7 | 8.3/22 |
  | Crit dmg | 20/52 | 50/130 |

- Drop Magical, Aether Shards and the upgraded-from penalty; spare copies become upgrade stones.
- [CONFIRMED] Common is modeled on BD2 N, Legendary on UR.

### Other open items [OPEN]
- Account Rank 1-100 shared by heroes: caps hero level, EXP from every run, no stats.
- A second main stat on Legendary and Epic gear; five gear slots or six; choosing a team of 3 of the 4 heroes; DEF bonuses adding up to a 90% cap.

### Screens
- The whole game turns landscape [CONFIRMED]. A browser tab can't always be forced to rotate: fullscreen or installed, else a "turn your phone" notice.
- Copy most of Brown Dust 2's look and placement, with own art and icons [CONFIRMED]. Screenshots are not in the project: ask the user.
  - One job per screen; back and title top left; hero switcher and tabs down the left, art in the middle, numbers right, actions bottom.
  - [CONFIRMED] No shared rail of main-menu buttons on any screen: the back arrow and the screen's own left-side buttons only.
  - Stats as thin rows (icon, name, value) with gains in brackets; detail behind ?; dark see-through panels, off-white pill buttons, gold for bonuses, element colors for elements.
- Main menu: large cut-out hero portrait over a meadow background; profile and small round buttons (Fruit bag, Loot bag, Expedition, Card Book, More) top left; coins, scrap, hunger top right; arc and day right; Character, Upgrade, Skills, Shop and a large Adventure button along the bottom. Only features that exist. [CONFIRMED] Bag replaces Upgrade in that row once the selected hero screen and the Bag screen are built.
- Two Character screens [CONFIRMED], as in BD2: the **Character menu** (a card per hero) and the **selected hero screen** (all of a hero's information). Equip and Upgrade are merged into the selected hero screen; it replaces the old stat screen. Blocks easy to rearrange. Readable body font, as in the accepted sketch.
- Game colors change; every hero gets lore and a background for their region [CONFIRMED].

### Art
- Menu portraits: `assets/portraits/<hero id>.webp` [CONFIRMED]. Fights keep the SD rigs.

## 17. Full UI redesign for landscape (base and main menu built)
**Goal** [CONFIRMED]: redo every screen and window in landscape with Brown Dust 2's look and placement (16). Game rules don't change. The mapping below is [DRAFT].

| Screen today | Becomes | BD2 reference to ask for |
|---|---|---|
| Adventure tab before a run | Main menu | main menu |
| Top bar (hunger, coins, junk), bottom tabs | Top right currencies, bottom button row | main menu |
| Equip and Upgrade tabs | Selected hero screen; Growth opens from it | selected character, gear, growth |
| Hero switcher | Character menu (hero cards) | character list |
| Full stat sheet | Stats window | stats |
| Specials and hero ability | Costume tab of the selected hero screen (reading); Growth page (buying) | costume (skills), awakening, potential |
| Run screen (road, days, log, talk, rest) | Wide adventure view | none sent |
| Battle and its panel (HP, EXP, speed, effects) | Wide battle screen | none sent |
| Level-up cards, card list, final day choice | Wide card windows | none sent |
| Skills tab (arc skills), Shop | Same job, new look | none sent |
| Upgrade button, bag, loot bag, gear detail, expedition | Bag screen replaces the Upgrade button; the rest keep their job in a new look | gear |
| Menu, book, glossary, log, settings, boss challenge, pause, confirms, messages, tips | Same job, new look | none sent |
| Fit screen, debug (tools for the user) | Must work in landscape; restyle last | none |

- **Order** [CONFIRMED]: base and main menu, Character menu (hero cards), selected hero screen, then the rest (ROADMAP). Each is one step with a play-check.
- Brown Dust 2's Awakening and Potential screens are style references only, not features [CONFIRMED].
- [CONFIRMED] Adventure and Boss Challenge are greyed out and not playable (today's gameplay moves to its own mode later, 15). A saved run stays saved; the game opens on the main menu. Debug turns both back on (earn coins and loot).
- **Character menu:**
  - [CONFIRMED] A card per hero (role, name, level). One tap opens the selected hero screen; a double fast tap makes that hero the active one at once, with no screen. There is no Equip button. No swap during a run.
  - [DRAFT] The active hero shown large on the left of the cards.
- **Selected hero screen:**
  - [CONFIRMED] Holds all of a hero's information. Hero list down the left; tabs Info, Costume, Gear.
  - Built: the hero list (tapping a hero views him; it does not swap the active hero), the Info tab (level in the title, stat sheet right), the Costume tab and the hero in the middle. Gear is greyed out. An Equip gear button opens today's Equip page for that hero (it makes him active first; not during a run).
  - **Costume tab** [DRAFT]: chips for the ability and the three specials (ability icon, or the special's level); the selected one shows its name, rank / level, what it does at its current level (level 1 when not learned) and, for the ability, its rank 5 line.
  - **Growth button** [DRAFT]: bottom right of Info ("Growth") and Costume ("Upgrade"); opens the Growth page for the viewed hero. Back returns to the hero screen.
  - [DRAFT] Info: level, stats, lore. Gear: the equipped items around the hero.
- **Growth page** [DRAFT]: today's Upgrade tab in a dark landscape layout, with a round icon rail (level, specials, ability).
  - Level: big level number, a bar (bought / switched on of 100), the Level row (- / + / Buy) and the stat sheet; the hero on the right.
  - Specials: the three specials as round nodes around the hero (level / 10); tap one to show its row on the right.
  - Ability: its icon (grey until rank 1), five rank dots (gold = on, ring = bought), its row on the right.
  - Buying, switching and the quick x5 / x10 chips work as before; Glossary button bottom right.
  - [CONFIRMED] Costume shows the hero's skills and what they do. Later a hero can have several costumes, each with different skills [PLANNED].
- [DRAFT] Built: windows stay light, chrome is charcoal, actions are off-white or gold pills, system font.

**Bag and Shop** (references: BD2 bag and charge store; ask the user)
- [CONFIRMED] Shared layout: back and title top left, buttons down the left, a character beside them, grid right.
- [CONFIRMED] Bag has two left buttons: (1) Items: collectibles, currency and food in one grid; (2) below it, the gear bag. It replaces the Upgrade button and holds everything; the Fruit bag and Loot bag stay as they are (round buttons on the main menu).
- [DRAFT] Grid squares show picture, amount and rarity mark; tap for details (Eat for food). The gear bag shows the same pieces as the Character Gear tab, where they are put on a hero.
- [CONFIRMED] Shop reuses the layout; nothing to buy yet.
- [DRAFT] Shopkeeper (`assets/portraits/shopkeeper.png`, already transparent) on the left with a small speech box; empty card slots and a "nothing for sale yet" line. Her name is [OPEN].
