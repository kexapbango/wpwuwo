// Update notes shown on the Notifications page (js/inbox.js), newest first. Current series: one entry per build.
// Older series: one recap entry each (v = series number, t = title, recap = never marked new). Rule: README_FIRST, step 5.
const CHANGELOG = [
  { v: '13t', lines: ['New hero: Mimic, a 4-star Fighter. His skill, Mastery and Potential come later.'] },
  { v: '13s', lines: ['The game can be installed as an app and opened without a connection. Settings shows when the offline copy is ready.'] },
  { v: '13r', lines: ['Free Roam: Attack, Skill and Dash sink, flash and send out a ring in your hero’s colour when you tap them.'] },
  { v: '13q', lines: [
    'Free Roam: new analog stick, and every hero has his own attack button. Corvin’s turns red with his pink sword.',
    'Settings: Button opacity for the analog stick and the attack button.',
  ] },
  { v: '13p', lines: [
    'Fixed: the main menu could lose its buttons after leaving Free Roam.',
    'Fixed: the game could ask which save to keep although only this phone had saved.',
  ] },
  { v: '13o', lines: [
    'Damage numbers now add up per attack and per skill. Change it in Settings.',
    'The parry burst is bigger, shows in front of your hero, and replaces the "Parry!" word.',
  ] },
  { v: '13n', lines: [
    'Music is now one playlist that keeps playing wherever you are.',
    'The music button is a ball you can drag anywhere: tap to mute or unmute, double tap for the next song.',
  ] },
  { v: '13m', lines: ['Free Roam effects: chicks over stunned enemies, mist around the hidden Knife Scout, a heal tick on the Blade Warden, and a new parry warning flash and parry burst.'] },
  { v: '13l', lines: ['Free Roam: enemy effects show as icons, not words. Slowed and Taunted now show too, and the Boar King shows his.'] },
  { v: '13k', lines: ['Two new tracks: Violet Overload for Free Roam boss fights and Calle del Olvido for the World Map.'] },
  { v: '13j', lines: [
    'Music: five tracks. The home theme, Shop and Bag, Free Roam, a battle theme and a credits theme.',
    'Outside the main menu, swipe in from the right edge for a music on / off button. Drag it anywhere; it hides against the nearest edge as a faint tab.',
  ] },
  { v: '13h', lines: ['Glossary rewritten for Free Roam in simpler words, with new entries for fighting and companions.'] },
  { v: '13g', lines: ['Free Roam: pick your hero and companion from character cards. One button now gives the companion’s command: tap to change it.'] },
  { v: '13f', lines: ['Free Roam Debug: skill cooldowns and numbers, enemy speed, reach and notice range, dash speed and length, and Reset tab.'] },
  { v: '13e', lines: ['Free Roam Debug: new look, headings, a Companion tab and many more stats.', 'Accuracy now cuts enemy Evasion (no enemy has Evasion yet).', 'Ally heal removed.'] },
  { v: '13d', lines: [
    'Free Roam Debug is sorted into tabs, with new settings for the Boar King and the waves.',
  ] },
  { v: '13c', lines: [
    'Behind the scenes: stats are now defined in one place. Heroes and numbers are unchanged.',
  ] },
  { v: '13b', lines: [
    'DEF is now a plain percentage. Movement Speed shows as a percentage and gear gives much less of it. Iron Resolve adds at most 30%.',
  ] },
  { v: '13a', lines: [
    'DEF, Magic DEF and damage reduction from different sources now add up (DEF and Magic DEF at most 90%).',
    'Free Roam damage numbers are red for physical and purple for magic, with much clearer criticals.',
  ] },
  { v: '12z', lines: [
    'Free Roam: new hero bar, joystick and buttons, a boss bar at the top, and the same menu in two-player, where the friend can change hero.',
  ] },
  { v: '12y', lines: [
    'Free Roam: tidier controls with icons; Menu opens a small panel over the game.',
  ] },
  { v: '12x', lines: [
    'Free Roam loads hero and enemy art first, hides the main menu while you play, and has a Menu button to bring it back.',
  ] },
  { v: '12w', lines: [
    'Boar King: longer reach, a catch slash, a cleaver that hits out and back and returns when parried, a fiercer rage and marks that fill up.',
  ] },
  { v: '12v', lines: [
    'The Boar King now waits at the end of the stage and comes after the last wave.',
    'He charges and throws less often, so he chases you more.',
  ] },
  { v: '12u', lines: [
    'Attack and skill effects are prepared during loading; changing hero or companion in Free Roam shows a small circle.',
    'Debug: enemies in the Performance test die and come back.',
  ] },
  { v: '12t', lines: [
    'Debug: the Performance test now attacks and casts, and the Live readout also catches short stutters.',
  ] },
  { v: '12s', lines: [
    'Debug: Live readout shows FPS while you play and keeps the three worst moments.',
  ] },
  { v: '12r', lines: [
    'Debug: Performance test in Free Roam lists the FPS with one thing switched off at a time.',
  ] },
  { v: '12q', lines: [
    'Free Roam: the Boar King now charges and throws his cleaver. Both can be dodged or parried.',
    'Free Roam: below 30% HP he gets angry: faster, with shorter pauses.',
  ] },
  { v: '12p', lines: [
    'Free Roam: the Boar King is bigger and sometimes leans in and runs at you.',
    'Free Roam: arrows, knives and orbs passing behind a character are now hidden behind them.',
  ] },
  { v: '12o', lines: [
    'Free Roam: a new Enemy setting, boss: the Boar King. Attack in the white flash to parry his heavy swing.',
    'Free Roam: a Corvin pillar now damages a boss, without pulling him.',
  ] },
  { v: '12n', lines: [
    'Free Roam: a new Enemy setting, stage: walk the road through three unaware groups, some on patrol.',
    'Free Roam, two players: fixed walking enemies not animating properly for the friend.',
  ] },
  { v: '12m', lines: [
    'Free Roam: the Heavy Goblin is now an Ogre.',
    'Free Roam, two players: the friend now sees the wave number and the warning arrow.',
  ] },
  { v: '12l', lines: [
    'Free Roam: a new Enemy setting, waves: three waves from the front, both sides, then a pincer.',
    'Free Roam: the fast and hard Goblins are now a Satyr Raider and a Satyr Brute.',
  ] },
  { v: '12k', lines: [
    'Free Roam: a new Enemy setting, camp. Enemies are unaware until they see you in front or hear you running behind.',
    'Free Roam: hit an unaware enemy for an ambush: more damage and a stagger.',
  ] },
  { v: '12j', lines: [
    'Arcs are gone from the main menu, Records, Achievements and the Guide.',
    'Arc skills now sit in ETC and show only while Adventure is on.',
    'Music: the battle themes are renamed.',
  ] },
  { v: '12i', lines: [
    'Shop: now also sells every currency and material, at test prices.',
  ] },
  { v: '12h', lines: [
    'Weapon and shield tiles now show their real look: design and rarity.',
    'Equipping a weapon no longer changes what your hero holds. Each hero keeps their own weapon.',
  ] },
  { v: '12g', lines: [
    'Gear no longer has an Arc: one rarity table for every drop, and weapons and shields drop in all 8 designs.',
    'Gear expedition: each trip now brings Ore and Timber, sometimes with gear. New Drop pool button shows what can drop and the rates.',
  ] },
  { v: '12f', lines: [
    'Free Roam: dashing now cancels your attack.',
    'Free Roam Debug: try any melee weapon on a melee hero.',
  ] },
  { v: '12e', lines: [
    'Free Roam: each melee weapon now has its own reach, area, speed and damage. The Blade Warden\u2019s spear reaches much further, in a thinner line, a little slower.',
  ] },
  { v: '12d', lines: [
    'Free Roam: a melee companion\u2019s swing now catches the same area as yours.',
  ] },
  { v: '12c', lines: [
    'Free Roam: with no enemy ahead, your next attack turns where you push, without letting go.',
    'Smite now picks the strongest enemy, and Void Pillar the biggest group.',
  ] },
  { v: '12b', lines: [
    'Free Roam: a new enemy, the Satyr Caster. He lines up and shoots an orb that bursts on whoever it touches: step up or down, or dash.',
  ] },
  { v: '11', t: 'Recap 11a to 11z', recap: true, lines: [
    'Free Roam: smaller characters and enemies, so the road has more room. Big skills stay full size.',
    'Free Roam: a light drag walks, a far drag runs, and you walk while attacking. Hold ATK to keep facing and back away.',
    'Two players: create or join a room, or invite a friend or ask to join. Your friend plays with their own hero.',
    'Two players: emoji, room chat, and a lost connection keeps the room.',
    'Watching: watch a friend’s fight, send emoji and chat, and ask to join.',
    'Friends: add by player ID, see who is online and view profiles.',
    'Account: Google sign-in, with backup and restore of your save.',
    'Corvin: Potential, Attunement, Mastery, burn, crows, and a companion in Free Roam.',
    'Knife Scout: a new Shadow Step. Archer, Scout and Warden have 3-star HP and ATK.',
    'Settings: Graphics High or Low.',
  ] },
  { v: '10z', lines: [
    'Corvin: Void Pillar ranks can be bought, with new icons. Rank 1 must be bought once.',
    'Corvin: Mastery (Searing Void, Devour, Prey).',
    'Corvin: 5 burn stacks now stay on an enemy; the next hit bursts them.',
  ] },
  { v: '10y', lines: [
    'Corvin: Void Pillar and his pink slashes now burn. 5 stacks burst, also hitting enemies close by.',
  ] },
  { v: '10x', lines: [
    'Behind the scenes: Void Pillar is rebuilt. It should play as before.',
  ] },
  { v: '10w', lines: [
    'Behind the scenes: Smite is rebuilt. It should play as before.',
  ] },
  { v: '10v', lines: [
    'Behind the scenes: Shadow Step is rebuilt. It should play as before.',
  ] },
  { v: '10u', lines: [
    'Behind the scenes: Rush and Taunt are rebuilt. They should play as before.',
  ] },
  { v: '10t', lines: [
    'Void Pillar no longer holds enemies: it drags them in, then slows them. Your pink attacks slow too.',
  ] },
  { v: '10s', lines: [
    'Corvin has his skill, Void Pillar: it pulls enemies in, holds them and hits 10 times.',
    'For 5 s after casting, his sword and slash turn pink.',
  ] },
  { v: '10r', lines: [
    'Corvin has a longer sword. His dark slash now sweeps with the blade, from over his head down to his feet.',
  ] },
  { v: '10q', lines: [
    'Corvin is playable: a 5-star assassin with a sword and a dark slash. You have him from the start. His skill is not in yet.',
    'Night Auditor, his other costume, still comes from the Draw.',
  ] },
  { v: '10p', lines: [
    'Debug menu: buttons are grouped and give much more.',
  ] },
  { v: '10o', lines: [
    'Card Book is hidden while Adventure is off.',
    'Behind the scenes: files sorted into folders.',
  ] },
  { v: '10n', lines: [
    'Behind the scenes: the old Adventure now sits apart from the rest of the game. Nothing changes in play.',
  ] },
  { v: '10m', lines: [
    'Behind the scenes: code tidied up. The game plays the same.',
  ] },
  { v: '10l', lines: [
    'Free Roam: Goblin Archer arrows arc like yours and stick in the ground on a miss.',
  ] },
  { v: '10k', lines: [
    'Free Roam: the 3rd Oracle’s basic attack is a lance of light.',
    'The 3rd Oracle is 5 stars.',
  ] },
  { v: '10j', lines: [
    'Free Roam: Blade Warden has a Taunt button and the Archer a Rush button.',
    'Free Roam: Smite cooldown is 8 s.',
    'Hero skill descriptions now describe Free Roam.',
  ] },
  { v: '10i', lines: [
    'Judgement Smite: the straight orange bar beside the impact is now a jagged crack.',
  ] },
  { v: '10h', lines: [
    'Free Roam: Knife Scout has a Shadow Step button. He hides for up to 3 s; attack to ambush with Shadow Step knives.',
    'Free Roam: a combo hit now deals half the damage of the hit it follows.',
  ] },
  { v: '10g', lines: [
    'Free Roam: the Judgement Smite has its hard rays of light back.',
    'Free Roam: enemies around a Smite take half its damage, stun and debuffs.',
    'Free Roam: Smite cooldown is 7 s. Judgement debuffs last 4.5 s.',
    'Free Roam: Blinded enemies stumble around and swing where they think you are.',
  ] },
  { v: '10f', lines: [
    '3rd Oracle: new Smite effects, one great strike with a flash and rays of light.',
    'In Free Roam the Smite stays where it was cast, so enemies can walk out of it.',
    'The Smite hits every enemy in its area in full. A Judgement Smite does double damage.',
    'Skill Damage mastery: the separate Judgement Smite bonus is gone.',
  ] },
  { v: '10e', lines: [
    'Free Roam: enemy arrows now glow red.',
  ] },
  { v: '10d', lines: [
    'Free Roam: a new enemy, the Goblin Archer. He keeps his distance and shoots along your lane: step up or down, or dash.',
  ] },
  { v: '10c', lines: [
    'Free Roam: Knife Scout and 3rd Oracle can be your companion. The Oracle casts Smite on her own.',
    'Free Roam: the swap button is round again, with your companion\u2019s HP as a ring around it.',
  ] },
  { v: '10b', lines: [
    'Free Roam: the swap button is now a bar with your companion’s face, name and HP.',
    'Free Roam: the companion window moved to the left, under your HP.',
  ] },
  { v: '10a', lines: [
    'Free Roam: on Attack your companion hunts enemies up to about a screen away, including ones that have not noticed you.',
    'Free Roam: a small window shows your companion while he is off screen.',
    'Free Roam: enemies can now attack your companion off screen.',
  ] },
  { v: '9', t: 'Recap 9a to 9z', recap: true, lines: [
    'Free Roam: live Goblins with three variants, which give chase, pick a target and warn before they strike.',
    'Free Roam: your hero fights with real stats, gear, growth, domains and abilities. New stat: Attack Speed.',
    'Free Roam: take the Warden or Forest Archer as a companion, give commands and swap between heroes.',
    'Free Roam: three quick dashes, then a wait. You are safe while dashing and briefly after a hit.',
    'Free Roam: Hero, Stats, Debug, Enemy and Companion buttons.',
    'Craft Gear: craft items with Ore, Timber and Gold, with a forging scene.',
    'Collection: five books, with filters and search. Gear, Collectibles and Recipes give a permanent bonus.',
    'Awakening: at level 100 engrave HP, ATK and DEF, then awaken the hero.',
    'Potential Liberation: a constellation tree for each domain.',
    'Mastery: each hero\u2019s specials are three arms of 5 nodes.',
    'Info tab: gear beside the hero, a skill button and the domain icon.',
    'Menu screens use the whole height.',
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
    /* hidden with the Settings switch: 'Settings: Alternate art (18+), off by default.', */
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
