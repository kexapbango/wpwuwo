# Wanderblade — README FIRST (read all of it first)

**Current build: 6a** (`VER = '6a'`). Next: `docs/ROADMAP.md`.

**Personal project:** the user is the only player; not a kids' game. Darker, mature themes are fine (GAME_DESIGN 1).

## Files (one fact lives in one file)
- `README_FIRST.md`: how to work.
- `docs/ROADMAP.md`: built, next, delayed.
- `docs/GAME_DESIGN.md`: rules, numbers, decisions.
- `docs/ARCHITECTURE.md`: system → file → code, assets, tools.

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
   - Card change: update the ledger (GAME_DESIGN 7.4).
   - Update the "Current build" line.
5. **Changelog:** short player-facing lines in `CHANGELOG` (`js/data.js`), newest first.
6. **Deliver** the full project ZIP and an exact CHANGED / NEW / DELETED list (`python3 tools/release_diff.py <previous zip>`).
7. In-game descriptions: GAME_DESIGN 11.
8. **Original art:** keep each hero's and creature's look and weapon. Extend or fix, never swap.

## Writing docs (HARD RULE)
- Current state only, one fact in one place. Replace old lines.
- Say what it is or does, in as few words as stay clear.
- No history, step names (except upcoming ones in ROADMAP), quotes, anecdotes or discussion examples.
- Exception: `docs/SIM_LOG.md` keeps sim history; add each `tools/run_sim.py` run that informs a decision.
- A reason or a "does not" only if someone would likely get it wrong without it.
- GAME_DESIGN: rules and numbers. ARCHITECTURE: system, file, function names, traps. ROADMAP: what's next.
- Before delivering, cut what isn't needed from your new lines and the sections you touched.

## How the user works
- Uploads files by hand from an Android phone to a private GitHub repo: the file list must be exact and complete. No changed-files ZIP unless asked.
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
