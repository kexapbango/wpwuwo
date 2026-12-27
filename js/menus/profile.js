// Player profile window (UI 3, Profile): three tabs, ID Card, Info and Avatar, as BD2. Loaded after js/menus/lobby.js (the avatar and wallpaper helpers, `lobbyKit`) and js/menus/cardedit.js (the card, `cardKit`).
// Save: S.pname (name), S.pid (player ID, made once), S.pmsg (the one-line message), S.pshow ([{h, c}|null, {h, c}|null] showcase heroes), S.pcard (the ID card, see js/menus/cardedit.js), S.rec ({ runs, wins, far: [arc, day] } filled by `recEnd`).
// `profilePower()` is a rough score of the owned heroes (no effect in fights); `profileId()` the player ID; `recEnd(win)` is called when a run ends.
(function () {
  const K = window.lobbyKit, C = window.cardKit, MAXM = 24, ttl = () => typeof achTitle === 'function' ? achTitle() : 'Newcomer';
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
  let tab = 'card', flip = false, other = null;      // other = { p: their online profile, acts: [{ label, fn, sure }] }; null = your own
  const json = (t, d) => { try { return JSON.parse(t) || d; } catch (e) { return d; } };
  const pic = p => (/^assets\/(?!.*(\.\.|alt\/))[\w\/.-]+$/.test(p || '') ? p + '?v=' + VER : '');
  const num = v => Number(v || 0).toLocaleString('en-US');
  function theirs() {      // their profile: the same three tabs, nothing to edit
    const p = other.p, rows = json(p.rec, []).filter(Array.isArray).slice(0, 8);
    if (tab === 'card') return `<div class="pftools"><span class="pfsp"></span><button class="pfr" id="pfFlip" aria-label="Flip">${ic('flip')}</button></div>${C.html(C.clean(json(p.card, null)), flip, false, { name: p.name, title: p.title || '', id: p.pid || '-', rows })}`;
    if (tab === 'avatar') return `<div class="pfavt">${pic(p.av) ? `<img src="${pic(p.av)}" alt="">` : ''}<div><h3>${esc(p.avn || p.name)}</h3><p>${esc(p.avc || '')}</p></div></div>`;
    const sl = json(p.show, []), one = v => { const s = v && K.spec(v); return `<span class="pfsl">${s ? `<i style="background-image:url(${K.art(s.h, s.c)})"></i>` : ''}</span>`; };
    return `<div class="pfinfo"><div class="pfl"><div class="pfname">${esc(p.name)}</div><div class="pftitle"><span>${esc(p.title || '')}</span></div>
      <div class="pfpow">Total Power <b>${num(p.power)}</b></div><ul class="pfrec">${rows.map(r => `<li><span>${esc(r[0])}</span><b>${esc(r[1])}</b></li>`).join('')}</ul></div>
      <div class="pfr2"><i class="pfav" style="background-image:url(${pic(p.av)})"></i><div class="pfmsg"><span>${esc(p.msg || '')}</span></div>
      <div class="pfshow"><small>Showcase</small><div>${[0, 1].map(i => one(sl[i])).join('')}</div></div></div></div>`;
  }
  C.rows = recRows;      // the back of the card lists the records
  const slot = (v, i) => { const s = v && K.spec(v); return `<button class="pfsl" data-i="${i}" aria-label="Showcase hero ${i + 1}">${s ? `<i style="background-image:url(${K.art(s.h, s.c)})"></i>` : '<b>+</b>'}</button>`; };
  const show = () => [0, 1].map(i => (S.pshow || [])[i] || null);

  function body() {
    if (other) return theirs();
    if (tab === 'card') {
      return `<div class="pftools"><button class="pfr" id="pfFlip" aria-label="Flip">${ic('flip')}</button><button class="pfr" id="pfSave" aria-label="Save as image">${ic('save')}</button><span class="pfsp"></span><button class="pfp" id="pfSet">${ic('gear')}ID Card Settings</button></div>${C.html(C.get(), flip)}`;
    }
    if (tab === 'avatar') {      // no picker: the avatar is the selected hero
      const h = hero();
      return `<div class="pfavt"><img src="${K.art(h, 0)}" alt=""><div><h3>${heroNm(h)}</h3><p>${K.costumes(h)[0].n}</p><p class="pfnote">Your avatar is your selected hero. Pick another hero in Character to change it.</p></div></div>`;
    }
    if (tab === 'info') {
      const av = K.artOfAvatar();
      return `<div class="pfinfo"><div class="pfl">
        <div class="pfname"><span id="pfNm">${esc(profileName())}</span><button class="pfpen" id="pfNmE" aria-label="Edit name">${ic('pen')}</button></div>
        <div class="pfid">ID ${ID()}<button class="pfpen" id="pfCopy" aria-label="Copy ID">${ic('copy')}</button><button class="pfpen" id="pfIdE" aria-label="Change ID">${ic('pen')}</button></div>
        <div class="pftitle"><button id="pfTitle" aria-label="Change title">${esc(ttl())}<svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16z"/></svg></button></div>
        <div class="pfpow">Total Power <b>${profilePower().toLocaleString('en-US')}</b><button class="pfq" id="pfQ" aria-label="What is Power?">?</button></div>
        <p class="pfhelp" id="pfHelp" hidden>A rough score of the heroes you own: each one counts for his HP, attack and DEF. It has no effect in fights.</p>
        <ul class="pfrec">${recRows().map(r => `<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('')}</ul></div>
        <div class="pfr2"><i class="pfav" style="background-image:url(${av})"></i><div class="pfmsg"><span id="pfMs">${esc(S.pmsg || 'Off to the road!')}</span><button class="pfpen" id="pfMsE" aria-label="Edit message">${ic('pen')}</button></div>
        <div class="pfshow"><small>Showcase</small><div>${show().map(slot).join('')}</div></div></div></div>`;
    }
  }
  function edit(id, key, max, dflt) {      // the pencil: the text turns into an input; Enter or leaving saves
    const el = document.getElementById(id), inp = document.createElement('input'); inp.maxLength = max; inp.value = S[key] || ''; inp.placeholder = dflt; inp.className = 'pfin'; el.replaceWith(inp); inp.focus();
    let done = false; const end = () => { if (done) return; done = true; S[key] = inp.value.trim().slice(0, max) || null; save(); render(); };
    inp.onblur = end; inp.onkeydown = e => { if (e.key === 'Enter') end(); };
  }
  function render() {
    const o = K.ov('profOv');
    o.classList.add('pf');
    o.classList.toggle('pfo', !!other);
    o.innerHTML = `<button class="pfback" aria-label="Back">&#8249;</button><div class="pfwrap"><div class="pfcard">${body()}</div><div class="pftabs">${[['card', 'ID Card'], ['info', 'Info'], ['avatar', 'Avatar']].map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${ic(t[0])}${t[1]}</button>`).join('')}</div></div>`;
    if (other) {
      o.insertAdjacentHTML('beforeend', `<div class="pfuid">ID ${esc(other.p.pid || '-')}<button class="pfr" aria-label="Copy ID">${ic('copy')}</button></div><div class="pfacts">${other.acts.map((a, i) => `<button data-a="${i}">${a.label}</button>`).join('')}</div>`);
      o.querySelector('.pfuid button').onclick = () => { try { navigator.clipboard.writeText(other.p.pid); } catch (e) {} };
      o.querySelectorAll('.pfacts button').forEach(b => b.onclick = () => {
        const a = other.acts[+b.dataset.a];
        if (a.sure && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again'; return; }
        K.close(o); a.fn();
      });
    }
    const q = s => o.querySelector(s);
    q('.pfback').onclick = () => K.close(o);
    o.onclick = e => { if (e.target === o) K.close(o); };
    o.querySelectorAll('.pftabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; SFX('click_001'); render(); });
    if (tab === 'card') {
      q('#pfFlip').onclick = () => { flip = !flip; q('.idc').classList.toggle('flip', flip); };
      if (!other) { q('#pfSave').onclick = () => C.shot(C.get()); q('#pfSet').onclick = () => { C.edit(render); }; }      // the editor lies over the Profile; closing it redraws the card
    } else if (tab === 'info' && !other) {
      q('#pfNmE').onclick = () => edit('pfNm', 'pname', 14, 'Wanderer'); q('#pfMsE').onclick = () => edit('pfMs', 'pmsg', MAXM, 'Off to the road!');
      q('#pfTitle').onclick = () => { if (typeof titlePick === 'function') titlePick(render); };
      q('#pfIdE').onclick = () => Friends.editId(render);
      q('#pfQ').onclick = () => { const h = q('#pfHelp'); h.hidden = !h.hidden; };
      q('#pfCopy').onclick = () => { try { navigator.clipboard.writeText(ID()); } catch (e) {} const b = q('#pfCopy'); b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 900); };
      o.querySelectorAll('.pfsl').forEach(b => b.onclick = () => pick(+b.dataset.i));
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
  window.openProfile = () => { other = null; render(); K.open(K.ov('profOv')); };
  window.openFriend = (p, acts) => { other = { p, acts }; tab = 'info'; flip = false; const o = K.ov('profOv'); o.parentNode.appendChild(o); render(); K.open(o); };
})();
