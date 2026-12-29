# Brown Dust 2 reference numbers

Read from the user's screenshots. What the game uses is in GAME_DESIGN 5 and 6. ATK rows also apply to Magic ATK.

## Gear main stats (lowest craft tier, +0)
| Stat | N | R | SR | UR |
|---|---|---|---|---|
| ATK | 7 | 7 | 13 | 18 |
| ATK % | 5 | 5 | 8.75 | 12.5 |
| DEF, Magic Resist % | 1.5 | 1.5 | 2.62 | 4.5 |
| Crit rate % | 1.66 | 1.66 | 2.91 | 4.16 |
| Crit DMG % | 10 | 10 | 17.5 | 25 |
| HP (UR only) | | | | 135 |
| HP % (UR only) | | | | 15 |

- The craft screen's top roll is twice these.
- N has one main stat; R and SR add a random second; UR items have two fixed.
- Slots: weapon, armor, helmet, accessory, gloves.

## UR items (two main stats)
- Weapons: Evil Dragon's Blade ATK + Crit DMG; Hammer of Thunder ATK + ATK %; Peerless Javelin ATK + ATK; Travel God's Friend Magic ATK + Crit DMG; Eye of the Destroyer Magic ATK + Magic ATK %; Demon's Forbidden Book Magic ATK + Magic ATK.
- Armor and helmets: DEF or Magic Resist, plus the same again, HP or HP %. Armor: Invulnerable Armor, Scale of the Sea God, Immortal Golden Armor, Fiend Guard, Death's Shroud, Hellfire Robe. Helmets: Helm of Carnage, Undefeated Glory, Helm of Death, Radiant Wisdom, Solar Brilliance, Crown of Galaxy.
- Accessories: Warmth of the Brazier, Pinnacle of Aesthetics, Promise of Harmony (Crit rate + Crit rate, HP, HP %); Venomous Touch, Ring of the Lake, Charming Gaze (Crit DMG + Crit DMG, HP, HP %).
- Gloves: Rebellion ATK % + Crit rate; God-King's Silver Arm ATK % + ATK %; Prime Authority ATK % + ATK; Ring of Fury Magic ATK % + Crit rate; Shackle of Treachery Magic ATK % + Magic ATK %; Dragon Scale's Protection Magic ATK % + Magic ATK.

## Upgrade, refinement, small stats
- +9 raises the main stats; small stats open at +3, +6, +9.
- Refinement score 1-24 after +9, value from the lowest-tier base:
  - ATK, HP, DEF, Resist: base x (1.4 + score / 15).
  - ATK %, Crit rate, Crit DMG: base x (1.4032 + 0.0672 x score).
  - Both give 3x at 24. Exception: R flat ATK is 25 at score 15 (base 7).
- Small stats and the second main can be re-rolled.
- Small stat samples, lowest tier:

  | Stat | N | R | SR | UR |
  |---|---|---|---|---|
  | HP | 12 | 16 | 28 | 48 |
  | HP % | 1.35 | 1.8 | 3.15 | 5.4 |
  | ATK | 1 | 2 | 4 | 6 |
  | ATK % | 1.35 | 1.8 | 3.15 | 4.5 |
  | DEF, Resist % | 0.54 | 0.72 | 1.26 | 2.16 |
  | Crit rate % | 0.45 | 0.6 | 1.05 | 1.5 |
  | Crit DMG % | 2.7 | 3.6 | 6.3 | 9 |

- Signature hero gear has an extra special stat (one UR: ATK 45%).

## Hero totals (Lv. 100, no gear)
| Hero | Base ATK / HP | Total ATK / HP |
|---|---|---|
| Nekyndalia (magic attacker) | 407 / 1,323 | 1,046 / 2,818 |
| Mamonir (tank) | 99 / 5,145 | 239 / 11,475 |

- Geared attackers: about 2,000-2,500 ATK. Without gear: frequent attackers about 800, average about 1,000, up to 1,200; supports about 400; tanks about 200 with high HP; some ATK scales with HP.
- Collection buff: ATK, Magic ATK, HP up to 80%.
  - Character 0.24; groups 0.48, 0.72. 5-star costume: owned 0.12, +1 0.24, +3 0.36, +5 0.48.
  - Gear with 0-3 stars: N 0.04 / 0.08 / 0.12 / 0.16; UR 0.16 / 0.32 / 0.48 / 0.64.
  - Collection item HP 0.25; recipe HP 0.75.
- Deadeye (Nekyndalia's costume) bonding stats: Magic ATK 52% (nodes 4 x 7.1, 2 x 11.8), Crit DMG 28.4% (2 x 14.2), Wind DMG 30% (2 x 15).
- Her small shared nodes: 4 x 1.3% Magic ATK, outside the 52%.
- Her Awakening: HP 243, Magic ATK 34, Magic Resist 8% (10 upgrades each); center, not taken: Magic ATK 12%, Wind DMG 10%.
- Totals fit (base + flat) x (1 + %): Mamonir (99 + 34) x 1.8 = 239; Nekyndalia (407 + 34) x (1 + 0.8 + 0.52 + 0.052) = 1,046.

## Level curve (Lv. 1 / 50 / 100)
- HP = level 1 x (level + 5) / 6; ATK = level 1 x (level + 10) / 11.
| Hero | ATK | HP |
|---|---|---|
| Nekyndalia | 40 / 222 / 407 | 75 / 693 / 1,323 |
| Mamonir | 9 / 54 / 99 | 294 / 2,695 / 5,145 |
| Wilhelmina | 31 / 174 / 319 | 133 / 1,221 / 2,331 |

## Re-roll pools (R magic weapon, Knight's Staff)
- Second main: Magic ATK, Magic ATK %, Crit DMG %.
- Small stat: HP, HP %, Magic ATK, Magic ATK %, DEF %, Magic Resist %, Crit rate %, Crit DMG %.
- The current stat can't roll again; all others are equally likely. Cost: 2,500 gold.

## Refinement samples (main stats after +9)
| Item | Score | Values |
|---|---|---|
| R weapon | 15 | ATK 25, Crit DMG 24.02% |
| SR weapon | 15 | ATK 31, Crit DMG 42.28% |
| UR weapon | 17 | ATK 45, Crit DMG 63.64% |
| UR weapon | 15 | ATK 43, ATK % 30.14 |

- One refine attempt: R 40 gold + 5 ingredients; UR 80 gold + 30 ingredients.

## Other bonding stats (totals)
| Hero | Bonding stats |
|---|---|
| Mamonir | 564 (label hidden, likely HP), Magic Resist 13.4% |
| Wilhelmina | ATK 28.4% (label partly hidden), Magic Resist 8.4%, a DMG stat 75.6% (label hidden) |
