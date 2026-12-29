# Wanderblade — FREE ROAM (the main game)

## Map (read this, then only the section you need)
Find a section: `grep -n "^##" docs/FREEROAM.md`.

- 1. Basics, controls and world
- 2. Enemies
- 3. Companions and team
- 4. Hero skills and attacks
- 5. Debug tools
- 6. Balance and open items
- 7. Two players

## 1. Basics, controls and world

- **Combat Power** [DRAFT, display only]: round(10 x sqrt(offense x durability)); offense = the stronger of ATK / Magic Power x (1 + crit chance x (crit damage - 1)); durability = HP / (1 - the mean of DEF and MDEF blocked share). Counts only stats the hero has now (gear and upgrades included). Not used by any rule.
- Free Roam is the main game; the old Adventure becomes a small minigame later [CONFIRMED]. It takes only the fight rules from Adventure: no cards, days or events [CONFIRMED].
- The active hero with real stats (level, gear, growth, collection, domains). Arc skills and allies are not in.
- [CONFIRMED] **Dash limit:** 3 dashes, then 3 s cooldown; 1.5 s without dashing resets the count; 0.55 s between dashes.
- [CONFIRMED] **Control art:** each hero has his own attack button (it follows the hero you control; not the weapon), Corvin a second one while his sword is enhanced. Opacity (Settings > Button opacity): analog stick base 50%, attack button 100%, 20-100. [DRAFT] The knob stays solid; a control is solid while touched. Skill and dash buttons are drawn.
- [CONFIRMED] **Press effect** (Attack, Skill, Dash): the button sinks and, if the press fired, flashes and sends out a patterned ring in the hero's colour (gold: Archer, Knife Scout, Blade Warden; cream: Oracle; violet: Corvin, red pink while enhanced). Attack's flash and ring follow its opacity. Holding does not repeat it.
- A dash can't be hit, nor for 0.06 s after it; this counts as neither a hit nor a dodge.
- Real time [DRAFT]: 1 round = 1.5 s; basic attack time at 100% Attack Speed is the weapon's (FREEROAM 4); walking scales with Movement Speed (100 = the base pace); a dummy with Hit back swings once per round by its speed, only when you are in reach.
- **Movement** (`js/freeroam/fr_move.js`), numbers [DRAFT]: one straight direction; full speed into the screen is 35% of sideways, for heroes, companions and enemies (a dash keeps its own). A stick drag under 60% walks, at 45% of running speed; beyond that runs; keys run. The companion walks beside a walking hero. The second player gets the same.
- **Size** [DRAFT]: characters, enemies, their reach and distances and the effects are 80% of the screen scale; scenery, text on screen and buttons are not shrunk.
  - [CONFIRMED] Big area skills stay at full size, art and width along the road together, at any character size (`FRMove.full`; depth is not scaled). Big: Smite, Judgement, Void Pillar. Cast range, sword slashes, arrows, orbs and the burn burst follow character size.
- **Attacking** (every hero, companion and friend):
  - [CONFIRMED] A basic attack has no forward push.
  - [CONFIRMED] Moves while attacking at walking pace, from a standstill too; the legs walk under the attack and play backwards when backing away.
  - [CONFIRMED] No automatic turning. Each swing checks: an enemy ahead (in your lane, within the attack’s reach, on screen) keeps the facing, so he can back away; with none, he turns with the stick. The same between swings while ATK is held. No turn during a swing (`FRTarget.ahead`).
  - [CONFIRMED] A dash cancels the attack: a hit not yet landed, a shot not yet released, its combo hits and its effects. What already flies stays.
  - [CONFIRMED] One press is one attack; holding does not repeat (kept for the charged attack).
  - [DRAFT] The AI companion keeps walking to where he was heading when he attacks on the move.
- A fight ends after 5 s without a hit: shot count, Opening Shot and Iron Resolve reset. Opening Shot counts until the first hit lands [DRAFT].
- At 0 HP: up again after 3 s, full HP [DRAFT].
- **Play:**
  - Landscape, like the whole game (UI 1). [CONFIRMED]
  - Side-scrolling real-time fights with basic attack and skills, like Zombie Age and Honkai Gakuen 2 (their side-scrolling and enemy fighting, not the gun shooting). [DRAFT]
  - You control one hero with 1-2 auto-attacking teammates and can swap control. [DRAFT] (Team: see Balance above.)
- **World:**
  - No numbered stages: NPCs, story and mundane events, not only bosses. [CONFIRMED]
  - Keep exploring right, rest anywhere. [DRAFT]
- **Look:** today's is a placeholder; characters keep their original art. [CONFIRMED]
- **Open:**
  - What keeps the road from being boring (regions, towns that remember you, forks, a goal ahead, camp risk).
  - Free walking, or auto-walk until a fight.
  - One big goal, or wandering.

## 2. Enemies

- By the Enemy button: a group of six Goblins and a Satyr Caster (default), one Goblin, or four still dummies (goblin, satyr, orc, golem); Hit back (off) is for dummies only. All respawn.
- **Enemy numbers** [DRAFT] (`js/freeroam/fr_enemy.js`): from a reference hero (the Forest Archer) at the enemy's level (the hero's, up to 100) and tier, never from your gear. HP = 3.5 plain hits of his; ATK = he falls in 8 hits. No DEF, resistances or domain; Speed 100.
  | Tier (level 100) | Reference ATK / HP / DEF | Enemy HP / ATK |
  |---|---|---|
  | 1 level only | 414 / 1,333 / 5% | 1,449 / 175 |
  | 2 every upgrade, no gear | 1,045 / 2,858 / 13% | 3,658 / 411 |
  | 3 geared | 2,100 / 6,500 / 24% | 7,350 / 1,069 |
  Tier is 1 unless Debug sets it.
- **Live enemy** [DRAFT]: notices within 420 and gives chase along the road and depth; drops the chase at 840 or when no hero is standing, and walks home. Wind-up 0.5 s, then strikes only if you are still in front and in reach; recovers 0.7 s. He steps back only when you are on top of him. Targets: see Targeting.
- **Satyr Caster** (`KINDS.caster`, the yellow satyr with its stick): one in the group; + / − in Debug.
  - [CONFIRMED] Shoots the Default Orb straight (the Oracle's old orb: spinning, fades out at 500) with her staff swing (`orbcast` in `fr_anims.js`). The hit is an area. No ground circle (ground marks are for heavy and boss attacks). The orb's red glow is built once and reused, as the arrow's.
  - [DRAFT] It bursts on the first hero it touches in its lane and hits everyone within 70 along the road and 0.06 in depth of him. Speed 450. It leaves 0.6 s after the body warning starts.
  - [DRAFT] Walks up to 360, lines up in your lane, casts within 500, never backs away, casts again 1.2 s after the orb leaves. 60% Goblin HP, same damage. No melee slot; starts no cast at your hero from off screen. A stun stops the cast, not an orb in the air.
- **Group** (2 basic Goblins, 1 of each variant, 1 Satyr Caster):
  - [CONFIRMED] All press in around you, overlapping and shuffling. Each attacks by itself; the crowd must not look like taking turns. No see-through bodies. No attacks on your hero from off screen; companions can be attacked anywhere.
  - [CONFIRMED] 2 wind up at once. After 4 s in a crowd (3 or more in reach) all may; 1 s out of it goes back to 2. Then they shuffle faster and lean in.
  - [DRAFT] Free wind-up slots go to the longest waiting; wind-ups start 0.35 s apart (0.1 s once all may). Drawn by depth; a wind-up is over the other enemies, not over a hero in front of it. An enemy that notices you alerts others within 400.
- **Enemy walking** [DRAFT]: short speed-up and slow-down, each enemy's pace 90-110%, a long path bends a little; legs follow the ground covered and play backwards when he backs away.
- **Goblin variants**, against the basic one [DRAFT numbers] (no heavy attack):
  | Variant | Colour, size | HP | Damage | Speed | Wind-up |
  |---|---|---|---|---|---|
  | Fast | yellow, x0.85 | x0.6 | x0.7 | x1.5 | 0.4 s |
  | Hard hitter | purple, x1 | x1 | x1.8 | x0.9 | 0.65 s |
  | Ogre (heavy) | Ogre, x1.25 | x2.5 | x1 | x0.6 | 0.6 s |
  Speed sets walking and recovery. A Debug wind-up value applies to all of them.
- [CONFIRMED] Warnings: a normal hit is shown on the body only (no "!"): weapon raised, leaning back, trembling, orange-red pulsing faster, a white blink 0.2 s before the hit [DRAFT look].
- [CONFIRMED] Effects on an enemy are round icons under his HP bar (the Boar King's under his top bar), not words: Parried, Stunned, Exposed, Paralyzed, Blinded, Taunted, Slowed, Burning with its stack count.
- [CONFIRMED] Flipbooks: dizzy chicks circle a stunned enemy (a parried Boar King too); a parry bursts in front of the hero who parried, at chest height, over all the art (a knocked back cleaver: on the cleaver); the parry window opens with a short white flash; purple mist surrounds the Knife Scout while hidden; a heal tick shows around the Blade Warden whenever he gains HP.
- [CONFIRMED] **Damage numbers**: every hit of one attack (combo hits too) adds up in one number per enemy; the next attack starts its own. A skill adds up until it is over. Healing from one attack, skill or enemy blow is one green number. An enemy blow is already one number. Words such as "Miss!" are unchanged (a parry shows no word); burn, thorns, crows and healing over time show on their own. Settings > Damage numbers: Total (default) / Each hit.
- [DRAFT] A total stays 0.9 s after its latest hit.
- [CONFIRMED, not built] Heavy hits and boss attacks add a mark on the ground where they will land.
- A hit flinches him 0.25 s but never breaks a wind-up. Smite's stun does.
- [CONFIRMED] After a hit that lands you take no damage for 0.5 s and your hero fades to white and back. A miss gives no protection.
- [CONFIRMED] Protection can start again 1 s after it last started: hits from 0.5 to 1 s hurt and start none.
- [CONFIRMED, accepted for now] A weak hit can start protection and block a stronger one right after it.
- [IDEA] If a crowd still feels too safe, try 0.3 s protection in Debug.
- [CONFIRMED] The crowd must not look like taking turns: no walking out or waiting far away.
- **Targeting** [CONFIRMED]: an enemy takes the first hero it notices (two at once: higher threat) and alerts others within 400. It keeps him until he is down or out of range (840; Debug switch, on). Another hero's hit turns a chasing enemy at once, a fighting one after 3 hits, counted again when its target hits it. Chasing = target beyond 1.2x reach or 2x lane [DRAFT]. Burn-back damage (Thorns) does not count [DRAFT].
- Special enemies (backline hunters, HP-based damage, ignoring Evasion) each change one of these rules, later.
- [CONFIRMED] Telegraphed big attacks are usually area. A normal swing is single target or area by enemy; common enemies usually single. The Ogre's is area (every hero in front and in reach).
- [OPEN, later] A shot from beyond 840 hurts an idle enemy that finds nobody to chase. For a longer-range attack: it walks toward where the shot came from.

### Noticing and ambush
Enemy button: **camp** is the group, unaware. Numbers are placeholders (`FREnemy.STEALTH`).
- [CONFIRMED] An unaware enemy stands still and faces left or right. Camps are separate from waves, which already know where you are.
- [CONFIRMED] In front he sees 450 ahead, at any gait. A "!" over him fills in 1 s; step out of sight and it drains.
- [CONFIRMED] Behind, he hears by gait: walking never, running within 200, dashing within 250. [DRAFT] A heard hero fills the "!" in 0.3 s.
- [CONFIRMED] A noticing or hit enemy warns those within 400, 0.5 s later, even if he dies. Once alerted they stay alerted.
- [CONFIRMED] **Ambush:** a hit on an unaware enemy does 1.5x damage and staggers him (0.8 s [DRAFT]). No guaranteed crit.
- [CONFIRMED] Your companion holds its attacks against the unaware. [DRAFT] It is not heard, but can be seen. A friend's hero is seen and heard like yours.

### Waves
Enemy button: **waves** (`js/freeroam/fr_waves.js`). Numbers [DRAFT].
- Cost: Goblin 1, Satyr Raider 2, Satyr Brute 2, Goblin Archer 2, Satyr Caster 3, Ogre 4.
- Three waves: Front (budget 6), Surround (10, both sides), Pincer (14, from the right, then from the left 3 s later).
- Each wave is drawn at random and spends its whole budget: at most 2 ranged and 1 Ogre, no Ogre in the first.
- [CONFIRMED] After the third wave the Boar King comes alone from the right.
- A wave comes in 2 s after the last enemy falls, from off screen (at the road's end it can appear on screen). An arrow at the edge warns 1 s early. Wave enemies know where you are and do not respawn.
- Two players: the friend sees the wave number and the arrow too. The arrow's side is taken from the host's screen.
- [CONFIRMED] Golems are reserved for elites. The fast and hard variants are Satyr Raider and Satyr Brute. The heavy one is the Ogre, its height 1.25 of the Goblin's.

### Stage
Enemy button: **stage** (`js/freeroam/fr_stage.js`). Numbers and layout [DRAFT].
- You start at the left end of the road. Three unaware groups (2, 3 and 4 enemies) stand along it; noticing and ambush work as in camp.
- Group 1: a Goblin watching, a Goblin patrolling. Group 2: Archer watching, Satyr Raider patrolling, Goblin facing away. Group 3: Goblin patrolling, Satyr Brute facing away, Ogre and Satyr Caster watching.
- [CONFIRMED] A patrol walks a short stretch and pauses about 1 s at each end before turning. It walks at 0.35 of its speed, 200-240 px, and stops while its "!" fills.
- The fallen do not respawn. "Cleared!" shows when all are down. [CONFIRMED] The Boar King waits at the end of the road; [DRAFT] he comes for you from 450 px or once hurt, so he can join the last group. No rewards yet. Cycle the Enemy button to start again.

### Boss: Boar King
Enemy button: **boss** (`js/freeroam/fr_boss.js`). He respawns for practice. Numbers [DRAFT].
- [CONFIRMED] He chases but not nonstop: chase, stop, act, rest. Flinches only a little, never mid-attack. Control effects work, reduced. Parry: any attack, ranged and skills too, pressed in a small window marked by a wide white flash; he is stunned 3 s and takes 50% more damage. Heavy basic, charge and cleaver throw can be parried; the basic and the catch slash cannot. Under 30% HP he gets angry: faster moving and acting, and he runs more often.
- Basic (0.5 s, no body warning, 1.6 Goblin hits), heavy basic (1 s, body warning, 2.8 Goblin hits, 40% of swings). HP = 60 plain hits, speed 90.
- Charge: 1 s warning, road strip .20 lanes wide (of .31), 800 px/s, runs 250 px past you (750 px at most), 2.8 Goblin hits. Dodge to the strip's edge, dash through, or parry.
- Cleaver throw (his only ranged attack): 0.8 s warning, strip .10 wide, 620 px/s, 650 px out and back to him, 1.6 Goblin hits, once on the way out and once on the way back, each pass with its own parry. Parried, it flies back at 2x and stuns him when it lands. On catching it he turns to the closer hero and slashes at once (basic damage and reach).
- Charge or throw: 3-5 s of being free apart (attacks, rests and stuns do not count), only from beyond 200 px.
- Angry (under 30% HP): pauses x0.6, moves x1.3, runs 50 points more often, warnings x0.7, charge x1.25 and cleaver x1.15 faster, pulsing red tint.
- Heavy swing, charge and throw show a mark on the road that fills from him and is full when the attack starts.
- [CONFIRMED] He is clearly bigger than the hero, and some of the time he runs at you, at any distance.
- Run: each new chase is a run 40% of the time, 70% from beyond 350 px. He leans 0.3 s, then runs at 480 px/s (hero 415) for 0.8-1.5 s, stopping if he arrives. Running into you does no damage. Reach: basic and heavy 245 (the cleaver's tip).
- Parry: the last 0.25 s before it reaches you (the flash shows for your own hero). It must be about to hit you. Only your first press against an attack counts, so mashing does not parry; a held attack repeating does not count. An AI companion does not parry.
- Flinch 0.25 s, at most once in 4 s. Control effects last half as long (a stun still stops his swing). Pillars hit him but do not pull him.
- Two players: the friend's press is judged by what his screen showed, so a boss hit on the friend takes effect up to 0.8 s later.

## 3. Companions and team

- **Picker** (`js/freeroam/fr_picker.js`) [DRAFT]: the Menu's `Hero` and `Companion` buttons open the Character menu's cards, the current pick shown large on the left. One tap picks and closes; `No companion` is the first companion card. No filters or sort. The solo fight waits behind it.
- [CONFIRMED] Each companion has his own protection timer.
- **Companion** (`Companion` button in the Menu): own HP, ability and protection; at 0 HP up after 3 s [DRAFT].
  - [CONFIRMED] Must be smart, not a dumb ally.
  - [DRAFT] One command button above the stick shows the current command; each tap gives the next: Follow, Attack, Hold.
    - Follow (bodyguard): fights enemies that are after either of you, yours first; returns beyond 380.
    - Attack (hunter): your last hit first, then enemies after either of you, then idle ones (he starts fights). Enemies within one screen width of you [DRAFT]. Does not back off when hurt.
    - Hold (guard): the spot is where he is when pressed. Fights enemies after either of you within 170 of it (ranged: his shot reach) [DRAFT], dodges, returns, stays even when hurt.
  - While he is off screen, a small window on the left, between your HP and the command buttons, shows him, with an arrow for his side [DRAFT size].
  - [CONFIRMED] Goblin Archer: a Goblin holding the Archer's bow (draw motion and arrow reused). One in the group; + / - in Debug. Numbers [DRAFT]: stays ~300 away in your depth, shoots within 450, draws 0.8 s with the red glow, aim locked at the draw, arrow with a red glow, flying the Archer’s arc [CONFIRMED] (no homing; a miss sticks in the ground), that pulses gently and never goes off [CONFIRMED look; red is kept for enemy projectiles], backs away (slower) within 150, 60% HP. Takes no melee slot. Starts no shot at your hero from off screen.
  - [CONFIRMED] The swap button, above Dash, is the companion's face in an HP ring (no box, no name); cooldown number or "Down" in the middle.
  - Scout: like the Archer, shorter range. Oracle: casts Smite herself when ready and an enemy is in range (on Hold, only in her guard area). Corvin: melee; casts Void Pillar himself when ready and his target is within sword reach [DRAFT].
  - Melee holds his place. Ranged shoots from a distance and steps back when an enemy after him reaches him [DRAFT numbers].
  - **Swap:** button above Dash; 5 s cooldown, none while your hero is down; not onto a downed companion. Enemies stay on the same hero.
- [OPEN] Reviving (the user leans to realism, undecided).
- [CONFIRMED] **Smart companion:** companions dash (same limit as yours) and are safe while dashing. Heroes step out of area swings if not a tank, and help you first when you are low (below 30%, normal again above 50%).
  - Tank: always beside you, not behind. 4 s with 3+ enemies on him: dashes out and attacks again. Low: dashes out and follows you, still fights what is near you to protect you (under Attack he does not back off).
  - Ranged: follows behind you or a tank. Dashes out when an enemy gets in range and tries to kill it. 3+ chasers: keeps moving around the screen, shooting when it can, until 2 or fewer; a tank goes for his chasers first.
  - Hold: both dash to dodge, then return, even when low.
  - [DRAFT numbers] Beside you = 0.09 of depth apart. "Near you" for a low tank = 160. No dash left: a ranged hero steps back.
- **Team** [CONFIRMED]: companion heroes with their own AI fight beside you; a team game, so roles matter. One companion now, a second later. Later: a pre-battle team screen; the other hero follows the same command after a swap.

## 4. Hero skills and attacks

- [CONFIRMED, not built] **Charged attack** (every hero): a stronger basic attack, not a skill. Hold ATK, longer cast, no cooldown. The Archer's is the Eagle Eye shot: holding fires it at once, and spamming still turns every Nth shot into it. Others have no every-Nth trigger unless their kit has one.
- [CONFIRMED] One skill button, later one ultimate button.
- **Corvin** (numbers: GAME_DESIGN 2):
  - [CONFIRMED] Sword attack with the dark slash flipbook, which hits 0.1 s after the press. The slash follows the path of the blade tip, just outside it, down to his feet.
  - [DRAFT] The slash shows 0.033 s after the press, slightly ahead of the blade.
  - [CONFIRMED] Casting the skill turns the sword and slash pink for 5 s. [DRAFT] An equipped sword keeps its own look; only the slash turns pink.
  - [CONFIRMED] Skill: a void pillar that pulls enemies to its centre, hits 10 times and applies burn. The hits count as skill.
  - [CONFIRMED] Slow: each pillar hit 5%, each pink basic attack 10%, up to 50%. A combo hit adds none.
  - [DRAFT] It lasts 2 s, restarted by each new one. Slows walking and recovery, not the wind-up.
  - [DRAFT] Pulls and hits within 250 along the road (full size), 0.14 in depth. A strong drag brings enemies to the centre in 0.4 s, then a weak one (50 px/s) runs until it ends; they can walk and attack, and can leave. Pillar hits do not flinch. 10 hits, one every 0.3 s. Practice targets slide back after.
  - [CONFIRMED] Burn: 6% ATK a stack, lasts 4 s. It holds 5 stacks (every rank); the next hit bursts them and resets: their full burn, no bonus. Rank 5 servants: GAME_DESIGN 2.
  - [CONFIRMED] Burn ticks each second; a new stack restarts the 4 s. Pillar hits and pink basic attacks add 1 stack; a combo hit adds none. Pillar 3 s, enhanced slash 5 s, cooldown 12 s, cast as Skill targeting says. Bosses are not pulled.
  - [DRAFT] Burn and burst use the ATK of the latest stack: magic, no crit, roll, domain or lifesteal, no flinch. Effect Resistance can block a stack. An enemy killed by a hit does not burst.
  - [CONFIRMED] The burst is a small area hit: 100% on the burning enemy, 20% on enemies close by, adding no stacks to them. [DRAFT] Close: 110 along the road, 0.09 in depth.
- Eagle Eye, Shadow Step, Iron Resolve: passive, as in GAME_DESIGN 2, at the bought rank (Shadow Step: its own kit, below). A combo hit does not count for Eagle Eye.
- **Skill targeting** (Smite and Void Pillar, `fr_target.js`): an enemy within 560 either side, or no cast (“No target”). A companion picks among the enemies his command lets him attack.
  - [CONFIRMED] Smite: the highest ATK. Void Pillar: the spot (on an enemy) that catches the most enemies.
  - [DRAFT] Ties: Smite takes the one with more enemies around it, then the nearest; Void Pillar the nearest. The caster turns to it.
- Smite: a button [CONFIRMED], cooldown 8 s [CONFIRMED]. It stays on the spot it was cast on, so it can be walked out of.
  - [CONFIRMED] Stun 1.5 s; Judgement debuffs 4.5 s (3x the stun). Paralyzed also slows walking and recovery 20% (not the wind-up).
  - Areas [DRAFT sizes], half width along the road / depth. Full: 144 (Judgement 219) / 0.09. Outer: 250 (Judgement 375) / 0.14 (full size), with half the damage, stun and debuffs [CONFIRMED].
  - [CONFIRMED] Blinded: besides the 40% miss, an enemy only guesses where you are: stumbles there and swings or shoots at the guess (new guess every 0.5-1 s, up to 160 off [DRAFT]). Dummies only miss.
  - [IDEA] If a player is ever Blinded: screen dark but a small circle, movement wobbles.
  - Judgement has hard light shafts over its effect (Free Roam only).
- **Attack table** (`js/freeroam/fr_attacks.js`): one row per melee weapon family and per shot, read by you, the companion and targeting. [CONFIRMED] A row is the default: a hero changes only what he needs (`atkTune` in `HEROES[]`).
  - Melee [numbers DRAFT]. The swing hits every enemy inside. Depth is a share of the screen height; time is divided by Attack Speed; a hit lands this long after the press.
    | Family | Reach | Depth | Behind | Time | Hit lands | Damage | Wins at |
    |---|---|---|---|---|---|---|---|
    | Sword | 145 | 9.5% | 36 | 0.6 s | 0.1 s | x1 | All-round |
    | Saber | 145 | 9.5% | 36 | 0.5 s | 0.08 s | x0.83 | A fast sword [CONFIRMED] |
    | Spear | 185 | 6% | 36 | 0.66 s | 0.1 s | x1 | Reach |
    | Axe | 125 | 13% | 36 | 0.81 s | 0.25 s | x1.5 | Deep crowds |
    | Cudgel | 125 | 9.5% | 36 | 0.9 s | 0.3 s | x1.65 | Biggest single hit |
    | Dagger | 110 | 7% | 25 | 0.45 s | 0.07 s | x0.8 | Speed |
  - [CONFIRMED] Basic attacks have no stun or other effect by family.
  - Axe and cudgel swing slower on screen (`anim`), so the blade lands with the damage.
  - Shots: depth 8.5%, 0.6 s, x1; range and speed below.
- Shots leave the hand a third into the attack animation. A thrust hits 0.1 s after the press.
- **Projectiles** [DRAFT] (they hit the first enemy touched in your lane; a charged arrow is faster and flatter):
  | Shot | Range | Speed | Path |
  |---|---|---|---|
  | Arrow | 600 | 900 | aims at the first enemy ahead, arcs higher when far, a miss sticks in the ground |
  | Orb | 500 | 650 | straight, spinning, fades out |
  | Knife (the held dagger) | 380 | 900 | straight, spinning, drops over the last 30% and sticks |
- [CONFIRMED] **3rd Oracle:** 5 stars. Free Roam basic attack is a light lance (forms in the wind-up, flies, strikes); range and speed as the old orb. The old adventure keeps the orb.
- [CONFIRMED] **Blade Warden, Taunt** (skill button, from ability rank 1): 3 hits of 100% ATK on every enemy on screen (count as skill) and they target him 4 s, both at once. Cooldown 12 s from the press.
- [CONFIRMED] **Archer, Rush** (skill button, from ability rank 1; name [DRAFT]): +30% attack and movement speed 4 s. Cooldown 7 s from the press.
- [CONFIRMED] Skill descriptions (`UP_ABILITY`) describe Free Roam, not the old adventure.
- The companion does not press these two. [OPEN]
- [CONFIRMED] **Combo** (all heroes): the extra hit deals 50% of the final damage of the hit it follows, shows as now, and triggers nothing from basic attacks (for now).
- [CONFIRMED] **Knife Scout, Shadow Step** (skill button, from ability rank 1; 40% evasion stays with Mastery):
  - Hidden up to 3 s: enemies can't target him; those with nobody else wait.
  - Attacking from hiding blinks behind the nearest enemy within 300 [DRAFT], stabs, and hops back. Nobody in range: a normal attack that ends it.
  - The stab is a basic attack (can crit and combo), +10% per rank [DRAFT].
  - Passive: +50% damage on any hit from behind (the enemy faces the way the hit travels). Adds to the stab's bonus. A practice target turns to face a hit unless stunned.
  - A kill by the stab or its combo hit resets the cooldown.
  - Rank 5: the stab stuns 3 s; if it kills, enemies close by (110 along the road, 0.09 in depth) are stunned 1.5 s.
  - Being hit ends it: certain evasion. No counter knives.
  - Cooldown 5 s from the end of hiding. Each dodge takes 2 s off.
  - The companion Scout does not use it; he has the backstab passive. [OPEN]
- **Spear thrust:** a flipbook effect, gold on a crit. Corvin's sword has its flipbook; other swords keep the drawn arc.

## 5. Debug tools
- Debug, weapon: a melee hero (you or the companion) can hold any melee family (design 1, Common) until the page reloads. Corvin's slash flipbook shows with a sword only.

- **Debug hero tier** [DRAFT]: 1 level only; 2 also max specials, ability, Potential, Awakening (level 100); 3 also a fixed set (one plain Legendary +5 per slot). Tiers 2 and 3 also take the full collection buff, tier 1 none. Set for your hero and the Warden.
- **Debug group**: + / − per variant, up to 15 in all; new ones start 340-400 away.
- **Debug tabs** [DRAFT]: Hero, Companion, Enemies, Boar King, Waves, Movement, Tools, in two columns with headings; changed values are gold. Hero: every stat that works in a fight. Enemies also: Evasion, Resilience, Effect Resistance (0). Boar King: walk speed, warnings, damage, charge and cleaver speed, parry window, stun, run chance, rage threshold. Waves: points per wave, most shooters and Ogres, breaks. Hero and Companion also: ability rank, that hero's skill cooldown (0 = none), skill and ability numbers (a skill area changes the hit area, not the art). Enemies also: move speed, attack reach, notice range, camp sight and hearing. Movement also: dash speed and length. Reset tab restores the open tab, Reset all every value.
- **Debug tools** (never saved; the game pauses while open): Hero (swap, Free Roam only), Stats (your final numbers, the enemies', one normal hit each way), Debug (enemy level 1-100, tier, HP and ATK x1-50, DEF and Magical DEF blocked %; wind-up, flinch, dash grace and dash cooldown, safe time after a hit and its cooldown, attackers at once, seconds before all attack; your HP, ATK, DEF %, Crit, Crit dmg, Combo, Evasion, both speeds, ability rank). A blank field keeps the real value.
- **Debug size and movement:** character size 60-100% (80), depth speed 20-80% (35).

## 6. Balance and open items

- **Balance:**
  - [CONFIRMED] Hits to kill an enemy and hits to kill a hero follow the hand-crafted hero stats.
  - [DRAFT] A basic enemy falls in 3-4 basic hits (solo); a hero survives 7-10 of its hits, tanks longer. At tier 3 the Warden needs about 20 hits to kill one.
  - [CONFIRMED] The Warden's stats stay as they are, at tier 3 too: his damage and healing come from Thorns.
  - [PLANNED] With a team, enemies get more HP or come in greater numbers.
- [CONFIRMED] From Houkai Gakuen 2 and Zombie Age the user takes the side-scrolling and enemy fighting, not the gun shooting.
- [CONFIRMED] The Oracle should reach about 1,800 ATK (best rolls give about 1,844).
- Research report: thin on the two reference games, timings are guesses, links unchecked. Do not use a 1 s stun on every melee hit or a curved HP bar.
- [CONFIRMED] Free Roam does not depend on arcs.
- [PLANNED] Free Roam drops ingredients and gear (GAME_DESIGN 5, Drops).

## 7. Two players

- [CONFIRMED] Exactly two, in Free Roam, over the internet (far apart). The user hosts; the host's game runs the fight.
- [CONFIRMED] Firebase Realtime Database (Singapore). Both sign in with their own Google account. The APK comes later.
- Built: the 2P button (top right) opens Create room / Join (6-character code, new each room) and the ping. It shows the ping once connected. The game waits while the panel is open. Exit leaves the room; both need the same build.
- Built (11r): friends who are online (game on screen; only friends can see it) can be invited from their Friends card or the 2P panel (before making a room, or while it waits). Inviting makes a room if there is none. A banner with Join / Decline shows anywhere in their game and pauses nothing; Join goes straight into the room. [DRAFT] An invite lasts 60 s and ends with the room or when a friend joins. [CONFIRMED] After a decline the same friend can be invited again after 10 s. [DRAFT] A friend who is already in a room with someone answers Busy by itself, with the same wait.
- Built (11s): a friend's card and the 2P panel show In Free Roam (alone, can be joined) or In a room (two players, no buttons). Join asks them; their banner has Accept / Decline and pauses nothing. [CONFIRMED] The one asked is the host and must accept; the asker plays the companion. The host's fight carries on. [DRAFT] Same 60 s and 10 s wait as an invite; "Not playing" if they left Free Roam.
- Built (11t): with a friend in the room, a button under the top-right HUD (`☺`) opens a fan of [CONFIRMED] four emoji (😡 👍 😂 😹, the phone's own). Tap one to send; it rises from the sender's hero and fades, about 1.5 s, on both screens. [DRAFT] One every 2 s. Nothing pauses.
- Built (11k): a lost connection keeps the room. The friend waits [DRAFT] 60 s for the host; the AI plays the friend's hero after their connection drops or 5 s of silence, and hands it back when they return. Leave room / Exit ends it at once. A reloaded page rejoins when Free Roam is opened within 60 s. A room whose host never returns stays in the database (tiny, harmless).
- Built (11i): the friend's screen shows the host's fight, the host sends the state, compressed, up to 15 times a second (`fr_sync.js`), and fewer when the friend's phone falls behind; the friend's screen runs the clocks and glides positions between messages. It freezes while the host is paused or away.
- [CONFIRMED] The friend controls the companion slot, with the hero, weapon and stats from their own save.
- Built (11j): move, attack (a press late in a swing buffers the next), dash (same limits) and skill, all computed on the host. The companion AI, the Follow / Attack / Hold buttons, the companion picker and swap are off while the friend is in; presses do nothing while the host is paused. Both may play the same hero.
- Built (11m): the friend's dash goes as far as the host's, slide included (the AI companion's stays shorter, also while covering for the friend). Each player's profile name shows above their hero's name, on both screens.
- Built (11l): the friend's own walking shows at once; others carry on at their last speed for up to 0.15 s when a message is late. Hits are still judged on the host, so on a weak line the friend's hero can stand slightly ahead of where the host has it.
- [OPEN] The friend's attack, dash and skill still wait for the host's answer.
- [OPEN] Not the same as playing solo: the friend's dash has no jump arc or afterimages, and their attack is timed like a companion's.

