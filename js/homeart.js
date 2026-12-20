// The home-icon screen (GAME_DESIGN 17, Main menu, Wallpaper): BD2's Standing Illustration / Wallpaper screen. Loaded after js/lobby.js and js/cardedit.js; mainmenu.js calls `openLobby`.
// Left: slots (up to 50), each a costume of the selected hero with an optional backdrop; right: tabs Costume | Background; bottom: Play Settings, Clear All Slots, Preview, Revert, Confirm.
// Save: S.hs = { cos: [{ h, c, bg }], iv, rnd } (see js/lobby.js: the main menu shows the slots one after another every `iv` seconds, in order or at random; no slots = the active hero).
(function () {
  const K = window.lobbyKit, C = window.cardKit, MAXS = 50, IVS = [3, 5, 8, 15, 30];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const IC = {
    stand: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="9" r="2.5"/><path d="M7 18c1-3 3-4 5-4s4 1 5 4"/>', bg: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6M9 9h.01"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>', minus: '<path d="M6 12h12"/>', plus: '<path d="M12 6v12M6 12h12"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-4"/>', check: '<path d="M5 12l5 5 9-10"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 016 0v3"/>',
  };
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  let ha = null;
  const snap = () => JSON.stringify({ cos: ha.cos, iv: ha.iv, rnd: ha.rnd });
  const dirty = () => snap() !== ha.base;
  const bgSrcOf = s => { const h = K.all().find(x => x.id === s.h), k = K.bgOk(s.bg) || (h && K.regionOf(h)); return k && k !== 'hall' ? K.regionSrc(k) : K.HALLSRC; };
  const thumb = s => { const h = K.all().find(x => x.id === s.h); return `background-image:url(${h ? K.art(h, s.c) : ''}),url(${bgSrcOf(s)})`; };

  function open() {
    const o = K.ov('homeOv'); o.classList.add('hom');
    const raw = S.hs ? S.hs.cos || [] : S.lobby ? [S.lobby] : [];
    ha = { cos: raw.filter(v => K.spec(v)).map(v => ({ h: v.h, c: v.c || 0, bg: v.bg || null })).slice(0, MAXS), iv: (S.hs && S.hs.iv) || 8, rnd: !!(S.hs && S.hs.rnd), sel: -1, tab: 'costume', ps: false };
    ha.sel = ha.cos.length ? 0 : -1; ha.base = snap(); render(); K.open(o);
  }
  function toast(m) { const t = document.querySelector('#homeOv .ctoast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1500); }
  function leave() { const o = K.ov('homeOv'); if (dirty()) C.ask('Leave', 'The changes to your wallpaper are not saved.', 'Leave', () => K.close(o)); else K.close(o); }

  function right() {
    const cur = hero();
    if (ha.tab === 'costume') {
      return `<p class="hhint">You can arrange the standing illustrations of your costumes.</p><div class="hgr">${K.costumes(cur).map((c, i) => {
        const own = K.owns(cur, i); return `<button class="ht${own ? '' : ' lk'}" data-c="${i}" title="${esc(c.n)}"><i style="background-image:url(${K.art(cur, i)})"></i>${own ? `<u>${ic('plus')}</u>` : `<u class="l">${ic('lock')}</u>`}<small>${esc(c.n)}</small></button>`;
      }).join('')}</div>`;
    }
    const s = ha.cos[ha.sel], keys = ['auto'].concat(K.bgKeys());
    return `<p class="hhint">${s ? 'You can set the backdrop of the selected slot.' : 'Add a costume to a slot first.'}</p><div class="hgr">${keys.map(k => {
      const on = s && (k === 'auto' ? !K.bgOk(s.bg) : s.bg === k), src = k === 'auto' ? (s ? bgSrcOf({ h: s.h, bg: null }) : K.HALLSRC) : k === 'hall' ? K.HALLSRC : K.regionSrc(k), nm = k === 'auto' ? 'Auto' : K.bgName(k);
      return `<button class="ht bgt${on ? ' on' : ''}" data-b="${k}" title="${esc(nm)}"><i style="background-image:url(${src})"></i><u>${ic('plus')}</u><small>${esc(nm)}</small></button>`;
    }).join('')}</div>`;
  }
  function render() {
    const o = K.ov('homeOv'), d = dirty(), n = ha.cos.length, hasSel = ha.cos[ha.sel];
    const cells = []; for (let i = 0; i < Math.max(20, Math.ceil((n + 1) / 5) * 5); i++) { const s = ha.cos[i]; cells.push(s ? `<div class="hs${i === ha.sel ? ' on' : ''}" data-i="${i}" style="${thumb(s)}"><button class="hm" data-x="${i}" aria-label="Remove slot ${i + 1}">${ic('minus')}</button></div>` : '<div class="hs e"></div>'); }
    o.innerHTML = `<button class="pfback" aria-label="Back">&#8249;</button><h2 class="ctitle">${ic('stand')}Standing Illustration</h2><span class="hcount">${n}/${MAXS}</span>
      <div class="hslots">${cells.join('')}</div>
      <div class="htabs"><button data-t="costume" class="${ha.tab === 'costume' ? 'on' : ''}">${ic('stand')}Costume</button><button data-t="bg" class="${ha.tab === 'bg' ? 'on' : ''}">${ic('bg')}Background</button></div>
      <div class="hright">${right()}</div>
      <div class="hbot"><button class="hplay" id="hoPlay">${ic('gear')}Play Settings</button><button class="hpill" id="hoClr"${n ? '' : ' disabled'}><b>${ic('minus')}</b><span>Clear All<br>Slots</span></button><span class="pfsp"></span>
        <button class="hpill" id="hoPre"><b>${ic('eye')}</b>Preview</button><button class="hpill" id="hoRev"${d ? '' : ' disabled'}><b>${ic('undo')}</b>Revert</button><button class="hpill" id="hoOk"${d ? '' : ' disabled'}><b>${ic('check')}</b>Confirm</button></div><div class="ctoast"></div>`;
    const q = s => o.querySelector(s), qa = s => o.querySelectorAll(s);
    q('.pfback').onclick = leave;
    qa('.hs:not(.e)').forEach(e => e.onclick = ev => { if (ev.target.closest('.hm')) return; ha.sel = +e.dataset.i; render(); });
    qa('.hm').forEach(b => b.onclick = ev => { ev.stopPropagation(); const i = +b.dataset.x; ha.cos.splice(i, 1); if (i < ha.sel) ha.sel--; ha.sel = Math.min(ha.sel, ha.cos.length - 1); render(); });
    qa('.htabs button').forEach(b => b.onclick = () => { ha.tab = b.dataset.t; SFX('click_001'); render(); });
    qa('.ht[data-c]').forEach(b => b.onclick = () => {
      const i = +b.dataset.c; if (b.classList.contains('lk')) { toast('You do not own this costume yet.'); return; }
      if (ha.cos.length >= MAXS) { toast(`The slots are full (${MAXS}).`); return; }
      ha.cos.push({ h: hero().id, c: i, bg: null }); ha.sel = ha.cos.length - 1; render();
    });
    qa('.ht[data-b]').forEach(b => b.onclick = () => { const s = ha.cos[ha.sel]; if (!s) { toast('Add a costume to a slot first.'); return; } s.bg = b.dataset.b === 'auto' ? null : b.dataset.b; render(); });
    q('#hoClr').onclick = () => C.ask('Clear All Slots', 'Remove every costume from the slots? The main menu shows your active hero until you add one.', 'Clear', () => { ha.cos = []; ha.sel = -1; render(); });
    q('#hoRev').onclick = () => { const b = JSON.parse(ha.base); ha.cos = b.cos; ha.iv = b.iv; ha.rnd = b.rnd; ha.sel = Math.min(ha.sel, ha.cos.length - 1); render(); };
    q('#hoOk').onclick = () => { S.hs = JSON.parse(snap()); S.lobby = null; save(); ha.base = snap(); SFX('click_001'); render(); toast('Saved'); };
    q('#hoPre').onclick = preview; q('#hoPlay').onclick = playSet;
  }
  function preview() {      // the selected slot (or the first, or the active hero) as the main menu shows it; a tap closes
    const p = K.ov('homePreOv'); p.parentNode.appendChild(p);
    const s = ha.cos[ha.sel] || ha.cos[0] || { h: hero().id, c: 0, bg: null }, h = K.all().find(x => x.id === s.h) || hero(), art = K.art(h, s.c);
    p.innerHTML = `<div class="hpre"><img class="pbg" alt="" src="${bgSrcOf(s)}"><img class="part${K.isFull(art) ? ' full' : ''}" alt="" src="${art}"><small>Tap to close</small></div>`;
    p.onclick = () => K.close(p); K.open(p);
  }
  function playSet() {
    const p = K.ov('homePlayOv'); p.parentNode.appendChild(p);
    const draw = () => {
      p.innerHTML = `<div class="box win dlg"><div class="wh"><h3>Play Settings</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb"><div class="hps"><span>Change every</span><div>${IVS.map(v => `<button data-iv="${v}" class="${ha.iv === v ? 'on' : ''}">${v} s</button>`).join('')}</div></div><div class="hps"><span>Order</span><div><button data-r="0" class="${ha.rnd ? '' : 'on'}">In order</button><button data-r="1" class="${ha.rnd ? 'on' : ''}">Random</button></div></div><p class="cdlg">With more than one slot, the main menu changes to the next one after this time.</p></div></div>`;
      p.querySelector('.wx').onclick = () => { K.close(p); render(); };
      p.querySelectorAll('[data-iv]').forEach(b => b.onclick = () => { ha.iv = +b.dataset.iv; draw(); });
      p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { ha.rnd = b.dataset.r === '1'; draw(); });
    };
    draw(); K.open(p);
  }
  window.openLobby = open;
})();
