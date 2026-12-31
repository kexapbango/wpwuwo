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
- Not decided: what else comes from the fight rules (bosses), drops and EXP.
- [IDEA] Make weaker devices run better (the user wants to talk about it after multiplayer).

**Small, open**
- A friend who renames shows the old name in the invite banner and 2P panel until a reload.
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
- Shop: more goods, design, a use for Golden Soul; mini stat swapping comes with it.
- Bag: Upgrade All (job not decided); real rarity for goods.
- Domains: final icon art, enemy domains for later arcs, Domain DMG from Awakening.
- ETC: Guidebook look for the Guide, real gift codes, the Credits text.
- Profile: sticker art beyond hero art, text stickers.
- Events: real Exchange prizes and prices. The Mailbox Receive could use the reward pop-up. [DRAFT] The Event Mission does not use the completed banner yet.
- Music: how tracks unlock, their covers.
- Mission and Achievement: real rewards, missions, goals and level rewards (placeholders now).
- Recommended Gear. Named Legendaries: own art, when the user has it.
- The 7% side gap on the older menu screens.
- Character menu: [OPEN] BD2's formation panel, Preset, Replace and Recommended.
- [IDEA] More Collection categories, following the reference.
- [CONFIRMED] Later: restyle the Awakening screen (too futuristic; accepted for now).
- Not planned: Arcade and the Claimed pop-up (`p3`); the pop-up is `rewardPop`.

## Balance (later)
- [CONFIRMED] No other balance changes until the action gameplay is playable with all four heroes; then enemies are matched to the new hero stats and Warden attacks get HP scaling.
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
- Gear and growth: new item window, Potential, Attunement, Mastery, Awakening, Stats page gain fix, Craft Gear and its animation
- Collection: five books and their looks
- Lore: Profile and Line tabs, hero and alt text (read-through), World Map, region screen, hero popup
- Touch effect, loading screen, lag fix, one-tap hero screen with Set Active, all costumes in Wallpaper
- Enemy levels and roles; Glossary; Settings, Skills, menu windows, Debug, fit screen
- Placeholder roster and portraits, Alternate art, Growth page, mushroom cards, one Penetration row per stat sheet
- Tap art and new art; five heroes (Juniper, Maren, Elsie, Cassian, Clover) and Odile, Nima, new Nima, Corvin, Grimm costumes (names, profiles, skills, stats [DRAFT])

## Cleanup (one step per GO)
- Play-check 14k: Mimic's Attuned Stat block; a placeholder's hero screen and Night Auditor (locked); the Collection; profile Total Power.
- Play-check co-op on phones: does a well-timed parry by the friend ever miss? The host allows ping + 0.2 s (max 0.8 s), not the friend's screen delay.
- Play-check 14l: startup, hero screen, Settings, Wallpaper; the Smite's rays in Free Roam.
- Play-check 14m: the companion's attack still lands when your hero falls.
- Play-check 14n: attacks of both of you (sword, spear, ranged, Counter), Shadow Step, Smite, Void Pillar, the companion's walk, the friend's walk in co-op.
- Play-check 14o: stick, buttons and their press effect, keyboard; enemies, their arrows and orbs; companion and its small window; Menu, Leave and reopen; co-op join, watch and friend controls.
- Reorganize, next: tidy: `fr_target.js` into `fr_attacks.js`; each effect packs its own co-op data; Attuned Stat numbers into `data/heroes.js`; a check tool that lists what a hero is missing before `playable: true` (confirm name and output first); update the README rules; fix the old `ARCHITECTURE.md` line that says Profile and Line break without text.
- Play-check 14f: startup, Collection, Expedition.
- Play-check 14e: startup, Bag, Collection keepsakes.
- Play-check 14d: menus look as before; Archer and Scout attack while moving.
- Play-check 14c: startup, coins and Gear bag, Bag, Expedition, Debug, Craft Gear sounds, a Draw, hero Stats, the main menu and Back buttons.
- Play-check 13x: main menu bottom row, ETC, Collection, Settings, Mission, Achievement, Event missions.
- One template for heroes and placeholders, all in `data/heroes.js`; skills stay in `fr_skills.js`. Every hero and placeholder uses it (`playable: false`, hidden from screens that need a playable hero).
- Reorganize code, so a simple change does not touch several files: merge what changes together, update the new-file rule.

## Ideas
- Another new hero whenever the user wants one.
- How upgrade stones, Aether Shards and Reforge Stones are earned (debug only now); whether Mythic gear is ever built.
- Weapon specials (wait for the user's art picks); abilities on natural Epic, Legendary and Mythic weapons.
- Event-only Mythic gear. Gear items for later arcs.
- Arc 2 and Arc 3 (LORE 3); their bosses must be harder.
- "Hunter" hero that converts crit damage into crit rate.
- The user has a few more points to mention: ask at the next discussion.
