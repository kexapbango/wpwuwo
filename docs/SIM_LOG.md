# Sim log
History on purpose (the one exception to "no history" in docs): what each run measured and what changed after it. Newest first. % of runs, Arc 1.

## 11: new Scout, 3-star starters (build 11f, `tools/fr_sim.py --n 10`)
Same method as run 10. Changed before the run: Shadow Step rebuilt, the three starters at 3-star HP and ATK, no DEF for non-tanks. The bot now hides on still targets too. Cells: ability rank 1 / 3 / 5.

| Hero | dps one | dps pack of 5 | dps spread 5 | group clear s | down in clear % | kills in 60 s |
|---|---|---|---|---|---|---|
| Archer | 61 / 66 / 83 | 61 / 66 / 83 | 62 / 67 / 86 | 28 / 25 / 19 | 100 / 100 / 80 | 13 / 14 / 18 |
| Scout | 46 / 47 / 62 | 40 / 40 / 47 | 39 / 39 / 38 | 64 / 50 / 49 | 100 / 90 / 100 | 6 / 6 / 6 |
| Warden | 13 / 13 / 13 | 39 / 39 / 39 | 15 / 15 / 15 | 43 / 42 / 39 | 100 / 100 / 0 | 11 / 12 / 14 |

- Changed after the run: nothing.

## 10: Free Roam, today's stats (build 11d, `tools/fr_sim.py --def0 --n 20`)
Level 1, no gear or growth, no companion, bot player (no dashing). DEF 0 for non-tanks in the test only. Each cell: ability rank 1 / 3 / 5, skill used.

| Hero | dps one | dps pack of 5 | dps spread 5 | group clear s | down in clear % | kills in 60 s |
|---|---|---|---|---|---|---|
| Archer | 108 / 118 / 148 | 108 / 118 / 148 | 109 / 119 / 154 | 13 / 12 / 9 | 5 / 0 / 0 | 23 / 26 / 34 |
| Scout | 39 / 39 / 39 | 39 / 39 / 39 | 40 / 40 / 40 | 34 / 31 / 24 | 100 / 95 / 40 | 10 / 11 / 14 |
| Warden | 17 / 17 / 17 | 52 / 52 / 52 | 19 / 19 / 19 | 36 / 34 / 31 | 0 / 0 / 0 | 15 / 15 / 17 |
| Oracle | 59 / 62 / 68 | 92 / 106 / 141 | 63 / 66 / 78 | 17 / 15 / 11 | 40 / 20 / 0 | 21 / 23 / 28 |
| Corvin | 61 / 64 / 66 | 248 / 261 / 269 | 57 / 59 / 61 | 13 / 12 / 11 | 0 / 0 / 0 | 36 / 38 / 49 |

- Without the skill button (rank 5, dps one / pack): Archer 127 / 127, Scout 39 / 39, Warden 15 / 43, Oracle 49 / 49, Corvin 50 / 132.
- Changed after the run: nothing.

## 9: enemy levels and roles (build 5w, n = 100 per cell, Arc 1; clear % before -> after)
Archer normal 37 -> 34, geared 91 -> 96; Scout 30 -> 39, 90 -> 88; Warden 14 -> 12, 82 -> 83; Oracle 19 -> 18, 93 -> 93. All within sampling noise at this n. Arcs 2 and 3 not simulated (their enemies hit softer now).

## 8: whole runs after the Oracle changes (build 5u, `tools/run_sim.py`, 300 runs per cell, boss HP 300%)
Archers / Scout / Warden / Oracle. Same method as run 3.

**Bare hero reaches the boss** (target 50%)

| Enemy ATK | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| 0.75 | 45 | 41 | 32 | 38 |
| 0.6 | 52 | 49 | 37 | 41 |

**Full clear**

| Setup | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| early, ATK 0.75 | 83 | 77 | 62 | 82 |
| early, ATK 0.6 | 84 | 78 | 69 | 80 |
| early + Common gear, ATK 0.75 | 92 | 89 | 77 | 90 |
| early + Common gear, ATK 0.6 | 92 | 89 | 79 | 88 |

- Run 3 (before the Oracle change, ATK 0.75): bare reach 43 / 45 / 24 / 35, early 82 / 77 / 63 / 88, geared 92 / 85 / 78 / 94. The Oracle lost about 4 to 6 points of clear rate; the others moved within noise (about 5 points).
- Changed after the run: nothing yet. ATK stays 0.75.

## 7: Oracle rank 5 splash, Exposed skill-only, Blinded 40% (build 5u, `tools/damage_test.py`, 60 fights per cell)
Oracle, 5t -> 5u. `dead` = damage dealt before the hero falls against three enemies, `alive` = rounds he lasts (30 at most); stopped = % of enemy attacks stopped. Others (Archer / Scout / Warden) after.

| Build | one, 30 | three, 30 | dead | alive | stopped one / three % |
|---|---|---|---|---|---|
| base | 574 -> 580 | 586 -> 583 | - -> 51 | - -> 3 | 0 / 0 -> 0 / 0 |
| starter | 1252 -> 1233 | 1638 -> 1635 | - -> 203 | - -> 4 | 29 / 14 -> 28 / 13 |
| mid | 1704 -> 1661 | 2344 -> 2332 | - -> 340 | - -> 5 | 29 / 14 -> 28 / 14 |
| max | 3051 -> 2976 | 4429 -> 4422 | - -> 1049 | - -> 7 | 33 / 21 -> 30 / 19 |

| Build | Archer / Scout / Warden: dead | alive |
|---|---|---|
| base | 65 / 53 / 40 | 3 / 4 / 5 |
| starter | 158 / 170 / 117 | 4 / 5 / 8 |
| mid | 230 / 307 / 208 | 4 / 7 / 11 |
| max | 649 / 1599 / 863 | 5 / 11 / 30 |

- Checked in game: at rank 5 the other enemies do get Exposed, Paralyzed and Blinded for 1 turn.
- Changed after the run: nothing yet.

## 6: Oracle change (build 5t: Smite 150-250%, base Magic Power 18; `tools/damage_test.py`, 60 fights per cell)
Before -> after, Oracle. Others: Archer / Scout / Warden after. Stopped = % of enemy attacks evaded, immune, stunned or blinded.

| Build | one, 30 rounds | three, 30 | stopped one / three % | Others one, 30 | Others three, 30 | Others stopped one % |
|---|---|---|---|---|---|---|
| base | 644 -> 574 | 643 -> 586 | 0 / 0 | 716 / 500 / 237 | 713 / 506 / 238 | 0 / 15 / 0 |
| starter | 1560 -> 1252 | 2122 -> 1638 | 29 / 14 | 1340 / 837 / 361 | 1365 / 1024 / 439 | 0 / 21 / 0 |
| mid | 2081 -> 1704 | 2993 -> 2344 | 29 / 14 | 1786 / 1149 / 456 | 1808 / 1514 / 608 | 0 / 27 / 0 |
| max | 3736 -> 3051 | 5595 -> 4429 | 33 / 21 | 3621 / 2573 / 644 | 3602 / 4649 / 891 | 0 / 40 / 0 |

- Changed after the run: nothing yet.

## 5: damage test, heroes before the Archer / Oracle changes (build 5s, `tools/damage_test.py`, 60 fights per cell)
Each cell: Archer / Scout / Warden / Oracle. No cards, no gear.

| Build | one, 10 rounds | one, 30 | three, 30 | heavy: HP lost, 30 | blocked | healed | rounds survived |
|---|---|---|---|---|---|---|---|
| base | 253 / 173 / 83 / 230 | 708 / 503 / 237 / 647 | 711 / 510 / 238 / 643 | 1060 / 897 / 845 / 1053 | 57 / 48 / 266 / 70 | 0 / 0 / 0 / 0 | 3 / 4 / 5 / 2 |
| starter | 474 / 287 / 126 / 544 | 1345 / 844 / 361 / 1571 | 1359 / 1023 / 438 / 2127 | 1051 / 830 / 775 / 703 | 63 / 50 / 328 / 51 | 0 / 0 / 108 / 11 | 3 / 5 / 9 / 5 |
| mid | 627 / 383 / 160 / 725 | 1802 / 1135 / 456 / 2080 | 1819 / 1533 / 607 / 2996 | 1040 / 746 / 719 / 690 | 67 / 48 / 400 / 53 | 0 / 0 / 149 / 29 | 4 / 6 / 11 / 5 |
| max | 1272 / 901 / 225 / 1312 | 3618 / 2617 / 643 / 3742 | 3600 / 4567 / 889 / 5575 | 1033 / 622 / 601 / 628 | 78 / 47 / 510 / 56 | 0 / 0 / 384 / 126 | 5 / 10 / 40 / 10 |

- Changed after the run: nothing yet.

## 4: hero test (build 5o, `tools/hero_test.py`; no game change)
What each number means: top of the tool. Each cell: Archer / Scout / Warden / Oracle.

**No cards**

| Arc, build | dmg | tank | single | group | long |
|---|---|---|---|---|---|
| 1 mid | 61 / 39 / 14 / 70 | 7 / 10 / 18 / 9 | 2.5 / 2.6 / 2.4 / 3.3 | 0.9 / 1.1 / 0.8 / 1.2 | 1.3 / 1.3 / 1.1 / 1.7 |
| 1 max | 123 / 86 / 20 / 129 | 8 / 16 / 81 / 17 | 4.4 / 4.8 / 6.5 / 5.5 | 1.6 / 2.3 / 1.8 / 2.1 | 2.1 / 2.5 / 3.0 / 3.3 |
| 2 mid | 106 / 66 / 27 / 123 | 5 / 6 / 13 / 6 | 1.9 / 2.0 / 1.9 / 2.5 | 0.7 / 0.8 / 0.7 / 0.9 | 1.0 / 1.0 / 0.8 / 1.3 |
| 2 max | 189 / 134 / 34 / 198 | 6 / 10 / 55 / 8 | 3.3 / 3.5 / 4.9 / 3.7 | 1.1 / 1.5 / 1.3 / 1.3 | 1.4 / 1.7 / 2.1 / 2.1 |
| 3 mid | 151 / 95 / 38 / 176 | 4 / 6 / 12 / 6 | 1.8 / 1.9 / 1.8 / 2.3 | 0.6 / 0.7 / 0.6 / 0.8 | 0.9 / 0.9 / 0.8 / 1.2 |
| 3 max | 258 / 177 / 47 / 260 | 5 / 9 / 52 / 7 | 2.8 / 3.0 / 4.5 / 3.2 | 0.9 / 1.3 / 1.2 / 1.2 | 1.3 / 1.5 / 2.1 / 1.9 |

**8 random cards**

| Arc, build | dmg | tank | single | group | long |
|---|---|---|---|---|---|
| 1 mid | 111 / 73 / 37 / 114 | 8 / 13 / 22 / 13 | 4.2 / 4.2 / 4.1 / 5.4 | 1.5 / 1.6 / 1.5 / 1.9 | 2.2 / 2.2 / 2.0 / 2.9 |
| 1 max | 197 / 139 / 46 / 183 | 12 / 20 / 115 / 39 | 6.5 / 7.4 / 10.6 / 8.5 | 2.4 / 3.2 / 3.2 / 3.1 | 3.5 / 4.0 / 5.5 / 5.5 |
| 2 mid | 178 / 121 / 53 / 213 | 6 / 10 / 19 / 7 | 3.1 / 3.1 / 3.3 / 3.8 | 1.1 / 1.2 / 1.2 / 1.4 | 1.7 / 1.7 / 1.5 / 2.2 |
| 2 max | 371 / 215 / 88 / 335 | 6 / 13 / 74 / 15 | 4.6 / 5.3 / 8.0 / 6.1 | 1.7 / 2.2 / 2.3 / 2.1 | 2.3 / 2.6 / 4.5 / 3.5 |
| 3 mid | 299 / 194 / 79 / 329 | 5 / 10 / 16 / 7 | 3.0 / 2.9 / 3.1 / 3.6 | 1.0 / 1.1 / 1.1 / 1.3 | 1.5 / 1.6 / 1.5 / 1.9 |
| 3 max | 486 / 278 / 105 / 404 | 6 / 11 / 98 / 12 | 4.1 / 4.6 / 7.2 / 4.7 | 1.4 / 1.8 / 2.2 / 1.8 | 2.0 / 2.0 / 4.6 / 3.0 |

- Changed after the run: nothing.

## 3: more packs, fewer elites (build 5o, 300 runs per cell)
Planned fights: single 70%, pack 20%, elite 10%. Enemy ATK 0.75, boss HP 300%.

| % of runs | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| bare reaches the boss | 43 | 45 | 24 | 35 |
| early full clear | 82 | 77 | 63 | 88 |
| geared full clear | 92 | 85 | 78 | 94 |

## 2: levels and a geared setup (build 5m, `tools/run_sim.py`, 300 runs per cell)
Changed before the run: EXP scaled to arc length (`T.XP_ARC` 30). Setups and player choices: see the top of `tools/run_sim.py`.

**Reaches the boss** (bare target: 50%)
| Setup | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| bare, ATK 0.75 | 47 | 41 | 31 | 40 |
| bare, ATK 0.6 | 51 | 51 | 34 | 47 |
| early, ATK 0.75 | 100 | 100 | 99 | 99 |
| early, ATK 0.6 | 100 | 100 | 99 | 100 |
| geared, ATK 0.75 | 100 | 100 | 100 | 99 |
| geared, ATK 0.6 | 100 | 100 | 99 | 100 |

**Full clear** (boss HP 200%)
| Setup | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| bare, ATK 0.75 | 0 | 0 | 0 | 0 |
| bare, ATK 0.6 | 0 | 0 | 0 | 0 |
| early, ATK 0.75 | 92 | 91 | 86 | 96 |
| early, ATK 0.6 | 94 | 91 | 83 | 96 |
| geared, ATK 0.75 | 97 | 97 | 91 | 96 |
| geared, ATK 0.6 | 98 | 94 | 91 | 99 |

**Full clear, boss HP 300%, ATK 0.75**
| Setup | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| early | 76 | 83 | 69 | 87 |
| geared | 91 | 88 | 79 | 96 |

- Level at the boss about 10 to 11 on average, top 5% of runs 13 to 15; 8.3 to 8.5 of the 9 card slots filled.
- 88 to 95% of early / geared runs ended with a Mythic (paying half the visits; the altar comes back).
- Changed after the run (5n): boss HP to 300 / 450 / 600% for Arcs 1 / 2 / 3; enemy ATK stays 0.75. Arcs 2 and 3 not simulated.

## 1: first day-by-day run (build 5l, temporary script, 300 to 500 runs per cell)
No gear, random card picks, about level 4 at the boss. Full clear, boss HP 200% / 300%.

| Setup | Archer | Scout | Warden | Oracle |
|---|---|---|---|---|
| bare | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| normal | 12 / 4 | 9 / 3 | 2 / 1 | 6 / 3 |
| early | 50 / 24 | 53 / 30 | 34 / 10 | 69 / 45 |
| max | 98 / 95 | 100 / 98 | 100 / 100 | 100 / 98 |

- Bare reached the boss: 34 / 37 / 22 / 32%.
- Changed after the run: EXP raised (run 2).
