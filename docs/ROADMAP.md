# Wanderblade — ROADMAP (each step waits for GO)

**Built** (rules in GAME_DESIGN): cards, heroes and abilities (incl. the 3rd Oracle), gear (drops, expedition, small stats, Magical), weapon art and motions, fit screen, Boss Challenge, bags, enemy levels, roles and packs, the day curve, sim tools.

## Decided (built unless marked)
- **Damage order:** Archer, Oracle, Scout, Warden. Warden is the only tank. Oracle: control, average elsewhere. Group damage: Scout.
- **Oracle:** no more changes until played (SIM_LOG runs 6 and 7). Knobs if needed: splash length, base Magic Power.
- **Archer:** no buff for now (charged-shot crit idea and "no normal-shot crits" parked). [OPEN] stop offering him crit chance cards.
- **Watch when playing:** Archer and Oracle are close at mid (about 5% apart); rank 5 Oracle changes little in the numbers.

## Next (hero rework; hero levels built). Detail: GAME_DESIGN 16
1. Enemy levels and roles: built, waiting for a play-check.
**Full UI redesign for landscape (steps 2-8, GAME_DESIGN 17):**
2. **Base and main menu:** built, waiting for a play-check. Adventure and Boss Challenge are off until the new adventure mode (Debug turns them on).
3. **Character menu:** hero cards, one tap opens the hero screen, double fast tap makes the hero active, no rail on any page: built, waiting for a play-check.
4. **Selected hero screen:** hero list, Info tab, Costume tab and the Growth page (opened from the bottom-right button; the main menu's Upgrade button is gone) built, waiting for a play-check. To do: Gear tab (equipped gear around the hero; then the Equip gear button and the Equip page go), lore, region backgrounds, special icons.
5. **Bag and gear windows:** Bag screen (Items, gear bag) replaces the Upgrade button on the main menu; gear windows.
6. **Adventure view:** road, talk, rest, final day.
7. **Battle:** panel, cards, loot.
8. **Everything else:** Shop with its shopkeeper, Skills, menu windows, then fit screen and debug.

9. **Elements.**
10. **Gear rework.**

**Planned, no steps yet:** a new adventure mode (GAME_DESIGN 15).

## After the rework
1. **Play-check the balance** (Arc 1 geared clears far above the bare 50% target; Arcs 2 and 3 are not simulated).
2. **Arc 1:** real enemy pools, boss abilities (a stun every N rounds), more mirrored enemy stats (evasion, Damage Reduction, crit, penetration, Physical / Magical DEF).
3. **Hero gaps:** Scout's Shadow Step weak in Arc 3; Warden's Iron Resolve does nothing in Arc 3 below rank 5.
4. **Encounter book:** text first (description, story, stats, unlocked when met), then pictures, then fixed encounter pools per arc.
5. **Small:** Loaded Dice's "Miss!" is confusing; heroes have no Effect Resistance.

## Notes for later (not steps; ideas to revisit, nothing built)
- **EXP by day, not by arc:**
  - A fight's EXP grows with the day (like enemy strength). A fight gives at most one level; the leftover carries over.
  - Other sources (events, NPCs) can give EXP too. Do not force 9 card slots.
  - Draft target: about level 8 at the boss on average (7 cards), lucky runs 10+. Per fight: day 1 about 17, day 3 about 52, day 5 about 87.
  - Risk: a 3-day arc only reaches level 4 or 5.
  - Today: EXP x 30 / (arc days - 0.5), the same all arc, so day 1 can give 1 to 2 levels.
- **Boss ATK x 0.75:** Boar King 15 to 11.3, Ogre Chief 40.5 to 30.4, Stone Colossus 66 to 49.5. The heavy blow and enrage stay.

## Also open
- **Balance sim:** widen `tools/balance.py` (cards, gear).
- **New hero:** another whenever the user wants one.
- **Magical follow-ups:** how Aether Shards and Reforge Stones are earned in the game (debug only now), and whether Mythic gear is ever built.
- **Weapon specials:** wait for the user's art picks.

- **Polish, always last** (needs new assets): spear thrust effect, arrow and orb flight, slash arc for rigs without a SlashFX part (GAME_DESIGN 12), fancier slash for natural Epic / Legendary.
- The user has a few more points to mention: ask at the next discussion.

## Later, user decides when
- Shop (not designed) and a use for scrap. Mini stat swapping comes with the shop.
- Rebuild `tools/card_sim.js`; update `tools/test_*.py`.
- Clean up remaining in-game wording (GAME_DESIGN 11).
- DR-bypass cards.
- Stat modifier layer: re-check stat card balance (percentages add); max HP, speed and "damage blocked" cards are outside it; should per-round buffs show on the effect strip only?
- **True damage** [CONFIRMED, not built]: a damage type for bosses and enemy skills. Ignores DEF and Damage Reduction; flat or % of HP. "Unavoidable" (ignores Evasion and Block) is separate. Burn / poison are not true damage.

## Ideas
- Abilities on natural Epic, Legendary and Mythic weapons.
- Event-only Mythic gear.
- Gear items for later arcs (growth is built, items are missing).
- Arc 2 and Arc 3 (GAME_DESIGN 13); their bosses must be harder (GAME_DESIGN 7.5).
- "Hunter" hero that converts crit damage into crit rate.

## Placeholders to replace
- Goblin rig used by the Meadow Companion and the Stray card.
