// Player profile window (GAME_DESIGN 17, Main menu, Profile): three tabs, ID Card, Info and Avatar, as BD2. Loaded after js/lobby.js, which owns the avatar and lobby art helpers (`lobbyKit`).
// Save: S.pname (name), S.pav (avatar {h, c}), S.pid (player ID, made once), S.pmsg (the one-line message), S.pshow ([{h, c}|null, {h, c}|null] showcase heroes), S.pcard (ID card art, index into CARDS), S.rec ({ runs, wins, far: [arc, day] } filled by `recEnd`).
// `profilePower()` is a rough score of the owned heroes (no effect in fights); `profileId()` the player ID; `recEnd(win)` is called when a run ends.
(function () {
  const K = window.lobbyKit, MAXM = 24, TITLE = 'Newcomer';      // the title stays this until Achievements exist
  const CARDS = [{ n: 'Starfield', a: '#2a1f6b', b: '#7a4fd0', g: '#9fc4ff' }, { n: 'Meadow', a: '#1c4a3a', b: '#5cae6a', g: '#e9ffb8' }, { n: 'Ember', a: '#4a1a1a', b: '#e0643c', g: '#ffe2a0' }, { n: 'Glass Spire', a: '#17314f', b: '#4a9ad8', g: '#d6f2ff' }];
  const IC = { card: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18"/>', info: '<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>', avatar: '<circle cx="12" cy="9" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', flip: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', save: '<path d="M12 4v11m-4-4l4 4 4-4M5 20h14"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.6l2.100 2.1M16.300 16.3l2.100 2.1M5.600 18.4l2.100-2.1M16.300 7.7l2.100-2.1"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>' };
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ID = () => S.pid || (S.pid = String(10000000 + Math.floor(Math.random() * 89999999)), save(), S.pid);
  window.profileId = ID;
  const power = h => h.ph ? h.hp / 5 + (h.atk || 0) * 2 + (h.def || 0) * 2 : (b => b.maxhp / 5 + Math.max(b.atk, b.mp || 0) * 2 + b.def * 2)(heroBase(h));
  let pm = { t: 0, v: 0 };
  window.profilePower = () => { if (Date.now() - pm.t < 1500) return pm.v; pm = { t: Date.now(), v: Math.round(K.all().filter(heroOwned).reduce((s, h) => s + power(h), 0)) }; return pm.v; };
  window.recEnd = win => { const r = S.rec = S.rec || { runs: 0, wins: 0, far: null }; r.runs++; if (win) r.wins++; if (typeof run !== 'undefined' && run && (!r.far || S.arc > r.far[0] || (S.arc === r.far[0] && run.day > r.far[1]))) r.far = [S.arc, run.day]; };
  const recRows = () => {
    const r = S.rec || { runs: 0, wins: 0, far: null }, hs = K.all(), cs = hs.reduce((s, h) => s + K.costumes(h).filter((c, i) => K.owns(h, i)).length, 0), ct = hs.reduce((s, h) => s + K.costumes(h).length, 0);
    return [['Arcs cleared', S.arc], ['Furthest', r.far ? `Arc ${r.far[0] + 1} · Day ${r.far[1]}` : '-'], ['Runs won', `${r.wins} / ${r.runs}`], ['Heroes', `${hs.filter(heroOwned).length} / ${hs.length}`], ['Costumes', `${cs} / ${ct}`]];
  };
  const card = () => CARDS[S.pcard || 0] || CARDS[0];
  const cardVars = c => `--ca:${c.a};--cb:${c.b};--cg:${c.g}`;
  let tab = 'card', flip = false, setOpen = false;

  function shot() {      // the ID card as a picture (BD2's save button)
    const c = card(), cv = document.createElement('canvas'); cv.width = 1010; cv.height = 640; const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1010, 640); bg.addColorStop(0, c.a); bg.addColorStop(1, c.b); g.fillStyle = bg; g.fillRect(0, 0, 1010, 640);
    const rg = g.createRadialGradient(560, 300, 4, 560, 300, 360); rg.addColorStop(0, c.g); rg.addColorStop(.12, c.g + '88'); rg.addColorStop(1, '#0000'); g.fillStyle = rg; g.fillRect(0, 0, 1010, 640);
    g.fillStyle = '#e8c76a'; g.fillRect(100, 190, 110, 82); g.strokeStyle = '#0006'; g.lineWidth = 3; g.strokeRect(100, 190, 110, 82);
    g.fillStyle = '#fff'; g.font = '600 26px sans-serif'; g.globalAlpha = .8; g.fillText(TITLE, 32, 560); g.globalAlpha = 1; g.font = '700 54px sans-serif'; g.fillText(profileName(), 32, 614);
    g.font = '600 24px sans-serif'; g.textAlign = 'right'; g.fillText('ID ' + ID(), 980, 614);
    const a = document.createElement('a'); a.download = 'wanderblade-id-card.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  }
  const slot = (v, i) => { const s = v && K.spec(v); return `<button class="pfsl" data-i="${i}" aria-label="Showcase hero ${i + 1}">${s ? `<i style="background-image:url(${K.art(s.h, s.c)})"></i>` : '<b>+</b>'}</button>`; };
  const show = () => [0, 1].map(i => (S.pshow || [])[i] || null);

  function body() {
    if (tab === 'card') {
      const c = card(), sh = show();
      return `<div class="pftools"><button class="pfr" id="pfFlip" aria-label="Flip">${ic('flip')}</button><button class="pfr" id="pfSave" aria-label="Save as image">${ic('save')}</button><span class="pfsp"></span><button class="pfp" id="pfSet">${ic('gear')}ID Card Settings</button>${setOpen ? `<div class="pfpop">${CARDS.map((x, i) => `<button data-c="${i}" class="${(S.pcard || 0) === i ? 'on' : ''}" style="${cardVars(x)}"><i></i><small>${x.n}</small></button>`).join('')}</div>` : ''}</div>
        <div class="idc${flip ? ' flip' : ''}" style="${cardVars(c)}"><div class="idf front"><i class="chip"></i><small class="idt">${TITLE}</small><b class="idn">${esc(profileName())}</b><span class="idi">ID ${ID()}</span><span class="idsh">${sh.map(v => { const s = v && K.spec(v); return s ? `<i style="background-image:url(${K.art(s.h, s.c)})"></i>` : ''; }).join('')}</span></div>
        <div class="idf back"><b class="idn">${esc(profileName())}</b><ul>${recRows().map(r => `<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('')}</ul></div></div>`;
    }
    if (tab === 'info') {
      const av = K.artOfAvatar();
      return `<div class="pfinfo"><div class="pfl">
        <div class="pfname"><span id="pfNm">${esc(profileName())}</span><button class="pfpen" id="pfNmE" aria-label="Edit name">${ic('pen')}</button></div>
        <div class="pfid">ID ${ID()}<button class="pfpen" id="pfCopy" aria-label="Copy ID">${ic('copy')}</button></div>
        <div class="pftitle"><span>${TITLE}</span></div>
        <div class="pfpow">Total Power <b>${profilePower().toLocaleString('en-US')}</b><button class="pfq" id="pfQ" aria-label="What is Power?">?</button></div>
        <p class="pfhelp" id="pfHelp" hidden>A rough score of the heroes you own: each one counts for his HP, attack and DEF. It has no effect in fights.</p>
        <ul class="pfrec">${recRows().map(r => `<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('')}</ul></div>
        <div class="pfr2"><i class="pfav" style="background-image:url(${av})"></i><div class="pfmsg"><span id="pfMs">${esc(S.pmsg || 'Off to the road!')}</span><button class="pfpen" id="pfMsE" aria-label="Edit message">${ic('pen')}</button></div>
        <div class="pfshow"><small>Showcase</small><div>${show().map(slot).join('')}</div></div></div></div>`;
    }
    return `<div class="pfavt"><div class="pfavh"><i class="pfav" style="background-image:url(${K.artOfAvatar()})"></i><div><b>${esc(profileName())}</b><small>${S.pav ? 'Your own avatar' : 'Follows the lobby art'}</small></div><button class="cbtn grey" id="pavAct"${S.pav ? '' : ' disabled'}>Use lobby art</button></div><div class="pfgrid">${K.grid(K.spec(S.pav))}</div></div>`;
  }
  function edit(id, key, max, dflt) {      // the pencil: the text turns into an input; Enter or leaving saves
    const el = document.getElementById(id), inp = document.createElement('input'); inp.maxLength = max; inp.value = S[key] || ''; inp.placeholder = dflt; inp.className = 'pfin'; el.replaceWith(inp); inp.focus();
    let done = false; const end = () => { if (done) return; done = true; S[key] = inp.value.trim().slice(0, max) || null; save(); render(); };
    inp.onblur = end; inp.onkeydown = e => { if (e.key === 'Enter') end(); };
  }
  function render() {
    const o = K.ov('profOv');
    o.classList.add('pf');
    o.innerHTML = `<button class="pfback" aria-label="Back">&#8249;</button><div class="pfwrap"><div class="pfcard">${body()}</div><div class="pftabs">${[['card', 'ID Card'], ['info', 'Info'], ['avatar', 'Avatar']].map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${ic(t[0])}${t[1]}</button>`).join('')}</div></div>`;
    const q = s => o.querySelector(s);
    q('.pfback').onclick = () => { K.close(o); setOpen = false; };
    o.onclick = e => { if (e.target === o) { K.close(o); setOpen = false; } };
    o.querySelectorAll('.pftabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; setOpen = false; SFX('click_001'); render(); });
    if (tab === 'card') {
      q('#pfFlip').onclick = () => { flip = !flip; q('.idc').classList.toggle('flip', flip); };
      q('#pfSave').onclick = shot;
      q('#pfSet').onclick = () => { setOpen = !setOpen; render(); };
      o.querySelectorAll('.pfpop button').forEach(b => b.onclick = () => { S.pcard = +b.dataset.c; setOpen = false; save(); render(); });
    } else if (tab === 'info') {
      q('#pfNmE').onclick = () => edit('pfNm', 'pname', 14, 'Wanderer'); q('#pfMsE').onclick = () => edit('pfMs', 'pmsg', MAXM, 'Off to the road!');
      q('#pfQ').onclick = () => { const h = q('#pfHelp'); h.hidden = !h.hidden; };
      q('#pfCopy').onclick = () => { try { navigator.clipboard.writeText(ID()); } catch (e) {} const b = q('#pfCopy'); b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 900); };
      o.querySelectorAll('.pfsl').forEach(b => b.onclick = () => pick(+b.dataset.i));
    } else {
      q('#pavAct').onclick = () => { S.pav = null; save(); render(); };
      K.wire(o, v => { S.pav = v; save(); render(); });
    }
  }
  function pick(i) {      // a showcase slot: a hero and costume, or none
    const p = K.ov('pfPickOv'), cur = show()[i];
    p.innerHTML = `<div class="box win wide"><div class="wh"><h3>Showcase hero ${i + 1}</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">${K.grid(cur && K.spec(cur))}</div><div class="wf"><button class="cbtn grey" id="pfClr"${cur ? '' : ' disabled'}>Clear</button></div></div>`;
    p.querySelector('.wx').onclick = () => K.close(p);
    const set = v => { const a = show(); a[i] = v; S.pshow = a; save(); K.close(p); render(); };
    p.querySelector('#pfClr').onclick = () => set(null);
    K.wire(p, set); K.open(p);
  }
  window.openProfile = () => { render(); K.open(K.ov('profOv')); };
})();
