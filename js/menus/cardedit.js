// ID card (UI 3, Profile): the card data, how it is drawn (on screen and as a PNG) and the card editor (BD2's Stickers and Backgrounds screens). Loaded after js/menus/lobby.js; js/menus/profile.js shows the card and opens the editor (`cardKit.edit`).
// Save: S.pcard = { bg, chip, st: [{ k, h, c, x, y, s, r, p }] } (null = the default card). bg = 'auto' (the backdrop of the first wallpaper slot), 'hall', a region name or '#rrggbb'. chip = gold | silver | rose | onyx.
// A sticker: k = 'hero' (the art with a white outline) or 'bust' (a round head badge), h = hero id, c = costume index, x and y = its centre as a share of the card (0-1), s = size (1 = 100%), r = turn in degrees, p = pinned. The array is the layer order, the last one on top.
// `cardKit`: get() (the saved card or the default), html(card, flip, edit), paint(card, width) (a canvas), shot(card) (downloads the PNG), edit(onClose) (the editor), ask(title, text, yes, fn) (a yes / cancel window), rows (set by profile.js: the records on the back).
(function () {
  const K0 = window.lobbyKit, SHOP = { id: 'shop', name: 'Shopkeeper' }, SK = [['shopkeeper', 'Shopkeeper'], ['shopkeeper_sundress', 'Sundress'], ['shopkeeper_summer', 'Summer']];
  const K = Object.assign({}, K0, {      // the shopkeeper's outfits are stickers too
    all: () => K0.all().concat(SHOP), costumes: h => h === SHOP ? SK.map(x => ({ id: x[0], n: x[1] })) : K0.costumes(h), owns: (h, i) => h === SHOP || K0.owns(h, i),
    spec: v => v && v.h === 'shop' ? (SK[v.c || 0] ? { h: SHOP, c: v.c || 0 } : null) : K0.spec(v), art: (h, c) => h === SHOP ? portrait(SK[c || 0][0]) : K0.art(h, c) });
  const MAXST = 34, AR = 1.75, BASE = { hero: .62, bust: .3 }, ttl = () => typeof achTitle === 'function' ? achTitle() : 'Newcomer';      // the title the player picked (js/menus/achievement.js)
  const COLORS = ['#1c3a22', '#6b1f1f', '#1d3b6e', '#7a4747', '#8fb26f', '#3b2a5c', '#2b2f3a', '#c9a35a'];
  const CHIPS = { gold: ['#f3dc8e', '#c79b3d'], silver: ['#eef1f5', '#9aa3b0'], rose: ['#ffd6d6', '#c8798a'], onyx: ['#5a5f6b', '#1c1e24'] };
  const IC = {
    bg: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6M9 9h.01"/>',
    stk: '<circle cx="12" cy="12" r="9"/><path d="M12 7l1.6 3.2 3.4.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4L7 10.700l3.4-.5z"/>',
    undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-4"/>', redo: '<path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h4"/>',
    flip: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', sort: '<path d="M4 7h16M4 12h16M4 17h10"/>', check: '<path d="M5 12l5 5 9-10"/>',
    up: '<path d="M12 3l8 4-8 4-8-4z"/><path d="M4 13l8 4 8-4M12 20v-3"/>', down: '<path d="M4 7l8 4 8-4M12 4v3"/><path d="M12 13l8 4-8 4-8-4z"/>', pin: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', rot: '<path d="M5 12a7 7 0 107-7M5 5v4h4"/>', save: '<path d="M12 4v11m-4-4l4 4 4-4M5 20h14"/>',
  };
  const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ---- the card -----------------------------------------------------------
  const firstOwned = h => { const i = K.costumes(h).findIndex((c, i) => K.owns(h, i)); return i < 0 ? null : { h: h.id, c: i }; };
  const lead = () => { const l = K.slots()[0]; return l ? { h: l.h.id, c: l.c } : { h: hero().id, c: 0 }; };
  const dflt = () => ({ bg: 'auto', chip: 'gold', st: [Object.assign({ k: 'hero', x: .76, y: .56, s: 1.2, r: 0 }, lead())] });
  const get = () => { const c = S.pcard; return c && typeof c === 'object' && Array.isArray(c.st) ? JSON.parse(JSON.stringify(c)) : dflt(); };
  const bgOf = c => {
    const b = c.bg; if (b && b[0] === '#') return { color: b };
    const k = b && b !== 'auto' ? K.bgOk(b) : null; if (k) return { src: k === 'hall' ? K.HALLSRC : K.regionSrc(k) };
    const l = K.slots()[0] || { h: hero(), bg: null }, r = K.bgOk(l.bg) || K.regionOf(l.h);
    return { src: r && r !== 'hall' ? K.regionSrc(r) : K.HALLSRC };
  };
  const stkHtml = (s, i, edit) => {
    const sp = K.spec({ h: s.h, c: s.c }); if (!sp) return '';
    const art = K.art(sp.h, sp.c), size = BASE[s.k] * s.s * 100;
    return `<div class="stk ${s.k}${s.p ? ' pin' : ''}"${edit ? ` data-i="${i}"` : ''} style="${stkStyle(s, size)}">${s.k === 'hero' ? `<img src="${art}" alt="" draggable="false">` : `<i style="background-image:url(${art})"></i>`}</div>`;
  };
  const stkStyle = (s, size) => `left:${s.x * 100}%;top:${s.y * 100}%;height:${size == null ? BASE[s.k] * s.s * 100 : size}%;transform:translate(-50%,-50%) rotate(${s.r}deg)`;
  const front = (c, edit, who) => {
    const b = bgOf(c);
    return `<i class="idbg" style="${b.color ? 'background:' + b.color : 'background-image:url(' + b.src + ')'}"></i><i class="idpat"></i><div class="idst">${c.st.map((s, i) => stkHtml(s, i, edit)).join('')}</div><i class="chip c-${CHIPS[c.chip] ? c.chip : 'gold'}"></i><small class="idt">${who ? esc(who.title) : ttl()}</small><b class="idn">${esc(who ? who.name : profileName())}</b><span class="idi">ID ${esc(who ? who.id : profileId())}</span>`;
  };
  const back = who => `<b class="idn">${esc(who ? who.name : profileName())}</b><ul>${(who ? who.rows : api.rows ? api.rows() : []).map(r => `<li><span>${esc(r[0])}</span><b>${esc(r[1])}</b></li>`).join('')}</ul>`;
  const html = (c, flip, edit, who) => `<div class="idc${flip ? ' flip' : ''}"><div class="idf front">${front(c, edit, who)}</div><div class="idf back">${back(who)}</div></div>`;
  // your card as others get it: an 'auto' backdrop is settled here
  const share = () => {
    const c = get(), l = K.slots()[0] || { h: hero(), bg: null };
    if (!c.bg || c.bg === 'auto') c.bg = K.bgOk(l.bg) || K.regionOf(l.h) || 'hall';
    return c;
  };
  // another player's card, with only values that are safe to draw
  const clean = c => {
    const n = (v, d) => (Number.isFinite(+v) ? +v : d), b = String((c && c.bg) || '');
    return { bg: /^#[0-9a-f]{6}$/i.test(b) || K.bgOk(b) ? b : 'hall', chip: c && c.chip, st: (c && Array.isArray(c.st) ? c.st : []).slice(0, 30).filter(Boolean).map(s => ({ k: s.k === 'bust' ? 'bust' : 'hero', h: String(s.h), c: n(s.c, 0) | 0, x: n(s.x, .5), y: n(s.y, .5), s: n(s.s, 1), r: n(s.r, 0) })) };
  };

  // ---- the picture (BD2's save button) --------------------------------------
  const imgs = {};
  const load = src => imgs[src] || (imgs[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
  function outlined(im, w, h, t) {      // the art with a white outline t pixels wide
    const sil = document.createElement('canvas'); sil.width = w; sil.height = h; const sg = sil.getContext('2d');
    sg.drawImage(im, 0, 0, w, h); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, w, h);
    const o = document.createElement('canvas'); o.width = w + t * 2; o.height = h + t * 2; const g = o.getContext('2d');
    for (let a = 0; a < 16; a++) g.drawImage(sil, t + Math.cos(a / 16 * 6.2832) * t, t + Math.sin(a / 16 * 6.2832) * t);
    g.drawImage(im, t, t, w, h); return o;
  }
  async function paint(c, W) {
    const H = Math.round(W / AR), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), b = bgOf(c);
    if (b.color) { g.fillStyle = b.color; g.fillRect(0, 0, W, H); }
    else { const im = await load(b.src); if (im) { const iw = im.naturalWidth || 1600, ih = im.naturalHeight || 720, k = Math.max(W / iw, H / ih); g.drawImage(im, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); } else { g.fillStyle = '#2a2d3d'; g.fillRect(0, 0, W, H); } }
    const cell = W * .034;      // the checker pattern fades in from the left and right edges
    for (let y = 0, r = 0; y < H; y += cell, r++) for (let x = 0, q = 0; x < W; x += cell, q++) {
      if ((q + r) % 2) continue; const e = Math.max(1 - x / (W * .3), (x / W - .82) / .18, 0); if (e <= 0) continue; g.fillStyle = `rgba(255,255,255,${(.16 * e).toFixed(3)})`; g.fillRect(x, y, cell, cell);
    }
    for (const s of c.st) {
      const sp = K.spec({ h: s.h, c: s.c }); if (!sp) continue; const im = await load(K.art(sp.h, sp.c)); if (!im) continue;
      const d = BASE[s.k] * s.s * H, ar = im.naturalWidth / im.naturalHeight, t = Math.max(2, Math.round(H * .012));
      g.save(); g.translate(s.x * W, s.y * H); g.rotate(s.r * Math.PI / 180);
      if (s.k === 'hero') { const w = Math.round(d * ar), h = Math.round(d), o = outlined(im, w, h, t); g.shadowColor = '#0006'; g.shadowBlur = H * .02; g.shadowOffsetY = H * .01; g.drawImage(o, -w / 2 - t, -h / 2 - t); }
      else { g.shadowColor = '#0006'; g.shadowBlur = H * .02; g.beginPath(); g.arc(0, 0, d / 2 + t, 0, 6.2832); g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; g.save(); g.beginPath(); g.arc(0, 0, d / 2, 0, 6.2832); g.clip(); g.fillStyle = '#cfd6da'; g.fillRect(-d / 2, -d / 2, d, d); g.drawImage(im, -d / 2 - d * .65, -d / 2, d * 2.3, d * 2.3 / ar); g.restore(); }
      g.restore();
    }
    const cw = W * .11, ch = cw / 1.35, cx = W * .1, cy = H * .3, cc = CHIPS[c.chip] || CHIPS.gold, gr = g.createLinearGradient(cx, cy, cx + cw, cy + ch);
    gr.addColorStop(0, cc[0]); gr.addColorStop(1, cc[1]); g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(cx, cy, cw, ch, W * .005) : g.rect(cx, cy, cw, ch); g.fill();
    g.strokeStyle = '#0004'; g.lineWidth = W * .002; g.strokeRect(cx + cw * .06, cy + ch * .06, cw * .88, ch * .88); g.beginPath(); g.moveTo(cx + cw / 2, cy); g.lineTo(cx + cw / 2, cy + ch); g.moveTo(cx, cy + ch / 2); g.lineTo(cx + cw, cy + ch / 2); g.stroke();
    const f = W / 1010; g.shadowColor = '#0008'; g.shadowBlur = 6 * f; g.fillStyle = '#fff'; g.font = `600 ${26 * f}px sans-serif`; g.globalAlpha = .8; g.fillText(ttl(), 32 * f, H * .875); g.globalAlpha = 1;
    g.font = `700 ${54 * f}px sans-serif`; g.fillText(profileName(), 32 * f, H * .955); g.font = `600 ${24 * f}px sans-serif`; g.textAlign = 'right'; g.fillText('ID ' + profileId(), W - 30 * f, H * .955);
    return cv;
  }
  async function shot(c) { const cv = await paint(c, 1050), a = document.createElement('a'); a.download = 'wanderblade-id-card.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }

  function ask(title, text, yes, fn) {      // a small yes / cancel window; it is moved to the end so it lies over the editor
    const o = K.ov('cardAskOv'); o.parentNode.appendChild(o);
    o.innerHTML = `<div class="box win dlg"><div class="wh"><h3>${title}</h3></div><div class="wb"><p class="cdlg">${text}</p></div><div class="wf"><button class="cbtn grey" id="caNo">Cancel</button><button class="cbtn yellow" id="caYes">${yes}</button></div></div>`;
    o.querySelector('#caNo').onclick = () => K.close(o); o.querySelector('#caYes').onclick = () => { K.close(o); fn(); }; K.open(o);
  }

  // ---- the editor -----------------------------------------------------------
  let ed = null, drag = null;
  const dirty = () => JSON.stringify(ed.card) !== ed.base;
  const push = () => { ed.hist.push(JSON.stringify(ed.card)); if (ed.hist.length > 60) ed.hist.shift(); ed.fut = []; };
  const mutate = fn => { push(); fn(ed.card); render(); };
  const arts = () => K.all().flatMap(h => K.costumes(h).map((c, i) => K.owns(h, i) ? { h, i, n: c.n } : null).filter(Boolean));
  const byName = a => ed.sort ? a.slice().sort((x, y) => heroNm(x.h).localeCompare(heroNm(y.h)) || x.i - y.i) : a;
  const PRESETS = [
    ['Solo hero', (l) => [Object.assign({ k: 'hero', x: .76, y: .56, s: 1.2, r: 0 }, l.a)]],
    ['Duo', (l) => [Object.assign({ k: 'hero', x: .64, y: .58, s: 1.1, r: -4 }, l.a)].concat(l.b ? [Object.assign({ k: 'hero', x: .86, y: .56, s: 1, r: 4 }, l.b)] : [])],
    ['Busts', (l) => [l.a, l.b, l.c].filter(Boolean).map((v, i) => Object.assign({ k: 'bust', x: .6 + i * .15, y: .3, s: 1, r: 0 }, v))],
    ['Blank', () => []],
  ];
  const presetArts = () => { const a = lead(), o = K0.all().filter(heroOwned).map(firstOwned).filter(x => x && x.h !== a.h); return { a, b: o[0], c: o[1] }; };

  function edit(onClose) {
    const o = K.ov('cardEdOv'); o.classList.add('ced');
    ed = { card: get(), hist: [], fut: [], sel: -1, top: 'stk', sub: 'all', sort: 0, layers: false, flip: false, pre: false, onClose };
    ed.base = JSON.stringify(ed.card); drag = null;
    o.onpointerdown = down; o.onpointermove = move; o.onpointerup = o.onpointercancel = up;
    render(); K.open(o);
  }
  function toast(m) { const t = document.querySelector('#cardEdOv .ctoast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1500); }
  function leave() { const o = K.ov('cardEdOv'), done = () => { K.close(o); const f = ed.onClose; ed = null; if (f) f(); }; if (dirty()) ask('Leave editor', 'The changes to your ID card are not saved.', 'Leave', done); else done(); }

  function tileHtml(a, v, nm, on, inner, cls) { return `<button class="ct${on ? ' on' : ''}" data-a="${a}" data-v="${esc(v)}" title="${esc(nm)}"><i class="${cls}" ${inner}></i><small>${esc(nm)}</small></button>`; }
  function tiles() {
    const c = ed.card, sub = ed.sub, out = [];
    if (ed.top === 'bg') {
      if (sub === 'all' || sub === 'region') {
        const keys = K.bgKeys(); if (ed.sort) keys.sort((x, y) => K.bgName(x).localeCompare(K.bgName(y)));
        const au = bgOf({ bg: 'auto' }); out.push(tileHtml('bg', 'auto', 'Auto', c.bg === 'auto', `style="background-image:url(${au.src})"`, 'tbg'));
        keys.forEach(k => out.push(tileHtml('bg', k, K.bgName(k), c.bg === k, `style="background-image:url(${k === 'hall' ? K.HALLSRC : K.regionSrc(k)})"`, 'tbg')));
      }
      if (sub === 'all' || sub === 'color') COLORS.forEach(k => out.push(tileHtml('bg', k, 'Color', c.bg === k, `style="background:${k}"`, 'tbg')));
    } else {
      if (sub === 'all' || sub === 'chip') Object.keys(CHIPS).forEach(k => out.push(tileHtml('chip', k, k[0].toUpperCase() + k.slice(1) + ' chip', c.chip === k, '', 'tchip chip c-' + k)));
      if (sub === 'all' || sub === 'hero') byName(arts()).forEach(x => out.push(tileHtml('hero', x.h.id + ':' + x.i, heroNm(x.h), false, `style="background-image:url(${K.art(x.h, x.i)})"`, 'th')));
      if (sub === 'all' || sub === 'bust') byName(arts()).forEach(x => out.push(tileHtml('bust', x.h.id + ':' + x.i, heroNm(x.h), false, `style="background-image:url(${K.art(x.h, x.i)})"`, 'tb')));
    }
    return out.join('') || '<p class="cempty">Nothing here yet.</p>';
  }
  function layerList() {
    const st = ed.card.st; if (!st.length) return '<p class="cempty">Nothing is placed on the card.</p>';
    return st.map((s, i) => { const sp = K.spec({ h: s.h, c: s.c }); return `<button class="cl${ed.sel === i ? ' on' : ''}" data-l="${i}"><i class="${s.k === 'bust' ? 'tb' : 'th'}" style="background-image:url(${sp ? K.art(sp.h, sp.c) : ''})"></i><span>${sp ? esc(heroNm(sp.h)) : 'Hidden'}<small>${s.k === 'bust' ? 'Bust' : 'Hero'} · ${Math.round(s.s * 100)}%</small></span>${s.p ? ic('pin') : ''}</button>`; }).reverse().join('');
  }
  function render() {
    const o = K.ov('cardEdOv'), c = ed.card, bgTop = ed.top === 'bg', n = c.st.length, d = dirty();
    const subs = bgTop ? [['all', 'View All'], ['region', 'Region'], ['color', 'Color']] : [['all', 'View All'], ['chip', 'Microchip'], ['hero', 'Hero'], ['bust', 'Bust']];
    o.innerHTML = `<button class="pfback" aria-label="Back">&#8249;</button><h2 class="ctitle">${ic(ed.top)}${bgTop ? 'Backgrounds' : 'Stickers'}</h2>
      <div class="crail">${[['bg', 'Backgrounds'], ['stk', 'Stickers']].map(t => `<button data-top="${t[0]}" class="${ed.top === t[0] ? 'on' : ''}" aria-label="${t[1]}">${ic(t[0])}</button>`).join('')}</div>
      <div class="csub">${subs.map(s => `<button data-sub="${s[0]}" class="${ed.sub === s[0] ? 'on' : ''}">${s[1]}</button>`).join('')}</div>
      <div class="ctop"><div class="cpair"><button id="ceUndo" aria-label="Undo"${ed.hist.length ? '' : ' disabled'}>${ic('undo')}</button><button id="ceRedo" aria-label="Redo"${ed.fut.length ? '' : ' disabled'}>${ic('redo')}</button></div><span class="pfsp"></span>
        <button class="cr${ed.flip ? ' on' : ''}" id="ceFlip" aria-label="Flip the card">${ic('flip')}</button><button class="cpre" id="cePre">${ic('layers')}Preset</button>${ed.pre ? `<div class="cprepop">${PRESETS.map((p, i) => `<button data-p="${i}">${p[0]}</button>`).join('')}</div>` : ''}</div>
      <div class="cstage" id="ceStage">${html(c, ed.flip, true)}<div class="selbox" hidden><i class="hd rot" data-hd="rot">${ic('rot')}</i><i class="hd tl" data-hd="sc"></i><i class="hd tr" data-hd="sc"></i><i class="hd bl" data-hd="sc"></i><i class="hd br" data-hd="sc"></i><b class="sl"></b></div><i class="cguide"></i></div>
      <div class="cbar"><div class="cgrp"><button id="ceUp" aria-label="Bring forward">${ic('up')}</button><button id="ceDn" aria-label="Send backward">${ic('down')}</button><button id="cePin" aria-label="Pin">${ic('pin')}</button></div><button class="cround" id="ceReset" aria-label="Reset size and turn">Reset</button><button class="cround" id="ceDel" aria-label="Delete">${ic('trash')}</button></div>
      <div class="cpanel"><div class="cph"><span>Placement ${n}/${MAXST}</span><button id="ceLay" class="${ed.layers ? 'on' : ''}" aria-label="Layers">${ic('layers')}</button><button class="csort${ed.sort ? ' on' : ''}" id="ceSort" aria-label="Sort by name" title="Sort by name">${ic('sort')}</button></div>
        <div class="cgrid">${ed.layers ? layerList() : tiles()}</div><button class="csave" id="ceSave"${d ? '' : ' disabled'}>${ic('check')}Save</button></div><div class="ctoast"></div>`;
    const q = s => o.querySelector(s), qa = s => o.querySelectorAll(s);
    q('.pfback').onclick = leave;
    qa('.crail button').forEach(b => b.onclick = () => { ed.top = b.dataset.top; ed.sub = 'all'; ed.layers = false; SFX('click_001'); render(); });
    qa('.csub button').forEach(b => b.onclick = () => { ed.sub = b.dataset.sub; ed.layers = false; render(); });
    q('#ceUndo').onclick = () => { if (!ed.hist.length) return; ed.fut.push(JSON.stringify(ed.card)); ed.card = JSON.parse(ed.hist.pop()); ed.sel = Math.min(ed.sel, ed.card.st.length - 1); render(); };
    q('#ceRedo').onclick = () => { if (!ed.fut.length) return; ed.hist.push(JSON.stringify(ed.card)); ed.card = JSON.parse(ed.fut.pop()); ed.sel = Math.min(ed.sel, ed.card.st.length - 1); render(); };
    q('#ceFlip').onclick = () => { ed.flip = !ed.flip; ed.pre = false; render(); };
    q('#cePre').onclick = () => { ed.pre = !ed.pre; render(); };
    qa('.cprepop button').forEach(b => b.onclick = () => { ed.pre = false; mutate(cd => { cd.st = PRESETS[+b.dataset.p][1](presetArts()).slice(0, MAXST); ed.sel = -1; }); });
    q('#ceUp').onclick = () => { const i = ed.sel; if (i >= 0 && i < c.st.length - 1) mutate(cd => { [cd.st[i], cd.st[i + 1]] = [cd.st[i + 1], cd.st[i]]; ed.sel = i + 1; }); };
    q('#ceDn').onclick = () => { const i = ed.sel; if (i > 0) mutate(cd => { [cd.st[i], cd.st[i - 1]] = [cd.st[i - 1], cd.st[i]]; ed.sel = i - 1; }); };
    q('#cePin').onclick = () => { const i = ed.sel; if (i >= 0) mutate(cd => { cd.st[i].p = !cd.st[i].p; if (!cd.st[i].p) delete cd.st[i].p; }); };
    q('#ceReset').onclick = () => { const i = ed.sel; if (i >= 0) mutate(cd => { cd.st[i].s = 1; cd.st[i].r = 0; }); };
    q('#ceDel').onclick = () => { const i = ed.sel; if (i >= 0) mutate(cd => { cd.st.splice(i, 1); ed.sel = -1; }); };
    q('#ceLay').onclick = () => { ed.layers = !ed.layers; render(); };
    q('#ceSort').onclick = () => { ed.sort = ed.sort ? 0 : 1; render(); };
    q('#ceSave').onclick = () => { if (!dirty()) return; S.pcard = JSON.parse(JSON.stringify(ed.card)); save(); ed.base = JSON.stringify(ed.card); SFX('click_001'); render(); toast('Saved'); };
    qa('.cl').forEach(b => b.onclick = () => { ed.sel = +b.dataset.l; render(); });
    qa('.ct').forEach(b => b.onclick = () => {
      const a = b.dataset.a, v = b.dataset.v;
      if (a === 'bg') mutate(cd => { cd.bg = v; }); else if (a === 'chip') mutate(cd => { cd.chip = v; });
      else if (c.st.length >= MAXST) toast(`You can place up to ${MAXST} stickers.`);
      else { const [h, i] = v.split(':'), k = c.st.length; mutate(cd => { cd.st.push({ k: a, h, c: +i, x: clamp(.5 + (k % 5 - 2) * .04, .1, .9), y: a === 'bust' ? .4 : .5, s: 1, r: 0 }); ed.sel = cd.st.length - 1; ed.flip = false; }); }
    });
    qa('.stk img').forEach(im => { if (!im.complete) im.addEventListener('load', placeSel); });
    placeSel(); tools(); requestAnimationFrame(placeSel);      // once more after the layout: the art may not have its size yet
  }
  function tools() {      // the toolbar and the layer list follow the selection (no redraw, so a drag keeps going)
    const o = document.getElementById('cardEdOv'), st = ed.card.st, i = ed.sel, need = i >= 0 && !!st[i] && !ed.flip, q = s => o.querySelector(s);
    ['#ceUp', '#ceDn', '#cePin', '#ceReset', '#ceDel'].forEach(k => q(k).disabled = !need);
    if (need) { q('#ceUp').disabled = i >= st.length - 1; q('#ceDn').disabled = i <= 0; }
    q('#cePin').classList.toggle('on', need && !!st[i].p);
    o.querySelectorAll('.cl').forEach(b => b.classList.toggle('on', +b.dataset.l === i));
  }
  function placeSel() {      // the frame (corner handles, turn handle, size) follows the selected sticker
    const o = document.getElementById('cardEdOv'), sb = o && o.querySelector('.selbox'); if (!sb || !ed) return;
    const s = ed.card.st[ed.sel], el = s && !ed.flip && o.querySelector(`.stk[data-i="${ed.sel}"]`);
    if (!el || !el.offsetWidth) { sb.hidden = true; return; }
    sb.hidden = false; const t = sb.style; t.left = s.x * 100 + '%'; t.top = s.y * 100 + '%'; t.width = el.offsetWidth + 'px'; t.height = el.offsetHeight + 'px'; t.transform = `translate(-50%,-50%) rotate(${s.r}deg)`;
    sb.querySelector('.sl').textContent = Math.round(s.s * 100) + '%'; sb.classList.toggle('pin', !!s.p);
    o.querySelectorAll('.stk').forEach(e => e.classList.toggle('sel', +e.dataset.i === ed.sel));
  }
  function down(e) {
    if (!ed || ed.flip) return; const o = e.currentTarget, stage = o.querySelector('#ceStage'); if (!stage || !e.target.closest('#ceStage')) return;
    const hd = e.target.closest('[data-hd]'), sk = e.target.closest('.stk'), r = stage.getBoundingClientRect(), st = ed.card.st;
    if (hd) {
      const s = st[ed.sel]; if (!s || s.p) return; const cx = r.left + s.x * r.width, cy = r.top + s.y * r.height;
      drag = { m: hd.dataset.hd, s, cx, cy, s0: s.s, r0: s.r, d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a0: Math.atan2(e.clientY - cy, e.clientX - cx), moved: false };
    } else if (sk) {
      const i = +sk.dataset.i, s = st[i]; ed.sel = i; drag = s.p ? null : { m: 'mv', s, x0: s.x, y0: s.y, px: e.clientX, py: e.clientY, moved: false };
      placeSel(); tools();
    } else { if (ed.sel >= 0) { ed.sel = -1; placeSel(); tools(); } return; }
    if (drag) { try { o.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
  }
  function move(e) {
    if (!drag || !ed) return; const o = e.currentTarget, stage = o.querySelector('#ceStage'), r = stage.getBoundingClientRect(), s = drag.s; let guide = false;
    if (!drag.moved) { const keep = s.x; push(); drag.moved = true; s.x = keep; }
    if (drag.m === 'mv') { s.x = clamp(drag.x0 + (e.clientX - drag.px) / r.width, 0, 1); s.y = clamp(drag.y0 + (e.clientY - drag.py) / r.height, 0, 1); if (Math.abs(s.x - .5) < .012) { s.x = .5; guide = true; } }
    else if (drag.m === 'sc') s.s = clamp(drag.s0 * Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) / drag.d0, .2, 4);
    else { let a = (Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) - drag.a0) * 180 / Math.PI + drag.r0; a = ((a % 360) + 540) % 360 - 180; for (const t of [-180, -90, 0, 90, 180]) if (Math.abs(a - t) < 3) a = t; s.r = Math.round(a * 2) / 2; }
    const el = o.querySelector(`.stk[data-i="${ed.sel}"]`); if (el) el.setAttribute('style', stkStyle(s));
    o.querySelector('.cguide').classList.toggle('on', guide); placeSel();
  }
  function up(e) { if (!drag) return; const moved = drag.moved; drag = null; if (ed && e.currentTarget.querySelector) { const g = e.currentTarget.querySelector('.cguide'); if (g) g.classList.remove('on'); } if (moved && ed) render(); }

  const api = window.cardKit = { share, clean, get, html, paint, shot, edit, ask, rows: null, dirtyCheck: () => !!ed && dirty() };
})();
