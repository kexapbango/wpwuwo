# Wanderblade — ROADMAP (each step waits for GO)

Only what is not done. Built rules live in the design docs.

## Stars (GAME_DESIGN 2)
1. [OPEN] Scout and Warden survival against the live group at 3 stars (SIM_LOG 11).
2. Later: raising a hero’s stars.

## Two players (FREEROAM 7)
Play-check: two phones, sign-in, create / join, the ping, and what happens when the host switches apps and comes back.
Check (11o): sign in under ETC, Account; play a minute and see the backup time change; sign in on a second phone and get the question; Restore previous.
Check on two phones (11m): the friend's dash distance and both name labels.
Check on two phones (11l): the friend's walking and others' movement on their weak signal, and the ping during a busy fight.
Check on two phones (11k): switching apps, wifi off and on, and a reload, on both sides.
Check on two phones (11j): the friend's controls, delay and every skill with a real friend hero.
Check on two phones (11i): the friend's view in a busy fight, its delay and smoothness, Smite and Void Pillar, leaving and joining again.

Check (11x): watcher emoji, chat, Hide watchers, Switch view, Join with Accept and Decline.
Check (11w): publish the rules; watch a solo fight and a two-player fight; Exit frees the place.
- [OPEN] Support characters (as BD2): lend up to two heroes to friends to help them progress. After Free Roam is further along.
Check (11w): two phones: the chat strip, typing with the keyboard up, tap outside to close.
Check (11t): the emoji fan on both phones, also while holding the stick, and how the emoji look rising.
Check (11s): ask to join a friend's fight from a card and the 2P panel, Accept and Decline, and that the host's fight carries on.
Check (11r): publish the new rules; two phones: who shows Online, invite from a card and from the 2P panel, Join, Decline and the 10 s wait, an invite while the friend is fighting.
Check (11p): publish the new rules; two accounts: search by ID, request, accept, decline, remove, view profile; change your ID once.
3. APK (Capacitor suggested; needs native Google sign-in).

Hidden: the 18+ art switch in Settings; show it again when the user asks (UI.md).

## Free Roam (main game)
**Weapons** (FREEROAM 4)
- Ranged tuning, after waves can be played [DRAFT].

**Next** [DRAFT], in order:
1. Wave numbers: tune after playing (FREEROAM 2). In two-player the arrow's side is the host's: it can be wrong for a friend far from the host.
2. Stage, what is left (FREEROAM 2): waves at set spots. [DRAFT] The screen stops during a wave, not for a camp;  [OPEN] stage length, rewards.
3. The boss. [OPEN] rewards.

**Corvin** [DRAFT order] (GAME_DESIGN 2, FREEROAM 4), 1 step plus fixes. Play-check: Void Pillar (drag, slow, size, pink slash); burn and burst (flame size, burst size and reach, numbers); ranks, Mastery and icons; Potential; crow servants at rank 5 (look, size, how often, how long they last); as companion (when he casts Void Pillar).
[OPEN] Night Auditor’s Attuned Stat.
Not counted: charged attack, ultimate.

**Also**
- Note, not urgent: companion charged attack (FREEROAM 4). [OPEN] reviving; whether the crowd rule suits the Warden.
- With the first heavy attack: its ground mark, in the one system for ground effects.
- Later: Warden attacks that scale with HP; hit flash, squash and stretch, palette-swap variants.
- Waiting on art: the sword slash flipbook (user).
- Not decided: what else comes from the fight rules (card skills, arc skills, allies, bosses), drops and EXP.
- [IDEA] Make weaker devices run better (the user wants to talk about it after multiplayer).

**Small, open**
- A friend who renames shows the old name in the invite banner and 2P panel until a reload.
- `run_shoot` and `run_throw` in `fr_anims.js` are no longer used.
- `fr_shots.js` uses `shadowBlur` (use a pre-drawn glow).
- A full-range arrow can land off the right edge.
- The Scout's dagger stays in hand while the thrown one flies.
- `tools/smoke.py` can fail once on a random gacha draw.
- Satyr and golem dummies with Hit back hit on the old timing.
- Name labels and HP bars overlap in a crowd.
- The yellow Goblin looks mustard.

## Lore and hero text (before the menu work; one step per GO)
- Splitting regions into smaller places, and residents (NPCs) (LORE 2).

## Menus and growth (one step per GO)
The BD2 references in `pics` decide the look; the skills only fill gaps.
- Silent sounds: `SFX('bump')` and `SFX('gem')` have no `ui_` file (not needed now).
- Shop: more goods, design, a use for Golden Soul; mini stat swapping comes with it.
- Bag: Upgrade All (job not decided); real rarity for goods.
- Domains: final icon art, enemy domains for later arcs, Domain DMG from Awakening.
- ETC: Guidebook look for the Guide, real gift codes, the Credits text.
- Profile: sticker art beyond hero art, text stickers.
- Events: real Exchange prizes and prices. The Mailbox Receive could use the reward pop-up. [DRAFT] The Event Mission does not use the completed banner yet.
- Music: how tracks unlock, their covers, the old Adventure run tracks.
- Mission and Achievement: real rewards, missions, goals and level rewards (placeholders now).
- Recommended Gear. Named Legendaries: own art, when the user has it.
- The 7% side gap on the older menu screens.
- Character menu: [OPEN] BD2's formation panel, Preset, Replace and Recommended.
- [IDEA] More Collection categories, following the reference.
- [CONFIRMED] Later: restyle the Awakening screen (too futuristic; accepted for now).
- Not planned: Arcade and the Claimed pop-up (`p3`); the pop-up is `rewardPop`.

## Balance (later)
- [CONFIRMED] No other balance changes until the action gameplay is playable with all four heroes; then enemies are matched to the new hero stats and Warden attacks get HP scaling.
- Play-check Arc 1 (geared clears far above the bare 50% target; Arcs 2 and 3 are not simulated).
- Arc 1: real enemy pools, boss abilities (a stun every N rounds), more mirrored enemy stats (evasion, Damage Reduction, crit, penetration, Physical / Magical DEF).
- Hero gaps: Scout's Shadow Step weak in Arc 3; Warden's Iron Resolve does nothing in Arc 3 below rank 5.
- Encounter book: text first (description, story, stats, unlocked when met), then pictures, then fixed encounter pools per arc.
- Loaded Dice's "Miss!" is confusing; heroes have no Effect Resistance.
- `tools/balance.py`: widen (cards, gear). Rebuild `tools/card_sim.js`.
- [OPEN] Archer: stop offering him crit chance cards (no Archer buff for now).
- Oracle: no more changes until played (SIM_LOG runs 6 and 7). Knobs if needed: splash length, base Magic Power.
- Watch when playing: Archer and Oracle are close at mid (about 5% apart); rank 5 Oracle changes little in the numbers.

## Waiting for a play-check (user; delete a line once tried)
- 12u: with the Live readout, whether first casts still hitch and the small loading circle; before the stage waves and boss [CONFIRMED]
- 12l waves: difficulty, the edge arrow, telling the Satyr Raider and Brute apart
- 12q: charge width and dodge room, cleaver timing, the angry phase; friend's parries on a real phone
- 12p: the boss's size, how often and how fast he runs; arrows passing behind you
- 12o boss: the parry window on two phones, damage, HP, how often he stops
- Town, next after checking 12x [CONFIRMED]: (1) the menu fades into a peaceful town, (2) a first NPC, (3) a road to the stage with win and defeat screens. Later the village turns raided, then ruined; [OPEN] what triggers it.
- 13g: the hero and companion cards and the one command button on the phone
- 13h: the new Glossary wording on the phone
- 13m: the new effects on the phone (sizes, the flash is easy enough to read)
- 13l: enemy effect icons (size, readable on the phone, on the friend's screen in two players)
- 13n: the music ball on the phone (drag, tap, double tap) and songs playing to the end
- 13s: install as app; flight mode after Settings says Ready; an update downloads only what changed; music offline
- 13r: press effect on the phone (seen around the thumb, strength, speed)
- 13q: control art sizes on the phone, the opacity slider, Corvin's red button, loading screens
- 13p: menu buttons after leaving Free Roam; no save question after switching apps or a weak line
- 13o: total damage numbers and the parry burst on the phone (size, readable on the road)
- If the old Adventure returns: its DEF still counts in points and needs converting
- 13f: Debug look, tabs, skill and enemy settings on the phone
- Hero Resilience and Effect Resistance do nothing: no enemy stuns or debuffs a hero
- 13b: boots feel, DEF numbers on the stat screen
- 13a: the boss with the added-up DEF; the damage numbers on the phone
- 12z: the new controls, boss bar and two-player menu on the phone
- 12x: art loading; art on first appearance; reload or slowness after returning to the menu
- 12v boss: how often he charges and throws; at the end of the waves and the stage, whether he joins the last group
- 12n stage: group makeup, spacing, patrol speed, whether a patrol gives a fair opening
- 12m: the Ogre's look and size; on two phones, camp and waves from the friend's side
- 12k camp: sight, hearing by gait, the "!", ambush damage and stagger, the companion holding back
- 12f dash cancel (yours and the companion's), and Debug weapon picker: feel of each melee family
- 12e Warden spear: longer, thinner, a little slower, as yourself and as companion
- 12d attacks (should feel the same): Archer, Scout, Warden, Oracle, Corvin, as yourself and as companion
- 12c targeting: backing away and turning around with ATK held, where Smite and Void Pillar land (yours and a companion's)
- 12b Satyr Caster: the straight orb (speed, time to step out), its burst size, the stick swing, how often he casts
- 11z attacking: walking pace (the Archer is slower now), backing away with ATK, the walking legs, how it feels with the friend
- 11z Smite, Judgement and Void Pillar at full size beside the smaller characters
- 11y movement: size 80%, depth speed, walk / run by drag, enemy walking (pace, curves, backing up)
- Free Roam loading screen: no stutter on Smite and Void Pillar casts on the phone, also a companion Oracle's
- Hero kits: Rush, Taunt, Eagle Eye, Iron Resolve, the new Shadow Step (blink, hop back, reset, rank 5 stun), Smite (yours and the companion's), Void Pillar as before, also after a swap
**Free Roam**
- Corvin: look, sword attack and dark slash, stats
- Real hero stats, four abilities, dummies, shots, attack and movement speed, live enemy, Goblin group and variants
- Companion: targeting, commands, swap, smart behaviour, command jobs, off-screen window, HP-ring swap button, Scout and Oracle companions
- Goblin Archer
- Smite (hard rays, outer area, 8 s cooldown, debuffs, blind stumbling)
- Oracle light lance, 5 stars
- Warden Taunt, Archer Rush
- Combo at 50%, Knife Scout's new Shadow Step

**Menus**
- Main menu: bottom row, empty pages, top-right icons, Expedition on the right, player profile, wallpaper screen, hips-up crop, region backdrops
- Notifications and Mail; Draw (rates, pity, results, reveal and Fortuna)
- Shop, Gear tab, Gear Presets, Compare, Select Gear, Character menu, Info tab, Growth Preview, height chart
- Bag pages; Domains display and damage rules
- Profile (ID Card, card editor, Avatar, Standing Illustration), ETC, Event, Event Mission, Exchange Event, Music, Mission, Achievement
- Expedition materials and Drop pool; gear without arcs
- Weapon tiles with real art; heroes keep their own weapon
- Shop currencies and materials
- No arcs in menus; ETC with Adventure on (the Arc skills row, one more row in the list)
- Gear and growth: new item window, Potential, Attunement, Mastery, Awakening, Stats page gain fix, Craft Gear and its animation
- Collection: five books and their looks
- Lore: Profile and Line tabs, hero and alt text (read-through), World Map, region screen, hero popup
- Touch effect, loading screen, lag fix, one-tap hero screen with Set Active, all costumes in Wallpaper
- Enemy levels and roles; Glossary; Settings, Skills, menu windows, Debug, fit screen
- Placeholder roster and portraits, Alternate art, Growth page, mushroom cards, one Penetration row per stat sheet
- Tap art and new art; five heroes (Juniper, Maren, Elsie, Cassian, Clover) and Odile, Nima, new Nima, Corvin, Grimm costumes (names, profiles, skills, stats [DRAFT])

## Old Adventure (off and frozen, Boss Challenge too; Debug turns them on)
- [CONFIRMED] Kept in `js/adventure/`, separate from the rest, to be reused.
- [CONFIRMED] Boss Challenge: probably replaced by a Free Roam boss challenge, later.
- The old tests in `tools/adventure/` are out of date.
- [OPEN] Reusing it as a small minigame (it would take its extra actions from Attack Speed).
- Its windows (pause, Boss Challenge, card pick, Your cards, fight data, arc skill pick) keep the old look.
- Clean up remaining in-game wording (GAME_DESIGN 8).
- DR-bypass cards.
- Stat modifier layer: re-check stat card balance (percentages add); max HP, speed and "damage blocked" cards are outside it; should per-round buffs show on the effect strip only?
- [CONFIRMED, not built] True damage for bosses and enemy skills: ignores DEF and Damage Reduction; flat or % of HP. "Unavoidable" (ignores Evasion and Block) is separate. Burn / poison are not true damage.
- EXP by day, not by arc: a fight's EXP grows with the day; at most one level per fight, the rest carries over; other sources can give EXP; no forced 9 card slots. Draft: about level 8 at the boss (7 cards), lucky runs 10+; per fight day 1 about 17, day 3 about 52, day 5 about 87. Risk: a 3-day arc reaches only level 4 or 5. Today: EXP x 30 / (arc days - 0.5), so day 1 can give 1 to 2 levels.
- Boss ATK x 0.75: Boar King 15 to 11.3, Ogre Chief 40.5 to 30.4, Stone Colossus 66 to 49.5. The heavy blow and enrage stay.
- Polish, last (needs new assets): slash arc for rigs without a SlashFX part (GAME_DESIGN 5), fancier slash for natural Epic / Legendary.

## Ideas
- Another new hero whenever the user wants one.
- How upgrade stones, Aether Shards and Reforge Stones are earned (debug only now); whether Mythic gear is ever built.
- Weapon specials (wait for the user's art picks); abilities on natural Epic, Legendary and Mythic weapons.
- Event-only Mythic gear. Gear items for later arcs.
- Arc 2 and Arc 3 (LORE 3); their bosses must be harder (ADVENTURE 2.5).
- "Hunter" hero that converts crit damage into crit rate.
- Goblin rig is a placeholder for the Meadow Companion and the Stray card.
- The user has a few more points to mention: ask at the next discussion.
