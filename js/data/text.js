// Data: art lists, portrait(), glossary, keyword colours. (Part of the old js/data.js; the files load in the order set in index.html.)
// In-game changelog (newest first): { v: version label, lines: short plain player words }
// Portrait art. A name in ALT_ART has an alternate at assets/portraits/alt/<name>.webp, shown when Settings > Alternate art (18+) is on; every other name shows its original.
const CG_ART = ['ph_blood2'];      // full scenes with their own background: fill the screen
const ALT_ART = ['ph_fox', 'ph_ronin2'];
const portrait = n => `assets/portraits/${typeof S !== 'undefined' && S && S.altArt && ALT_ART.includes(n) ? 'alt/' : ''}${n}.webp?v=${VER}`;
const artSync = () => ['bKeep', 'sKeep'].forEach(id => { const el = document.getElementById(id); if (el) el.src = portrait('shopkeeper'); });      // the two shopkeeper images are in the markup

// Glossary: longer explanations of game terms, grouped under umbrella entries.
const GLOSSARY = [      // [umbrella, colour, [[section, text, colour], ...]]: related terms share one entry; a text holds several <p>
  ['Fighting', 'r', [
    ['Fight', 'Ends after 5 seconds with no hits. Bonuses that last “until the fight ends” reset then.', 'r'],
    ['Dash', 'You can’t be hit while dashing, and it cancels your attack. After 3 quick dashes, wait 3 seconds.', 'y'],
    ['Safe moment', 'After you are hit, you can’t be hit again for half a second. Your hero fades white while it lasts.', 'b'],
    ['Ambush', 'Hit an enemy that hasn’t noticed you: 50% more damage, and it staggers. Walk up from behind and it won’t hear you.', 'y'],
    ['Parry', 'Against the Boar King. Attack just as the white flash shows: he is stunned for 3 seconds and takes 50% more damage. Works on his heavy swing, charge and cleaver.', 'y'],
    ['Knocked out', 'At 0 HP you get back up after 3 seconds with full HP.', 'g'],
  ]],
  ['Companion', 'g', [
    ['Commands', '<b>Follow</b>: guards you. <b>Attack</b>: goes after enemies and starts fights. <b>Hold</b>: guards the spot where you gave the order.', 'g'],
    ['Swap', 'Take control of your companion. Your hero becomes the companion.', 'g'],
  ]],
  ['Attacks', 'y', [
    ['Crit', 'A chance to hit harder. Crit damage is the extra: +100% means double damage.', 'y'],
    ['Combo', 'A chance to hit again right away, for half the damage.', 'y'],
    ['Attack Speed', 'How fast you attack. 100% is normal; each weapon has its own pace.', 'r'],
    ['Movement Speed', 'How fast you walk and run. 100% is normal.', 'b'],
  ]],
  ['Damage types', 'r', [
    ['Physical and Magical', 'DEF blocks Physical damage. Magical DEF blocks Magical damage.', 'r'],
    ['Hybrid', 'Half Physical, half Magical.', 'm'],
    ['ATK and Magic Power', 'ATK powers physical heroes, Magic Power powers magical ones.', 'r'],
    ['Penetration', 'Ignores part of the enemy’s DEF. 40% Penetration turns 10% DEF into 6%.', 'r'],
  ]],
  ['Defense', 'b', [
    ['DEF', 'The part of each hit that is blocked. 20% DEF turns a 100 hit into 80. The most is 90%.', 'b'],
    ['Damage Reduction', 'Cuts every hit again, after DEF. The most is 90%.', 'b'],
    ['Block', 'A chance to take only half of a hit.', 'b'],
    ['Evasion', 'A chance to take nothing from a hit. Accuracy lowers it.', 'y'],
    ['Thorns', 'Sends part of the damage you take back at the attacker.', 'r'],
    ['Threat', 'When an enemy notices two heroes at once, it goes for the one with more Threat.', 'b'],
  ]],
  ['Healing', 'g', [
    ['Lifesteal and Spellvamp', 'Heal from the damage you deal: Lifesteal from basic attacks, Spellvamp from skills. The most is 20% each.', 'g'],
    ['Regen', 'Heals part of your max HP every 1.5 seconds during a fight.', 'g'],
  ]],
  ['Control effects', 'y', [
    ['Stunned', 'Can’t act. A stun also stops an attack being wound up.', 'y'],
    ['Slowed', 'Walks and recovers from attacks more slowly. Up to 50%.', 'b'],
    ['Taunted', 'Must go after the hero who taunted it.', 'r'],
    ['Resilience', 'A chance for an enemy to resist a stun.', 'b'],
    ['On bosses', 'Control effects last half as long.', 'm'],
  ]],
  ['Debuffs', 'm', [
    ['Exposed', 'Takes 20% more damage from skills.', 'r'],
    ['Paralyzed', 'Deals 20% less damage, and walks and recovers 20% slower.', 'y'],
    ['Blinded', 'Loses track of you and swings where it guesses you are. 40% of its hits miss.', 'y'],
    ['Burning', 'Corvin’s burn. Each stack deals 6% of his ATK as magic damage every second for 4 seconds, and a new stack restarts the time. Hitting an enemy with 5 stacks makes them burst: all that burn at once, plus 20% of it to enemies close by.', 'r'],
    ['Effect Resistance', 'A chance for an enemy to resist Exposed, Paralyzed, Blinded or a burn stack.', 'b'],
  ]],
  ['Domains', 'm', [
    ['Domain', 'The kind of force behind a fighter’s power. Some have two, some have none.<br><b>Matter</b>: earth, water, air, metal.<br><b>Biology</b>: living things, healing, decay, death, mind.<br><b>Electromagnetism</b>: lightning, magnetism, light.<br><b>Mechanics</b>: impact, projectiles, shockwaves.<br><b>Energy & Thermodynamics</b>: heat and cold.<br><b>Spacetime</b>: space, time, gravity, portals.', 'm'],
    ['Matchups', 'Each beats the next: Energy & Thermodynamics → Biology → Matter → Mechanics → Electromagnetism → Spacetime → Energy & Thermodynamics.<br>Hitting the one you beat: 50% more damage (▲). Hitting the one that beats you: 50% less (▼). No domain: normal damage.', 'm'],
    ['Domain DMG and Resist', 'Extra damage dealt, or less damage taken, on top of the matchup.', 'm'],
  ]],
  ['Smite', 'm', [
    ['Smite', 'The 3rd Oracle’s skill. It lands where the enemy stood, so it can miss one that walks away. Enemies at the edge get half the effect.', 'm'],
    ['Judgement Smite', 'A stronger Smite that happens by chance: double damage, wider area, and it Exposes, Paralyzes and Blinds.', 'y'],
    ['Smite bonuses', 'Smite DMG on the stat sheet already includes Skill DMG. Smite vamp includes Spellvamp.', 'r'],
  ]],
  ['Growth', 'y', [
    ['Mastery', 'A hero’s own stat upgrades: three branches of 5 steps, bought with coins.', 'y'],
    ['Ability', 'A hero’s own skill and passives, from rank 1 to 5, bought with coins.', 'y'],
  ]],
  ['Gear and Expedition', 'g', [
    ['Gear', 'Six slots: weapon, off-hand, head, armor, boots, accessory. Each item adds to your stats. Change it on the hero’s Gear tab.', 'y'],
    ['Upgrade', 'Raises an item’s main stat, up to +5 (three times its +0 value). It costs 1 to 5 stones per step: Normal Stones for Common and Rare, Superior Stones for Epic and Legendary. A Legendary also needs 1 Aether Shard for +5.', 'g'],
    ['Dismantle', 'Breaks an item into stones. Common: 1 Normal. Rare: 2 Normal. Epic: 1 Superior. Legendary: 2 Superior and 1 Reforge fragment (10 make a Reforge Stone).', 'g'],
    ['Expedition', 'Send a hero out for an hour, even with the app closed. He brings back Ore, Timber and sometimes gear.', 'g'],
  ]],
];
// Keyword colours (Step 4d-6b): words in descriptions get their colour from the TEXT: damage / ATK red, DEF and blocking blue, healing green, crit and combo gold, magic purple.
const KW = [[/Physical DEF|Magical DEF|hybrid DEF|damage blocked|halve a hit|DEF|MDEF|block|Block/g, 'b'], [/crit damage|crit chance|crit|combo|Combo|Crit/g, 'y'], [/Magic Power|magic|Magic/g, 'm'], [/[Hh]eals?|healing|lifesteal|Lifesteal|Spellvamp|shield|Shield|max HP|HP/g, 'g'], [/lose \d+% max HP|Costs? \d+% (?:of current |max )HP|[Dd]amage|ATK|attack/g, 'r']];
const KW_RE = new RegExp('\\b(?:' + KW.map(k => k[0].source).join('|') + ')\\b', 'g'), kwCat = w => (KW.find(k => new RegExp('^(?:' + k[0].source + ')$').test(w)) || [])[1];
const kw = html => String(html).replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => tag ? tag : txt.replace(KW_RE, w => `<span class="kw ${kwCat(w)}">${w}</span>`));
