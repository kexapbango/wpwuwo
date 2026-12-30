# Wanderblade — ARCHITECTURE (system → file → code)

Rules and numbers are in the design docs (README_FIRST, Reading map), steps in ROADMAP.

## Map (read this, then only the section you need)
Find a section: `grep -n "^##" docs/ARCHITECTURE.md`. Find a file: `grep -n "js/name.js" docs/ARCHITECTURE.md`.

- 1. Basics: script order, save, cache-busting (short; read for any code change)
- 2. File map: 2a Free Roam, 2b Menu pages, 2c Heroes, gear, growth, 2d Core, scene, rigs, 2e Old Adventure and fights
- 3. Systems: 3.1 Scene, 3.2 Rigs and packing, 3.3 Run and save, 3.4 Combat, 3.5 Heroes, upgrades, gear, 3.6 NPCs and story, 3.7 Cards, 3.8 Arc skills, effects, menus, 3.9 Weapon art
- 4. Assets
- 5. Testing and tools

## 1. Basics
- Classic scripts (no modules), one global scope, canvas 2D, CSS in `index.html`.
- Folders in `js/`: `core/` (save, stats, shared UI, boot, debug), `data/` (game data and text), `scene/` (rigs and drawing), `freeroam/`, `heroes/` (gear, growth, domains), `menus/`, `adventure/`.
- Styles: `css/shell, hero, windows, social, events, gear, collection`.css, loaded in that order. Later rules override earlier ones, so keep the order.
- Script order: `data/stages.js, data/upgrades.js, data/text.js, data/heroes.js, core/statfmt.js, data/encounters.js, data/effects.js, data/changelog.js, data/tapart.js, adventure/cards.js, scene/rig.js, scene/rigs_heroes.js, scene/rigs_creatures.js, scene/xanims.js, scene/retarget.js, core/loading.js, scene/smite_fx.js, scene/scene.js, core/app.js, adventure/abilities.js, heroes/statmods.js, heroes/domains.js, heroes/collection.js, heroes/gear.js, heroes/potential.js, heroes/awakening.js, heroes/mastery.js, scene/wlen.js, heroes/weapons.js, core/rules.js, adventure/combat.js, adventure/levelup.js, adventure/fightdata.js, core/save.js, core/stats.js, core/ui.js, adventure/adventure.js, adventure/encounters.js, menus/bags.js, menus/expedition.js, adventure/effects.js, menus/menus.js, core/debug.js, adventure/adv_debug.js, scene/fit.js, menus/mainmenu.js, menus/collpage.js, menus/worldmap.js, menus/inbox.js, menus/etc.js, menus/music.js, menus/reward.js, menus/event.js, menus/eventmission.js, menus/eventexchange.js, data/roster.js, data/profiles.js, menus/lobby.js, menus/cardedit.js, menus/profile.js, menus/homeart.js, menus/draw.js, menus/charmenu.js, menus/mushroom.js, menus/mission.js, menus/achievement.js, menus/growth.js, menus/statpage.js, menus/herosel.js, menus/stature.js, menus/gpreview.js, menus/gearpage.js, menus/gearmode.js, menus/bagpage.js, heroes/craft.js, menus/shop.js, menus/controls.js, core/offline.js, core/touchfx.js, core/preload.js, freeroam/fr_gfx.js, freeroam/fr_anims.js, freeroam/fr_debug.js, freeroam/fr_move.js, freeroam/fr_enemy.js, freeroam/fr_target.js, freeroam/fr_skills.js, freeroam/fr_vfx.js, freeroam/fr_burn.js, freeroam/fr_status.js, freeroam/fr_combat.js, freeroam/fr_shots.js, freeroam/fr_ally.js, data/firebase_config.js, core/account.js, core/online.js, menus/friends.js, freeroam/fr_net.js, freeroam/fr_sync.js, freeroam/fr_emote.js, freeroam/fr_chat.js, freeroam/fr_press.js, freeroam/freeroam.js, core/boot.js`.
- **New JS file:** add the script tag (same `?v=`) after the files it needs; update the order above and the file map. Files loaded after `save.js` must not be called while the page loads.
- Save: `localStorage` key `wanderblade_v3`; offline progress by timestamp.
- **Trap:** `#wrap` is hidden during Free Roam and measures 0: `fit` (`core/app.js`) keeps the last font size, and `showMenu(true)` measures again.
- `manifest.webmanifest`: fullscreen landscape. A phone held upright gets a "turn sideways" notice (`#rotate`).
- Cache-busting: `VER` in `index.html`; every script, CSS, image and audio URL gets `?v=`.
- UI "scrap" = `junk` in code (`S.junk`, `run.junk`, `#rJunk`).

**Old Adventure** lives in `js/adventure/` (off unless Debug turns it on). Core files must load and run without it. Ignore it unless asked (README_FIRST).

## 2. File map

### 2a Free Roam
| File | Holds |
|---|---|
| `js/freeroam/freeroam.js`, `js/freeroam/fr_anims.js` | Free Roam screen (`#frRoot`): input, movement, drawing, enemies and dummies (`ENEMY_DEFS`, `DUMMY_DEFS`, `GROUP_DEFS`, `MODES`, one shared `targets` array changed in place; variant colours from `Rig.tint`, passed as `skin`; a kind with its own rig sets `rig` in `FREnemy.KINDS`; enemy shots `foeArrows` and `foeOrbs`, glows from `glowOf`), dash safety (`safeT`), Smite effect, HUD; adds its own button beside Expedition; separate from `adventure.js` and `scene.js`. `setup()` rereads the hero from the save on every open |
| `js/core/online.js` | `Online` (`send`, `grant`, `cancel`, `button`, `list`, `is`, `state`, `on`, `stop`): friends' online and Free Roam status, invites and join requests (`kind: 'ask'`) and their banner `#invite` (z 9500, over Free Roam). Database `users/UID/online`, `invites/TO/FROM`; times are server times. `stop` runs before sign-out |
| `js/menus/friends.js` | `Friends` (`open`, `claim`, `editId`): the Friends screen, unique ID, requests. Database `ids`, `users/UID/id`, `idmax`, `friends`, `requests`, `sent` |
| `js/core/account.js` | Google account `Account` (`load`, `open`, `on`, `db`, `user`): the Firebase SDK from gstatic (loaded on opening Account or 2P, or at start once signed in), the Account window `#acctOv`, online profile, automatic and manual save backup (`tick`, `check`, `upload`; `S.cloud` marks the online save this phone knows; `S.cloud.sent` = unconfirmed uploads, noted before sending, so its own save is never taken for another phone's). Database `users/UID/profile` (signed-in players may read) and `users/UID/save` with `prev` inside (owner only). Upload only through `upload` (a transaction), so a save from elsewhere is never overwritten unasked |
| `js/freeroam/fr_emote.js` | `FREmote` (`mount`, `show`, `draw`, `showing`): the emoji button and fan `#frEmote`, and the emoji over the heroes (`drawEmotes` in `freeroam.js`). Sent in `rooms/CODE/emo` (host) and `pad/emo` (friend) |
| `js/freeroam/fr_chat.js` | `FRChat` (`mount`, `add`, `clear`): two-player room chat `#frChat`, a strip that opens a box lifted above the keyboard. Sent through `FRNet.chat` in `rooms/CODE/chat` (host) and `pad/chat` (friend) |
| `js/freeroam/fr_gfx.js` | `FRGfx` (`low`, `set`, `halo`, `ring`, `tick`, `fps`): Graphics High / Low (`localStorage` `wb_gfx`; Low caps sharpness at 1x and draws warning and guard flashes as a ring), glow sprites, FPS counter (button in every Debug panel) |
| `js/freeroam/fr_perf.js` | `FRPerf` (`start`, `tick`, `f`): Debug Performance test. `FRLive` (`toggle`, `tick`): Debug Live readout. `freeroam.js` reads the switches in `f`; its loop must use `FRPerf.raf`, which keeps running while the menu loops are held |
| Watching | `watchAsk`, `letWatch`, `spectate`, `canWatch` in `fr_net.js`; `guest.watch` in `freeroam.js`. Two places besides the host: `rooms/CODE/ok/UID` (host), `watch/UID` (watcher). A watcher reads the room and writes only `watch/UID` = `{ name, emo, chat, join }`; the host answers a join with `yes` |
| `js/freeroam/fr_net.js`, `js/data/firebase_config.js`, `firebase.rules.json` | Co-op `FRNet` (`mount`, `open`, `close`, `isOpen`, `leave`, `inviteFrom`, `accept`, `ask`, `host`, `emote`, `full`): room, invite list in the 2P panel, ping, state compression and holding back when the friend is behind (`pad/ack`); sign-in comes from `Account`. **The config file holds the user's own values: never ship it back as `null`.** Rules are pasted into the console by hand; a new database path needs a rule |
| `js/freeroam/fr_sync.js` | Co-op `FRSync.create(ctx)`: `pack` (host), `apply` and `view` (friend). The friend draws with the same code as solo play and simulates nothing; it guesses positions only, and `walk` there repeats the walking rule of `drive` in `fr_ally.js` (change both). **Anything new that is drawn must be added to both `pack` and `apply`**, and to the co-op sync check in `tools/smoke.py` if it is not in `lists`, `fx` or `allyFx` |
| `fr_ally.js` (co-op) | `ally.remote = { def, p }`: the friend plays the companion; `ally.pad` = stick, `ally.held` = ATK held, `ally.press(kind)` = attack / dash / skill. A hero def with `net` carries the other player's weapon item (`heroHeld`) |
| `js/freeroam/fr_pillar.js` | Corvin's Void Pillar: `FRPillar.create(targets)` → `cast`, `update` (drag, hit times), `items` (flipbooks `assets/fx/void_pillar_*.png`, y-sorted), `clear`. Cooldown, damage and pink time: the Corvin kit in `fr_skills.js` (`cast`, `enhT`); slow: `fr_combat.js` (`slow` → `tg.slow`, `tg.slowT`) |
| `js/freeroam/fr_vfx.js` | `FRVfx`: flipbooks `stun`, `mist`, `heal`, `parry`, `flash` (`sheets()` always kept in Free Roam, about 37 MB unpacked). `fr.healT` / `ally.fight.healT` runs the heal tick (set in `fr_combat.js`, sent in `FIGHT`) |
| `js/freeroam/fr_burn.js` | Corvin's burn `FRBurn`: `RULE`, stacks on `tg.burn` (`ignite`, `step`; cleared by `revive`), burst numbers, flipbooks `flames` (`assets/fx/burn_void.png`, 4x3 of 128) and `bursts()` (`burst_void.png`, 4x4 of 256). A shot with `burn` adds a stack in `fr_combat.js` (`land`); damage there (`sear`, `burst`), which needs `view.targets` and `view.burstFx` |
| `js/freeroam/fr_status.js` | `FRStatus`: enemy effect icons (`draw` on the canvas, `html` for the boss bar, `of`). `LIST` = enemy field to `EFFECTS` id; a new effect needs a line there and its fields in `FOE` (`fr_sync.js`) |
| `js/freeroam/fr_totals.js` | `FRTotals.show(group, who, amt, text, color, big, add)`: total damage numbers. `group` is `{}` per attack (`shot()`), per skill cast (`cast()`) or per enemy blow (`F.taking`) in `fr_combat.js`; it keeps its own sums, so nothing needs clearing. `S.dmgMode` `each` turns it off. In two players the host's setting counts |
| `js/freeroam/fr_crow.js` | Corvin's servants `FRCrow`: `RULE`, `create(env)` → `slain`, `update`, `heroes` (what enemies can target), `hit`, `items`, `clear`; flipbooks `assets/fx/crow_{form,fly,attack}.png` (256 px cells, made by `tools/fx_src/liquid_crow.py`) |
| `js/freeroam/fr_shots.js` | Free Roam flight and effects: `FRShots.create({ targets, land, dust })` → `fire` (arrow / knife / orb, numbers from `fr_attacks.js`), `thrust` (spear flipbook `assets/fx/spear_thrust.png`, 5x2 of 512x256, `THRUST`), `slash` (sword flipbooks by `HEROES[].slashFx`, `SLASH`; Corvin's `assets/fx/slash_void.png`, 4x4 of 256x256, placed where his rig's SlashFX part was), `later`, `update`, `draw`, `clear`. The arrow is the Archer's part `assets/heroes/ranger1/10.png`. `items` = what flies, by lane depth, for the sorted draw list; `draw` = flashes, slashes, thrusts over everyone |
| `js/freeroam/fr_press.js` | `FRPress.press(button, fired)`: press effect of Attack, Skill, Dash (from `bindAct`; `startAct` returns false when a press does nothing). Colour `--press` on `#frBtns` = `fxColor` / `enhFxColor` in `data/heroes.js` |
| `js/freeroam/fr_picker.js` | hero and companion card picker (`FRPicker`); uses `heroCard` (charmenu.js) |
| `js/freeroam/fr_debug.js` | Free Roam Hero / Stats / Debug panels (`FRDebug`): overrides kept in memory; `weapon(id)` is the tried family, read by `heroHeld`; an attack is cancelled by `FRFight.cut()` (`live()` guards pending hits) and `cutFx` in `freeroam.js`; `fr_combat.js` calls `withRank`, `player`, `level`, `tier`, `dummy`; timings come through `tune`. `withRank` swaps `S.up[id].ab` only for the length of `heroBase` |
| `js/freeroam/fr_attacks.js` | `FRAttacks`: the attack table `MELEE` (by held family) and `SHOT` (by what flies); `of(def)` = a hero's row with his `atkTune` applied; `inBox(row, d, dy)` = inside a melee swing. Fields: `reach, back, lane, hit, time, dmg, anim` (`range, speed, lane, time, dmg` for shots). Loaded before `fr_target.js` |
| `js/freeroam/fr_target.js` | `FRTarget`: `ahead()` (an enemy the basic attack could hit: whether the facing stays), `pick()` and `covered()` (where Smite and Void Pillar go). Loaded before `fr_skills.js` |
| `js/freeroam/fr_move.js` | `FRMove`: `size()`, `depth()`, `gait(x, y)` (walk or run from the stick), `stroll(x, y)` (walking pace while attacking), `full(v)` (a big skill's width or art at full size). **Trap:** world drawing is scaled by `ZM = size()`: positions use `VW` / `VH` (screen / ZM), sizes keep the screen `H` (`freeroam.js`, `fitView`) |
| `js/freeroam/fr_waves.js` | Waves `FRWaves`: `COST`, `WAVES`, `RULE`, `buy`, `create` (`step`, `draw`, `reset`); wave enemies carry `wave` (no respawn) and `hunt` (no range limit) |
| `js/freeroam/fr_stage.js` | Stage `FRStage`: `GROUPS` (layout), `START`, `create` (`step`, `reset`). Its enemies carry `once` (no respawn) and `patrol` (walked by `patrol` in `fr_enemy.js`); its words go through `FRWaves.say` |
| `js/freeroam/fr_boss.js` | Boss `FRBoss`: `RULE`, `update`, `press` (parry), `hurt`, `pose`, `warn`, `draw` (flash). `fr_enemy.js` hands `tg.boss` targets to it; `fr_combat.js` and the crow path apply `RULE.bonus` while `tg.parryT` > 0 |
| `js/freeroam/fr_enemy.js` | Free Roam enemies `FREnemy`: numbers (`REF`, `stats(lv, tier)`), behaviour (`AI`, `update`, `hurt`, `reset`, states `idle / windup / recover / flinch`; group variants `KINDS`; wind-up slots, crowd timer and press-in spots `direct` + `GROUP`, called once a frame before `update`; `clearPress` on setup), noticing: `STEALTH`, `watch` (hero entry `noise` = `run` / `dash`), `wake`, `alarms`, enemy `calm` / `sus`, camp defs `CAMP_DEFS` in `freeroam.js`, ambush damage in `fr_combat.js` `damage`; `pose` and `warn` (the body warning, drawn by `drawWarned` in `freeroam.js`) for drawing. Creature rigs face left, so `turn` = facing right. `update` takes a list of heroes `{ id, x, y, threat, down }`; a target with `ai` uses it, one without is a dummy |
| `js/freeroam/fr_ally.js` | Free Roam companion `FRAlly.create(env)`: behaviour, commands and his own `FRFight` instance (`swap` in `freeroam.js` exchanges the two states and positions; the companion has his own `FRShots`) (`update` gets no targets, so enemy timers run once). Drawn by `drawAlly` in `freeroam.js`; off screen, `drawAway` runs `drawScene` a second time with its own `camX`, clipped; hero id `ally` in the enemy list, you are `you` |
| `js/freeroam/fr_skills.js` | Hero kits `FRSkills.KITS` (Archer, Scout, Warden, Oracle, Corvin), one per ability: `stat` (the build object that selects it), `skill` (`label`, `cd`, `cdAfter`, `instant`, `dropBuffered`, `ready`, `ally`, `cast`), `build` (only for a kit whose ranks can’t be bought), hooks `onAttack`, `evades`, `onDodge`, `onShot`, `defUp`, `onHit`, `onThorns`, `haste`, `tick`, `endFight`, `text`; the header explains the context `c`. A kit's own state goes in `F.k` (cleared on reset, swapped with the hero); hidden is `F.stealth`, shared with drawing and enemy targeting |
| `js/freeroam/fr_combat.js` | Free Roam combat rules: `FRFight.create(view)` (`view` = what `freeroam.js` draws), times in `FR`. Uses `heroBase`, `reduceT`, `penOf`, `domOut` / `domIn`. Hero abilities are kits in `fr_skills.js`; the `ABIL` hooks of the old Adventure draw on `Scene` and run on rounds: **change an old hero’s ability in both**. Never writes the save. Test hook: `FreeRoam._test` |

### 2b Menu pages
| File | Holds |
|---|---|
| `js/menus/collpage.js` | Collection page `p-coll` (hero cards from `heroCard(h, { coll, noCos })` in `charmenu.js`, class `.hcc`): main view, the five books, hero view (skill button `#cSkill` calls `openCostumeItem`), recipe window; `collTitle`, `collBack`. The Character (Single) and Costume books keep a persistent `heroFilter` bar (`F`, `filt`) above a scrolling `.clist`; a filter change redraws only the list (`redraw`), so the search keeps focus. The Gear book keeps its slot filters (`gearFilt`) above the same `.clist`; its squares are `gTile` (`gearpage.js`). Bonus icons: `stat()`. Its CSS classes `.crail` and `.cgrid` are shared names with the card editor: scope Collection rules to `#p-coll`. Rail icons `PERSON`, `GROUP`, `starIc(n)` |
| `js/menus/gearpage.js` | Gear tab of the hero screen (idle hero `#gSd`, slot row, stat rows with gear gains, bag with slot filter `#gFilt`, Remove All / Auto Equip), the item window (`#gearOv .box.gw`: `drawGear`; styles in `css/*.css`), pick state `gTap` (`{ i, h }` bag item, `{ sl, h }` worn item; `gInfOn` / `#gInfC` on: a tap opens the window), preset windows `presetList` / `presetOpen`, lock `it.l`, sort `gSort` / `gSorted`, filter `gF` / `gPass` / `filtOpen` (`S.gear.filt`), bulk upgrade `gearUpMany`, acquisition number `q` (`S.gearSeq`), `renderGear`. Loaded after `herosel.js`. Works on the viewed hero (`gH()`). The old Equip page and its drawer are gone. Tap on a bag item: `gTap = { i, h }` (pick, Equip tile `.gs.eqn`, `gearPreview` for the green stat preview, `gearTapEquip`; the second tap opens `openGear`). Gear Presets: `S.gear.pre = { heroId: [ { slot: item } | null x 5 ] }`, `presetDraw` (`#gPre`), `presetOpen` (`#gPreOv`), `presetEquip`; `gSig` identifies one copy. Stat-row icons come from `statIcon` (exported by statpage.js). See Details: `gDetOn` (one switch, `#bDetC` in the Bag and `#gDetC` on the Gear tab), `gCell(s, i, sel, tint)` builds a square or a card for both grids, `gDetSync()` |
| `js/menus/gearmode.js` | Gear tab modes: Compare (`gCmpDraw`, `#gCmp`, `gmReplace`) and Select Gear (`#gSelBar`, `gmRarity`, `gmDismantle`). Wraps `gearDraw` and takes taps with a capture listener; loads after `gearpage.js`. Side margins (hero screen, Bag, Collection): `--sg` in `css/*.css` |
| `js/heroes/craft.js` | Craft Gear: page `p-craft` (picker, item page, `CRAFT_COST`), forging scene `#cfForge` (`strike`, `HITS`, `LINE`), result screen `#cfRes`, notice `#cfNote`; `openCraft()`, `craftTitle()`, `craftBack()`. Adds items with `gearAdd`; materials are `S.ore`, `S.timber`. |
| `js/menus/bagpage.js` | Bag screen: page `p-bag`, `bagDraw()`, `bagTitle()`; sections `items` (Goods: currency, `S.bag`, `S.loot` merged per item by `merged`), `gear` (`openGear`, no Equip there), `cos` (`costumes()`, skill text `skillText`) and `col` (`keeps()`, loot kind `keep`); sort pill `sortK`, rail icons `IC`; item window `#itemOv` (`.box.bw`, `#iName #iCat #iHave #iInfo #iArt`, Eat `#iEat`, trash `#iTrash` for junk); "See Details" `#bDetC`; `#bBuy` is the round + for bag slots |
| `js/menus/menus.js` | Menu, Stats, Settings, Glossary (`gloShow`, `openGlossary`; `GLOSSARY` entries are `[umbrella, colour, [[section, html, colour], ...]]`). Dark windows use `.box.win` with `.wh` (title, `.wx` close) and `.wb`; Settings rows are `.trow` switches (`#swapWarn`, `#shakeOn`, `#altArt`, wired in `adventure.js`); footers are `.wf` (`.wide`, `.dlg` size variants). Card Book, Expedition, Fruit bag, Loot bag, Stats (`#statOv`), Debug (`#dbgOv`) and the `ask` / `message` boxes use it. The fit screen (`js/scene/fit.js`, `#fitOv`) injects its own dark CSS: a two-column grid with a sticky `#fitCv` (close buttons keep their ids) |
| `js/menus/mainmenu.js` | Main menu `#home` (body classes `home`, `advoff`; `body[data-page]` = the open page, used by CSS: the `#top` pills show only on the Shop's coin), title bar with back (`NAMES`: the page titles), 5 taps open Debug. Round buttons are `data-go=<id>` and click that element: `ROUND` (left), `QUICK` (right), `ICONS` (top right; `tNotif` and `tMail` are hidden tabs, `mSet` and `menuBtn` are the menu's own buttons, `lobby` calls `openLobby()` instead of clicking an element); `PILL` = pill icons. `#hHall` is the hall backdrop (`assets/ui/lobby_hall.svg`), `#hArt` the lobby art (class `full` = not cropped). `lobby.js` loads after `mainmenu.js`: `draw()` calls its functions only when they exist, so the first draw at page load uses the active hero |
| `js/menus/inbox.js` | Pages `p-notif` and `p-mail` (class `ibx`; tab list `.itabs`, cards `.icard`, opened mail `.iopen`, opened post `.ipost`, reward tile `.iw`, red "!" `.idot`; opened by the top-right icons, which show a red "!" via `#hIcons button.dot`). Notifications: `items()` = `CHANGELOG`; `S.nRead` = read ids (`u:<version>`; on a first load only the newest build is unread). Mail: `S.mail = [{id, t, b, from, r: {coins, junk, cookie} or null, at, exp, read, got}]`; `sendMail({t, b, from, r, days})` (default 7 days; false when 100 unreceived mails) is the one entry for other systems; `RW` lists the reward types; `purge()` drops expired unreceived mail and received mail older than 30 days (`KEEP`). `inboxBack(pageId)` (the top back arrow, from `mainmenu.js`) closes an opened mail or post first; `inboxTitle(page)` is the title (Mailbox, Records, Notifications) |
| `js/menus/lobby.js` | Player name, avatar and the lobby art (the main menu wallpaper): `S.pname` (name, default Wanderer), `S.hs = { cos: [{ h, c, bg }], iv, rnd }` (the wallpaper slots: hero id, costume index, backdrop name or 'hall' or none; `iv` seconds per slot, `rnd` random order; `S.lobby` is the pre-7p single pick, read as one slot); `lobbyArt(), lobbyRegion(), profileName(), profileAvatar()` (read by `mainmenu.js`; they follow `now()`, the slot on show, which moves on after `iv` seconds; no slot = the active hero and his region; `lobbyRegion()` is the backdrop file, from `REGION` (hero id to region name), `REGIONS` (region names for display) and `WEBP` (regions that have own `.webp` art); `mainmenu.js` `backdrop()` sets `#hHall` and falls back to the hall if the file is missing). `window.lobbyKit` hands the helpers (`ov`, `open`, `close`, `grid`, `wire`, `spec`, `art`, `artOfAvatar`, `all`, `costumes`, `owns`, `slots`, `now`, `regionOf`, `regionSrc`, `bgKeys`, `bgName`, `bgSrc`, `bgOk`, `isFull`) to `cardedit.js`, `profile.js` and `homeart.js`. `FULL` lists portraits shown whole, not cropped hips-up (`ph_marug`) |
| `js/menus/cardedit.js` | The ID card: `window.cardKit` = `get()` (the saved card or the default), `html(card, flip, edit)` (the card's DOM, `.idc` with `.idf.front` / `.back`; stickers are `.stk` with `data-i` in edit mode), `paint(card, width)` (a canvas: backdrop, checker pattern, stickers with a white outline, chip, texts) and `shot(card)` (downloads the PNG), `ask(title, text, yes, fn)` (a yes / cancel window, `#cardAskOv`), `edit(onClose)` (the editor, `#cardEdOv`, class `ced`). Save: `S.pcard = { bg, chip, st: [{ k, h, c, x, y, s, r, p }] }` (`bg` = 'auto' / 'hall' / a region / '#rrggbb'; `k` = 'hero' or 'bust'; x, y = centre as a share of the card; `s` size, 1 = 100%; `r` degrees; `p` pinned; the array is the layer order). Editor state `ed` (card, `hist` / `fut` as JSON snapshots, `sel`, tab, sort); `render()` rebuilds the screen, a drag only changes the sticker's style (`move`) and redraws on release; pointer events are delegated on the overlay (`down` / `move` / `up`). `rows` is set by `profile.js` (the records on the back) |
| `js/menus/homeart.js` | The house icon's screen `openLobby()` (`#homeOv`, class `hom`): the slot grid (`.hs`), tabs Costume | Background (`.ht` tiles), Play Settings (`#homePlayOv`), Clear All Slots (asks), Preview (`#homePreOv`), Revert, Confirm. It edits a draft `ha` and writes `S.hs` on Confirm |
| `js/menus/profile.js` | The Profile window `openProfile()` (`#profOv`, class `pf`: the dim page, `.pfwrap` with the `.pfcard` and the `.pftabs` ID Card / Info / Avatar (the selected hero, no picker); one `render()` rebuilds it, `tab` / `flip` are module state). Save: `S.pid` (8-digit ID, `profileId()`), `S.pmsg`, `S.pshow` (two `{h, c}` or null), `S.pcard` (see `cardedit.js`), `S.rec` (`{ runs, wins, far: [arc, day] }`, filled by `recEnd(win)`, called at the two run ends in `adventure.js`). `profilePower()` (cached 1.5 s; read by the menu strip) sums `power(h)` over owned heroes. The strip text is set in `mainmenu.js` `draw()` |
| `js/menus/etc.js` | The ETC page `p-etc` (class `page`, rows `.eRow` in `.eList`, art `.eArt`), opened by the hidden tab `#tEtc`, which the Menu icon clicks (`mainmenu.js`, `ICONS`). Rows call the old menu buttons (`#mStat`, `#mBook`, `#mChal`, `#mSet`), the hidden Skills tab and `openGlossary()`. Gift Code: window `#codeOv`, `CODES`, `S.codes`, reward by `sendMail`. Needs `lobbyArt`, `sendMail`, `message` only when used |
| `js/menus/reward.js` | `rewardPop([{ img, n, r, wide }])`: the reward pop-up (`#rwdOv`); a tap closes it. `n` null = no amount; `wide` = a wide tile (a title pill). The band is a Canvas 2D (`.rwFx`) drawn every frame only while the pop-up is open (constants `CYCLE, TRAIN, DUR, GAP` set the loop). Used by `event.js` |
| `js/menus/event.js` | The Event page `p-event` (banner list `.evList`, panel `.evPanel`). `EVENTS` = `{ id, kind, name, tag, left(), dot(), draw(el), click(e) }`; the Login Event is built here, other events add themselves with `evKit.EVENTS.unshift(...)` (`window.evKit` = `EVENTS, ART, NAME, RAR, give, day, ev, left, render, tabDot, toast, CHECK`; the item table `ART / NAME / RAR / give` includes `etok` and `soul`). An event may also give `cur()`: the html of the currency pill `.evCur` at the page's top right. Save: `S.ev = { s, n, l }` (start day, gifts claimed, last claim day; local days since 1970), gifts in `GIFTS`. Also sets the red dot on the Event tab (`tabDot`); `evDebug.reset / nextDay` are the Debug buttons |
| `js/menus/eventmission.js` | The template for mission events, loaded after `event.js`. `missionEvent(cfg)` builds the event record and puts it in `evKit.EVENTS` (cfg: `id, name, kind, small, big, sub, art, tint, days, pos, missions: [{ type, reward: { k, n }, id?, title?, desc?, goal? }]`; the header of the file explains each). `TYPES` (`login, shop, draw, kill`) = `{ title, desc, goal, count() }`: a new kind of mission is one entry. `pay(list)` gives the rewards and opens `rewardPop`. Rows `.emRow` with state `wait` / `ready` / `got`; the colours are CSS variables (`--em-a/b/c/edge/pill`) from the record's `style`. The Event Mission is the one event built on it. Save: `S.etok` (Event Tokens), `S.em = { d, shop, kill, draw, got: { eventId: { missionId: 1 } } }` (the counters are shared by all mission events; `tally()` starts it afresh when the day changes, and moves a 7u save's flat `got` under `mission`). `window.evKill()` is called from `fight()` in `combat.js` on a won fight; a MutationObserver on `#p-shop` counts the Shop visit. Debug: `evDebug.tokens / resetMissions / doneMissions` |
| `js/menus/eventexchange.js` | The template for exchange events, loaded after `eventmission.js`. `exchangeEvent(cfg)` builds the event record and puts it in `evKit.EVENTS` (cfg: `id, name, kind, small, title, art, tint, days, pos, cost, sets: [[{ k, n, lim, key? }]]`; the header of the file explains each). Round `r` uses `sets[(r - 1) % sets.length]`; `exchange(n)` pays tokens and gives random prizes (every unit left counts the same), `next()` starts the next round (by itself when nothing is left), `renew()` (Renew Now, needs all key prizes won, asks). Help window `#exHelpOv` (mounted before `#msgOv`). Save: `S.exch = { eventId: { r, got: [times won per prize] } }`. Debug: `evDebug.resetExchange / exchangeKeys` |
| `js/menus/music.js` | All music, the BGM page `#p-music`, the mini player `#mpMini` (inside `#home`; `.open` slides it out, `mini()` draws it) and the music ball `#bgmFab`. The page opens from the mini player's cover / title or the ETC row, both through the hidden tab `#tMusic`; `window.bgmFrom` ('home' / 'etc') says where back goes. `TRACKS` (`{ id, t, k, c, file, lock?, art }`, `file` = name in `assets/music/`). `scene()` = the credits track while `window.bgmCredits` (`etc.js`), else null = the playlist; `drive()` plays it (one Audio per track, so each keeps its position), run by the 250 ms `tick()`, after a tap and on visibility change. Browsers refuse to play before the first tap. The ball: `fabSync()` hides it on the main menu, `place()`, `tap()` (a single tap waits `DOUBLE` ms for a second). Save: `S.bgm = { fav, cat, only, sort, cur, off, ball, shuf, rep, mini, unl }`. `window.bgmUnlock(id)`; `bgmDebug.unlockAll / lockAll` |
| `js/menus/worldmap.js` | World Map page `p-wmap` (hidden tab `#tWmap`, opened by the World Map tile in Collection): `WREGIONS` (11 regions: name, place in % of the map, information text), the heroes of a region come from `REGION` in `lobby.js` through `lobbyKit.regionOf`. Zoom is a CSS transform of `.wmm`; `wmapBack` is the Back hook (popup, then region, then Collection) called in `mainmenu.js`. Hero popup: `HLORE` (line, story, relationships per hero id), `showHero`, `.wmo*` CSS (backdrop through `pageBg`; the map page is `overflow:clip` so zooming can never scroll it). Map art `assets/ui/worldmap.webp`. CSS `.wm*` (not `.wb` / `.wh`, which are window parts) |
| `js/data/roster.js` | Hero names and titles (`PROFILE`), the 16 placeholder heroes with their costumes (`PLACEHOLDERS`, not in `HEROES`), and helpers: `allHeroes`, `heroNm`, `costumesOf`, `costumeOf`, `artOf`, `lvOf`, `COS` (chosen costume per hero), ownership `owns(h, costumeIx)` and `heroOwned(h)` (the four playable heroes are always owned; a placeholder costume once its key `<hero id>:<costume id>` is in `S.own`). Loaded before `charmenu.js`. A placeholder hero has `ph: true`: never pass one to code that expects a real hero (`upOf`, `heroBase`, `combatPower`, gear, growth). A playable hero may list `costumes` in `HEROES` (Corvin): `art` = portrait name (`cosArt`), `draw` = only from the Draw; `drawPool` = everything the Draw gives |
| `js/data/profiles.js` | `WORLDS`: the ? text per universe; a new world needs an entry. `CPROF`: profile and lines per costume id (`world, ht, bd, aff, hob, like, dis, cher, intro, rum, lines`; the header explains each). A new costume needs a record. Read by `profileBody(c)` / `lineBody(c)` in `herosel.js`; CSS `.hpf`, `.hln` (`.idc` belongs to the ID card) |
| `js/menus/draw.js` | Draw page `p-draw` (class `drw`; it builds its own page). Save fields: `S.own` (drawn costume keys), `S.pity` (draws since the last 5★), `S.soul` (Golden Souls), `S.cookie` (Fortune Cookies), `S.drawLog` (newest first, 200), `S.drawTotal` and `S.star5` (all draws and 5★ draws, for Achievement). Rules: `RATE`, `PITY`, `COST`, `STAR` (costume id to stars, default 3), `POOL` (every placeholder costume), `cost(n)`, `pull()`, `drawN(n, wish)` (pays, draws, applies ownership and Golden Souls, saves; null when Scrap is short; exposed as `drawDebug` for the smoke test). Windows (`wishOv`, `probOv`, `recOv`) are mounted in `#wrap`, not beside `#setOv`, which sits inside the main menu page and is hidden on every other page. Reveal and summary share `#dRes`: `reveal(n, res)` (face-down row `.frow`, splash `.spl`, Auto `#rAuto`, Skip `#rSkip`, timer `tm`) then `summary(n, res)` (`.rrow`, `#rOk`, `#rAgain`). A tap on `.stg` steps. `scene(x)` is Fortuna before a 5★ (`FORTUNA` lines, `inScene`, `nxt` = what a tap does next), `sparks(k)` the rising sparkles. Body classes `rvl` (pulling) and `rvs` (summary) drop the page's top padding and the top strip (CSS beats `.page:not(#p-adv)` only with `!important`). Art `assets/portraits/fortuna.webp`, `fortuna_close.webp`, `assets/fx/fortuna_burst.jpg` (multiply-blended on white). Items `assets/items/fortune_cookie.svg`, `golden_soul.svg` |
| `js/menus/charmenu.js` | Character menu: page `p-chars`, hero cards `.hc`, filter bar `heroFilter(bar, change, mid)` (`window.heroFilter`, class `.hfilt`, also used by the Collection: domain `[data-e]`, attack type `[data-a]`, search `.fq` / `.fqb`; returns `{ bar, draw, clear, match(h, c) }`; a hero matches any of his domains; empty = all). The Character tab opens it (its listener runs after the one in `app.js`); one tap opens `openHero(id)` (Set Active is on that screen). The menu's own bar is `#cFilt` (plus `#cSortB` with the popup `#cSort`; its search has ids `#cQB`, `#cQ`); `sortK`, `sortD` are the sort state; stars come from `costumeStars` (draw.js), the +N is `upOf(id, 'ab').u` |
| `js/menus/mushroom.js` | Hero EXP from mushrooms: `MK`, `feedPlan(h, qty)`, `feedRoom(h)`, `feedGo(h, qty)`; `MUSH`, `lvNeed` and `LV_MAX` are in data/upgrades.js |
| `js/menus/mission.js` | The Mission page `p-mission` (tabs `.msTabs` Daily Mission / Weekly Mission, Section Reward bar `.msSec` with steps `.msStep`, rows `.msRow` with state `wait` / `ready` / `got` / `dim`, footer `.msFoot` with the time left and Obtain all; the round claim button is the shared `.claimGo`). Loads after `mushroom.js` (it wraps `feedGo`) and `eventexchange.js` (it uses `evKit` for items, art and `give`). `DAILY` / `WEEKLY` = `{ id, title, desc, goal, count(), reward: { k, n }, off?, all? }` (a new mission is one entry; `off` = dimmed and unclaimable while `advOn()` is false; `all` = the "Complete ..." row, counting the other rows that are not dimmed), `SECTION` (rewards at 1, 3, 5 claimed missions per tab). Save `S.ms = { d, w, c, wc, got, sec, nt }`, `S.mtotal` (missions claimed in all, for Achievement) (the header of the file explains each; `tally()` restarts the daily parts on a new local day and the weekly parts on Monday). Counters come from hooks: `evKill` (won fight), `feedGo`, a MutationObserver on `#p-shop`, and `S.drawLog` for draws. `missionTitle()` is read by `mainmenu.js` for the title bar. `compToast(label, text)`: the pink banner at the top (`#compToast`, queued, waits while a run is on screen), for any system. Debug: `missionDebug.reset / done` |
| `js/menus/achievement.js` | The Achievement page `p-achv` (BD2 Achv), opened by the ETC row `achv` through the hidden tab `#tAchv` (`mainmenu.js`: `NAMES.achv`, `achvTitle()` for the title bar, back returns to ETC). Rail tabs `.avRail`: `a` list, `l` level track, `t` Title; categories `.avCats`, sort `.avSort` and search `.avQ` in `.avTop`, rows `.avRow` with state `wait` / `ready` / `got` / `dim` and the shared claim button `.claimGo` (ring colour = `--ring` on the row: green default, Achievement purple, Title red; one pulse `claimPulse`), footer `.avFoot`, strip `.avBand`. Data: `SER` (achievement series, one row per goal; a series is `[cat, value key, name, text(goal), goals, EXP per goal, off?]`), `TT` (title missions), `TITLES` (Newcomer + one per `TT`), `VAL` (what each value key reads; `best()` keeps the high-water mark in `S.ach.p`), `LV_TOP`, `need(L)`, `lvRew(L)` (level rewards, given with `evKit.give`). Save `S.ach = { p, got, fav, xp, lv, tg, sel, c: { kill, feed, days, last }, nt, q }` (the file header explains each). Hooks: wraps `evKill` and `feedGo`; the Profile title pill calls `titlePick(done)` (window `#titleOv`, `.avPick`); `achTitle()` is the picked title, read by `profile.js` and `cardedit.js` (`ttl()`). Completed rows go to `compToast`. Loads after `mission.js` (and `etc.js`, `eventmission.js`, `mushroom.js`). Debug: `achDebug.done / reset`; `achKit` = `{ ROWS, TITLES, state, lvl, claim, claimLv }` |
| `js/menus/shop.js` | Shop (`#sGrid`): draws the list `SHOP` (data/upgrades.js: id, kind, price for one, cap, per). `ITEM[kind]` says how a kind is shown and given: add one per new sort of good. `S.shop[id] = { n, p }` counts purchases in the period `p` (`shopPeriod(per)`: the device's calendar, weeks from Monday; an old `p` counts as zero). Card: `.shg` picture, `.shq` magnifier, `.shn` left to buy, `.shname`, `.shres`, `.shp` price; `.off` too expensive, `.out` sold out |
| `sw.js`, `js/core/offline.js`, `art-files.json` | The installed app. `sw.js` (root): code is refreshed as one whole set at each start with a connection (5 s, then the saved copy) and swapped only between page loads; art is kept per file and fetched again only when its hash in `art-files.json` changes; songs are saved when first played unless listed. `offline.js` fetches missing art and shows progress in Settings. **Run `python3 tools/artlist.py` after any change to art or code file names** (`--full` when `assets/` is complete). Save data is not touched |
| `js/menus/controls.js` | Free Roam control art and `Settings > Button opacity` (`#ctlOv`): `Controls.attack(button, def, enhanced)` each frame from `freeroam.js`; a hero's button = `atkIcon` / `enhAtkIcon` in `data/heroes.js`; joystick art and touch-solid state (`#frJoy.on`). Save `S.ctl = { joy, atk }` (percent). Pictures `assets/ui/controls/` (256 px, knob 128; under 0.3 MB unpacked each) |
| `js/menus/growth.js` | Growth page: page `p-upgrade` (rail `#upRail`, sub pages `lv` / `pot` / `mst` / `ab` in `data-g`; `lv` is `#gFeed`: live rig `#gRig`, mushroom tiers, MIN / - / + / MAX, Growth; slider `#gSl` with `alloc(h, levels)` filling the tiles Yellow, Blue, King; the stat and Combat Power preview adds the gold gain), `growthDraw(h)`, `growthTitle()` (title bar, read by `mainmenu.js`), `openGrowth(page)` (clicks the hidden Upgrade tab to show the page, then sets `upHero` to the viewed hero). The ability row is the `.uprow` card that `renderUp` builds |
| `js/menus/statpage.js` | Stats page: page `p-hstats`, `openHeroStats()` (the Stats window of the menu is `openStats` in `menus.js`: do not reuse that name); Combat Power line (formula in `core/stats.js`), the `statList` rows of the viewed hero (gold gain over `heroRaw`), domain, role, attack, range; the ? bubbles use `STATS` and `STAT_EXTRA` |
| `js/menus/herosel.js` | Selected hero screen: page `p-hero`, tabs Info (`brief(h)`: Attuned Stat, or a placeholder's panel; `arc(h)`: gear arc `#hGArc` and skill button `#hSkill`, which calls `openCostumeItem` in bagpage.js; domain icons `#hDom` in `#title`; CSS at the end of `landscape.css`; the ? bar opens `openHeroStats`) / Costume (`costume(h)`: tabs Skill / Mastery (`data-ct=special`) / Profile / Line; the costume picker `#hPick` sits under the art), `openHero(id)`, `viewedHero()`, `heroTitle()`; the viewed hero (`vid`) is separate from the active one (`S.hero`). `head(h)` fills the stars `#hStars`; the stars and the pill `#hGP` are children of the shared `#title` row (the pill after the name span, the stars absolute under it, `left` = the span's `offsetLeft`; CSS shows them only with `body:has(#p-hero.on)`). `mainmenu.js` writes the page title into `#title span`, not the last child. The bottom-right button opens `openGrowth`; the pill opens `openGPreview` |
| `js/menus/stature.js` | Height chart on the hero screen: `BODY[art name]` = head top, feet, body centre of each picture (**a new picture needs a line**); sizes and places `#hsArt` (class `stature`) on load, src change and resize, from `CPROF[].ht`. Skips full scenes (`cg`) and overrides the tap zoom |
| `js/menus/gpreview.js` | Growth Preview window `#gpOv` (mounted next to `#msgOv`, not inside a page; tabs `ch` / `co` / `sp` in `data-t` of `.gp`, panes `#gpCh`, `#gpCo`, `#gpSp`, the rig and controls `#gpRt`, `#gpCt`). Characters: `sheet(h, n, noSp)` sets `S.up[id].lv` (and zeroes each Mastery stat's `u` when the Mastery switch `#gpTg` is off) for one call and puts the saved state back; `statGains(el, was, false)` gives the gold / red (`.neg`) gains; Costume: ability rank arrows, owned costumes; Mastery (`sp`): `sv[key]` previewed levels, stepped by `MST_LV`. `openGPreview()` works on `viewedHero()` |

### 2c Heroes, gear, growth
| File | Holds |
|---|---|
| `js/heroes/statmods.js` | Stat modifiers (3.4) |
| `js/heroes/collection.js` | Collection data and buff: `RECIPES` (one entry adds a recipe), `COLL_GROUPS`, `COLL_*` values, `collScan()` records owned things in `S.coll` (called by `save` and `gearDismantle`), `collSum()`, `collBuff()` = `{ atk, mp, hp }`, applied in `gearApply` |
| `js/heroes/potential.js` | Potential Liberation and Costume Attunement: `POT` (per costume), `POTV`, `POT_LINK` / `POT_COST` (the nodes `p0-p3`, `s0-s9`, `g0-g2`), `POTLAY` (one drawing per domain: points, bends in `POT_LINK` order, line style, background), `potStats` (read by `gearApply`), `potSvg` (node icons, shared with Mastery), `potBuy`, `potMig` (refund of the three-lane save, called by `adventure.js` once `S` is loaded), `potDraw` (`#gPot`, `#potBg`), `potPreviewOpen` (Debug), `attBlock` / `attOpen` (`#bondOv`; code and save keep the name `bond`, the game says Attunement). Loads before `adventure.js`. Save: `S.pot = { v: 2, h, c }` |
| `js/heroes/awakening.js` | Awakening (9d): `awkStats` (read by `gearApply`), `awkBuy`, `awkDone`, `awkDraw` (`#gAwk`). Saved as `S.awk`. |
| `js/heroes/mastery.js` | Mastery: `mstDraw` (`#gMst`, `#mstBg`, `ARMS` = node points), `mstBuy`, `mstNodes`, `MST_LV` (levels per node), `MST_COST`, `mstMig` (called by `save.js` once `S.up` is loaded). Saved as levels in `S.up[hero][stat]` (node = 2), so `UP_SPECIAL` in `data.js` does the numbers. Loads after `potential.js`, before `adventure.js` |
| `js/heroes/gear.js` | Gear data and operations (3.5). Named Legendaries: `GNAMED` builds `GEAR[<base>_n1/_n2]` (`base`, `p`, `tint`); use `gearBaseIds()` to loop the plain items only, `gearTint(id)` on every gear picture |
| `js/heroes/weapons.js`, `js/scene/fit.js` | Weapon art data, fit screen (3.9) |
| `js/heroes/domains.js` | Loads after `statmods.js`, before `combat.js` and `adventure.js` (they read it at load). `DOMAINS` (key `matter`, `bio`, `em`, `mech`, `thermal`, `space`: `n` full name, `s` short label, `c` colour, `hi` / `lo` / `a` gradient colours), `ART[key]` (32x32 SVG markup of the placeholder emblems), `domDefs()` (the hidden <svg> with the gradients and clips, added to the page once; icon ids `g-<key>`, `g-<key>2`, `cl-thL`, `cl-thR`), `DOM_ORDER`, `domIcon(k, sm)`, `domIcons(h)` (primary icon, then a small `.sm` second), `domName`, `domShort`, `domNames(h, full)`, `domColor(h)` / `domColor2(h)` (primary / secondary), `domsOf(h)`, `heroHasDom`. `HEROES[].dom` and `PLACEHOLDERS[].dom` are arrays of up to two keys (empty = none). `ENEMIES[].dom` / `STAGES[].boss.dom`, copied to the made enemy (`makeEnemy`, `makeBoss`, pack and boss minions) |

### 2d Core, scene, rigs
| File | Holds |
|---|---|
| `js/core/save.js` | Tuning `T`, small helpers (`pick`, `rnd`, `stage`, `tier`, `GSFX`), the save `S` and its migrations, `save()`, upgrade levels (`upOf`), run state (`run`, `mode`, `paused`, `frozen`) |
| `js/core/statfmt.js` | **One home for stat names, formats and limits** (from `STATS`): `statName`, `statText`, `bonusText`, `limitStats` (normal `stats()` and Free Roam), `statMax`. A new screen asks these; it never writes its own stat format |
| `js/core/stats.js` | `combatPower`, `heroPower` (the two power scores), `heroBase`, `statList`, `statSheet`, `statGains`, Penetration row, stat tap bubble, `stats()`, `heal` |
| `js/core/ui.js` | `ask`, `message`, `wait`, `cap`, `spend`, `applyHero`, upgrade buying (`renderUp`, `abRow`, `upCost`, quick switch); top bar (`showStats`, `showAtk`), `log`, `syncPause`, shared settings toggles |
| `js/core/rules.js` | DEF reduction and Penetration (`reduceT`, `penOf`), `DMG_COL`; used by Free Roam and fights |
| `index.html` | Layout, CSS, markup. Pages `p-shop/equip/adv/skills/upgrade` (`p-shop` is markup and CSS only: `#sRail`, `#sKeep`, `#sSpeech`, `#sGrid`); body classes `run`, `rest`, `cut`. No bare `.slot` selector for new UI. |
| `js/core/app.js` | Tabs, `$`, `SFX`, `fit`, fullscreen, scroll lock |
| `js/data/changelog.js` | `CHANGELOG`: `{v, lines}` per build; `{v, t, lines, recap}` per older series (`recap`: own title, no red dot). Read by `js/menus/inbox.js` |
| `js/data/*.js` | `ENEMIES, STAGES, HEROES, ROLES, ALLIES, ARCSK, EVENTS, FOODS, LOOT, UP_*, STATS, NPCS, NPC_ROLES, GLOSSARY, EFFECTS, EFF_IC`, text pools (`LINES, LORE, RIDDLES, FORTUNE, HINTS, PLACE`). `CARDS` / `RAR` unused. `portrait(name)` returns a portrait URL (the `alt/` file when `S.altArt` is on and the name is in `ALT_ART`); every portrait goes through it. `artSync()` sets the two shopkeeper images (`#bKeep`, `#sKeep`).; `RARITY`, `HERO_BASE` |
| `js/scene/rig.js` | Spriter player `Rig`. `draw(..., wp, legs)`: `legs = { an, t }` puts that animation's legs under the pose (walking while attacking; `p.legs`, `ally.legs`) |
| `js/scene/xanims.js` | Weapon motions for every humanoid rig (3.2) |
| `js/scene/retarget.js` | Motion masters copied onto other rigs (3.2) |
| `js/scene/rigs_*.js`, `js/scene/wlen.js` | GENERATED, do not edit |
| `js/scene/smite_fx.js` | The Smite’s soft rays and screen flash, for `scene.js` and `freeroam.js`; `shafts`: the Judgement’s hard rays (`assets/fx/judgement_rays.webp`, made by `tools/fx_src/judgement_rays.py`), Free Roam only. Blinded enemies: `grope` in `fr_enemy.js`; Smite sizes and times: the Oracle kit in `fr_skills.js`. Active Shadow Step: `shadow`, `FR.SHADOW_*` there; hero entry `hidden` keeps enemies from targeting. Combo hit: shot flag `echo`. Oracle lance: hero flag `lance`, `LANCE` and `charge` in `fr_shots.js`, `assets/fx/lance_*.png`. Warden Taunt, Archer Rush: `taunt`, `rush` in `fr_combat.js`; enemy `tauntT`, `taunter` |
| `js/scene/scene.js` | Canvas scene `Scene` (3.1) |
| `js/core/debug.js` | Debug menu: `DEBUG` entries `[label, needs a run, action, class, group]`; a group is one fold-out |
| `js/core/loading.js` | `Loading`: the one cover `#loading` (in `index.html`, so it shows before any script; 12 s fallback for start-up). `booted(promise)` ends the start-up wait, `wait(promise, small)` is every later one (8 s limit; `small` = only the turning circle `#spin`), `busy()`. A look for one use only: `#loading[data-kind="boot"]` or `[data-kind="game"]`. `Sheets.keep(images, small)` unpacks effect sheets and frees every other one, `Sheets.warm(ctx)` (each frame) draws each new one once, draw with `Sheets.pic(img)`. Kept by `src`, so your effects and the companion's share one copy. Free Roam's list: `readySheets` in `freeroam.js` |
| `js/core/preload.js` | Loaded last. Ends the start-up wait (`Loading.booted`) when the main menu art is ready, then fetches portraits, tap art, backdrops and event item art two at a time. Trap: `scene.js` `tick` skips the scene while `body.home` (drawing it there made the menu and editor lag) |
| `js/core/touchfx.js` | Touch effect, loaded last: canvases `#fxFire` (WebGL flame shader, one scissored box per burst; 2D glow without WebGL) under `#fxFeather` (2D feathers, embers), both `pointer-events:none`. `touchFx.burst(x, y, size)` (1 = tap, less = drag trail), `touchFx.live()`. The frame loop runs only while something is alive. Save: `S.noTouchFx` (Settings checkbox `#touchFxOn`) |
| `css/*.css` | Landscape layout and new look; overrides the inline CSS. `#tabs` (the button row) shows only on the main menu; every other page has the back arrow in `#title` (`mainmenu.js`: Equip goes back to its hero screen, the hero screen to the cards, the rest to the main menu). **No top band:** off the run screens (`body:not(.run):not(.rest):not(.cut)`) `--bar` is 0, `#top` is transparent, `#title` floats and `.page` has `top:0`. **Trap:** anything at a page's top left must start at `--hbar` (the height of Back and the title) or lower; pages are not laid out from `--bar` |
| `assets/portraits/*.webp` | Cut-out hero portraits (from the `.jpg`). `alt/<name>.webp`: alternate art, listed in `ALT_ART` (`data/text.js`) |
| `assets/ui/region_<name>.webp` | Main menu backdrops, one per region (names in `REGION` and `WEBP`, `js/menus/lobby.js`); `assets/ui/lobby_hall.svg` is the fallback. A region outside `WEBP` would need a `.svg` of the same name |
| `assets/ui/abil_<ability key>.png`, `abil_<key>_5.png` | Ability icons (256 px): `eagleEye, shadowStep, ironResolve, smite`; the `_5` art shows at rank 5 (`abilPic(ab, rank)` in `data.js`) |

### 2e Old Adventure and fights
| File | Holds |
|---|---|
| `js/adventure/cards.js` | Card data and effects (3.7) |
| `js/adventure/abilities.js` | Hero ability hooks (3.4) |
| `js/adventure/combat.js` | Fights (3.4) |
| `js/adventure/fightdata.js` | Fight data window (3.4) |
| `js/adventure/levelup.js` | EXP, card offers, Cards window, Card Book (3.7) |
| `js/adventure/adventure.js` | Old Adventure: day planning, run flow, events, NPCs, rest, arc skills, Boss Challenge |
| `js/adventure/adv_debug.js` | Its Debug buttons (adds to `DEBUG`) |
| `js/core/boot.js` | Last script: sets street, title and hero when the Adventure files are absent |
| `js/adventure/encounters.js` | NPC roles, places, callbacks, Mythic altar, Valkyrie story (3.6) |
| `js/menus/bags.js` | Fruit and loot bags |
| `js/menus/expedition.js` | Gear expedition |
| `js/adventure/effects.js` | Effect strip |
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
- `tools/pack_rigs.py <roots>` (`RIGS` table, `--only=id`) writes `assets/heroes/`, `assets/creatures/`, `js/scene/rigs_*.js`.
- New creature: a `RIGS` line with its `type`, run the packer, add an `ENEMIES` entry.
- `drop=['Part']` in a `RIGS` line leaves parts out of the data.
- Corvin's source (`ph_raven`, folder `corvin`) names `Sword.png`; rename the lowercase file before packing.
- Each `RIGS` line sets `type` (`chibi`, `tiny`, `fourdir`); the packer asserts it and writes `RIGS[id].type`. NPC rigs are `chibi` [DRAFT].
- Logical anims: idle, walk, run, attack, throw, hurt, die, blink, taunt, jump (a rig may lack some).
- **TRAP:** part numbers follow the order animations first use parts. Add new animations at the END of `CAND` (or use `num=`) and diff output and PNGs before shipping.
- In game: ph_raven (hero, sword, own packed slash); ranger1-3; dark_oracle3 (hero, staff; automatic `WRIG` entry, tag `staff` in `WTAG`); satyr1-3, golem1-3, goblin, orc, ogre, boar ('Left' view); NPC only seer1, alchemist2, oracle1; valkyrie1 (runs, no fly).

**Weapon motions** (`xanims.js`, loads after `rigs_creatures.js`)
- `slash, draw, thrust, cast, throw` exist on every humanoid rig, built at load.
- Humanoid = `Rig.baseAt(id)` not null (its attack has Body, Left Arm, Left Hand; the Boar and NPCs don't).
- The packed `attack` is aliased as `draw` (rig has a Bow part) or `slash`; a packed `throw` is kept.
- The rest: `Rig.derive` from one pose of the attack (`Rig.baseAt`: weapon arm held forward) plus `XANIMS` keys (x forward, y up, ang; scaled by rig height / 250; a part's offset moves its bone). The .scml sources are not in the project.
- A new rig needs no motion work.
- **Trap:** one `XANIMS` key set serves chibi and tiny rigs (scaled by height only). [PLANNED] A separate tiny set where the chibi one looks wrong.
- Reach comes from turning the arm; sliding the shoulder far tears the arm off.
- Rigs without a SlashFX part get no slash arc.

**Motion masters** (GAME_DESIGN 5)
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
- `heroWeaponSpec(def)`: what `Rig.draw` gets for the hero, always in the hand. A chosen look comes from `heroLook(def)` (returns null until looks are built); else his ghost from `WGHOST` / `heroGhost` (own part, family design 1, or `assets/weapons/ghost_spear.png`). Null while a sheet loads.
- A hero's `shield` (HEROES) overrides his role's (`gearFams`).
- Fit `over: 'Part name'` draws the weapon right over that part, behind the body (Scout dagger: `Left Arm`). `top` = over everything; default = just under the hand.
- Thrown weapons (`proj: 'knife'`): `thrownPath` is the 0.4 s lob, `heroThrown(def)` the picture (held weapon, spinning unless spear; null = plain knife shape), used by `drawProj` in `scene.js`. Other projectiles fly 0.2 s on a small arch.
- The Equip page and its preview canvas are gone (6c). `Scene.preview` is still in `scene.js`, unused. The Character tab (`.tab[data-p=equip]`, name kept) opens `p-chars`. Pages built in JS are inserted before `#p-shop`.
- Portraits are `assets/portraits/<spr>.webp` (new art in 6c, about 1150 px tall, cropped to the picture); `shopkeeper_sundress.webp` is the ETC art; `shopkeeper_summer.webp` is a sticker only.
- Tap art: `js/data/tapart.js` (`TAP_ART`, `tapArt`, `tapShow`, `tapFade`, `pageBg` (`lobby.js`: page backdrops), `TAP_K` (scale for a tap picture on a taller canvas); `S.tapOn`, `S.tapMode`), files `assets/portraits/tap/`. `CG_ART` (`data.js`): full scenes, class `cg`. Shopkeeper stickers: `SHOP` in `js/menus/cardedit.js` (sticker hero id `shop`).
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

### 3.3 Run and save (`adventure.js`, `save.js`, `stats.js`, `ui.js`)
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
- Fight data window: `js/adventure/fightdata.js` (`fdDmg(t, e, dm, src, name)`, `fdAdd`, `fdBlock`, `S.fd`). A new source of damage or healing must report there; `heal(amt, p, kind)` already does.
- Speed: meters `st.hm / st.em`, `T.SPEED_ON`.

**Enemies**
- `makeEnemy, makeBoss, makePack`; HP / ATK from `dayStep`, `foeLv`, `T.ENEMY`, `FOE_ROLES` (`ENEMIES` and `STAGES[].boss` hold none).
- Boss data `STAGES[i].boss.abil` (`heavy, enrage, minions, cc`).
- Packs: `e.packUnits`; helpers `alive, aliveFoes, pickFoe, foeFs, reap`.

**Damage and effects**
- `reduce, reduceT, penOf, dealMul, DMG_COL`.
- Skills: `castSkill(e, p, st, id, opt)`. Options `pow, who, echo, triggered`; `tgs` exact targets, `tmul(t)` per-target multiplier, `only` the one enemy that gets status effects, `vamp` extra Spellvamp, `nolabel`.
- DOTs `addDot, tickDot`. Hero CC `heroCC` (every type sets `st.skip` and `st.ccName`; `CC_LOOK` name and colour).
- Enemy resistance `foeResist(t, 'stun' | 'eff')` (castSkill; Judgement rolls `eres` inline in `js/adventure/abilities.js`).
- Enemy effects `vulnLeft, paraLeft, blindLeft` on the enemy's status (`st` or `u.fs`), counted down by `tickDebuffs`; Blinded is a turn rule in the two attack loops of the enemy turn; `foeEffs()` lists them.
- Skill stats `skdmg, smdmg, smvamp`. A `STATS` row may have `add` (sheet shows stat plus those). `castSkill` multiplies by `1 + skdmg` (not for the Companion). Smite timer and Judgement guarantee: `run.flags.smite = {left, fail}`.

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
- `S.up[hero]` (`b` bought, `u` on; `lv` = `{ b, u, x }`: levels above 1, the same number, EXP toward the next; `S.mush` = mushrooms owned); `heroBase, upLocked`, `LV_MAX`; UI `renderUp` (ability only), `abRow, qx` (Growth page: `growth.js`). The Upgrade tab button stays in the markup, hidden, only so `openGrowth` can show the page; Back on the Growth page returns to the hero screen (`mainmenu.js`).
- Stat sheet: `statList` (rows, groups, gain over a base), `statSheet` (the compact sheet built from it), `statGains(el, was, up)` (gold gains of a sheet over another; Gear tab and Growth preview), `STATS`, `STAT_GROUPS`, `heroRaw` (a hero's own base stats; `heroBase` starts from it).
- Penetration row: `statList` merges `ppen` and `mpen` into one row `k:'pen'` (`PEN_S`, `r.pen = {p, m}`); `penCell(r)` builds its cells (class `cy` = both above 0: two `s.pv` values cross-fading, `PEN_T` s per cycle, every piece gets `penDelay()` so all start in phase). Each unit has `data-u` (`pp` / `pm`), read by `statGains`; the row's span carries `data-pp` / `data-pm`. CSS at the end of `landscape.css`. `statList` also hides Phys ATK or Magic Pwr when the build doesn't use it (`b.atype`, else inferred from atk / mp).
- `HEROES[]`: `id, role, name, spr, camp, fire, atkAnim, ranged, proj, info, base, sp, ab, cards, counters, fams, atkTune, legacy`.
- **Add a hero** (shared files, no file of his own; decisions first: GAME_DESIGN 2, New hero). [CONFIRMED] No old Adventure support (arc hooks, hero cards, camp pose). A placeholder being made playable keeps its id, moves from `PLACEHOLDERS` to `HEROES`, and may already have entries below.

  **To be playable**
  1. Rig: `RIGS` in `tools/pack_rigs.py`; portrait in `assets/portraits/`
  2. `HEROES` entry (`data/heroes.js`): `role` (in `ROLES`), `dom`, `spr`, `fams`, `base`, `sp`
  3. Kit (`freeroam/fr_skills.js`), picked by either `ab` (entry in `UP_ABILITY` with its `d` text, ranks buyable; icons `assets/ui/abil_<key>.png`, `_5`) or `skill` (the kit's `stat` and `build`, no buying yet)
  4. Weapon (`heroes/weapons.js`): `WGHOST` (empty slot); `WRIG` unless the rig is a chibi with a `Sword` part (added by itself)
  5. Attack: ranged: `proj` in `HEROES`, a new kind also in `KIND` (`fr_shots.js`); sword flipbook: `slashFx` + `SLASH` (`fr_shots.js`)
  6. `CPROF` for every costume (`data/profiles.js`; without it the Profile and Line tabs break); a new universe also `WORLDS`

  **Can come later** (missing = a default or an empty page)
  - Name and title: `PROFILE` (`data/roster.js`)
  - Stars: `STAR` (`menus/draw.js`, by costume id; missing = 3)
  - Portrait height: `BODY` (`menus/stature.js`, by picture name)
  - Region and map popup: `REGION` (`menus/lobby.js`), `HLORE` (`menus/worldmap.js`); a region outside `REGIONS` has no backdrop (the hall shows)
  - Mastery: `sp` keys in `UP_SPECIAL` and `STATS`
  - Potential and Attunement: `POT` (`heroes/potential.js`). `POT` is keyed by costume id; `potBase(h)` (the first costume) gives the permanent stat, so it may differ from the hero id. A costume without an entry can’t be attuned
  - Companion: `IDS` (`freeroam/fr_ally.js`), and `skill.ally` in the kit if he casts it
  - Collection recipes: `RECIPES` (`heroes/collection.js`)
  - No `slide` of his own: add the id to the slide list in `freeroam/fr_anims.js`

**Bags**
- Fruit bag `S.bag`: `addFood, findFood, renderBag, eatSel`. Loot bag `S.loot`: `addLoot, findLoot, renderLoot, lootAct`.

**Gear**
- `S.gear {bag, eq}`; `GEAR, GSTAT, gearStats, gearApply` (end of `heroBase`), `gearFams` (families from `HEROES[].fams`, the Shield or `ROLES[].off`, and `charm`).
- `gearUse, gearAdd, gearEquip, gearUnequip, gearUpgrade, gearDismantle, gearHome` (run end); screen `renderGear`.
- New item = a `GEAR` entry and icon.
- Pictures: `GEAR[id].pic` (head, armor, acc, boots, quiver, stone, bracer, emblem (Badge), tome, orb, charm) makes `gearIcon(id, r, o)` return `assets/items/gear/<pic>_<origin tier>.png`, else for a weapon or shield `held/<family>_<design>_<tier>.png` (`tools/gear_icons.py`). The `ic` svgs in that folder draw only the slot symbols (`gSlotSrc`). `tools/gear_sheets.py` cuts the art sheets (layout in its docstring).
- Values: main `gearMain(id, it, u)` from `GMAIN` x `GSHARE` / `GSHARE_DEF` x `GUP`; small `gearSmall(id, stat, r)` from `GSMALLV`. Second main `it.p` (`gearP`, `gearMainV`). `gearStats(it)` = main, second main (`m2: 1`), open small stats. An item's `main` in `GEAR` / `GCHARM` is only the stat key.
- Upgrade level `u` (written above 0): `gearCost(it)`, `gearUpgrade(h, sel)`; `GSTONE`, saves `S.stoneN, S.stoneS, S.shards, S.frags`. `GDIS`, `gearDismantle(i, j)`, `GFRAG`. UI `#gUp`, `#gDis`.
- `o` (only on items merged in older builds) picks the picture: `gearOrigin(it)`; `gearLook(it)` = 4 for a Legendary +5.
- `gearMigrate()` (called in `save.js` after the save loads): rarity 4 (old Magical) becomes Legendary +5.
- Small stats: `gearPool(id, m)`, `gearRoll(id, m)` (3 stats), `gearOpen(r)` (1 / 2 / 3), `GCHARM_X`. An item's `s` = its three small stats; `gearMinis` falls back to `GEAR[].mini` and maps older stats through `GCONV` without rewriting saves.
- Swaps: `gearSwap` (index -1 = second main), `gearSwapList`, `GSWAP`, currency `S.reforge`, UI `drawSwap`, `#gPick`.
- Bag entry `{ id, r, n: 1, c: [small stats], l?, ... }`: one item each (`gearNorm` splits old stacks).
- `gearAdd(id, r, n, o = r, d = 1, x = {})` rolls each copy unless `x.s` is given; `gearCopy(s, j)`, `gearEquip(h, i, j)`. Preset matching (`gSig`) ignores `u` and takes the most upgraded copy.
- Bag size: `equipSlots()`, `equipNext()`, `gearGrow()`, `GBAG_PRICE`, `S.eqBuy`, `T.EQUIP_SLOTS / EQUIP_STEP / EQUIP_MAX`, buttons `#gBuy` (Gear tab) and `#bBuy` (Bag). Copy list = `.gcp` buttons in the item window.
- Regen / Ally heal: stats `rgn` / `ahl` (`HERO_BASE`, `STATS`), applied in `fightCore` at each round start.
- Drops: `GEAR_DROP, gearDropPool, rollGear` (`GDESIGNS`), `findGear`.
- Items and stacks carry `d` (design), written only above 1; read with `gearD`; `gearDesignTxt`. Older saves may still hold `a`; nothing reads it.
- Loot ids `gearLootId(id, r, d, m)`, all registered at load (`v` = a variant); `gearMigrate` converts older ids. The item window draws the design (`drawGearPic`, `#gPic`).
- Expedition: `S.exp, expSend, expFound, expCollect, heroAway`; Drop pool view `expPoolHtml`.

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
- Arc skills: `ARCSK, S.asks, renderArcSkills (Skills page: `#skRail`, `#skHero`, `#arcPanel`; `skSel`), arcPick, markStrike`; Ward `st.shield` + `Scene.heroShield`.
- Companion: `ALLIES.meadow, run.comp, compTurn, syncComp`.
- Boss Challenge (`adventure.js`): `chal, arcNow, bossChallenge, chalMenu, rollChalCards, CHAL_SKIP, chalForced, S.chalBak`.
- Effects: `EFFECTS` entry + a line in `heroEffs` / `foeEffs`; `renderEffs`, `#effBar`.
- Gear tab: `gearDraw(h)`, `gearpage.js`.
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
- Tools: `pack_rigs.py` (uses `scml_bake.py`), `pack_weapons.py`, `ghost_spear.py` (Warden's lengthened spear picture), `fx_sheet.py`, `corvin/slash_fit.py` (Corvin's slash box from his blade tip, with a swing strip; usage at its top), `smoke.py`, `coop_test.py`, `release_diff.py`, `balance.py`, `run_sim.py`, `damage_test.py`, `hero_test.py`, `gear_sheets.py`, `card_sim.js` (OUTDATED, don't update until rebuilt), old tests in `tools/adventure/` (out of date).
- **Smoke:** `python3 tools/smoke.py` (own server, about 20 s). `--hero ID`, `--full` (about 3.5 min), `--save F`, `--compare F`. New stat rule: add to `SCENARIOS`; new ability: `LABELS`.
- **Two-player test:** `python3 tools/coop_test.py` (options at its top; under 5 min): host and friend in one page over a fake Firebase, covering join, camp, waves and stage. Run it when any of those change. A new database call in the game goes into its `MOCK`.
- **Free Roam sim:** `python3 tools/fr_sim.py` (options at its top; drives `FreeRoam._test.step` with a bot; results in `docs/SIM_LOG.md`). The other sims run only the old Adventure.
- **Damage test** (targets that can't die): `python3 tools/damage_test.py`.
- **Hero comparison:** `python3 tools/hero_test.py` (results in `docs/SIM_LOG.md`).
- **Whole-run sim:** `python3 tools/run_sim.py` (options at its top; results in `docs/SIM_LOG.md`).
- **Balance sim:** `python3 tools/balance.py` (options in docstring; about 1 min per arc at 100 fights per cell).
  - Real `fight()` in headless Chromium with `wait`, `Scene.approach / attack` and `gainXp` replaced (a fight takes 3-15 ms; a level-up would open the card picker and hang).
  - One hero vs one enemy at full HP; no cards, gear, allies or intro. Builds base / core / max and `sNaM` ladder (specials N, ability rank M; `--builds ladder`) at the arc's level cap. `--kinds`: normal d1 / mid, elite, boss.
  - Seeded: `--save F` then `--compare F` shows only real changes; `tools/balance_baseline.json` is the saved table.
  - **Traps:** reset `run.flags` (Smite timer) and set `S.arc` before debug 'Max all heroes' (the cap reads it).
- **Tests:** `tools/smoke.py` (Playwright, 812×375) starts its own server.
- **Test traps:** wrap async calls in `page.evaluate` so it doesn't wait; never `pkill -f "http.server ..."`; use timeouts; `file://` needs `--allow-file-access-from-files`.
- JS lines are long: `grep -n`, then `sed -n a,bp | cut -c1-300`. Edit in batches with asserted replacements. Combine screenshots into one cropped sheet.
- Something invisible: check for a 404 file first. Rig parts load on the first `Rig.draw`: draw once, wait about 1.5 s, draw again for screenshots.
