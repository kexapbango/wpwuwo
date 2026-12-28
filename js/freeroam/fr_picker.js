// Free Roam hero and companion picker: the Character menu's cards and backdrop (window.heroCard, charmenu.js). One tap on a card picks and closes.
(function () {
  const STYLE = `
    #frPick { position: absolute; inset: 0; z-index: 20; display: none; font-size: calc(100vmin / 28); color: var(--text); background: radial-gradient(ellipse at 22% 60%, #3b404d 0%, var(--ch) 72%); pointer-events: auto; }
    #frPick.on { display: block; }
    #frPick > header { position: absolute; left: var(--sg, 7%); right: var(--sg, 7%); top: .7em; display: flex; align-items: center; gap: .8em; z-index: 1; text-shadow: 0 .1em .2em #000; }
    #frPick > header button { width: 2.4em; height: 2.4em; padding: .55em; border: 0; border-radius: 50%; background: var(--glass); color: var(--text); cursor: pointer; }
    #frPick > header svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    #frPick > header b { font-size: 1.3em; }
    #frPick > img { position: absolute; left: 0; bottom: 0; width: 38%; height: calc(100% - 3.6em); object-fit: contain; object-position: center bottom; filter: drop-shadow(0 .6em .8em #0007); pointer-events: none; }
    #frPickInfo { position: absolute; left: var(--sg, 7%); bottom: .8em; width: 30%; display: flex; flex-direction: column; gap: .15em; padding: .7em .9em; background: var(--glass); border-radius: .8em; }
    #frPickInfo small { color: var(--gold); } #frPickInfo b { font-size: 1.5em; } #frPickInfo span { opacity: .75; } #frPickInfo .el { width: 1em; height: 1em; margin-right: .2em; vertical-align: -.12em; }
    #frPickGrid { position: absolute; left: 42%; right: var(--sg, 7%); top: 4.2em; bottom: .8em; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); grid-auto-rows: min-content; gap: .4em; align-content: start; overflow-y: auto; touch-action: pan-y; }
    #frPickGrid .none { display: flex; align-items: center; justify-content: center; text-align: center; }
  `;
  let box = null, done = null;
  const isOpen = () => !!box && box.classList.contains('on');
  const close = () => { if (box) box.classList.remove('on'); done = null; };

  function build(root) {
    const st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'frPick';
    box.innerHTML = '<header><button type="button" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b></b></header><img alt=""><div id="frPickInfo"></div><div id="frPickGrid"></div>';
    root.appendChild(box);
    box.querySelector('header button').onclick = () => { SFX('click_001'); close(); };
  }

  // o = { title, ids, cur (id or null), none (offer "no companion"), lv(id), pick(id or null) }
  function open(o) {
    const grid = box.querySelector('#frPickGrid'), art = box.querySelector('img'), info = box.querySelector('#frPickInfo');
    const h = HEROES.find(x => x.id === o.cur);
    done = o.pick;
    pageBg(box, null, .45);
    box.querySelector('header b').textContent = o.title;
    art.hidden = info.hidden = !h;
    if (h) {
      art.src = artOf(h);
      info.innerHTML = `<small>${costumeOf(h).n}</small><b>${domIcons(h)} ${heroNm(h)}</b><span>${(ROLES[h.role] || {}).n || ''} · Lv. ${o.lv(h.id)} · ${h.info}</span>`;
    }
    grid.innerHTML = (o.none ? '<button type="button" class="hc nd none" data-h="">No companion</button>' : '') + o.ids.map(id => heroCard(HEROES.find(x => x.id === id))).join('');
    for (const b of grid.children) {
      const id = b.dataset.h = b.dataset.id || '';
      b.classList.toggle('on', id === (o.cur || ''));
      b.classList.remove('no');                              // every hero here can be played
      const tag = b.querySelector('u'); if (tag) tag.remove();      // "Away" and "On a run" don't apply
      const em = b.querySelector('em'); if (em) em.lastChild.textContent = ' Lv. ' + o.lv(id);      // Debug can override the level
      b.onclick = () => { const f = done; SFX('click_001'); close(); if (f) f(id || null); };
    }
    box.classList.add('on');
  }

  window.FRPicker = { build, open, close, isOpen };
})();
