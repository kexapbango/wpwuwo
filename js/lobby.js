// Player profile and lobby art (main menu, top left and the home-gear icon). Loaded after roster.js; mainmenu.js calls these only when they exist.
// Each hero has a region (REGION): the main menu shows its backdrop behind the hero.
// S.pname = the player's name, S.pav = {h, c} avatar (null = the lobby art), S.lobby = {h, c} lobby art (null = the active hero). h = hero id, c = costume index.
(function () {
  const NAME = 'Wanderer', MAXN = 14;
  const FULL = ['ph_marug'];      // art that is not a standing figure: shown whole instead of cropped hips-up
  const REGION = { ranger1: 'village', ranger2: 'village', ranger3: 'village', dark_oracle3: 'academy', ph_astro: 'academy', ph_blood: 'academy', ph_gmd: 'desert', ph_debala: 'highcliff', ph_carni: 'grove', ph_ronin: 'thunder', ph_fox: 'shrine', ph_raven: 'castle', ph_hollow: 'castle', ph_marug: 'cave' };      // hero id -> region backdrop name (assets/ui/region_<name>); a hero not listed keeps the hall
  const find = id => allHeroes().find(h => h.id === id);
  const artAt = (h, c) => portrait(h.ph ? 'ph_' + costumesOf(h)[Math.min(c || 0, costumesOf(h).length - 1)].id : h.spr);
  const spec = v => { const h = v && find(v.h); return h && owns(h, v.c || 0) ? { h, c: v.c || 0 } : null; };
  const same = (a, b) => a && b && a.h.id === b.h.id && a.c === b.c;
  const lobbyNow = () => spec(S.lobby) || { h: hero(), c: 0 };
  window.lobbyArt = () => { const l = lobbyNow(); return { src: artAt(l.h, l.c), full: FULL.includes(artAt(l.h, l.c).split('/').pop().split('.')[0]) }; };
  const WEBP = [];      // regions with the user's own region_<name>.webp in assets/ui: it is used instead of the drawn .svg
  window.lobbyRegion = () => { const r = REGION[lobbyNow().h.id]; return r ? `assets/ui/region_${r}.${WEBP.includes(r) ? 'webp' : 'svg'}` : null; };
  window.profileName = () => (S.pname || NAME);
  window.profileAvatar = () => { const a = spec(S.pav) || lobbyNow(); return artAt(a.h, a.c); };

  const ov = id => { let o = document.getElementById(id); if (o) return o; o = document.createElement('div'); o.className = 'ov'; o.id = id; $('setOv').parentNode.appendChild(o); return o; };
  const grid = cur => `<div class="lgrid">${allHeroes().map(h => costumesOf(h).map((c, i) => !owns(h, i) ? '' : `<button class="lt${same(cur, { h, c: i }) ? ' on' : ''}" data-h="${h.id}" data-c="${i}"><i style="background-image:url(${artAt(h, i)})"></i><small>${c.n}</small><b>${heroNm(h)}</b></button>`).join('')).join('')}</div>`;
  const wire = (root, fn) => root.querySelectorAll('.lt').forEach(b => b.onclick = () => fn({ h: b.dataset.h, c: +b.dataset.c }));
  const close = o => { o.classList.remove('on'); SFX('close_001'); };
  const open = o => { o.classList.add('on'); SFX('open_001'); };

  window.openLobby = () => {      // the home-gear icon: which hero and costume the main menu shows
    const o = ov('lobbyOv');
    o.innerHTML = `<div class="box win wide"><div class="wh"><h3>Lobby art</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">${grid(S.lobby ? lobbyNow() : null)}</div><div class="wf"><button class="cbtn grey" id="lobAct"${S.lobby ? '' : ' disabled'}>Use active hero</button></div></div>`;
    o.querySelector('.wx').onclick = () => close(o);
    o.querySelector('#lobAct').onclick = () => { S.lobby = null; save(); close(o); };
    wire(o, v => { S.lobby = v; save(); close(o); });
    open(o);
  };

  window.openProfile = () => {      // the profile pill: the player's name and avatar
    const o = ov('profOv');
    o.innerHTML = `<div class="box win wide"><div class="wh"><h3>Profile</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb"><label class="pname"><span>Name</span><input id="pnameIn" maxlength="${MAXN}" placeholder="${NAME}" value="${S.pname || ''}" autocomplete="off"></label><div class="psub">Avatar</div>${grid(spec(S.pav))}</div><div class="wf"><button class="cbtn grey" id="pavAct"${S.pav ? '' : ' disabled'}>Use lobby art</button><button class="cbtn" id="pDone">Done</button></div></div>`;
    const done = () => { S.pname = o.querySelector('#pnameIn').value.trim().slice(0, MAXN) || null; save(); close(o); };
    o.querySelector('.wx').onclick = done; o.querySelector('#pDone').onclick = done;
    o.querySelector('#pavAct').onclick = () => { S.pav = null; save(); o.classList.remove('on'); openProfile(); };
    wire(o, v => { S.pav = v; save(); o.classList.remove('on'); openProfile(); });
    open(o);
  };
})();
