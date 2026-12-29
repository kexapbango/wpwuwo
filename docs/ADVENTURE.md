# Wanderblade — OLD ADVENTURE (off; read only when the task is about it)

## Map (read this, then only the section you need)
Find a section: `grep -n "^##" docs/ADVENTURE.md`.

- 1. Run structure: Arcs and days, Nodes and fights, XP, defeat, hunger, Controls, Boss Challenge
- 2. Cards: 2.1 Card intent, 2.2 Spec, 2.3 Offers, rarity and card rules, 2.4 Card ledger, 2.5 Mythic flow and notes, 2.6 Open numbers
- 3. Arc skills and the Meadow Companion
- 4. NPCs, places and events
- 5. Story: Arc 1, the Boar King and the Valkyrie

## 1. Run structure

### Arcs and days
- Each day has **7 nodes**. The arc's last day = 6 '?' nodes + the boss (skull icon, the only visible node).
- **Arc length is random per run:** 3-6 days (Arc 1), 5-10 (Arc 2), 6-12 (Arc 3); looped arcs reuse it; re-rolled after a defeat; the track shows only "Day N".
- Level, XP and cards are per arc: clearing an arc resets the run and opens the next.
- Heroes are made active in the Character menu (double fast tap), only between runs.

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
- Off for now (UI 1); Debug turns it on.
- Unlocked after the first Arc 1 clear. The menu button is always listed; with an adventure running or before that clear it only says why it can't open.
- Only Arc 1 is usable.
- Difficulty (all boss stats): forced while an Arc 1 arc skill is missing: Medium (+50%) owning 0-1, Hard (+100%) owning 2. With all three: choose Easy (base) / Medium / Hard, no reward.
- A win on a forced difficulty lets you pick a missing arc skill.
- No cutscenes, no Valkyrie; Arc 1 DEF scaling; start at full HP; a defeat costs nothing; HP, hunger, coins, scrap and backpack are restored afterwards (also after an app close).
- Entry: 9 random cards (3 Stat + 3 Unique + 3 Skill, normal rarity odds, no adventure-only cards), shown in the Cards window, then 3 Legendary Upgrade picks.
- Boss HP / ATK / DEF / MDEF are multiplied; minions follow through the boss base stats.

## 2. Cards

### 2.1 Card intent
- **Unique** = "can be anything": conditional, scaling, rule-bending; affects stats, skills, hero abilities (think Slay the Spire relics, Balatro jokers, Vampire Survivors).
- Cards may give an ally (Stray Companion, Shadow Clone) or depend on enemy groups (special encounters only).
- Old cards may be cut or retuned.
- Hero-only cards must be BIG (like Eagle Eye / Shadow Step / Iron Resolve, not "+1 knife").
- **Draft a few, measure, then add more.** The user playtests and tunes by hand.

### 2.2 Spec (agreed)

**Types and slots**
- **Skill** (magic with a trigger; mostly magic damage), **Unique** (conditional, scaling, rule-bending, run-layer), **Stat** (plain power; also the fallback).
- 3 different cards per type per run.
- **Legendary** has no slot of its own (competes inside its type).
- **Mythic** has no slot limit or slot rules: from the black altar, not level-ups; Mythics stack endlessly (2.5).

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

### 2.3 Offers, rarity and card rules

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

### 2.4 Card ledger (what is in the game now)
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


### 2.5 Mythic flow and notes
- Thorns has no diminishing returns; the Warden's self-heal has no cap. More Common / Rare Skill and Unique cards may follow.

**Mythic flow**
- Every run is guaranteed at least one Mythic. The first one's day is decided at run start (node hidden; if that day is skipped, the first day planned after it).
- After each Mythic the next day rolls for another: 50% after the first, 25% after the second, 12.5% after the third... (halves per Mythic held). A success places an altar that day; a fail ends the chain.
- Per run: about 50% exactly 1, 37.5% 2, 11% 3, 1.5% 4.
- Saved in `run.myth`, so closing the app can't reroll.
- The altar replaces a quiet node (nothing, place, loot, berries, trap) first, never a fight, the Valkyrie or the boss.
- Old saves get a day after the current one. Prices: 2.2.

**Open to tune**
- Twin Blades: each attack rolls its own combo (3+ attacks possible).
- Time Stop: 0 Speed gives you 2 actions a round while frozen.
- Accuracy has no use yet (no enemy has Evasion), so Time Stop's cost does nothing.
- Vampire's -30 Speed: you act less often than any faster enemy (Archer 70, Scout 80, Warden 60 vs enemy 70-120).

**Arc 2 / Arc 3 bosses must be harder:** a Lv. 20 core stat hero with NO cards cleared the Arc 2 boss easily and took about 50% off the Arc 3 boss. Those results predate hero levels 1-100 and the current boss HP: re-test first.

**Real-time cooldown** (idea, careful): like the Hourglass; tie it to the fight clock and Speed, pause it while any window or menu is open.

### 2.6 Open numbers
- Skip reward, Luck strength, altar price scaling, slot-weight formula, Upgrade chance, level-ups per run.
- Sizing (idea): Common about 3-5 upgrade levels of its stat, Rare 6-8, Epic 10-15.
- Card values are relative to the hero (percent of a stat).
- A card style tag (melee / throw / shoot) only once a generalist exists.

## 3. Arc skills and the Meadow Companion

**Arc skills**
- Permanent picks: one equipped, each with variants chosen in the Skills screen (opened from the ETC page; all locked during an adventure). [DRAFT] Skills screen: a round button per owned skill on the left, the hero in the middle, the picked skill, its variant switches and Equip / Unequip on the right.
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

## 4. NPCs, places and events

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

## 5. Story: Arc 1, the Boar King and the Valkyrie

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
