# Wanderblade — README FIRST (read all of this file, not all the docs)

**Current build: 13s** (`VER = '13s'`). Before zipping, run `python3 tools/artlist.py` (the offline copy reads `art-files.json`). Next: `docs/ROADMAP.md`.

**Personal project:** the user is the only player; not a kids' game. Darker, mature themes are fine (GAME_DESIGN 1).

## Reading map (one fact lives in one file)
Each long doc starts with a map. Read the map, then only the sections the task needs (`grep -n "^##" docs/FILE.md`).

| Task | Read |
|---|---|
| What's next, open items, play-checks | `docs/ROADMAP.md` |
| Where code lives, traps, tools | `docs/ARCHITECTURE.md`: 1, then the file or system |
| Heroes, stats, damage, combat, economy, UI text, gear, domains, growth | `docs/GAME_DESIGN.md` |
| Free Roam: controls, enemies, companion, skills | `docs/FREEROAM.md` (plus GAME_DESIGN 2-4 for stats) |
| Adding a hero | `docs/GAME_DESIGN.md` 2 (New hero), then `docs/ARCHITECTURE.md` 3.5 (Add a hero) |
| Menu screens | `docs/UI.md` |
| World, people, regions, later arcs | `docs/LORE.md` |
| Old Adventure (only when asked): runs, cards, arc skills, NPCs, story | `docs/ADVENTURE.md` |
| Brown Dust 2 numbers | `docs/BD2_REFERENCE.md` |
| Past sim runs | `docs/SIM_LOG.md` |

## Old Adventure (kept, off)
**HARD RULE:** ignore everything Adventure-related (code, docs, tools, checks) unless the user explicitly asks for it: don't read, run, change or test it. All of it is in `js/adventure/`. Nothing outside that folder may need it: a shared piece goes in `js/`, and an optional call from outside is guarded with `typeof`. Assets stay shared.

## Every step
1. **HARD RULE:** change no code, doc or zip until the user says **GO**, including small fixes and your own mistakes. "Don't start yet" or "discuss only" overrides the rest of the message.
2. **Test code changes:** `node --check` each file in `js/`, then `python3 tools/smoke.py` once before delivering (ARCHITECTURE 5).
   - New stat rule: add a scenario line. One-off check: throwaway script, report the numbers.
   - `--hero ID`: a hero's ability changed. `--full`: wide or risky change. `--save` / `--compare`: refactor.
   - No test for docs-only changes. No balance sims unless asked. The user judges feel and visuals.
3. **Version:** bump `VER` and the `?v=` strings on code releases. A very small change joins the current changelog entry; still bump if the user needs to see it on the phone.
4. **Update the docs:**
   - `grep` all docs for every changed name and number; fix each line.
   - Record every decision and open question from the chat ([CONFIRMED], [DRAFT], [OPEN]) and tell the user what you added.
   - Update the "Current build" line.
5. **Changelog** (`js/data/changelog.js`): short player-facing lines, newest first.
   - Current series (`10a` to `10z`): one entry per build.
   - On the first build of a new series, merge the previous series into one recap entry (`recap: true`): one line per topic, only what is still true in the game, no debug, fix or replaced lines.
6. **Deliver** the full project ZIP and an exact CHANGED / NEW / DELETED list (`python3 tools/release_diff.py <previous zip>`).
7. In-game descriptions: GAME_DESIGN 8. A skill reads as its button (cooldown, effect), then one `Passive:` line for each part that works by itself. Say what it does.
8. **Screens:** every menu page uses the whole height, with no reserved band at the top. Keep only the top left clear of Back and the title (`--hbar`, ARCHITECTURE 2), and check new screens at 812x375.
   - Every menu screen keeps a 7% side gap (`--sg`). Never widen or enlarge elements just to fill space.
9. **Original art:** keep each hero's and creature's look and weapon. Extend or fix, never swap.
10. **Big effect sheets:** never let one unpack for the first time during play. Prepare it behind the shared loading screen, keep only what the current fight can use, free the rest (ARCHITECTURE: `js/core/loading.js`). State the unpacked size (width × height × 4 bytes) of every new sheet.

**Free Roam size:** new characters, enemies and effects use character size. Big area skills stay at full size, art and hit area together (FREEROAM 1).

## Writing docs (HARD RULE)
- Current state only, one fact in one place. Replace old lines.
- Say what it is or does, in as few words as stay clear.
- No history, step names (except upcoming ones in ROADMAP), quotes, anecdotes or discussion examples.
- Exception: `docs/SIM_LOG.md` keeps sim history; add each `tools/run_sim.py` run that informs a decision.
- A reason or a "does not" only if someone would likely get it wrong without it.
- Design docs: rules and numbers. ARCHITECTURE: system, file, function names, traps. ROADMAP: only what is not done.
- When a step is built: remove it from ROADMAP; keep only what is left and one play-check line. Delete a play-check line once the user has tried it.
- A new or renamed section: update that doc's map.
- Before delivering, cut what isn't needed from your new lines and the sections you touched.

## How the user works
- Don't add your own design choices to a build without asking first.
- Explain mechanics simply, with a short example or timeline.
- Uploads to a private GitHub repo from an Android phone with Termux. The DELETED list matters: unzipping over the repo keeps old files. No changed-files ZIP unless asked.
- **A discussion is not work.** Answer from the docs and what you know; open files only if needed. Clear fix: describe it and wait. One question at most.
- Answer first, short; details only if needed.
- Discuss significant design decisions first. Don't ask about normal game defaults.
- 1-2 features per step. If you offered to split, split.
- "Go with your suggestions": do it, mark those picks [DRAFT] and name them.
- Rough is fine, but it must work. Note small cosmetic issues in one line.
- Systems before balancing; mark numbers as placeholders.
- Stat explanations stay technical (no "effective HP" or simplified percentages).
- Keep working features working. Don't rewrite unrelated systems.
- **New system = own JS file** (ARCHITECTURE 1). Moving old code is its own step.
- Keep assets in folders (no big base64 blobs); inspect only what the step needs. Enemies are live rigs only.
