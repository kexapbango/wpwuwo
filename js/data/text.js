// Data: art lists, portrait(), glossary, keyword colours. (Part of the old js/data.js; the files load in the order set in index.html.)
// In-game changelog (newest first): { v: version label, lines: short plain player words }
// Portrait art. A name in ALT_ART has an alternate at assets/portraits/alt/<name>.webp, shown when Settings > Alternate art (18+) is on; every other name shows its original.
const CG_ART = ['ph_blood2'];      // full scenes with their own background: fill the screen
const ALT_ART = ['ph_fox', 'ph_ronin2'];
const portrait = n => `assets/portraits/${typeof S !== 'undefined' && S && S.altArt && ALT_ART.includes(n) ? 'alt/' : ''}${n}.webp?v=${VER}`;
const artSync = () => ['bKeep', 'sKeep'].forEach(id => { const el = document.getElementById(id); if (el) el.src = portrait('shopkeeper'); });      // the two shopkeeper images are in the markup

// Glossary: longer explanations of game terms, grouped under umbrella entries.
const GLOSSARY = [      // [umbrella, colour, [[section, text, colour], ...]]: related terms share one entry; a text holds several <p>
  ['Domains', 'm', [
    ['Domain', 'What a hero\'s or enemy\'s power acts on. Matter: shaping substances (earth, water, air, metal, acid). Biology: living things and what happens to them (bodies, healing, disease, decay, death, undead, mind). Electromagnetism: charge, magnetism and light. Mechanics: motion and impact (projectiles, shockwaves, sound). Energy & Thermodynamics: heat and cold. Spacetime: space, time, gravity, the void and portals. A hero can have two domains; some have none. Magic is not a domain, it is a damage type.', 'm'],
    ['Domain matchup', 'Each domain beats one other: Energy & Thermodynamics beats Biology, Biology beats Matter, Matter beats Mechanics, Mechanics beats Electromagnetism, Electromagnetism beats Spacetime, Spacetime beats Energy & Thermodynamics. A hit on the domain it beats does 50% more damage; a hit from the domain that beats you does 50% less. Two domains multiply, so a weakness and a resist cancel. Nothing is immune. A ▲ next to a damage number means more than a neutral hit, a ▼ less. A fighter with no domain takes and deals normal damage.', 'm'],
    ['Domain DMG and Domain Resist', 'Domain DMG adds damage dealt while the attacker has a domain; Domain Resist cuts damage taken from an attacker that has one (up to 90%). Both work on top of the domain matchup, so a weakness is just a multiplier, never a negative stat. Burn, poison and Thorns ignore domains.', 'm'],
  ]],
  ['Damage types', 'r', [
    ['Physical and Magical', 'The two damage types. Physical damage is cut by Physical DEF, magical damage by Magical DEF.', 'r'],
    ['Hybrid', 'Uses both Physical and Magical at once: both attacks, both defenses or both penetrations.', 'r'],
    ['ATK and Magic Power', 'ATK is the attack of physical heroes, Magic Power the attack of magical heroes. Skills use whichever is higher.', 'r'],
    ['Penetration', 'Ignores part of the enemy DEF. Physical Penetration works on physical damage, Magic Penetration on magical.', 'r'],
  ]],
  ['Defense', 'b', [
    ['DEF', 'Cuts the damage you take by DEF / (DEF + K). K grows every arc, so the same DEF blocks less later; your core upgrades keep you up with it.', 'b'],
    ['Damage Reduction', 'Takes a percent off every hit after DEF. Sources stack with diminishing returns and never go above 80%.', 'b'],
    ['Block', 'A chance to halve a hit.', 'b'],
    ['Evasion', 'A chance to avoid a hit completely, up to 55%.', 'y'],
    ['Threat', 'The higher it is, the more enemy attacks are aimed at that unit instead of its teammates.', 'b'],
  ]],
  ['Crowd control', 'y', [
    ['Stunned', 'The unit loses its next turn. Resilience can resist it.', 'y'],
    ['Frozen', 'The unit loses its next turn. Resilience cannot stop it.', 'b'],
    ['Suppressed', 'The unit loses its next turn. Resilience cannot stop it.', 'm'],
    ['Resilience', 'A chance to resist being stunned. Sources stack with diminishing returns, never above 80%. Frozen and Suppressed ignore it. Enemies have it too, and bosses a lot.', 'b'],
  ]],
  ['Damage over time', 'm', [
    ['Burning', 'Takes a percent of its max HP every round. Up to 5 stacks, half on bosses.', 'r'],
    ['Corvin’s burn', 'Each stack takes 6% of his ATK as magic damage every second for 4 s; a new stack restarts the time. Up to 5 stacks; a hit on 5 stacks bursts them: the whole burn at once, and 20% of it on enemies close by.', 'r'],
    ['Poisoned', 'Takes a percent of its max HP every round. Up to 5 stacks, half on bosses.', 'g'],
    ['Damage rules', 'Magic DEF reduces it, Magic Penetration applies, it never crits.', 'm'],
  ]],
  ['Debuffs', 'r', [
    ['Slowed', 'The enemy\'s attacks do less damage for a few of its turns.', 'b'],
    ['Exposed', 'The enemy takes 20% more damage from your skills (not from basic attacks).', 'r'],
    ['Paralyzed', 'The enemy deals 20% less damage and has 20% less Speed.', 'y'],
    ['Blinded', 'At the start of each of its turns the enemy has a 40% chance to be unable to attack: no attack and no combo. Skills and abilities still work, and your Evasion still applies when it does attack.', 'y'],
    ['Effect Resistance', 'A chance for an enemy to resist each other debuff you put on it: Burning, Poisoned, Slowed, Exposed, Paralyzed and Blinded. Rolled for each effect on its own. Bosses have a lot.', 'b'],
  ]],
  ['Offense', 'y', [
    ['Crit and Crit damage', 'Crit is the chance to land a critical hit. Crit damage is how much damage that hit does (200% = double).', 'y'],
    ['Combo', 'A chance to attack again right after a hit, up to the hero combo limit.', 'y'],
  ]],
  ['Healing and shields', 'g', [
    ['Shield', 'Absorbs damage before your HP does. It lasts until the fight ends.', 'g'],
    ['Lifesteal and Spellvamp', 'Lifesteal heals you for a share of your basic attack damage, Spellvamp for a share of your skill damage. Both are capped at 20%.', 'g'],
  ]],
  ['Combat flow', 'r', [
    ['Attack Speed', 'How often your basic attack can be used in Free Roam. 100% is one attack every 0.6 s.', 'r'],
    ['Movement Speed', 'How fast you walk (100 is normal). In the old Adventure it is also the turn order: each round the faster side gains its speed divided by the other side\'s, and acts once for every whole point, keeping the rest for later rounds (1.5 gives 1, 2, 1, 2 actions). Never more than 2 actions a round. An action is a full turn of hits and combos; skills and every-Nth-round effects count rounds, not actions.', 'r'],
    ['Round', 'One round is your turn (your hits, combos and allies) followed by the enemy turn. Skills that trigger every few rounds count these.', 'r'],
  ]],
  ['Smite', 'm', [
    ['Smite', 'His strike from the sky, every 3 rounds, before his normal attack. It counts as a skill, so skill damage, Spellvamp and Penetration apply to it. The main enemy takes the full hit and is stunned for a turn; every other enemy takes 75% of it, or 50% when three stand. If the enemy dies first, the next strike waits for the next fight.', 'm'],
    ['Judgement Smite', '30% of Smites, at every rank, with no extra damage of its own. Before the hit lands, the main enemy becomes Exposed, Paralyzed and Blinded for 2 of its turns, so Exposed raises the Smite itself. The stunned turn counts as the first of the two. At rank 5, a Smite that is not a Judgement Smite makes the next one certain, and the count carries through the whole run; and a Judgement Smite also Paralyzes, Blinds and Exposes the other enemies for 1 turn, with no stun.', 'y'],
    ['Smite bonuses', 'Skill dmg is added to every skill. Smite dmg includes it and adds a bonus for the Smite; Judgement dmg includes both and adds a bonus for the Judgement Smite. The stat sheet shows these totals. Smite vamp works the same way with Spellvamp.', 'r'],
  ]],
  ['Growth and skills', 'y', [
    ['Mastery and Character special', 'Mastery holds a hero\'s own stats: three arms of 5 nodes, bought with coins. The Character special is a hero ability with ranks 0 to 5.', 'y'],
    ['Arc skill', 'A permanent skill won by clearing an arc. You can use one at a time, and pick its variant in the Skills tab between adventures.', 'g'],
    ['Mythic cards', 'A Mythic is a rule-breaker with a hard cost. Every adventure has a black altar on one hidden day: pay its price and choose one of three. Each further Mythic comes from another altar the next day with a chance that halves every time (50%, then 25%, then 12.5%); a failed roll ends it. Mythics take no card slot and there is no limit. The next price is higher for each Mythic you hold. Leaving the altar does not lose it: it waits further down the road.', 'y'],
  ]],
  ['Gear and Expedition', 'g', [
    ['Gear', 'Six slots: weapon, off-hand, head, armor, boots, accessory. Each item adds a small bonus to your stats. Change it on the hero\'s Gear tab between runs.', 'y'],
    ['Upgrade', 'Raises an item\'s main stat, up to +5. Common and Rare use Normal Stones, Epic and Legendary use Superior Stones. +1 to +5 cost 1, 2, 3, 4 and 5 stones; +5 is three times the +0 value. A Legendary also needs 1 Aether Shard for +5. Small stats are not upgraded.', 'g'],
    ['Dismantle', 'Removes an item from the bag. Common gives 1 Normal Stone, Rare 2, Epic 1 Superior Stone, Legendary 2 Superior Stones and 1 Reforge fragment. 10 fragments make 1 Reforge Stone. Upgrade stones are not returned.', 'g'],
    ['Expedition', 'Send one hero out alone for an hour (also while the app is closed). He comes back with Ore and Timber, sometimes with gear (Drop pool shows the rates), but cannot adventure while he is away.', 'g'],
  ]],
];
// Keyword colours (Step 4d-6b): words in descriptions get their colour from the TEXT: damage / ATK red, DEF and blocking blue, healing green, crit and combo gold, magic purple.
const KW = [[/Physical DEF|Magical DEF|hybrid DEF|damage blocked|halve a hit|DEF|MDEF|block|Block/g, 'b'], [/crit damage|crit chance|crit|combo|Combo|Crit/g, 'y'], [/Magic Power|magic|Magic/g, 'm'], [/[Hh]eals?|healing|lifesteal|Lifesteal|Spellvamp|shield|Shield|max HP|HP/g, 'g'], [/lose \d+% max HP|Costs? \d+% (?:of current |max )HP|[Dd]amage|ATK|attack/g, 'r']];
const KW_RE = new RegExp('\\b(?:' + KW.map(k => k[0].source).join('|') + ')\\b', 'g'), kwCat = w => (KW.find(k => new RegExp('^(?:' + k[0].source + ')$').test(w)) || [])[1];
const kw = html => String(html).replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag ? tag : txt.replace(KW_RE, w => `<span class="kw ${kwCat(w)}">${w}</span>`));
