// Update notes shown on the Notifications page (js/inbox.js), newest first. Current series: one entry per build.
// Older series: one recap entry each (v = series number, t = title, recap = never marked new). Rule: README_FIRST, step 5.
const CHANGELOG = [
  { v: '11z', lines: [
    'Free Roam: you walk while attacking. Hold ATK to keep facing your target and back away.',
    'A basic attack no longer pushes you forward.',
    'Smite, Judgement and Void Pillar are back to full size.',
  ] },
  { v: '11y', lines: [
    'Free Roam: characters, enemies and their effects are smaller, so the road has more room.',
    'A light drag walks, a far drag runs. Moving up and down the road is slower.',
    'Enemies walk more naturally.',
  ] },
  { v: '11x', lines: [
    'Watching: send emoji, chat, switch whose fight you follow, and ask to join with the Join button.',
    'The host can hide watchers from the 2P panel.',
  ] },
  { v: '11w', lines: [
    'Watch a friend’s fight: tap Watch on their card or in the 2P panel, and they accept.',
  ] },
  { v: '11v', lines: [
    'Settings: Graphics High or Low. Low makes Free Roam softer and faster.',
    'Lighter glows on charged shots and thrusts.',
  ] },
  { v: '11u', lines: [
    'Two players: a temporary room chat. Tap the thin strip at the bottom to open it.',
  ] },
  { v: '11t', lines: [
    'Two players: send 😡 👍 😂 😹 from the new button under the top-right buttons. The emoji rises from your hero.',
    'Two players: the host’s name now shows over their hero on the friend’s screen.',
  ] },
  { v: '11s', lines: [
    'Friends: see who is in Free Roam and ask to join their fight. They choose Accept or Decline, and their fight carries on.',
  ] },
  { v: '11r', lines: [
    'Friends: see who is online and invite them into your Free Roam room, from their card or the 2P panel. No code needed.',
    'A declined invite can be sent again after 10 seconds.',
    'Publish the new database rules (firebase.rules.json) first.',
  ] },
  { v: '11q', lines: [
    'Friends: larger cards with showcase heroes and when each player was last seen.',
    'A player’s profile now looks like yours, with their ID card, records and avatar.',
  ] },
  { v: '11p', lines: [
    'Friends on the main menu: add by player ID, accept requests and view profiles.',
    'Your player ID is unique, and you can change it once from your Profile.',
    'Publish the new database rules (firebase.rules.json) first.',
  ] },
  { v: '11o', lines: [
    'Account has its own window in ETC: sign-in, backup and restore.',
    'The save now backs up by itself. If the online save comes from somewhere else, you are asked which one to keep.',
    'One previous save is kept when you replace the online one.',
  ] },
  { v: '11n', lines: [
    'Google sign-in moved to Settings. You stay signed in.',
    'Your profile is saved online, and you can back up and restore your save in Settings.',
    'Publish the new database rules (firebase.rules.json) first.',
  ] },
  { v: '11m', lines: [
    'Two players: your friend’s dash now goes as far as yours.',
    'Two players: each player’s profile name shows above their hero’s name.',
  ] },
  { v: '11l', lines: [
    'Two players: smoother on a weak signal. Your friend’s hero walks the moment they move the stick, and others no longer stop between updates.',
    'Smaller updates, and the host waits when the friend’s phone falls behind, so the delay no longer piles up.',
  ] },
  { v: '11k', lines: [
    'Two players: a lost connection no longer ends the room. The friend waits up to a minute for you, and the AI plays their hero while they are gone.',
    'A reloaded game goes back into its room when you open Free Roam within a minute.',
  ] },
  { v: '11j', lines: [
    'Two players: your friend now plays the companion with their own hero, weapon and stats: move, attack, dash and skill.',
    'Publish the new database rules (firebase.rules.json) first.',
  ] },
  { v: '11i', lines: [
    'Two players: your friend now sees your Free Roam fight. They cannot control anyone yet.',
  ] },
  { v: '11h', lines: [
    'Free Roam: new 2P button. Sign in with Google, create or join a room and see the ping. Your friend does not see the game yet.',
  ] },
  { v: '11g', lines: [
    'Free Roam: Corvin (Carrion Cloak) can be your companion, with his slash, Void Pillar and burn.',
    'Free Roam: the spear thrust of a Blade Warden companion now shows in the right place.',
  ] },
  { v: '11f', lines: [
    'Knife Scout: new Shadow Step. Hide, blink behind an enemy and stab, then hop back.',
    'Forest Archer, Knife Scout and Blade Warden now have 3-star HP and ATK.',
    'Only tanks have their own DEF now.',
  ] },
  { v: '11e', lines: [
    'Free Roam: Smite and Void Pillar are prepared behind a loading screen, to stop the stutter when casting.',
  ] },
  { v: '11d', lines: [
    'Smite and Void Pillar descriptions now list their slow values, and how the burn burst is worked out.',
  ] },
  { v: '11c', lines: [
    'Corvin: crow pecks and bursts now add a burn stack.',
    'Skill descriptions rewritten: the button skill first, then its passives.',
  ] },
  { v: '11b', lines: [
    'Corvin: at Void Pillar rank 5, slain enemies may rise as his crows.',
  ] },
  { v: '11a', lines: [
    'Corvin: Potential and Attunement are open.',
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
