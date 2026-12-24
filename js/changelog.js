// Update notes shown on the Notifications page (js/inbox.js), newest first. Current series: one entry per build.
// Older series: one recap entry each (v = series number, t = title, recap = never marked new). Rule: README_FIRST, step 5.
const CHANGELOG = [
  { v: '9z', lines: [
    'Free Roam: your companion dashes out of danger, backs off when badly hurt, and comes to help when you are.',
    'Free Roam: fixed a companion stuttering beside you, and a ranged companion standing still under attack.',
  ] },
  { v: '9y', lines: [
    'Free Roam: the Forest Archer can be your companion. Command him with Follow, Attack or Hold, and swap to take control.',
    'Free Roam: the Heavy Goblin’s swing hits every hero in front of him.',
    'Free Roam: three quick dashes, then a 3 second wait.',
  ] },
  { v: '9x', lines: [
    'Free Roam Debug: set the level and tier of your hero and the Warden, and add or remove Goblins.',
  ] },
  { v: '9w', lines: [
    'Free Roam: take the Warden along with the Companion button. He fights on his own.',
    'Free Roam: enemies stick to a target. Hit one that is chasing and it turns on you; a fighting one takes 3 hits.',
  ] },
  { v: '9v', lines: [
    'Free Roam: the protection after a hit can only start once a second, so a crowd hurts more.',
  ] },
  { v: '9u', lines: [
    'Free Roam: Goblins press in all around you. Two attack at once, and all of them if you stay in the crowd.',
    'Free Roam: after a hit you pulse white, and nothing can hurt you for half a second.',
  ] },
  { v: '9t', lines: [
    'Free Roam: a group of five Goblins. About two attack at once while the others circle and wait.',
    'Free Roam: three new Goblins: a fast yellow one, a hard-hitting purple one and a big blue-grey one.',
    'Free Roam: the Enemy button switches between a group, one Goblin and still dummies.',
  ] },
  { v: '9s', lines: [
    'Free Roam: enemies face the right way, and their blow lands when the weapon comes down.',
    'Free Roam: instead of a \u201c!\u201d, an enemy about to strike holds his weapon up, leans back and glows red, then blinks white.',
  ] },
  { v: '9r', lines: [
    'Free Roam: a live enemy. It notices you, gives chase, shows a \u201c!\u201d before it strikes, and flinches when hit.',
    'Free Roam: nothing can hit you while you dash.',
    'Free Roam: enemies have their own numbers, in three tiers (Debug). The Enemy button switches back to still dummies.',
  ] },
  { v: '9q', lines: [
    'Free Roam: Hero, Stats and Debug buttons. Switch hero, and set dummy level (up to 100), HP and ATK multipliers, DEF and your own stats.',
  ] },
  { v: '9p', lines: [
    'Free Roam: arrows arc, knives fly flat and dip, the orb spins. Each has its own range.',
    'Free Roam: the Forest Archer shoots his own arrow, and the Scout throws the dagger he holds.',
    'Free Roam: a new spear thrust effect for the Blade Warden.',
    'Speed is now Movement Speed (walking). New stat: Attack Speed, also found on accessories.',
  ] },
  { v: '9o', lines: [
    'Free Roam: your hero fights with real stats, gear, growth and domains.',
    'Free Roam: hero abilities work. Smite is a button.',
    'Free Roam: enemy-strength practice dummies, with Hit back and HP x10 switches.',
  ] },
  { v: '9n', lines: [
    'Craft Gear: a forging scene with the armorer. Double tap to skip it.',
    'Fixed the Hand Axe picture.',
  ] },
  { v: '9m', lines: [
    'Craft Gear: pick an item, craft it with Ore, Timber and Gold, and see what you got.',
  ] },
  { v: '9l', lines: [
    'Collection: new Gear book look with slot icons, gear squares and round rarity icons.',
    'Collection: bonuses show stat icons.',
    'Fixed the ID card editor layout.',
  ] },
  { v: '9k', lines: [
    'Collection: simpler hero cards with stars, domain and name.',
  ] },
  { v: '9j', lines: [
    'Collection: the Costume book has 5, 4 and 3 star tabs, filters and search.',
    'Collection: the Character book has filters, search and icon tabs.',
    'Collection: the skill icon opens the costume window.',
  ] },
  { v: '9i', lines: [
    'Collection: Character and Costume books for your playable heroes.',
    'Collection: Gear, Collectibles and Recipes books now give a permanent bonus to ATK, Magic Power and HP.',
    'First recipe (a placeholder).',
  ] },
  { v: '9d', lines: [
    'Awakening: at level 100 engrave HP, ATK and DEF, then awaken the hero.',
    'The Growth, Awakening and Upgrade buttons are the same size.',
  ] },
  { v: '9c', lines: [
    'Info tab: your gear in an arc beside the hero, a skill button, and the domain icon next to the name.',
    'Costume Bonding is now Attunement.',
    'Stats: the gold bonus no longer counts hero levels.',
    '3rd Oracle: less Magic Power, more HP.',
  ] },
  { v: '9b', lines: [
    'Mastery: each hero\'s specials are now three arms of 5 nodes. Levels you bought became free nodes, and an odd level was refunded.',
    'Menu screens use the whole height: the empty band at the top is gone.',
  ] },
  { v: '9a', lines: [
    'Potential Liberation has a new look: a constellation for each domain, on a background in the domain\'s color.',
    'The tree now has 4 permanent and 10 bonding nodes. Coins spent on the old tree are refunded.',
    'Fixed the Bonding Stat block, the Costume Bonding window and the Liberate buttons on short screens.',
    'Debug: preview all constellations.',
  ] },
  { v: '8', t: 'Recap 8a to 8z', recap: true, lines: [
    'Gear: new stat values, upgrades to +5, dismantling for stones, and a second main stat on Legendaries.',
    'Legendaries: two named ones for every weapon and off-hand, with tinted placeholder pictures.',
    'Gear tab: sort, filter, lock, Compare, Select Gear, Upgrade All and a Preset button.',
    'Potential: unlock permanent and bonding stats with coins, and choose which costume to bond.',
    'Heroes: much higher base HP and ATK, shown at their own height. Enemies are not adjusted yet.',
    'Growth is level only. Specials and the ability are under the Costume tab, Upgrade.',
    'New heroes and costumes, with their own profiles and lines. Tap art changes some pictures.',
    'World Map: regions and hero popups. Painted region backdrops.',
    'Achievement: a new page with levels and titles.',
    'Character menu: one tap opens the hero screen; Set Active is there.',
    'Loading screen, less lag, and a touch effect you can turn off in Settings.',
    'Free Roam: a prototype beside Expedition.',
  ] },
  { v: '7', t: 'Recap 7a to 7z', recap: true, lines: [
    'Missions: Daily and Weekly tabs with a Section Reward, claim buttons and a banner when one is done.',
    'Events: a 30-day Login Event, a daily Event Mission that pays Event Tokens, and an Exchange Event to spend them.',
    'Music: a BGM page and a mini player on the main menu. The tracks are silent placeholders for now.',
    'Profile: ID Card, Info and Avatar tabs, a card editor, and a Standing Illustration screen for the main menu.',
    'Menu: an ETC page with Guide, Gift Code, Stats, Card Book and more.',
    'Domains: six domains replace the elements and change damage in fights. Enemies have them too.',
    'Bag: Goods, Gear, Costume and Collection pages with sorting and a large item window.',
    'Gear tab: Gear Presets, and a preview of stat changes before you equip.',
    'Heroes: a Growth Preview window, and new icons for rank 5 abilities.',
    'Shop: a list of goods with daily, weekly or monthly limits.',
    'Draw: tap to flip cards, with Auto, Skip and a Fortuna scene before a 5-star.',
    'Glossary: related terms are grouped into one entry each.',
  ] },
  { v: '6', t: 'Recap 6a to 6z', recap: true, lines: [
    'Main menu: your hero in front of their home region, with Draw, Collection, Mission, Event, Mail and Notifications.',
    'Draw: get costumes with Fortune Cookies or Scrap. Duplicates become Golden Souls.',
    'Mail and Notifications: rewards arrive by mail, and updates are listed on their own page.',
    'Heroes: new locked heroes and costumes, each with Skill, Profile and Line tabs.',
    'Growth: hero level comes from EXP. Feed mushrooms to level up.',
    'Hero screen: Info, Costume and Gear tabs, with Auto Equip, Remove All and a Stats page.',
    'Look: new dark screens for the menus, windows, Shop, Skills and Settings.',
    'Settings: Alternate art (18+), off by default.',
  ] },
  { v: '5', t: 'Recap 5a to 5z', recap: true, lines: [
    'Screen: the game plays sideways, with a new main menu and Character menu.',
    'Heroes: the 3rd Oracle joins, and heroes show the weapon they hold.',
    'Gear: six slots, drops in the adventure, Expedition, small stats you can swap with Reforge Stones, and a bag you can expand.',
    'Cards: many new Skill, Unique and Mythic cards, a black altar and the Hourglass.',
    'Enemies: levels, roles and groups that grow stronger each day, with Resilience and Effect Resistance.',
    'Fights: Fight data charts, and buffs that add their percentages together.',
    'Loot: junk and keepsakes from fights, to sell or scrap.',
    'Adventure and Boss Challenge are turned off for now. Debug can turn Adventure on.',
  ] },
];
