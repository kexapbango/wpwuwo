# Wanderblade — GAME DESIGN (rules, numbers, decisions)

Tags: [CONFIRMED] the user’s choice, [DRAFT] proposed, [PLANNED] not built, [IDEA], [OPEN] undecided.

## Map (read this, then only the section you need)
Find a section: `grep -n "^##" docs/GAME_DESIGN.md`.

- 1. The game and design intent
- 2. Heroes and stats: Roles, Heroes, Stars, Corvin, New hero, Hero level, DEF, Stat rules, Stat modifiers, Skill stats, Buff types
- 3. Damage and domains: Domains
- 4. Enemy resistances
- 5. Gear: Slots and heroes, Off-hand, Weapon art, Ghost weapon, Weapon pool, Rig types and attacks, Throw, projectiles, shield, Inventory, Stats, Rarity, upgrades, dismantling, Drops, Items, Craft Gear
- 6. Growth and collection: ATK and HP formula, Targets, Collection buff, Other open items
- 7. Economy and bags
- 8. UI and text rules
- 9. Known small issues (don't chase unless asked)

## 1. The game and design intent

- **Audience and tone:** a personal project; the user is the only player, and it is not a kids' game. Theme and dialogue can be darker and more mature. Write original lines.
- **Wanderblade:** a landscape 2D action game in HTML/JS for a 2436×1080 phone, fullscreen. Free Roam is the main game.
- **Heroes:** Warden = tank who defends weaker allies, Archer = glass cannon, Scout = hide, backstab, dodge to hide again, 3rd Oracle = staff mage who calls the Smite down. Balance is the early baseline; don't retune unprompted.
- **Companions are real support.**

## 2. Heroes and stats

### Roles
Everyone < role < hero. Everyone: Movement Speed 100, Attack Speed 100%, threat 1.5.

| Role | HP | ATK | DEF/MDEF | Other |
|---|---|---|---|---|
| Tank | 145 | 9 | 15/15 | block 10%, threat 2.5, guard .3, Movement Speed 90, Attack Speed 90% |
| Fighter | 125 | 14 | 11/11 | crit 5%, block 5%, threat 2, guard .15 |
| Ranger | 90 | 21 | 3.2/3.2 | crit 10% |
| Assassin | 105 | 11 | 3.2/3.2 | crit 15%, combo 20% (max 1), evasion 15%, Movement Speed 110, Attack Speed 110% |
| Mage | 80 | 0 (Magic Power 20) | 4/9 | crit 5%, magical |
| Support | 110 | 8 | 8/8 | resilience 10%, threat 1.2 |

- Crit damage is extra damage on top of a normal hit: Archer 100%, Scout and Oracle 75%, Warden 50%.
- Fighter, Mage and Support are templates with no hero.

### Heroes
| Hero | Role, weapon | Mastery | Ability |
|---|---|---|---|
| Forest Archer | ranger, bow | Crit Damage, Penetration, Opening Shot | Eagle Eye |
| Knife Scout | assassin, knives | Combo, Crit, Evasion | Shadow Step |
| Blade Warden (base ATK 8) | tank, spear | Block, Last Stand, Second Wind | Iron Resolve |
| Old Wanderer | legacy | | |

- **3rd Oracle** (`dark_oracle3`) [DRAFT numbers]: Mage, ranged, staff, Magic Power attack with the Default Orb, base Magic Power 32.
- New heroes start at 0.

**Mastery stats** (5 nodes each):

| Stat | Per node | With 5 nodes |
|---|---|---|
| Crit Damage | +10% | Archer 250% total |
| Penetration | ignores +4% DEF, +6% more on charged arrows | 20% / 50% |
| Opening Shot | +20% | 100% |
| Combo | +6% | Scout 50% |
| Crit | +3% | Scout 30% |
| Evasion | +5% | Scout 40% |
| Block | +6% | Warden 40% |
| Last Stand | -4% damage taken below 50% HP | -20% |
| Second Wind | chance, when hit or dodging, to heal 50% of the raw hit: 16% at the first node, +6% after | 40% chance |
| Magic Penetration (Oracle) | +6% | 30% |
| Spellvamp (Oracle) | +0.6% on every skill, +0.6% more on the Smite | 3% / 6% on the Smite |
| Skill Damage (Oracle) | +2% every skill, +4% Smite (added layers) | 10% / 30% |

**Abilities** (ranks 0-5, start at 0; each row shows a "Rank 5:" line):
- **Eagle Eye:** every 3rd shot (2nd at rank 5) is a charged arrow that always crits, +10% damage per rank; counts combo shots; stacks with Third Strike.
- **Shadow Step** (Free Roam; numbers: FREEROAM 4): hide, blink behind an enemy and stab for +10% per rank; +50% damage from behind; a dodge cuts the cooldown; rank 5 stuns.
- **Iron Resolve:** each hit taken or dodged adds rank% hybrid DEF this fight (10 stacks); reflects 10% of damage taken per rank (no cap); rank 5 heals half your Thorns damage. The Warden must not out-hit the Archer.
- **Smite** (150% to 250% Magic Power [CONFIRMED]):
  - [CONFIRMED] One great strike: every enemy inside takes it in full and is stunned. Free Roam numbers: FREEROAM.
  - 30% are **Judgement Smites**: [CONFIRMED] twice the Smite's damage; before the hit, Exposed, Paralyzed and Blinded on every enemy hit (times: FREEROAM).
  - Rank 5: a Smite that is not a Judgement makes the next one certain.

### Stars [not built]
- [CONFIRMED] Heroes may go from 1 to 5 stars (4 may exist). Each star raises the core stats, by equal battle value for every hero. DEF follows with its own step.
- [DRAFT] The Forest Archer, Knife Scout and Blade Warden have 3-star HP and ATK (76% of their 5-star values: ATK 30, 27, 9.9).
- [CONFIRMED] Later: any hero can raise his stars, 5 at most.
- [DRAFT] Today's base stats are the 5-star values. Each star is x1.15 HP and ATK (Magic Power), x1.10 DEF and Magical DEF of the one below: 3 stars = 76% and 83%.
- [CONFIRMED] DEF and Magical DEF come from gear only, except tanks and fighters. Their 5-star reference is 20% blocked each (a guide, not a fixed value). The Warden's DEF is not star-scaled yet.

### Corvin
Built: hero, base stats, sword attack, pillar with its hit damage, pink sword and slash, burn and burst, ability ranks, Mastery, Potential. The rest is [PLANNED].
- [DRAFT] He starts at ability rank 0, like the 3rd Oracle. Kit: FREEROAM 4. Steps: ROADMAP.
- [CONFIRMED] He is meant to be the stronger one against the 3rd Oracle in most cases.
- [OPEN, later] He leans on his skill; no rework yet. His small ATK may pay for his mechanics.
- [CONFIRMED] Playable, 5 stars, owned from the start; a limited hero, somewhat above the 3rd Oracle, not by a big gap. His alt costume (Night Auditor) comes from the Draw: 3 stars [DRAFT], no skill yet.
- [CONFIRMED] `ph_raven` (keeps the id), assassin, Biology, sword. Base ATK 23 (230 at level 100). Assassin crit, combo and speeds; crit damage +75%.
- [DRAFT] The rest from the assassin role: HP 105, DEF / MDEF 3.2, evasion 15%.
- [CONFIRMED] **Mastery** (5 nodes each):

  | Stat | Per node | With 5 nodes |
  |---|---|---|
  | Searing Void | +10% burn tick damage | +50% (6% becomes 9%) |
  | Devour | each burst takes 0.1 s off the skill cooldown | 0.5 s |
  | Prey | +2% damage to burning enemies | +10% |

- [CONFIRMED] **Potential** (units, nodes): ATK 3, 5 (also the permanent stat); Domain DMG 2, 3; Crit 1, 2.
- [CONFIRMED] **Awakening:** the same template as the other heroes.
- [CONFIRMED] **Ability ranks** (rank 0: no skill). Burst = the full burn of its stacks over their whole duration (Searing Void included), with no bonus damage.
- [CONFIRMED] 5 stacks stay on the enemy; the 6th hit bursts them, adding none.
- [DRAFT] Prey counts for every damage of yours on a burning enemy, ticks and bursts included.
- [CONFIRMED] **Rank 5, servants:** an enemy that dies, bosses included, has a 50% chance to rise as Corvin's servant (not a hero companion) with 15% of his total stats, for 8 s. When it dies or its time ends it blasts: every enemy in reach takes a full burst at his current level (120% ATK before Searing Void).
  - [DRAFT] Limit 3. A dead servant does not rise. Whoever kills the enemy, it can rise. Stats: HP, ATK, DEF, MDEF. It is a liquid void crow: it rises from the body, flies to enemies near Corvin and pecks one every 1.5 s. A peck adds a burn stack, and so does its blast to each enemy it hits (speed 240 px/s, seeks within 420); enemies can target it (threat 0.5); no protection after a hit. Its 8 s start once formed. Reach: as the burst.

  | Rank | Each of 10 pillar hits | Stacks held | Burst without Mastery |
  |---|---|---|---|
  | 1 | 18% ATK | 5 stacks | 120% ATK |
  | 2 | 23% | 5 | 120% |
  | 3 | 30% | 5 | 120% |
  | 4 | 34% | 5 | 120% |
  | 5 | 38% | 5 | 120% |

- Rough estimate against the Oracle (single target, level 1 base stats, every hit lands, no gear or growth): about 2% above at rank 1; rank 5 not estimated until its effect is decided. [OPEN] He should be somewhat above her.

### Mimic
- [CONFIRMED] `mimic`: Fighter, 4 stars, Biology, sword (a spiked bat), no shield. Skill, Mastery and Potential: blank for now.
- [DRAFT] Names Mimic / Swamp Mimic; role stats with crit damage 1.5; borrows the Warden's attack button icon.
- [CONFIRMED] Offered as companion: follows and attacks, no skill.

### New hero
Decide before building:
- Role, domain, weapon family, stars.
- Base stats that differ from the role's.
- Skill: what it does, cooldown, passive part, ranks 1-5, whether a companion casts it.
- Mastery (3 stats), Potential (stats and units).
- Hero name, costume names, profile, lines, region (LORE).

### Hero level (per hero)
- 1 to 100, not tied to arcs. The level is EXP [DRAFT]: only mushrooms give it (Shop, Debug). Surplus EXP carries over and one feed can cross several levels.
- HP = base x (level + 5) / 6; ATK and Magic Power = base x (level + 10) / 11 [DRAFT].
- EXP from level n to n + 1 = 15 x 1.10^(n-1) (`lvNeed`). Mushrooms [DRAFT placeholder]: Yellow +20 EXP, Blue +100, King +500; Shop price in coins equals the EXP.
- Mastery nodes and ability ranks cost coins [DRAFT placeholder]: an arm's nodes 64, 80, 100, 125, 157; ability ranks 50 / 100 / 200 / 400 / 800. Ability: buying switches a rank on if all were on; - / + switch ranks off / on free, no refund; same - or + twice within 0.7 s: ±5 / ±10 chips for 3.5 s.
- Saves with the old HP / ATK / DEF upgrades get their coins back. Saves that bought levels with coins keep them, all switched on.

### DEF
- DEF is not bought: hero base plus gear. [CONFIRMED] DEF and Magical DEF are stored and shown as the blocked percent; there are no DEF points. Penetration ignores that share of it.
- [CONFIRMED] Movement Speed shows as a percent (100% normal). Boots: main 4.2% at Legendary (6.3% at +5), small 0.5 / 0.6 / 1.1 / 1.5%. Iron Resolve: 0.6% per rank per stack, at most 30%.
- [CONFIRMED] Base, upgrades and gear add up, at most 90%. Every DEF effect reads the total. Light armor: small block plus evasion.
- Accuracy (`acc`, heroes 0) is subtracted from enemy Evasion on your hits (burn and Thorns never miss). [CONFIRMED] No enemy has Evasion until the user says so.

### Stat rules
- [CONFIRMED] DEF blocked and Damage Reduction from upgrades and gear add up (DEF at most 90%); the other stats' gear and upgrades already add, with their own caps.
- Crit chance, Combo, Accuracy, Block, Crit damage, Movement Speed, Attack Speed and Thorns add, uncapped.
- Lifesteal and Spellvamp are capped at 20%.
- Magic Power is the attack of magical heroes.
- The stat sheet shows every basic stat (Core / Offense / Defense / Hero); tapping one opens a short bubble.
- [PLANNED] Stats below 0: DEF and Evasion are clamped at 0 until a floor is designed (e.g. negative DEF raises damage by at most 1.5-2x).

### Skill stats (3rd Oracle only)
`skdmg` (every skill), `smdmg` (Smite), `smvamp` (Smite Spellvamp). Stat sheet rows show running totals: Smite dmg includes Skill dmg, Smite vamp includes Spellvamp.

## 3. Damage and domains

- **Defense:** reduction = DEF / (DEF + K), no cap; a landed hit does at least 1. Physical DEF and Magical DEF (MDEF); anything that changes "DEF" changes both.
- Enemies have `def`, optional `mdef` (default = def) and a damage type phys / mag / hyb (all current enemies are physical).
- **Domain matchup** (3, Domains): a damage multiplier by domain on top of DEF and Penetration.
- **Hybrid** = half of each; anything using both defenses, attacks or penetrations is called "hybrid". Damage numbers: red physical, purple magical, pink hybrid.
- **Penetration** shrinks the enemy's DEF before the hit (40%: DEF 10 counts as 6). Normal attacks use your attack type's: Physical Pen vs DEF (Archer, Scout, Warden), Magic Pen vs MDEF (magic heroes), the average for hybrid.
- **Penetration row** [DRAFT]: Physical Pen and Magic Pen stay two stats; every stat sheet shows them as one row, "Penetration", always listed. Only Physical Pen above 0: its value in red. Only Magic Pen above 0: purple. Both: the two values (and their gold gains) cross-fade red then purple, about 3.2 s a cycle. Both 0: plain. The ? bubble lists both.
- **Skill damage** [type per skill PLANNED]:
  - Power = the higher of ATK and Magic Power x the skill's %.
  - The skill's damage type (magic unless the skill says otherwise) decides the defense hit and the penetration.
  - **Skill penetration** = the skill's own ignore (Starfall's half MDEF), your penetration for that type, multiplied together.
  - Burn and poison are always magic: MDEF, Magic Pen.

### Domains
- [CONFIRMED] Six domains replace the old elements (Water, Fire, Wind, Dark, Light): Matter, Biology, Electromagnetism, Mechanics, Energy & Thermodynamics, Spacetime. [DRAFT] Name: "Domain". Short labels in pills and stat rows: Matter, Bio (Biology), EM, Force (Mechanics), Thermal (Energy & Thermodynamics), Spacetime; the full names in tooltips and the Glossary.
- [CONFIRMED] The domain is what the power acts on, not how it hurts. Matter: shaping substances (earth, water, air and wind, metal, acid). Mechanics: motion and impact (projectiles, shockwaves, sound, telekinesis). Energy & Thermodynamics: heat and cold. Electromagnetism: charge, magnetism, light. Spacetime: space, time, gravity, void, portals. Biology: living things and what happens to them (bodies, healing, disease, decay, death, undead, mind). The name is Biology, not Life, which reads as HP or healing only.
- [DRAFT] Guidance for powers that seem to fit none: divine light is EM, giving or taking life is Biology; summoning is Biology when it raises the dead or creates living things, Spacetime when it calls from elsewhere, Matter for a golem; mind is Biology; curses are Biology (a body), Spacetime (fate) or Matter (an object).
- [CONFIRMED] Magic is an attack type (Physical / Magical), not a domain. A hero or enemy may have no domain: no icon, no bonus, no resist.
- [DRAFT] A hero has up to two domains, set per hero (not per skill). The first is the primary (card colour, main icon), the second shows as a small icon; he appears under both filter icons.
- [DRAFT] Heroes: Forest Archer Mechanics, Blade Warden Matter, 3rd Oracle Electromagnetism, Knife Scout Spacetime, Corvin Biology. Energy & Thermodynamics has no playable hero yet.
- [CONFIRMED] Matchups are a **damage multiplier by domain**, simple and multiplicative, as BD2's Property Resist (50% on everyone except the opposing pair). A resist is x0.5; two resists multiply (x0.25, so 75% less). Weakness and resist cancel. No immunity (x0). More domains can be added later: the chart is one data table [CONFIRMED]. The counters follow real physics, loosely where they must (each domain needs one prey) [CONFIRMED].
- [DRAFT] **Chart:** one cycle, each domain beats the next. The target takes x1.5 from the domain that beats it, and the beaten domain's attack on it is x0.5; every other pair is x1.
  - Energy & Thermodynamics > Biology (heat and cold kill living things).
  - Biology > Matter (decay, rot and roots break substances down).
  - Matter > Mechanics (mass and armor absorb force).
  - Mechanics > Electromagnetism (impacts and shockwaves break conductors and scatter fields; loose).
  - Electromagnetism > Spacetime (fields and light pin down space and time; loose).
  - Spacetime > Energy & Thermodynamics (the void carries no heat).
  - Heroes: Archer beats Oracle and loses to Warden; Warden beats Archer and loses to Biology (Corvin); Oracle beats Scout and loses to Archer; Scout beats Thermal (no hero yet) and loses to Oracle.
- [DRAFT] **Rules:** an attack uses the attacker's best matchup against the target's domains. A target with two domains multiplies both matchups (a weakness and a resist cancel). No domain on either side = x1. The matchup is the base multiplier; Domain DMG (attacker) and Domain Resist (defender) from heroes and buffs adjust on top of it, so a weakness is not a negative stat. Total Domain Resist is capped at 90%.
- [DRAFT] **Where it applies** (built): the multiplier is `matchup x (1 + Domain DMG) x (1 - target's Domain Resist)` and joins `dealMul` for every hit you deal (basic, skills, Raider's Mark); an enemy's hit on you multiplies after Damage Reduction. It works after DEF and Penetration, so it stacks with them. Burn, poison, Thorns, the Last Word and ally hits ignore domains. A ▲ next to the damage number means more than a neutral hit, a ▼ less.
- [DRAFT] **Domain DMG / Domain Resist** (`ddmg` / `dres`): stat rows above 0 only (offense and defense groups); no item, card or upgrade gives them yet. Domain Resist is capped at 90%. Domain DMG does nothing for a unit with no domain.
- Display: `HEROES[].dom` (up to two domains), placeholder emblem icons, the domains on the hero cards, Info panel, Growth Preview, Stats page and draw reveal, the Character menu filter.
- [CONFIRMED] Icon style: a glyph, a coloured emblem with a dark outline and no disc (BD2 style). [DRAFT] Placeholder art: semi-flat (light-to-deep gradient, one highlight, a glow only on the large ones), each an emblem of its field: Matter a crystal cluster (brown), Biology a helix with a leaf (green), Electromagnetism a bolt in field lines (blue), Mechanics an arrow into an impact with shock rings (gold), Energy & Thermodynamics a flame that is half ice (red and ice blue), Spacetime an hourglass in an orbit ring (purple).
- [DRAFT] Card colour (Character menu): the primary domain's colour tints the card; a hero with two domains blends the primary (top) into the secondary (lower); a hero with none is grey.
- [DRAFT] Placeholder heroes: Golden Mirage Dancer Electromagnetism + Spacetime, Astromancer Spacetime, Blood Weaver Biology, Carni Biology, Debala Mechanics, Marug Matter, Thunder Ronin Mechanics, White Fox Energy & Thermodynamics, Hollow Mask Biology + Spacetime, Grave Scholar Biology, Rainveil Electromagnetism, Juniper Matter, Maren Matter, Elsie Biology, Cassian Electromagnetism, Clover Energy & Thermodynamics + Mechanics.

## 4. Enemy resistances

- `resil` resists a stun and `eres` each other debuff; enemies have 0 (FREEROAM 2).
- Heroes have no Effect Resistance (no enemy debuffs them).

## 5. Gear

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
- [CONFIRMED] The off-hand takes the role of BD2's gloves: its main stat and set follow the hero's role.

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

Items [DRAFT]. "Small stats" are those of an old item without rolls; new items roll from Pools.

| Item | Main | Small stats |
|---|---|---|
| Wooden Shield | DEF | Block, Evasion |
| Stone | HP % | Magic DEF, Resilience |
| Combat Bracer | ATK % | ATK points, Combo |
| Leather Quiver | ATK % | Crit, Phys Pen |
| Badge | ATK % | Crit dmg, Evasion |
| Tome | ATK % | ATK, Crit |
| Orb | HP % | HP, Block |
| Lucky Charm | rolled | the rest of its group |

### Weapon art [CONFIRMED]
- Only weapon and shield change the sprite. Funny or misleading looks are welcome. The user reports bad art; fix only that. A placeholder icon beats forced bad art.
- Images 1-4 = Common to Legendary, image 5 = Legendary +5. An item merged in an older build keeps the look of the rarity it started at until +5.
- Weapon type is a data tag set in the fit screen, never the part name (all are "Sword"). Creature weapon folders may be wrong; fix there. Call them "creature melee weapons".
- Standard rig boxes: weapons swap in as images; odd pairs hang on the hand with fit numbers. One fit per design.
- Looks of one design are equally long; designs may differ. A dropped weapon or shield has any of the 8 designs; ghosts and creatures use design 1.
- Spears are lengthened to 470 px, by shaft only. Axes keep their pack length (about 290 px, 80% of a sword).
- Blade [DRAFT]: points right, edge down; curved blades smile (`FLIPV`).
- **Hold** [CONFIRMED]: hand on the middle of the grip, guard in front. Fit screen has Hold shift.
  - Melee families use the sword grip (`gx .11, dx 37`), except saber (own) and spear.
  - Spear: the Warden's placement, butt 52 px behind the hand, showing a little below it (wanted); extra length goes in front.
  - Creature melee weapons [OPEN]: decided with the first creature special (about 80 px too deep now).
- **Gear pictures** [AI placeholder art]: head, armor, accessory (necklaces), boots, quiver, stone, bracer, badge (`emblem`), tome, orb, charm.
  - `assets/items/gear/<kind>_<tier>.png`, 128 x 128, tier 0 Common to 3 Legendary and 4 for a Legendary +5.

### Ghost weapon
- Shown when the weapon slot is empty. Not an item: no stats, can't be dropped, sold, scrapped or merged.
- Archer: his own bow part (Forest Ranger bow and arrow [DRAFT]).
- Scout: the plainest dagger (design 1 Common).
- Warden [CONFIRMED]: his own spear part, never another design. Shaft only is stretched from 344 to 470 px (`assets/weapons/ghost_spear.png`, `tools/ghost_spear.py`).
- Always drawn in the hand. Equip: the empty slot shows the family icon faded; the preview shows the hero holding it.

### Weapon pool [CONFIRMED]
- 8 designs per family, each equally likely in a drop. Design never changes stats (rarity and upgrade level do).
- **Specials:** extra pool items with own single art, normal stat rules plus per-item exceptions.
  - [DRAFT] One fixed rarity.
  - Source: scythe, umbrella, green onion, alien long thing, creature unique / rod weapons, sabers among swords, pixel swords.

### Rig types and attacks
- **Rig types** [CONFIRMED]:

  | Type | Rigs |
  |---|---|
  | chibi (one shared skeleton) | the heroes, Valkyrie, most enemies |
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

- **Which motion** [CONFIRMED]: the held weapon's family picks it (the family of the hero's own weapon, or a chosen look): sword and other melee slash, spear thrust, bow draw, staff cast. A hero's `fams` and attack style only set his default. The Scout throws whatever he holds.
- **Fit screen:** "attack" = the rig's packed attack (bow draw for Archer and Scout); "In-game attack" = the real one; "Weapon motion" = the selected family's, on any hero.
- **Attack sources** [DRAFT], for future heroes:
  - Own attack (packed in his `.scml`, named by `atkAnim`): plays whatever he holds. Today only the Scout's throw.
  - Otherwise: the weapon-family motion, the same for everyone.
  - A hero's version of a standard motion is packed under the standard name and kept; the default is built only where a rig has none.
  - A weapon can't have its own motion.
  - [CONFIRMED] Equipped gear never changes the held weapon: the hero keeps his own.
  - [PLANNED] Weapon looks, apart from gear: chosen weapons from a limited draw, picked per hero, appearance only.
  - [CONFIRMED] The slot symbols stay the plain SVGs for now.
  - [CONFIRMED] Weapon and shield tiles show their design and rarity look (`assets/items/gear/held/`, `tools/gear_icons.py`).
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
- Thrown flight [DRAFT]: the held weapon, 0.4 s lob: up fast, hangs, falls onto the enemy.
- Arrows: 0.2 s, small arch.
- **Default Orb:** `default_orb` (`HEROES[].proj`), the 3rd Oracle's; any ranged hero may use it. Straight, 0.2 s, spinning.
- Fancier slash for natural Epic / Legendary is optional (prototype from stock slash / orb art).
- Slash uses the rig's effect, scaled by weapon length (0.6-1.15).
- **Scout's dagger** [DRAFT]: reversed, blade pointing back, in front of his far arm and behind his body (fit `ranger2:dagger`: angle 180, `over: 'Left Arm'`).
- **Shield** [CONFIRMED]: on the rear Right Hand, in front, replaces no part.
  - Grip: centre of the 160×160 cell (.5 / .5; x 59.2, y 63.9).
  - Tilt 19.1° (the Valkyrie's) [DRAFT].

### Inventory
- [CONFIRMED] One shared equip bag; loadout saved per hero; the Equip view shows usable items.
- [CONFIRMED] Expedition gear goes straight to the equip bag; if full, it waits.
- [CONFIRMED] Equip bag size:
  - 50 slots (`T.EQUIP_SLOTS`), one item per square, grid scrolls.
  - +50 slots for 1,000 / 5,000 / 10,000 coins (`GBAG_PRICE`, [DRAFT] prices), cap 200 (`T.EQUIP_MAX`).
  - Button in the bag header of the Gear tab: asks first, works any time.
  - `equipSlots()`; bought extensions `S.eqBuy`.

### Stats
- ATK %, HP % and the collection buff apply to the value after levels, plus flat points.
- [CONFIRMED] Main stat values and rarity steps follow BD2. DEF is blocked percent only.
- **Main stat** ([DRAFT] which item gets which; ATK % is Magic Power % for magic heroes):

  | Items | Main | Legendary +0 / +5 |
  |---|---|---|
  | Weapons, Quiver, Badge, Tome, Combat Bracer | ATK % | 12.5 / 37.5 |
  | Stone, Orb, head | HP % | 15 / 45 |
  | Wooden Shield, armor | DEF blocked % (hybrid) | 4.5 / 13.5 |
  | Copper Ring | Crit % | 4.16 / 12.5 |
  | Bone Amulet | Crit dmg % | 25 / 75 |
  | Boots | Movement Speed | 20 / 30 |
  | Lucky Charm | rolled (Crit, HP, ATK or DEF), x0.8 | |

  - [CONFIRMED] Share of Legendary: Common and Rare 40%, Epic 70% (DEF: 33%, 33%, 58%).
  - No scaling by arc. Upgrade steps for Movement Speed and Attack Speed: +10% of +0 per level (Legendary +2); Common and Rare 8 / 12, Epic 14 / 21.
- [CONFIRMED] **Second main** (Legendary only): picked from the item's pool, same value and upgrades as a main of that stat (ATK points 18 / 54, HP points 135 / 405). It can repeat the first. Attack Speed as a second main: +20% / +30% [DRAFT]. A new item rolls it; an owned one starts on its pool's first stat.
- [OPEN] Own art for each named Legendary (built with tinted placeholders).
- [DRAFT] **Named Legendaries:** two per weapon and off-hand (`GNAMED`), each with its own name and starting second main (still swappable). Stats and art are the plain item's, tinted red or blue. The two Charms have a fixed main (Crit, HP). A dropped Legendary weapon or off-hand is always a named one; plain ones already owned stay. The weapon held by the hero is not tinted.
- [CONFIRMED] **Small stats:** one main and up to three small stats: Common 1, Rare 2, Epic / Legendary 3 (higher values). Mythic by hand.
  - **Rolled** when the item reaches the equipment bag (an expedition find or a debug gift).
  - An item from before the rolls keeps its old list (`GEAR[].mini`).
- [DRAFT] Boots: Movement Speed and defence, no ATK.
- [CONFIRMED] **Gear stats:** HP points, HP %, ATK points, ATK %, DEF, Magical DEF, Crit, Crit dmg, Movement Speed on boots, Attack Speed on accessories. Small stats roll evenly from the item's pool; they can repeat and can match a main.
  - [DRAFT] Older small stats count as: Phys / Magic Pen, Combo, Accuracy → ATK %; Physical DEF, Damage Reduction, Block, Evasion, Resilience → DEF; Regen, Lifesteal, Spellvamp → HP %; Movement Speed off boots → ATK %.
- **Pools** (second main, small stats and swaps; `gearPool`). Weapon [CONFIRMED], the rest [DRAFT]; the first stat is an owned Legendary's second main:

  | Item | Pool |
  |---|---|
  | Weapon | ATK %, ATK points, Crit dmg |
  | Off-hand or Charm with an ATK or Crit main | ATK %, ATK points, Crit, Crit dmg |
  | Stone, Orb, HP Charm | HP %, HP points, Crit, Crit dmg |
  | Head, armor, Shield, DEF Charm | HP %, HP points, DEF, Magical DEF |
  | Accessory | ATK %, HP %, Crit, Crit dmg, Attack Speed |
  | Boots | HP %, DEF, Magical DEF, Movement Speed |

- **Small stat values** (fixed by rarity; upgrading does not raise them):

  | Small stat | Common | Rare | Epic | Legendary |
  |---|---|---|---|---|
  | ATK points | 1 | 2 | 4 | 6 |
  | ATK % | 1.35 | 1.8 | 3.15 | 4.5 |
  | HP points | 12 | 16 | 28 | 48 |
  | HP % | 1.35 | 1.8 | 3.15 | 5.4 |
  | DEF, Magical DEF blocked % | 0.54 | 0.72 | 1.26 | 2.16 |
  | Crit % | 0.45 | 0.6 | 1.05 | 1.5 |
  | Crit dmg % | 2.7 | 3.6 | 6.3 | 9 |
  | Movement Speed | 3 | 4 | 6 | 8 |
  | Attack Speed % [DRAFT] | 3 | 4 | 6 | 8 |

  - Lucky Charm: main and small stats x0.8 (`GCHARM_X`).
  - [OPEN] Crit chance and Combo have no cap: check stacking in play.
- [CONFIRMED] **ATK is either / or:** ATK and ATK points raise only the higher of ATK and Magic Power.
- [CONFIRMED] **Swapping:** Reforge Stones (1 per swap [DRAFT]; debug only until the shop) change one small stat into another of the item's pool (repeats allowed), or a Legendary's second main ([DRAFT] 3 stones).
  - The first main never changes; the value is the standard one for the item's rarity.
- [CONFIRMED] **Lucky Charm:** rolls its main at drop (Crit, HP, ATK or DEF); the x0.8 is its intended drawback.
- [CONFIRMED] **Copies:** each copy is its own item with its own small stats.
  - Stacks split by item, rarity, upgrade level, design and Charm main.

### Rarity, upgrades, dismantling
- [CONFIRMED] Common, Rare, Epic, Legendary, Mythic.
- [CONFIRMED] **Mythic gear:** hand-made, event only, weak or strong, tradeoff only on some.
- [CONFIRMED] **Upgrades** to +5 raise the main stat. No craft tiers, no refinement score. There is no merging.
  - [DRAFT] No failure: main x1, 1.4, 1.8, 2.2, 2.6, 3.
- [CONFIRMED] **Stones:** Normal (Common, Rare) and Superior (Epic, Legendary); +1 to +5 cost 1, 2, 3, 4, 5.
- [CONFIRMED] A Legendary's +5 also costs Aether Shards ([DRAFT] 1) and gives it the Magical picture.
- [CONFIRMED] **Dismantling** removes a bag item and gives:

  | Rarity | Gives |
  |---|---|
  | Common | 1 Normal Stone |
  | Rare | 2 Normal Stones |
  | Epic | 1 Superior Stone |
  | Legendary | 2 Superior Stones, 1 Reforge fragment |

  - [DRAFT] Upgrade stones and shards are not returned. It asks first for Epic and above or an upgraded item. A worn item must be taken off first.
- [CONFIRMED] 10 Reforge fragments make 1 Reforge Stone ([DRAFT] at once).
- [CONFIRMED] Reforge Stones and Superior Stones are meant to be expensive.
- [DRAFT] Sources until the Shop exists: Debug (stones, Reforge Stones, Aether Shards). The Shop later sells Superior and Reforge Stones at a high price.
- [CONFIRMED] **Item window** (Gear tab and Bag), laid out like BD2's: slot icon on top and X; left: name, rarity, slot, Basic Attributes +N (main stat in gold, upgrade gain in green), Option (small stats with swap, ?), a Lock switch, Dismantle as scissors; right: large picture (purple shade for Legendary only), upgrade cost and Upgrade. No Equip or Unequip in it. In the Bag one tap opens it.
- [CONFIRMED] One item per bag square (no stacks). A locked item cannot be dismantled; it can be worn and upgraded.
- [OPEN] (BD2 also shows a custom mark, refinement, score and book; not built). Auto Equip ranks by rarity, then upgrade level.
- [CONFIRMED] Natural Epic, Legendary and Mythic weapons get a minor ability. [OPEN] No ability designed.
- [OPEN] How stones and Aether Shards are earned in play.

### Drops
- [CONFIRMED] Gear comes from Craft Gear; the Gear expedition gives ingredients and finished gear.
- [CONFIRMED] Arc does not affect gear. One rarity table for every drop (`GEAR_DROP`), [DRAFT] numbers: Common 70, Rare 22, Epic 7, Legendary 1 (%).
- [CONFIRMED] Every item drops from the start, even if no hero can use it.
- Item pick: every item equally likely, then a design for weapons and shields.
- [PLANNED] More ingredient kinds; Free Roam gives ingredients and gear; the Shop sells ingredients.
- [CONFIRMED] Gear farming is an idle event, not a fight.
- [DRAFT] **Expedition** (menu): one hero, 60 minutes, also while closed.
  - [DRAFT] Every trip: 4 to 8 Ore and 4 to 8 Timber (`T.EXP_MATS`), plus 3 tries at 40% for gear. Collect; gear that does not fit the equip bag waits.
  - [CONFIRMED] **Drop pool** button: materials, chance, rarity rates and every item with its rate, read from the rolling code.
  - One trip at a time. The away hero can be edited. The menu shows ! when done.

### Items
- [DRAFT] 25 items (numbers and icons are placeholders):
  - Weapons: Bow, Dagger, Spear (`iron_sword`, `spear`), Axe, Cudgel, Saber, Staff (the 3rd Oracle's), Sword.
  - Off-hand: Wooden Shield, Stone, Combat Bracer, Leather Quiver, Badge, Tome, Orb, Lucky Charm.
  - 2 each of head, armor, boots, accessory.
- [CONFIRMED] Add gear for testing now; family stat profiles and specialist vs generalist balance later. All numbers are placeholders.
- [OPEN] Weapon stats per family; mastery bonus; flat HP / ATK and Damage Reduction sizes; more items (hand-made or generated); Mythic gear events and count.

### Craft Gear
(`js/heroes/craft.js`; follows BD2's Gear Craft screens, which the user supplies)
- [CONFIRMED] Picker: the armorer (`assets/portraits/armorer.webp`) on the left; on the right the gear grid sectioned by rarity, See Details, slot filters, sort.
- [CONFIRMED] Item page: name, rarity, slot, amount in bag, main stat, small stats, materials (owned / needed), quantity slider with MIN, -10, +10, MAX, - and +, Craft button with its cost, the large item over a forge backdrop. No Probability, Upgrade Setting or material buy buttons.
- [CONFIRMED] Small stats stay random from the item's pool and come with the item (5, Stats). [CONFIRMED] Nothing random is written like a fixed stat: the item page shows a "?" per roll and, apart from it, what it can be (small stats, a plain Legendary's second main, a Lucky Charm's main).
- [CONFIRMED] Placeholder materials. [DRAFT] Ore and Timber plus Gold; The Expedition gives the materials, Debug too. Per item by rarity, C / R / E / L: 2 / 4 / 8 / 15 of each and 100 / 300 / 1,000 / 3,000 Gold, all placeholders. The Bag's Goods list shows them.
- [DRAFT] A double tap means two taps within 0.4 s. Once she speaks, one tap goes on. Her name shows as Armorer and her line is a placeholder.
- [DRAFT] The sort button flips the rarity order (Legendary first at the start). The result window's × closes at once. Crafting also works during a run.
- [DRAFT] Legendary weapons and off-hands craft as the named ones.
- [OPEN] Craft always makes design 1; random or picked design is decided with the Craft work.
- [CONFIRMED] After Craft: animation, the armorer's dialogue, then for one item the shining result screen: a window in the rarity's colour (name, slot, stats, large picture), and at left center a small icon with "name x quantity".
- [CONFIRMED] Animation: only our armorer art, moving as if forging; minimal. [DRAFT] The screen dims, she leans back and slams three times with a flash, sparks and a shake, then her speech bubble with a placeholder line.
- [CONFIRMED] The crafted gear's icon appears in the animation as the piece being made, simply. [DRAFT] It glows in over the anvil on the last strike.
- [CONFIRMED] Two taps anywhere during the animation go straight to the result screen.
- [CONFIRMED] Result screen: one tap skips it after a 2 s pause; a double tap skips it during the pause. It counts its own taps, so the animation's double tap never closes it.
- [CONFIRMED] All four rarities can be crafted.
- [CONFIRMED] Crafting more than one has the armorer animation and no result screen. [DRAFT] The "name x quantity" notice shows after the animation.
- [DRAFT] Quantity is limited by materials, Gold and free bag slots. A Lucky Charm's item page lists its possible main stats.

## 6. Growth and collection

BD2 numbers: `docs/BD2_REFERENCE.md`.

### ATK and HP formula
- [CONFIRMED] ATK = (base ATK at the hero's level + flat ATK) x (1 + permanent ATK %). HP works the same way. Magic Power follows ATK. Built for gear and the collection buff.
  - Permanent %: gear, collection buff, potential trees, Awakening, all added together.
- [CONFIRMED] Flat ATK and flat HP can be main stats.

### Targets
- [CONFIRMED] ATK around 1,000 with all upgrades and no gear; 2,000 to 2,500 with gear. The Oracle about 1,800 (the best rolls give about 1,844). Hero stats are settled before other balance.
- [CONFIRMED] Level 1 / level 100 base (curve: 2, Hero level). Built.

  | Hero | ATK | HP |
  |---|---|---|
  | Forest Archer (3★) | 22.8 / 228 | 57.5 / 1,006 |
  | 3rd Oracle (Magic Power) | 32 / 320 | 88.2 / 1,543 |
  | Knife Scout (3★) | 20.5 / 205 | 101.2 / 1,771 |
  | Blade Warden (3★) | 7.5 / 75 | 223.4 / 3,910 |

- [CONFIRMED] Oracle is good at everything (debuffs, control, groups): his ATK stays below the Archer's, about 1,900 with every permanent source.
- [CONFIRMED] Other hero stats stay until the action gameplay is playable with all four heroes; balance is revisited then.
- [DRAFT] Some Warden attacks scale with HP.
- Skill upgrades (coins and duplicate costumes) stay as they are.

### Collection buff (`js/heroes/collection.js`, `js/menus/collpage.js`)
- [CONFIRMED] A permanent % on ATK, Magic Power and HP, maximum 80% each, from what is already in the game; it grows as content is added. Values are BD2's and are not rescaled.
- [CONFIRMED] The debug button sets all three to 80%, under the same cap, so it never stacks with the collection.
- [CONFIRMED] Gear: Common, Rare, Epic, Legendary = BD2's N, R, SR, UR. Each rarity and upgrade level (+0 to +5) of a piece is its own entry. A piece's six entries sum to BD2's 0 to 3 stars: Common 0.40, Legendary 1.60. [DRAFT] Rare 0.80, Epic 1.20; the split: Common 0.04, 0.05, 0.06, 0.07, 0.08, 0.10, x 2 / 3 / 4 for the higher rarities.
- [DRAFT] Named gear has Legendary entries only, its plain base none at Legendary.
- [CONFIRMED] Gear lines are split about evenly between ATK and Magic Power. [DRAFT] Which pieces give Magic: `COLL_MAGIC`.
- [CONFIRMED] Collectibles (keepsakes): HP 0.25% each. Recipes: HP 0.75% each.
- [DRAFT] An entry stays counted once owned.
- [CONFIRMED] Main page: the shopkeeper's summer art, buff totals, Gear, Collectibles and Recipes books; a World Map tile.
- [CONFIRMED] Recipe window: name, 1 to 5 red stars (healing value), type, amount in bag, description, ingredients (owned / needed), picture, Item Location (does nothing yet). One placeholder recipe, unlocked from the start; no cooking or food items yet.
- [CONFIRMED] Later (note only): a food system may be added (nothing of the old fruit and hunger is kept).
- [CONFIRMED] Only playable heroes count, never placeholders.
- [CONFIRMED] Character book: the Character menu's hero cards in a plainer version (same background and art; our stars top right, the domain icon bottom left above the names, nothing else; Group also drops the costume name) with the bonus above; Single and Group tabs, as a person icon and a group icon on the left; a card opens the hero with the Info tab's skill (+) icon on the right (it opens the Bag's costume window) and Go to Character Menu. Character 0.24.
- [DRAFT] Single has the Character menu's domain filter, attack type filter and search (no Sort). Group has none.
- [DRAFT] Lore groups (`COLL_GROUPS`; 3 members 0.72, 2 members 0.48): Meadow Road (Archer, Scout, Warden; ATK), The Missing Ledgers (Scout, 3rd Oracle; Magic Power).
- [CONFIRMED] Costume book: every costume, base included, one block each under its hero ("name owned/total"): the picture with the owned bonus above, the three upgrade bars beside it. The count is per costume. Owned 0.12, skill upgrade rank +1 0.24, +3 0.36, +5 0.48 (rank bought).
- [CONFIRMED] Costume book: a 5 / 4 / 3 star rail on the left (the costume's stars), and the Character menu's domain filter, attack type filter and search. The block count is within the picked star.
- [DRAFT] The Costume book opens on 3★, with a star badge beside each hero name. Both books' filters clear when the book is opened from the Collection main page.
- [DRAFT] The Oracle's lines give Magic Power, the other heroes' ATK.
- [CONFIRMED] Bonus labels in every book show the stat's icon, not its name.
- [CONFIRMED] Gear book: round rarity letter icons on the rail; slot filters as icons; each entry is a Gear tab square (slot icon, rarity letter) with the bonus above; entries +0 to +5.
- [DRAFT] Gear book: one ✦ per upgrade level under the rarity letter; no stat icons inside the squares; a diamond before each name; buff totals and filters stay while the list scrolls.

### Other open items [OPEN]
- Account Rank 1-100 shared by heroes: caps hero level, EXP from every run, no stats.
- choosing a team of 3 of the 4 heroes; DEF bonuses adding up to a 90% cap.

## 7. Economy and bags

- **Scrap** (`junk` in code): pays for Draw (200 per pull); selling is part of the shop.
- **HP is permanent:** only healing and damage change it (null HP = full).
- **Keepsakes:** the Strange Feather (Bag, Collection). Nothing drops it now.
- **Shop:** [CONFIRMED] a list of goods (`SHOP` in `data/upgrades.js`); mushrooms and every currency and material the player uses (test prices, no limit on the latter; Scrap sells 200 at a time). New materials are added to the same list. A purchase is ONE item at the price shown (the price is for one). Each good can have a purchase limit per period: **day, week or month** (the device's calendar; weeks start on Monday) or **never** (the limit is for good), or no limit. The number on the card's picture is how many you can still buy; it refills when the period turns over. Sold out shows "Sold out". [DRAFT placeholders] Yellow 20 coins, 50 a day; Blue 100, 20 a week; King 500, 5 a month. The rest is not designed; scrap's use is decided with it.

## 8. UI and text rules

- **Descriptions:**
  - Say only what the thing does; never repeat its name.
  - No development words ("for now", "not built yet"), no formulas / caps / stacking (those go in the Glossary).
  - Never list what it does NOT do; keep a "can" / "cannot" line only when the player would assume the opposite (skills can't crit, so Raider's Mark says it can).
- **Highlight colours:** red attack / damage, purple magic, blue defense, green health / healing, gold crit / luck; evasion and other utility use the default. Bold = upgraded number; at max it glows. Core rows: HP green, ATK red, Magic Power purple.
- **Menu:** the main menu's grid icon opens the ETC page (UI).
- **Stats window:**
- **Glossary:** from the Growth page, the ETC page (Guide) and the main menu; holds the details kept out of descriptions. It describes Free Roam only, in plain words. Related terms share one umbrella entry with a heading per term: Fighting, Companion, Attacks, Damage types, Defense, Healing, Control effects, Debuffs, Domains, Smite, Growth, Gear and Expedition. Status effects are not one big entry. A new term goes under its umbrella; a new mechanic with no umbrella gets its own entry. Dark window: entries on the left, the tapped entry's sections on the right; colours follow the highlight colours.
- **Debug menu:** 5 quick taps on the top bar, or on an empty part of the main menu (ARCHITECTURE).
- **Gear tab** [DRAFT] (hero screen): see the Selected hero screen (UI). The My Equipment drawer is gone.
- **Changelog:** the Update tab of the Notifications page (UI 3); newest first: one post per build in the current series, one recap post per older series (README_FIRST, step 5). Every step adds its lines.

## 9. Known small issues (don't chase unless asked)

- Arc recolouring is a placeholder; internal names still say `junk`.
- Walk animation speed isn't matched to scroll speed (feet slide a little); doesn't matter.
- The Boar King's death is a front-view animation (accepted).
