// World Map (LORE 2, Regions): opened from the World Map tile of Collection through the hidden tab #tWmap (page p-wmap).
// The map shows a glowing banner per region. A tap zooms in on the region and slides in a panel with two tabs, Information and Heroes. Back closes the region, then the map (back to Collection; the hook is `wmapBack`, called by mainmenu.js).
// Every hero is listed, owned or not. Original world only. Each region is one spot; smaller places come later.
// To add a region: an entry in WREGIONS (x, y = its place on the map in %) and, for heroes, its id in REGION of js/menus/lobby.js (the key is `rid`).
// Classic script, loaded after js/menus/collpage.js.
(function () {
  const WREGIONS = [      // id, name, rid (the region key of js/menus/lobby.js, '' = no hero), x, y (% of the map), information text [DRAFT]
    { id: 'high', n: 'Highcliff', rid: 'highcliff', x: 12.8, y: 32.4, t: 'Cliff towers in the north-west where winged watchers see most of the continent. They carry messages and keep count of who comes and goes. They rarely step in. On the cold side, one made man lives alone and wants it that way.' },
    { id: 'spire', n: 'Glass Spire Academy', rid: 'academy', x: 27.2, y: 44.9, t: 'The scholars\' heirs on the west coast. It teaches, heals and shields Meadow Road with a barrier. Mostly human; some are not, and some were changed. Its comforts are real, and so is its price.' },
    { id: 'meadow', n: 'Meadow Road', rid: 'village', x: 50.5, y: 52.4, t: 'Farmland that feeds nearly everyone, with few defenders and many raids. Buried stones along the road are kept in repair for a small fee. A lake at the centre of the continent shares its water with the marsh. The village was taken by the Boar King\'s horde.' },
    { id: 'grove', n: 'Ruined Grove', rid: 'grove', x: 54.3, y: 79.4, t: 'The first academy city, taken by an endless forest and a rain that never stops. Survey teams say nobody lives there. The poor of Meadow leave their unnamed dead at the edge.' },
    { id: 'sun', n: 'Sun Road Desert', rid: 'desert', x: 15.5, y: 75.9, t: 'A walled desert kingdom, the second place ordinary people live. It has walls, soldiers and money, buys most of Meadow\'s grain, and takes in refugees who arrive owing for food and shelter.' },
    { id: 'maze', n: 'Minotaur Labyrinth', rid: '', x: 40.8, y: 74.5, t: 'Once a prison, now a country of minotaurs and others the world did not want. Its walls keep armies out. It is full and has begun turning people away.' },
    { id: 'marsh', n: 'Gloomwater Marsh', rid: 'marsh', x: 69.1, y: 44.2, t: 'Land of the undead, and the source both great powers draw on. The barrier keeps it from Meadow. Those who walk it were people once, and never crossed.' },
    { id: 'cave', n: 'Predator\'s Cave', rid: 'cave', x: 73.8, y: 32.4, t: 'The mountain passage under the Dark Castle where its guardians gather. Travelers who get lost near it are walked back to the edge.' },
    { id: 'castle', n: 'Dark Castle', rid: 'castle', x: 77.6, y: 20, t: 'Home of Corvin, god of darkness, blamed for most of the continent\'s troubles. It takes in what the world discards and asks few questions.' },
    { id: 'fox', n: 'Foxnip Shrine', rid: 'shrine', x: 71.8, y: 72.5, t: 'The continent\'s ferry to the afterlife. Keepers call each name, and light a lamp for it. Lamps cost money.' },
    { id: 'thunder', n: 'Thunder Country', rid: 'thunder', x: 87.3, y: 86.3, t: 'A storm-bound island in the south-east, cut off from the mainland. Its people do not touch the marsh; their dead go into the storm.' },
  ];
  // Hero popup text [DRAFT]: line (what they say), story (public level, what the world knows), rel = [other hero id, what that hero is to this one]. The label under a portrait is what THAT hero is to the one being viewed.
  const HLORE = {
    mimic: { line: 'Good morning. Good morning.', story: 'A monster born of the swamp’s power, wandering the world. It does not attack first. Do not go near it. Ever.', rel: [] },
    ranger1: { line: 'Fine weather. I don\'t trust it.', story: 'Archer of the Meadow Road village. Away hunting when the horde came; he has not missed a shot since.', rel: [['ranger2', 'Comrade'], ['ranger3', 'Comrade']] },
    ranger2: { line: 'Locks are only polite.', story: 'A scout who came back to the village. Nobody knows the name she was born with.', rel: [['ranger1', 'Comrade'], ['ranger3', 'Comrade']] },
    ranger3: { line: 'Not one step further.', story: 'Spear of the village. He keeps the gate for strangers, and was not there the night it mattered.', rel: [['ranger1', 'Comrade'], ['ranger2', 'Comrade'], ['ph_gmd', 'Hears why help was late']] },
    dark_oracle3: { line: 'Some questions are safer unasked.', story: 'Teacher and high official of the Spire, rarely seen. Rumor says he can wield divine light; nobody has seen it.', rel: [['ph_raven', 'Old acquaintance'], ['ph_blood', 'Former student'], ['ph_astro', 'Student']] },
    ph_astro: { line: 'Falling into place.', story: 'Star reader of the Spire. She keeps recounting the same patch of sky.', rel: [['dark_oracle3', 'Teacher'], ['ph_fox', 'Counts the same dead'], ['ph_scholar', 'Fellow scholar']] },
    ph_blood: { line: 'I\'m lazy. Write that down.', story: 'A former student, always tired. The Spire says she was treated, with her consent.', rel: [['ph_alch', 'Friend'], ['ph_raven', 'Knows her seal'], ['dark_oracle3', 'Teacher'], ['ph_scholar', 'Fellow student']] },
    ph_scholar: { line: 'He says hello. I\'m only passing it on.', story: 'A registrar of remains with a flying skull that talks back, found as a child.', rel: [['ph_carni', 'Specimen'], ['ph_rain', 'Passing visitor'], ['ph_blood', 'Fellow student'], ['ph_astro', 'Fellow scholar']] },
    ph_debala: { line: 'I saw. I see most things.', story: 'The watcher of Highcliff, older than the Spire. He does not take sides.', rel: [['ph_raven', 'Old acquaintance']] },
    ph_carni: { line: '...grow.', story: 'A great plant in the Ruined Grove, a little larger every year.', rel: [['ph_rain', 'Neighbour'], ['ph_scholar', 'Studies it']] },
    ph_rain: { line: 'Please stay back.', story: 'A girl alone in the Grove, where it always rains. She remembers almost nothing.', rel: [['ph_carni', 'Neighbour'], ['ph_scholar', 'Passing visitor']] },
    ph_gmd: { line: 'Every step is paid for.', story: 'A dancer of the Sun Road caravans, and the child of refugees.', rel: [['ranger3', 'Customer']] },
    ph_marug: { line: 'Not that way.', story: 'One of the castle\'s guardians, seen at the edge of the cave.', rel: [['ph_raven', 'Master'], ['ph_hollow', 'Fellow guard']] },
    ph_raven: { line: 'I was only passing through.', story: 'God of darkness, ruler of the Dark Castle. He mostly wants quiet and tea.', rel: [['ph_hollow', 'First servant'], ['ph_marug', 'Guard'], ['ph_debala', 'Old acquaintance'], ['dark_oracle3', 'Old acquaintance'], ['ph_blood', 'Sleeps near his castle']] },
    ph_hollow: { line: 'Halt. Who goes there?', story: 'Corvin\'s first servant, who keeps the castle gate and small lamps travelers leave.', rel: [['ph_raven', 'Master'], ['ph_marug', 'Fellow guard']] },
    ph_fox: { line: 'Welcome to the shrine!', story: 'A keeper of Foxnip, who reads the names of the dead every night.', rel: [['ph_astro', 'Counts the same dead'], ['ph_ronin', 'Asks the questions']] },
    ph_ronin: { line: 'So this is the mainland.', story: 'A traveler from Thunder Country, looking for experience.', rel: [['ph_fox', 'Answers them']] },
    ph_alch: { line: 'Are you going to finish that?', story: 'A student of the Spire who is rarely where her timetable says. Ruby\'s friend.', rel: [['ph_blood', 'Friend']] },
    ph_nun: { line: 'Breathe first.', story: 'A sister of the Meadow chapel and the most seasoned fighter in the meadow. Her sword is cursed.', rel: [['ph_sister', 'Younger sister']] },
    ph_sister: { line: 'S-sorry!', story: 'A clumsy, easily frightened novice who carries a bell hammer bigger than she is.', rel: [['ph_nun', 'Older sister']] },
    ph_robot: { line: 'Walk back.', story: 'He has lived alone on the cold side of the cliffs for longer than anyone can say. Nobody knows how he still works.', rel: [] },
    ph_hare: { line: 'Watch this one.', story: 'One of a trio of archers in the meadow. She shoots fire and likes an audience.', rel: [] },
  };
  const MAP_W = 2048, MAP_H = 1152, ZOOM = 2.2;
  const pg = document.createElement('div'); pg.className = 'page wmap'; pg.id = 'p-wmap';
  pg.innerHTML = `<div class="wmm"><img alt="" src="assets/ui/worldmap.webp?v=${VER}">${WREGIONS.map(r => `<button class="wmb" data-r="${r.id}" style="left:${r.x}%;top:${r.y}%"><svg viewBox="0 0 24 28"><path d="M12 1l10 4v9c0 6-4 10-10 13C6 24 2 20 2 14V5z"/><path d="M12 8l3 5-3 5-3-5z"/></svg><span>${r.n}</span></button>`).join('')}<i class="wmg"></i></div>
    <aside class="wmp"><header><svg viewBox="0 0 24 28"><path d="M12 1l10 4v9c0 6-4 10-10 13C6 24 2 20 2 14V5z"/><path d="M12 8l3 5-3 5-3-5z"/></svg><h3></h3></header><nav><button data-t="info" class="on">Information</button><button data-t="heroes">Heroes</button></nav><div class="wmpb"></div></aside>`;
  pg.insertAdjacentHTML('beforeend', `<div class="wmo"><div class="wmo-card"><button class="wmo-x" aria-label="Close">&times;</button><div class="wmo-art"><img alt=""></div><div class="wmo-main"><h3></h3><small class="wmo-role"></small><p class="wmo-line"></p><div class="wmo-story"></div><div class="wmo-rt">Relationships</div><div class="wmo-rel"></div></div></div></div>`);
  $('p-shop').before(pg);
  const wm = pg.querySelector('.wmm'), wp = pg.querySelector('.wmp'), wpb = pg.querySelector('.wmpb'), wg = pg.querySelector('.wmg');
  let cur = null, tab = 'info', pop = null;
  const wo = pg.querySelector('.wmo');
  function fit() {      // the map covers the page, centered; the banners and the zoom use the same box
    const W = pg.clientWidth, H = pg.clientHeight + parseFloat(getComputedStyle(pg).borderTopWidth), k = Math.max(W / MAP_W, H / MAP_H);
    wm.style.width = MAP_W * k + 'px'; wm.style.height = MAP_H * k + 'px'; wm.style.left = (W - MAP_W * k) / 2 + 'px'; wm.style.top = (H - MAP_H * k) / 2 - parseFloat(getComputedStyle(pg).borderTopWidth) + 'px';
    return { W, H, w: MAP_W * k, h: MAP_H * k };
  }
  function zoom(r) {
    const f = fit(), px = f.w * r.x / 100, py = f.h * r.y / 100, ox = parseFloat(wm.style.left), oy = parseFloat(wm.style.top);
    const tx = f.W * .27 - ox - ZOOM * px, ty = (f.H * .5) - oy - ZOOM * py - parseFloat(getComputedStyle(pg).borderTopWidth) * .5;
    wm.style.transform = r ? `translate(${tx}px,${ty}px) scale(${ZOOM})` : '';
    wg.style.left = r.x + '%'; wg.style.top = r.y + '%';
  }
  pg.addEventListener('scroll', () => { pg.scrollTop = 0; pg.scrollLeft = 0; });      // safety net where overflow:clip is not supported
  const heroesOf = r => r.rid ? lobbyKit.all().filter(h => lobbyKit.regionOf(h) === r.rid) : [];
  function body() {
    if (!cur) return;
    pg.querySelector('.wmp h3').textContent = cur.n;
    pg.querySelectorAll('.wmp nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'info') { wpb.innerHTML = `<p>${cur.t}</p>`; return; }
    const hs = heroesOf(cur);
    wpb.innerHTML = hs.length ? hs.map(h => `<button class="wmh" data-h="${h.id}"><img alt="" src="${lobbyKit.art(h, 0)}"><div><b>${heroNm(h)}</b><small>${(ROLES[h.role] || {}).n || ''}</small></div><i>Detail</i></button>`).join('') : '<p class="wnone">No heroes live here yet.</p>';
    wpb.querySelectorAll('.wmh').forEach(b => b.onclick = () => showHero(b.dataset.h));
  }
  const heroById = id => lobbyKit.all().find(h => h.id === id);
  function showHero(id) {      // the popup: portrait, line, story, and who they know; a portrait below switches to that hero
    const h = heroById(id), d = HLORE[id]; if (!h || !d) return;
    pop = id; pageBg(wo, h, .2); wo.querySelector('img').src = lobbyKit.art(h, 0);
    wo.querySelector('h3').textContent = heroNm(h); wo.querySelector('.wmo-role').textContent = (ROLES[h.role] || {}).n || '';
    wo.querySelector('.wmo-line').textContent = '\u201C' + d.line + '\u201D'; wo.querySelector('.wmo-story').textContent = d.story;
    const rel = wo.querySelector('.wmo-rel'); wo.querySelector('.wmo-rt').style.display = d.rel.length ? '' : 'none';
    rel.innerHTML = d.rel.map(([o, l]) => { const oh = heroById(o); return oh ? `<button data-h="${o}"><img alt="" src="${lobbyKit.art(oh, 0)}"><b>${heroNm(oh)}</b><small>${l}</small></button>` : ''; }).join('');
    rel.querySelectorAll('button').forEach(b => b.onclick = () => { showHero(b.dataset.h); SFX('click_001'); });
    wo.querySelector('.wmo-story').scrollTop = 0; wo.classList.add('on');
  }
  function closeHero() { pop = null; pageBg(wo, null); wo.classList.remove('on'); }
  wo.querySelector('.wmo-x').onclick = () => { closeHero(); SFX('click_001'); };
  wo.onclick = e => { if (e.target === wo) closeHero(); };
  function open(id) {
    cur = WREGIONS.find(r => r.id === id); tab = 'info'; body();
    pg.classList.add('in'); zoom(cur); SFX('click_001');
  }
  function close() { closeHero(); cur = null; pg.classList.remove('in'); wm.style.transform = ''; fit(); }
  pg.querySelectorAll('.wmb').forEach(b => b.onclick = e => { e.stopPropagation(); open(b.dataset.r); });
  pg.querySelectorAll('.wmp nav button').forEach(b => b.onclick = () => { tab = b.dataset.t; wpb.scrollTop = 0; body(); SFX('click_001'); });
  window.wmapBack = id => {      // mainmenu.js: Back inside the page closes the region first, then returns to Collection
    if (id !== 'p-wmap') return false;
    if (pop) closeHero(); else if (cur) close(); else document.querySelector('.tab[data-p="coll"]').click();
    return true;
  };
  window.wmapState = () => ({ region: cur && cur.id, tab, heroes: cur ? heroesOf(cur).length : 0, hero: pop, rel: pop ? HLORE[pop].rel.length : 0 });
  let was = false;      // opening or leaving the page resets it to the world view
  new MutationObserver(() => { const on = pg.classList.contains('on'); if (on !== was) { was = on; if (cur) close(); else if (on) fit(); } }).observe(pg, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => { if (pg.classList.contains('on')) { if (cur) zoom(cur); else fit(); } });
  $('tWmap').addEventListener('click', () => requestAnimationFrame(fit));
})();
