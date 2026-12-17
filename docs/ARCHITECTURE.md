# Wanderblade — ARCHITECTURE (system → file → code)

Rules and numbers are in GAME_DESIGN, steps in ROADMAP.

## 1. Basics
- Classic scripts (no modules), one global scope, canvas 2D, CSS in `index.html`.
- Script order: `data.js, cards.js, rig.js, rigs_heroes.js, rigs_creatures.js, xanims.js, retarget.js, scene.js, app.js, abilities.js, statmods.js, gear.js, wlen.js, weapons.js, combat.js, levelup.js, fightdata.js, adventure.js, encounters.js, bags.js, expedition.js, equip.js, effects.js, menus.js, debug.js, fit.js, mainmenu.js, charmenu.js, growth.js, herosel.js`.
- **New JS file:** add the script tag (same `?v=`) after the files it needs; update the order above and the file map. Files loaded after `adventure.js` must not be called while the page loads.
- Save: `localStorage` key `wanderblade_v3`; offline progress by timestamp.
- `manifest.webmanifest`: fullscreen landscape. A phone held upright gets a "turn sideways" notice (`#rotate`).
- Cache-busting: `VER` in `index.html`; every script, CSS, image and audio URL gets `?v=`.
- UI "scrap" = `junk` in code (`S.junk`, `run.junk`, `#rJunk`).

## 2. File map
| File | Holds |
|---|---|
| `index.html` | Layout, CSS, markup. Pages `p-shop/equip/adv/skills/upgrade`; body classes `run`, `rest`, `cut`. No bare `.slot` selector for new UI. |
| `js/app.js` | Tabs, `$`, `SFX`, `fit`, fullscreen, scroll lock |
| `js/data.js` | `ENEMIES, STAGES, HEROES, ROLES, ALLIES, ARCSK, EVENTS, FOODS, LOOT, UP_*, STATS, NPCS, NPC_ROLES, GLOSSARY, EFFECTS, EFF_IC, CHANGELOG`, text pools (`LINES, LORE, RIDDLES, FORTUNE, HINTS, PLACE`). `CARDS` / `RAR` unused. |
| `js/cards.js` | Card data and effects (3.7) |
| `js/rig.js` | Spriter player `Rig` |
| `js/xanims.js` | Weapon motions for every humanoid rig (3.2) |
| `js/retarget.js` | Motion masters copied onto other rigs (3.2) |
| `js/rigs_*.js`, `js/wlen.js` | GENERATED, do not edit |
| `js/scene.js` | Canvas scene `Scene` (3.1) |
| `js/abilities.js` | Hero ability hooks (3.4) |
| `js/statmods.js` | Stat modifiers (3.4) |
| `js/gear.js` | Gear data and operations (3.5) |
| `js/weapons.js`, `js/fit.js` | Weapon art data, fit screen (3.9) |
| `js/combat.js` | Fights (3.4) |
| `js/fightdata.js` | Fight data window (3.4) |
| `js/levelup.js` | EXP, card offers, Cards window, Card Book (3.7) |
| `js/adventure.js` | Tuning `T`, save, day planning, run flow, events, NPCs, rest, arc skills, Boss Challenge, Upgrade logic (`renderUp`: buying, switching; calls `growthDraw` at its end), run buttons |
| `js/encounters.js` | NPC roles, places, callbacks, Mythic altar, Valkyrie story (3.6) |
| `js/bags.js` | Fruit and loot bags |
| `js/expedition.js` | Gear expedition |
| `js/equip.js` | Equipment drawer and gear screen |
| `js/effects.js` | Effect strip |
| `js/menus.js` | Menu, Stats, Changelog, Settings, Glossary |
| `js/debug.js` | Debug menu |
| `js/mainmenu.js` | Main menu `#home` (body classes `home`, `advoff`), title bar with back, 5 taps open Debug |
| `js/charmenu.js` | Character menu: page `p-chars`, hero cards `.hc`. The Character tab opens it (its listener runs after the one in `app.js`); one tap opens `openHero(id)` after 280 ms, a second tap inside it calls `activate(id)` |
| `js/growth.js` | Growth page: page `p-upgrade` (rail `#upRail`, sub pages `lv` / `sp` / `ab` in `data-g`), `growthDraw(h)`, `openGrowth(page, key)` (clicks the hidden Upgrade tab to show the page, then sets `upHero` to the viewed hero). Rows are the `.uprow[data-row]` cards that `renderUp` builds; only the selected one shows |
| `js/herosel.js` | Selected hero screen: page `p-hero`, tabs Info / Costume (`costume(h)`), `openHero(id)`, `viewedHero()`, `heroTitle()`; the viewed hero (`vid`) is separate from the active one (`S.hero`). The bottom-right button opens `openGrowth` |
| `css/landscape.css` | Landscape layout and new look; overrides the inline CSS. `#tabs` (the button row) shows only on the main menu; every other page has the back arrow in `#title` (`mainmenu.js`: Equip goes back to its hero screen, the hero screen to the cards, the rest to the main menu) |
| `assets/portraits/*.webp` | Cut-out hero portraits (from the `.jpg`) |
| `assets/ui/abil_<ability key>.png` | Ability icons (256 px, frame cropped): `eagleEye, shadowStep, ironResolve, smite` |

## 3. Systems

### 3.1 Scene (`scene.js`)
- Width 1080 units (`k = W/1080`); constants `HERO_X, ENEMY_X, FEET, PATH_H, SPEED`. Seeded street, parallax via `each`.
- Arc art: `assets/scene/arcN/`, Arc 1 file names, missing files fall back; `STAGES[i].theme` recolours (`tintImg`).
- Fighters: `Rig.draw`. Old Wanderer is a Kenney sprite.
- **Trap, facing:** creature rigs are `mir:true` and already mirrored. Allies use the `mir ? !flip : flip` swap; minions and raiders must not.
- **Trap:** call `Scene.setWalking(false)` after each approach or the boss scrolls off.
- Pose overrides: `draw(..., ov)` keyed by part name; the 3 rangers share a skeleton.
- Staging: `showEnemy, approach, attack, hurt, float, say, killEnemy, clearEnemy, heroDie, dodge, turnHostile`.
- Minions: `addMinion, minionHp, killMinion, removeMinions` (ids `min0/1`). Allies: `addAlly, allyHp, allyDown, allyUp, removeAllies, removeComp` (ids `ally0/1`). Lanes: `laneOff, laneDy`.
- Camp: `setCamp`, `CAMP_POSES` (hero opts in with `camp`; `fire:false` hides the fire), `FX.campfire`. Visitors: `walkIn, greet, walkOut, dismissNpc`.
- One-shot sheet effects: `Scene.fxAt(id, who, {sc, from})` (`who` = `'enemy'` or `'min<slot>'`; `FX` entries `fw fh cols n fps ax ay sc hit shake`; resolves when the bolt lands).
- Shake: `Scene.shake(sec, amp)` / `doShake`. Every shake goes through it, so Settings > Screen shake (`S.noShake`) turns all off.
- Projectile kind `default_orb` (`assets/fx/default_orb.png`).
- Cutscenes: `lie, rise, bars, raiders, raidersLeave, endIntro, overlay, feather`.
- Test hooks: `_camp, _camp_t, _allies(), _minions(), _enemy(), _skip`.

### 3.2 Rigs and packing

**Packing**
- `tools/pack_rigs.py <roots>` (`RIGS` table, `--only=id`) writes `assets/heroes/`, `assets/creatures/`, `js/rigs_*.js`.
- New creature: a `RIGS` line with its `type`, run the packer, add an `ENEMIES` entry.
- Each `RIGS` line sets `type` (`chibi`, `tiny`, `fourdir`); the packer asserts it and writes `RIGS[id].type`. NPC rigs are `chibi` [DRAFT].
- Logical anims: idle, walk, run, attack, throw, hurt, die, blink, taunt, jump (a rig may lack some).
- **TRAP:** part numbers follow the order animations first use parts. Add new animations at the END of `CAND` (or use `num=`) and diff output and PNGs before shipping.
- In game: ranger1-3; dark_oracle3 (hero, staff; automatic `WRIG` entry, tag `staff` in `WTAG`); satyr1-3, golem1-3, goblin, orc, ogre, boar ('Left' view); NPC only seer1, alchemist2, oracle1; valkyrie1 (runs, no fly).

**Weapon motions** (`xanims.js`, loads after `rigs_creatures.js`)
- `slash, draw, thrust, cast, throw` exist on every humanoid rig, built at load.
- Humanoid = `Rig.baseAt(id)` not null (its attack has Body, Left Arm, Left Hand; the Boar and NPCs don't).
- The packed `attack` is aliased as `draw` (rig has a Bow part) or `slash`; a packed `throw` is kept.
- The rest: `Rig.derive` from one pose of the attack (`Rig.baseAt`: weapon arm held forward) plus `XANIMS` keys (x forward, y up, ang; scaled by rig height / 250; a part's offset moves its bone). The .scml sources are not in the project.
- A new rig needs no motion work.
- **Trap:** one `XANIMS` key set serves chibi and tiny rigs (scaled by height only). [PLANNED] A separate tiny set where the chibi one looks wrong.
- Reach comes from turning the arm; sliding the shoulder far tears the arm off.
- Rigs without a SlashFX part get no slash arc.

**Motion masters** (GAME_DESIGN 12)
- `Rig.retarget(src, anim, dst, name, sp)` (rig.js) copies a master by part name onto a rig of the same type.
- `retarget.js` (after `xanims.js`) lists the masters: slash, thrust, cast, throw = the Warden's; draw = the Archer's packed shot.
- Cast master `CAST`: built once on the Warden with `Rig.derive`, Body stood upright (the start pose leans 7 degrees).
- On every other chibi humanoid rig, each motion `xanims.js` derived (flag `der`) is replaced by a copy under the standard name (flag `from`). A rig's own packed motion and the master are kept; tiny rigs and the Boar keep derived ones. A new chibi rig needs nothing.
- Joint angles = the master's; x / y = target's idle + master's move from its idle (x master scale / target scale); pictures stay the target's (a part the master also has, such as Sword, takes the master's opacity); Arrow and SlashFX hidden.
- The weapon hand is turned so the target's weapon points where the Warden's Sword part points: about 0 for rigs with their own Sword (goblin, orc, ogre, Valkyrie), about 96 for hand-fit weapons (angle = hand part + `W_BASE.ang`, -90; Archer, Scout), where the hand picture turns too.
- The draw copy turns the hand about 14 on the Warden; throw has no weapon part, so no turn. Non-Archer rigs have no Arrow part, so no nocked arrow.
- Sampled every 25 ms and at every master key.
- Fights and the fit screen play the copies.

**Held weapons** (`weapons.js`)
- `heroHeld(def)`: the equipped item (`S.gear.eq`), or with an empty slot the family of the rig's own part (`WRIG[].tag`).
- `attackAnim(def)`: the hero's `atkAnim` (only the Scout: throw), else `WMOTION[family]`. Used by the scene and the fit screen's In-game attack chip.
- `WMOTION`: sword, axe, dagger, saber, cudgel = slash [DRAFT: cudgel], spear = thrust, bow = draw, staff = cast; shield none.
- `heroWeaponSpec(def)`: what `Rig.draw` gets for the hero. Design `WDESIGN[family]`, look = item rarity `r`, always in the hand. Empty slot: his ghost from `WGHOST` / `heroGhost` (own part, family design 1, or `assets/weapons/ghost_spear.png`). Null while a sheet loads.
- A hero's `shield` (HEROES) overrides his role's (`gearFams`).
- Fit `over: 'Part name'` draws the weapon right over that part, behind the body (Scout dagger: `Left Arm`). `top` = over everything; default = just under the hand.
- Thrown weapons (`proj: 'knife'`): `thrownPath` is the 0.4 s lob, `heroThrown(def)` the picture (held weapon, spinning unless spear; null = plain knife shape), used by `drawProj` in `scene.js`. Other projectiles fly 0.2 s on a small arch.
- The Equip preview canvas (`#heroCv`) spans the panel behind thin slots (`#hero .slot`).
- Every chibi humanoid rig with a Sword part gets a `WRIG` entry automatically (`WTAG` for its own part [DRAFT]; `hide: ['Arrow']`), so creatures show in the fit screen; tiny rigs get none.
- The draw copy borrows the Archer's Arrow part (`sp.add` in `Rig.retarget`: a relative image path, hung on the target's Right Hand), hidden by `hide` for non-bow families.

**Fit screen**
- Pose lists them. `attack` chip = packed attack; `In-game attack` = `HEROES[].atkAnim` (creatures `attack`); `Weapon motion` = `WMOTION` of the selected family and hero.
- Sections: 1 hero and pose, 2 weapon, 3 move the weapon, 4 save, Advanced (tag). `? Help` toggle (`FS.help`, on by default): one `HELP` group per row, a line per slider.
- "Apply my changes to" names (`LNAME`): This whole family / This design / This hero / This hero + design.
- Exported family numbers: `WFIT.fam` in `weapons.js` (bow grip .49 / .51, hand 0, top 0; top 0 for sword and dagger).
- Red cross = grip of a hand-fit weapon (`mark` in `paintWeapon`). A plain swap draws none: its position is the rig part's, and the numbers don't apply until Hand fit is tapped.
- The Warden's `tag` (spear) is only an exported label; nothing reads it.

**Ranger sources** (`.scml` not in the project)
- ranger1 and ranger2: identical `.scml` (pictures differ).
- ranger3: same 13 part names and 8 bones, different bone ids (`bone_000` is Body on ranger1, Right Arm on ranger3), about 5-10% different proportions.
- **Trap:** copy motions by part name, never bone id; apply angle changes from the rig's own base pose; scale offsets by bone length.
- Native anims: ranger1/2 Shooting, Throwing; ranger3 Slashing, Throwing; all three also Kicking, Run Shooting / Slashing / Throwing, Jump Loop, Sliding, Falling Down (not packed).
- Ranger3's packed `attack` is Slashing (aliased `slash`); in game he thrusts. SlashFX exists only on ranger3.

### 3.3 Run and save (`adventure.js`)
- `T` holds tuning numbers; `xpNeed, kNow, tier, stage`.
- Planning: `rollArcDays` (`run.arcDays`), `planDay`, `rollFights`, `rollDay`; daily limit `run.dayFights`, `countFight` (called by `fight()`), `fightRoom` (check before any new talk or place fight).
- Flow: `newRun, nextStep, resolve, newDay, restFor, arcCleared, lose`.
- `wait(ms)` respects pause and speed; throws `'abort'` when the run changes.
- Freeze: `frozen`; only `syncPause()` calls `Scene.setPaused`.
- Saved in `S`: `hp, hunger, coins, junk, bag, loot, gear, exp, hero, up, asks, valk, book, speed, eqUp, abMig, chalBak, advOn, run`.
- Card hooks outside fights: `nextStep` (Wayfarer, Final Destination, Fresh Start, Borrowed Power step drain), `eatSel` (Second Helping).

### 3.4 Combat (`combat.js`)

**Fight**
- `fight(e, planted, allyIds, {keep, out})` wraps `fightCore` (the loop). Globals `curP, curSt, curFoe, curTeam`.
- Fight data window: `js/fightdata.js` (`fdDmg(t, e, dm, src, name)`, `fdAdd`, `fdBlock`, `S.fd`). A new source of damage or healing must report there; `heal(amt, p, kind)` already does.
- Speed: meters `st.hm / st.em`, `T.SPEED_ON`.

**Enemies**
- `makeEnemy, makeBoss, makePack`; HP / ATK from `dayStep`, `foeLv`, `T.ENEMY`, `FOE_ROLES` (`ENEMIES` and `STAGES[].boss` hold none).
- Boss data `STAGES[i].boss.abil` (`heavy, enrage, minions, cc`); minion position `MIN_OFF`.
- Packs: `e.packUnits`; helpers `alive, aliveFoes, pickFoe, foeFs, reap`.

**Damage and effects**
- `reduce, reduceT, penOf, dealMul, DMG_COL`.
- Skills: `castSkill(e, p, st, id, opt)`. Options `pow, who, echo, triggered`; `tgs` exact targets, `tmul(t)` per-target multiplier, `only` the one enemy that gets status effects, `vamp` extra Spellvamp, `nolabel`.
- DOTs `addDot, tickDot`. Hero CC `heroCC` (every type sets `st.skip` and `st.ccName`; `CC_LOOK` name and colour).
- Enemy resistance `foeResist(t, 'stun' | 'eff')` (castSkill; Judgement rolls `eres` inline in `js/abilities.js`).
- Enemy effects `vulnLeft, paraLeft, blindLeft` on the enemy's status (`st` or `u.fs`), counted down by `tickDebuffs`; Blinded is a turn rule in the two attack loops of the enemy turn; `foeEffs()` lists them.
- Skill stats `skdmg, smdmg, jgdmg, smvamp`. A `STATS` row may have `add` (sheet shows stat plus those). `castSkill` multiplies by `1 + skdmg` (not for the Companion). Smite timer and Judgement guarantee: `run.flags.smite = {left, fail}`.

**Attacks and allies**
- `heroAttack(e,p,st,free)` (free = counter shot, no extras), `enemyAttack` (Second Wind, Parry, ward), `enemyHit` (targeting, Guard), `allyAttack, compTurn`.
- `ALLIES` (`of:'enemy'` = shares of `e.base`, else of the hero).
- Mythic: `overclockCast`, `hgStart / hgCheck / hgEnd` (`#hg`, cleared on both exits of `fight`).

**Abilities** (`abilities.js`)
- `abilReg({key, ...})`; moments `fightStart, roundStart, beforeAttack, afterAttack, onHit, onDodge, thornsDealt`.
- New ability = `UP_ABILITY` entry + `abilReg`.

**Stat modifiers** (`statmods.js`)
- `addMod, addHeroMods, addRunMods, addCardMods, modValue, viewStats, fightStatsNow`.
- Modifier `{stats, add | pct | more, src, when?, fightOnly?}` or `{convert:{from, to, rate, share?}}`.
- New stat buff: one `addMod` call. New "+X% ATK / DEF" card: one `cardMod` call.
- Max HP, speed and "damage blocked" cards are applied in `stats()`.
- Pills: `showAtk()`. `stats()` runs a second card pass for Magical DEF.

### 3.5 Heroes, upgrades, gear

**Upgrades and heroes**
- `S.up[hero]` (`b` bought, `u` on; `lv` = levels above 1); `heroBase, upLocked`, `LV_MAX`; UI `renderUp, upRow, abRow, qx` (Growth page: `growth.js`). The Upgrade tab button stays in the markup, hidden, only so `openGrowth` can show the page; Back on the Growth page returns to the hero screen (`mainmenu.js`).
- Stat sheet: `statSheet`, `STATS`, `STAT_GROUPS`.
- `HEROES[]`: `id, role, name, spr, camp, fire, atkAnim, ranged, proj, info, base, sp, ab, cards, counters, fams, legacy`.
- **Add a hero** (in the shared files, no file of his own):
  1. `RIGS` in `pack_rigs.py`
  2. `HEROES` entry, `sp` keys in `UP_SPECIAL` and `STATS`, role in `ROLES`
  3. camp pose
  4. `proj` drawing in `scene.js`
  5. ability
  6. hero cards in `cards.js`
  7. Glossary and ability text
  8. `LABELS` in `smoke.py` (`smite`: `Stunned!`)

**Bags**
- Fruit bag `S.bag`: `addFood, findFood, renderBag, eatSel`. Loot bag `S.loot`: `addLoot, findLoot, renderLoot, lootAct`.

**Gear**
- `S.gear {bag, eq}`; `GEAR, GSTAT, gearStats, gearApply` (end of `heroBase`), `gearFams` (families from `HEROES[].fams`, the Shield or `ROLES[].off`, and `charm`).
- `gearUse, gearAdd, gearEquip, gearUnequip, gearMerge, gearHome` (run end); screen `renderGear`.
- New item = a `GEAR` entry and icon.
- Pictures: `GEAR[id].pic` (head, armor, acc, boots, quiver, stone, bracer, emblem (Badge), tome, orb, charm) makes `gearIcon(id, r, o)` return `assets/items/gear/<pic>_<origin tier>.png`, else the `ic` svg. `tools/gear_sheets.py` cuts the art sheets (layout in its docstring).
- Value curve: `gearMul(r, tier)` with `GMUL`, `GLEG`, `GEPIC_LEG`, `GMAG_X`, `GARC_MUL` (8 tiers), `gearAm(it)`.
- Origin: `o` (starting rarity) is stored only when upgraded; `gearOrigin(it)` / `gearUp(it)` (no `o` = natural, so old saves load as natural). `GSCALE[r][o]` scales `gearStats(id, r, o, a, item)`.
- Small stats: categories `GCAT`, pools `GPOOL` / `GEAR[].pool` / `GCHARM[].pool`, `gearPool`, `gearRoll(id, m)` (3 stats), `gearOpen(r)` (1 / 2 / 3), `GMINI` (22 standard values), `GCHARM_X`, `gearCanSpd`. An item's `s` = its three small stats (`gearMinis` falls back to `GEAR[].mini` for old items).
- Swaps: `gearSwap`, `GSWAP`, currency `S.reforge`, UI `drawSwap`, `#gPick`.
- Bag stack `{ id, r, n, c, ... }`: `c[j]` = small stats of copy j (`gearNorm` upgrades old saves). Stacks split by origin, design, arc and `m` only.
- `gearAdd(id, r, n, o = r, d = 1, a = 0, x = {})` rolls each copy unless `x.s` is given; `gearCopy(s, j)`, `gearEquip(h, i, j)`, `gearMerge(i, j)`.
- Bag size: `equipSlots()`, `equipNext()`, `gearGrow()`, `GBAG_PRICE`, `S.eqBuy`, `T.EQUIP_SLOTS / EQUIP_STEP / EQUIP_MAX`, button `#invBuy` in `#invBar`. Copy list = `.gcp` buttons in the item window.
- Regen / Ally heal: stats `rgn` / `ahl` (`HERO_BASE`, `STATS`), applied in `fightCore` at each round start.
- Magical (r 4): `GMAGIC` (name, color, currency, cost, copies), `gearNeed`, `gearLook` (picture index); currency `S.shards`. `gearMerge` needs `GMERGE[origin]` copies and keeps the origin.
- Drops: `GEAR_DROP, rollGear, rollDesign` (`GDESIGNS, GNEW_W`), `findGear`.
- Arc drops: items and stacks carry `a` (arc index) and `d` (design), written only when not 0 / 1; read with `gearA, gearD`; `gearArcTxt`; merge counts across designs (`gearMergeCount`).
- Loot ids `gearLootId(id, r, d, a)`, all registered at load (`v` = not Arc 1 design 1). The item window draws the design (`drawGearPic`, `#gPic`).
- Expedition: `S.exp, expSend, expFound, expCollect, heroAway`.

### 3.6 NPCs and story (`encounters.js`)
- `npcMeet` and `talk` (`adventure.js`); `NPC_H, NPC_ROLES, POOL_ROLES, QUIET`; `pickNR, ln, payCoins, giveReward`.
- Callbacks `run.cb, addCb, CB_ROLES`; places `PLACE_H, place`; events `EVENTS, TRAVELERS`; camp `REST_EVENTS, restShow`.
- Mythic altar: `run.myth, mythPlan, mythPlace, PLACE_H.altar`.
- Valkyrie: `run.story, valkPlan, valkMeet, bossIntro, bossEnding`, `S.valk`; text `LINES.valk, LINES.boar, LINES.valkEnd`; `#skipBtn, #capt`.
- **Trap:** cutscene waits use `rw` (real time), not `wait()`. `window.NO_INTRO` skips the intro.

### 3.7 Cards
- `cards.js`: `RARITY, CARD_POOL, CARD_NEW, CARD_DRAFT, CARDS_ALL, STAT_FAMS, CARD_FAMS, SKILLS, SK_ALL, CARD_FL, CARD_FX, CARD_SORT, HERO_BASE, stackDodge/Res/DR/Pen`.
- `levelup.js`: `gainXp, buildOffer, chooseCard, cardOk, cardHero, slotMax, consume, consTick, useScroll, cardTxt, renderCards, renderBook, tipShow, tipHide`; `LEG_PITY`; `S.book` via `bookSync`.

### 3.8 Arc skills, effects, menus
- Arc skills: `ARCSK, S.asks, renderArcSkills, arcPick, markStrike`; Ward `st.shield` + `Scene.heroShield`.
- Companion: `ALLIES.meadow, run.comp, compTurn, syncComp`.
- Boss Challenge (`adventure.js`): `chal, arcNow, bossChallenge, chalMenu, rollChalCards, CHAL_SKIP, chalForced, S.chalBak`.
- Effects: `EFFECTS` entry + a line in `heroEffs` / `foeEffs`; `renderEffs`, `#effBar`.
- Equipment drawer: `layoutInv`, `S.eqUp`.
- Menus: `statViews, openStats`, `CHANGELOG`, `GLOSSARY`; highlights `uv, uvR/M/B/G/Y`.
- Debug: 5 quick taps on the top bar or an empty part of the main menu. `advOn()` (`S.advOn`) gates `startOrContinue`, `bossChallenge` and the saved-run resume at boot; off = a saved run waits in the save and the game boots to `idle`.

### 3.9 Weapon art (`weapons.js`, `fit.js`, `tools/pack_weapons.py`)
- Standard boxes: melee 400×128 (hilt x 7, y 66), bow 200×320 (grip 137, 160), arrow 320×128.
- Spear cell 512×128 (`WPACK.spear.box` = 400×128): extra width on the tip side; `Rig.draw` widens the part by `ext` = cell / box width. Hand fit draws it 1:1 (`len 512`).
- Pack images are family-sized (axe 296×120, sword 317×118, dagger 229×106, spear 317×92), never 400×128; the packer scales each family into the cell.
- `sheets/` is the old unextracted original; the packer reads `extracted_sheets_group/`.
- Packer: `pack_weapons.py <root> [--imgs N]` (default 5; family scale from looks 1-4) writes `assets/weapons/<family>.png` and `wlen.js`; settings `FAMS, STRETCH, CELLW, LEFT, FLIPV`; `WPACK` = cell sizes.
- Data: `WRIG` (weapon type tag; part names are all "Sword"), `W_BASE, WFAM, WFIT`; `weaponFit, weaponCell, weaponArt, weaponSpec`.
- On the rig: **swap** (same box as the part) or **hand fit** (`gx, gy, ang, len, flip, x, y, top`; `hand: 1` forces it). Hold shift `dx`; slash scale `slash, slashAt`; shield `name: null, at: 'Right Hand'`.
- Fit screen: Debug → Weapon fit screen; saved in `wanderblade_wfit`; "Export numbers" → paste into `weapons.js`.

## 4. Assets (inspect only what the step needs)
- **Creatures:** use only Spriter `Vector Parts/*.png` + `Animations.scml` (`*.autosave.scml` are duplicates). 61 rigs; 4-view bosses (Boar King, Devil Leader, Shaman King); tiny Golem / Minotaur / Satyr / Wraith (need walk override); Monster 1-10; 40 static blobs.
- **Experiment rigs** (`experiment_rig_creatures*.zip`): Fairy, Citizens, Women, Villagers, Old Hero, Blood Demon, Mummy, Lich, Ghoul. **Fairy, Mummy, Lich and Ghoul are being remade: don't pack the old ones.**
- `rigable_by_theme.zip`: 119 unrigged sets (INDEX.md). No merchant rig in the zips so far.
- **Hero candidates** (`creature_sheets_rigable.zip`): Gold Miner (`coinMul, junkChance`), Vampire (`steal, killHeal`), Barbarian / Viking (`berserk`), Wizard / Druid (`atype:'magic'`), Dwarf / Ent (`thorns`).
- **Environment** (`environment_assets.zip`): `environment` 1-4, `environment2` 1-4, `swamp environment` (not the ground tiles), `bg` (pixel art, depixelate), `some cool object/rocky`.
- **FX:** `pixelfx_.zip` (248 effects, `pixelfx/docs/CATALOG.md`, `node tools/render.mjs <id> --gif`), `cartoon_fx_assets.zip`. pixelfx first for skills and statuses (test fireball, zap, heal), cartoon icons for cards. Pack into downscaled sheets (`tools/fx_sheet.py`, frames 200-256 px, numeric sort), register in `FX`.
- **UI:** `random_icon.zip` (names have spaces; downscale to 96-128 px), `cozy_ui_pack/`, `kenney.zip`.
- **Weapons** (`weapon.zip`): `extracted_sheets_group/` (7 families, 8 designs × 5 images), `group/` (shields, staves), `sheets/` (originals), `creature_weapons/` (by family), `creature_slashes/`, `orbs_attack/`, `pixel_sword/`.

## 5. Testing and tools
- Tools: `pack_rigs.py` (uses `scml_bake.py`), `pack_weapons.py`, `ghost_spear.py` (Warden's lengthened spear picture), `fx_sheet.py`, `smoke.py`, `release_diff.py`, `balance.py`, `run_sim.py`, `damage_test.py`, `hero_test.py`, `gear_sheets.py`, `card_sim.js` (OUTDATED, don't update until rebuilt), `test_*.py`.
- **Smoke:** `python3 tools/smoke.py` (own server, about 20 s). `--hero ID`, `--full` (about 3.5 min), `--save F`, `--compare F`. New stat rule: add to `SCENARIOS`; new ability: `LABELS`.
- **Damage test** (targets that can't die): `python3 tools/damage_test.py`.
- **Hero comparison:** `python3 tools/hero_test.py` (results in `docs/SIM_LOG.md`).
- **Whole-run sim:** `python3 tools/run_sim.py` (options at its top; results in `docs/SIM_LOG.md`).
- **Balance sim:** `python3 tools/balance.py` (options in docstring; about 1 min per arc at 100 fights per cell).
  - Real `fight()` in headless Chromium with `wait`, `Scene.approach / attack` and `gainXp` replaced (a fight takes 3-15 ms; a level-up would open the card picker and hang).
  - One hero vs one enemy at full HP; no cards, gear, allies or intro. Builds base / core / max and `sNaM` ladder (specials N, ability rank M; `--builds ladder`) at the arc's level cap. `--kinds`: normal d1 / mid, elite, boss.
  - Seeded: `--save F` then `--compare F` shows only real changes; `tools/balance_baseline.json` is the saved table.
  - **Traps:** reset `run.flags` (Smite timer) and set `S.arc` before debug 'Max all heroes' (the cap reads it).
- **Tests:** Playwright, 812×375; start the server in the same command: `(python3 -m http.server 8123 >/tmp/srv.log 2>&1 &); sleep 1; timeout 120 python3 tools/test_xxx.py`.
- **Test traps:** wrap async calls in `page.evaluate` so it doesn't wait; never `pkill -f "http.server ..."`; use timeouts; `file://` needs `--allow-file-access-from-files`.
- JS lines are long: `grep -n`, then `sed -n a,bp | cut -c1-300`. Edit in batches with asserted replacements. Combine screenshots into one cropped sheet.
- Something invisible: check for a 404 file first. Rig parts load on the first `Rig.draw`: draw once, wait about 1.5 s, draw again for screenshots.
