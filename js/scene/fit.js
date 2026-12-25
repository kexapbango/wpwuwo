// Debug weapon-fit screen (Debug menu -> "Weapon fit screen"): puts a weapon of the pack into a hero's hand and exports the numbers.
// Classic script, loaded after js/core/debug.js; reads js/heroes/weapons.js (data and resolver) and Rig.draw's weapon argument (js/scene/rig.js). It builds its own overlay #fitOv.
// Numbers made here are kept in this browser (localStorage 'wanderblade_wfit') and take effect in the game at once; "Export" prints them as text to paste into js/heroes/weapons.js.
(() => {
  const FS = { hero: 'ranger3', fam: 'sword', d: 1, img: 0, anim: 'idle', real: false, wm: false, help: true, t: .3, play: false, scope: 'fam', orig: false, zoom: 1 };
  const LAYERS = ['fam', 'des', 'rig', 'rigdes'];
  const LNAME = { fam: 'This whole family', des: 'This design', rig: 'This hero', rigdes: 'This hero + design' };
  const SL = [['gx', 'Grip sideways', 0, 1, .01, 'Where on the weapon the hand holds it, from its left end (0) to its right end (1).'], ['gy', 'Grip up/down', 0, 1, .01, 'Where on the weapon the hand holds it, from its top (0) to its bottom (1).'], ['ang', 'Turn', -180, 180, 1, 'Turns the weapon around the hand, in degrees.'], ['len', 'Size', 40, 800, 5, 'How long the weapon is drawn, in pixels. Bigger is longer.'], ['x', 'Move sideways', -200, 200, 1, 'Slides the weapon forward or back, away from the hand.'], ['y', 'Move up/down', -200, 200, 1, 'Lifts or lowers the weapon.'], ['dx', 'Slide in hand', -100, 100, 1, 'Only for a plain swap (no red +): slides the weapon along the hand.']];
  const lines = a => a.map(([n, t]) => `<div><b>${n}:</b> ${t}</div>`).join('');
  const HELP = {
    hHero: [['Hero', 'whose hand holds the weapon.'], ['Original part', "hides the pack weapon and shows the hero's own weapon part."], ['Zoom', 'makes the hero bigger so you can see the hand.']],
    hAnim: [['In-game attack', 'the attack the game really plays for this hero.'], ['Weapon motion', 'the motion of the weapon family you picked below (sword slash, spear thrust, bow draw, staff cast).'], ['The other names', 'one animation each. Use Play and the Time bar below to watch it.']],
    hFam: [['Weapon family', 'the kind of weapon. Each family has 8 designs.']],
    hUse: [['Red frame', 'the design the game uses. Orange is the one you are looking at.'], ['Use design N in the game', 'makes the design you are looking at the one the game uses.'], ['Look 1 to 4', 'the same design in each rarity, Common to Legendary.']],
    hScope: [['Apply my changes to', 'where the numbers you change are kept.'], ['This whole family', 'every weapon of this family, on every hero.'], ['This design', 'only this design.'], ['This hero', 'only this hero, any design of this family.'], ['This hero + design', 'only this hero with this design.'], ['A dot', 'means numbers are already saved there. The narrower choice wins.']],
    hMark: [['The red +', 'is the grip of a hand-fit weapon. No + means a plain swap: its place is fixed (tap Hand fit to adjust it).']],
    hAct: [['Flip', 'mirrors the weapon.'], ['In front of hero', "draws the weapon over the hero, not in the hero's own weapon place."], ['Hand fit', 'hangs the weapon on the hand with the numbers above, even where it would swap in.'], ['Clear my numbers here', 'removes the numbers saved at the level picked under "Apply my changes to".']],
    hSave: [['Export numbers', 'prints your numbers as text to paste into js/heroes/weapons.js.'], ['Copy', 'copies that text.'], ['Forget my numbers', 'deletes everything saved in this browser.'], ['Close', 'closes this screen.']],
    hTag: [['Own weapon part', "what kind of weapon the hero's own part really is (the Blade Warden's is a spear). Leave it unless it is wrong."]],
  };
  const ANIMS = ['idle', 'attack', 'slash', 'draw', 'thrust', 'cast', 'throw', 'walk'];
  let el, cv, ctx, raf = 0, last = 0;
  const realAnim = id => { const d = HEROES.find(h => h.spr === id); return d ? attackAnim(d) : 'attack'; };       // the attack the game plays for this rig (the hero's own, else the weapon he holds; creatures use 'attack')
  const heroName = id => (HEROES.find(h => h.id === id) || {}).name || id;
  const scopeKey = (sc = FS.scope) => ({ fam: FS.fam, des: FS.fam + ':' + FS.d, rig: FS.hero + ':' + FS.fam, rigdes: FS.hero + ':' + FS.fam + ':' + FS.d })[sc];
  const has = sc => !!WFIT[sc][scopeKey(sc)];
  const fit = () => weaponFit(FS.hero, FS.fam, FS.d);
  const r2 = v => Math.round(v * 100) / 100;

  function build() {
    const st = document.createElement('style');
    st.textContent = `#fitOv{z-index:60} #fitBox{width:96%;max-height:94%;overflow-y:auto;display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);column-gap:1em;align-content:start;background:#2c3342;color:#f1eee7;border-radius:.6em;padding:.6em .9em;font-size:.8em;text-align:left;user-select:text;-webkit-user-select:text}
#fitBox>*{grid-column:2;min-width:0} #fitBox>#fitCv{grid-column:1;grid-row:1/span 40;position:sticky;top:0;align-self:start} #fitBox h3{margin:0 0 .3em;font-size:1.2em;display:flex;align-items:center;gap:.5em} #fHelp{margin-left:auto} #fitCv{width:100%;height:auto;display:block;border-radius:.6em;background:linear-gradient(#cfe8f5,#e8f2d8)}
.fsec{font-weight:bold;font-size:1.05em;margin:.7em 0 .15em;border-top:.1em solid #fff2;padding-top:.3em} .fhelp{font-size:.78em;opacity:.8;margin:.1em 0 .3em} #fitBox.nohelp .fhelp{display:none}\n.fchips{display:flex;flex-wrap:wrap;gap:.3em;margin:.25em 0;align-items:center} .fchips>span{font-size:.8em;opacity:.7;width:100%}
.fchip{font:inherit;color:#f1eee7;padding:.3em .7em;border:0;border-radius:1em;background:#fff1;cursor:pointer} .fchip.on{background:#f4b73e;color:#23252c;font-weight:700} #fitBox .wx{width:2.2em;height:2.2em;font-size:1em} .fchip.dot::after{content:' \\2022';color:#d33}
.fdes{display:flex;flex-wrap:wrap;gap:.3em;margin:.25em 0} .fdes canvas{width:calc(25% - .3em);height:3.6em;border:.12em solid #fff2;border-radius:.5em;background:#e9e6df;cursor:pointer} .fdes canvas.on{background:#f4b73e} .fdes canvas.use{border-color:#ff8a80}
.frow{display:flex;align-items:center;gap:.3em;margin:.15em 0} .frow label{width:7.5em;flex:none} .frow input[type=range]{flex:1;min-width:0} .frow b{width:3.3em;text-align:right;flex:none}
#fitSrc{font-size:.85em;margin:.2em 0} #fitOut{width:100%;height:9em;background:#1f2430;color:#f1eee7;border:.1em solid #fff2;border-radius:.4em;font:.75em monospace;user-select:text;-webkit-user-select:text} #fitBox select{font:inherit;padding:.2em;background:#1f2430;color:#f1eee7;border:.1em solid #fff2;border-radius:.3em}`;
    document.head.appendChild(st);
    el = document.createElement('div'); el.className = 'ov'; el.id = 'fitOv';
    el.innerHTML = `<div id="fitBox"><h3>Weapon fit <button class="fchip" id="fHelp">? Help: on</button><button class="wx" id="fX" aria-label="Close">&#10005;</button></h3><canvas id="fitCv" width="540" height="400"></canvas>
<div class="fsec">1. Pick the hero and the pose</div>
<div class="fchips" id="fHero"></div><div class="fhelp" id="hHero"></div><div class="fchips" id="fAnim"></div><div class="fhelp" id="hAnim"></div>
<div class="fsec">2. Pick the weapon</div>
<div class="fchips" id="fFam"></div><div class="fhelp" id="hFam"></div><div class="fdes" id="fDes"></div><div class="fchips" id="fUse"></div><div class="fhelp" id="hUse"></div>
<div class="fsec">3. Move the weapon</div>
<div class="fchips" id="fScope"></div><div class="fhelp" id="hScope"></div><div id="fitSrc"></div><div class="fhelp" id="hMark"></div><div id="fSl"></div><div class="fchips" id="fAct"></div><div class="fhelp" id="hAct"></div>
<div class="fsec">4. Save</div>
<div class="fchips"><button class="fchip" id="fExp">Export numbers</button><button class="fchip" id="fCopy">Copy</button><button class="fchip" id="fReset">Forget my numbers</button><button class="fchip" id="fClose">Close</button></div><div class="fhelp" id="hSave"></div>
<textarea id="fitOut" readonly placeholder="Export prints the numbers here"></textarea>
<div class="fsec">Advanced</div><div class="fchips" id="fTag"></div><div class="fhelp" id="hTag"></div></div>`;
    for (const k in HELP) el.querySelector('#' + k).innerHTML = lines(HELP[k]);
    el.querySelector('#fX').onclick = () => closeFit(); el.querySelector('#fHelp').onclick = () => { FS.help = !FS.help; el.querySelector('#fitBox').classList.toggle('nohelp', !FS.help); el.querySelector('#fHelp').textContent = FS.help ? '? Help: on' : '? Help: off'; };
    $('wrap').appendChild(el); cv = $('fitCv'); ctx = cv.getContext('2d');
    $('fSl').innerHTML = SL.map(([k, n, lo, hi, s, h]) => `<div class="frow"><label>${n}</label><button class="fchip" data-m="${k}" data-s="${-s}">-</button><input type="range" id="sl_${k}" min="${lo}" max="${hi}" step="${s}"><button class="fchip" data-m="${k}" data-s="${s}">+</button><b id="sv_${k}"></b></div><div class="fhelp">${h}</div>`).join('') +
      `<div class="frow"><label>Time</label><input type="range" id="sl_t" min="0" max="1" step=".01"><button class="fchip" id="fPlay">Play</button></div><div class="fhelp">Scrub through the animation, or press Play to run it.</div>`;
    SL.forEach(([k]) => $('sl_' + k).oninput = e => edit(k, +e.target.value));
    $('fSl').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m, d = SL.find(s => s[0] === k); edit(k, Math.min(d[3], Math.max(d[2], r2(fit()[k] + +b.dataset.s)))); };
    $('sl_t').oninput = e => { FS.t = +e.target.value; FS.play = false; $('fPlay').textContent = 'Play'; };
    $('fPlay').onclick = () => { FS.play = !FS.play; $('fPlay').textContent = FS.play ? 'Stop' : 'Play'; };
    $('fClose').onclick = closeFit;
    $('fExp').onclick = () => { $('fitOut').value = exportText(); $('fitOut').scrollIntoView({ block: 'nearest' }); };
    $('fCopy').onclick = () => { const t = $('fitOut'); if (!t.value) t.value = exportText(); t.select(); try { navigator.clipboard.writeText(t.value).catch(() => document.execCommand('copy')); } catch (e) { try { document.execCommand('copy'); } catch (e2) {} } };
    $('fReset').onclick = async () => { if (await ask('Forget your numbers?', 'Deletes the fit numbers, chosen designs and tags saved in this browser, and reloads.', 'Forget')) { wLocalClear(); location.reload(); } };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
      if (a === 'hero') { FS.hero = v; if (FS.real) FS.anim = realAnim(v); } else if (a === 'anim') { FS.anim = v; FS.real = FS.wm = false; } else if (a === 'real') { FS.real = true; FS.wm = false; FS.anim = realAnim(FS.hero); } else if (a === 'wm') { FS.wm = true; FS.real = false; FS.anim = WMOTION[FS.fam]; } else if (a === 'fam') { FS.fam = v; FS.d = 1; FS.img = 0; if (FS.wm) { if (WMOTION[v]) FS.anim = WMOTION[v]; else FS.wm = false; } }
      else if (a === 'img') FS.img = +v; else if (a === 'scope') FS.scope = v; else if (a === 'zoom') FS.zoom = +v;
      else if (a === 'orig') FS.orig = !FS.orig;
      else if (a === 'flip') edit('flip', fit().flip ? 0 : 1); else if (a === 'top') edit('top', fit().top ? 0 : 1); else if (a === 'hand') { edit('hand', fit().hand ? 0 : 1); renderAll(); }
      else if (a === 'clear') { delete WFIT[FS.scope][scopeKey()]; wSave(); }
      renderAll();
    });
    $('fDes').onclick = e => { const c = e.target.closest('canvas'); if (c) { FS.d = +c.dataset.d; renderAll(); } };
    $('fTag').onchange = e => { WRIG[FS.hero].tag = e.target.value; wSave(); renderAll(); };
  }

  function edit(field, v) {
    const k = scopeKey(), e = WFIT[FS.scope][k] || (WFIT[FS.scope][k] = {});
    e[field] = r2(v); wSave(); syncSliders(); renderSrc(); chipsScope();
  }
  const chip = (a, v, label, on, extra = '') => `<button class="fchip ${on ? 'on' : ''} ${extra}" data-a="${a}" data-v="${v}">${label}</button>`;
  function chipsScope() {
    $('fScope').innerHTML = '<span>Apply my changes to</span>' + LAYERS.map(l => chip('scope', l, LNAME[l], FS.scope === l, has(l) ? 'dot' : '')).join('');
  }
  function renderSrc() {
    const win = ['rigdes', 'rig', 'des', 'fam'].find(has);
    const sp = weaponSpec(FS.hero, FS.fam, FS.d, FS.img);
    $('fitSrc').textContent = (sp && sp.swap ? 'Plain swap: the picture replaces the hero\'s own weapon part, so the numbers below do not apply (tap Hand fit to use them). ' : 'Hung on the hand: the numbers below apply. ') +
      'In use here: ' + (win ? 'your numbers for ' + LNAME[win].toLowerCase() : 'the built-in family numbers') + (win && LAYERS.indexOf(win) > LAYERS.indexOf(FS.scope) ? ' (it overrides the choice you are editing)' : '');
  }
  function syncSliders() {
    const f = fit();
    for (const [k] of SL) { $('sl_' + k).value = f[k]; $('sv_' + k).textContent = r2(f[k]); }
    const fl = el.querySelector('[data-a="flip"]'); if (fl) fl.classList.toggle('on', !!f.flip);
  }
  function drawThumbs() {
    const p = WPACK[FS.fam], sh = weaponSheet(FS.fam);
    $('fDes').innerHTML = Array.from({ length: p.rows }, (_, i) => `<canvas width="120" height="80" data-d="${i + 1}" class="${FS.d === i + 1 ? 'on' : ''}"></canvas>`).join('');
    const paint = () => $('fDes').querySelectorAll('canvas').forEach(c => { const d = +c.dataset.d, cell = weaponCell(FS.fam, d, FS.img), g = c.getContext('2d'), k = Math.min(112 / cell.sw, 72 / cell.sh);
      g.clearRect(0, 0, 120, 80); g.drawImage(cell.img, cell.sx, cell.sy, cell.sw, cell.sh, (120 - cell.sw * k) / 2, (80 - cell.sh * k) / 2, cell.sw * k, cell.sh * k); });
    if (sh.complete) paint(); else sh.addEventListener('load', paint, { once: true });
  }
  function renderAll() {
    $('fHero').innerHTML = '<span>Hero</span>' + Object.keys(WRIG).map(h => chip('hero', h, heroName(h), FS.hero === h)).join('') + chip('orig', 1, 'Original part', FS.orig, '') + [1, 1.6].map(z => chip('zoom', z, 'Zoom ' + z, FS.zoom === z)).join('');
    const ra = realAnim(FS.hero), wm = WMOTION[FS.fam];
    $('fAnim').innerHTML = '<span>Pose</span>' + (Rig.has(FS.hero, ra) ? chip('real', 1, 'In-game attack (' + ra + ')', FS.real) : '') + (wm && Rig.has(FS.hero, wm) ? chip('wm', 1, 'Weapon motion (' + wm + ')', FS.wm) : '') + ANIMS.filter(a => Rig.has(FS.hero, a)).map(a => chip('anim', a, a, FS.anim === a && !FS.real && !FS.wm)).join('');
    $('fFam').innerHTML = '<span>Weapon family</span>' + WFAMS.map(f => chip('fam', f, WPACK[f].name, FS.fam === f)).join('');
    $('fUse').innerHTML = Array.from({ length: WPACK[FS.fam].cols }, (_, i) => chip('img', i, 'Look ' + (i + 1) + ' (' + ['Common', 'Rare', 'Epic', 'Legendary', 'Magical'][i] + ')', FS.img === i)).join('');
    $('fAct').innerHTML = chip('flip', 1, 'Flip', !!fit().flip) + chip('top', 1, 'In front of hero', !!fit().top) + chip('hand', 1, 'Hand fit', !!fit().hand) + chip('clear', 1, 'Clear my numbers here', false);
    $('fTag').innerHTML = `<span>What ${heroName(FS.hero)}'s own weapon part really is (rig part "${WRIG[FS.hero].part}")</span><select>${WFAMS.map(f => `<option value="${f}" ${WRIG[FS.hero].tag === f ? 'selected' : ''}>${WPACK[f].name}</option>`).join('')}</select>`;
    drawThumbs(); chipsScope(); renderSrc(); syncSliders();
  }
  function exportText() {
    const j = JSON.stringify, lay = l => '{' + Object.keys(WFIT[l]).map(k => `\n  ${j(k)}: ${j(WFIT[l][k])}`).join(',') + (Object.keys(WFIT[l]).length ? '\n' : '') + '}';
    return 'const WFIT = {\n fam: ' + lay('fam') + ',\n des: ' + lay('des') + ',\n rig: ' + lay('rig') + ',\n rigdes: ' + lay('rigdes') + '\n};\n' +
      'WRIG tags: ' + j(Object.fromEntries(Object.keys(WRIG).map(k => [k, WRIG[k].tag])));
  }
  function frame(ts) {
    if (!el.classList.contains('on')) { raf = 0; return; }
    const dt = Math.min(.1, (ts - last) / 1000); last = ts;
    const dur = Rig.dur(FS.hero, FS.anim); if (FS.play) { FS.t = (FS.t + dt / dur) % 1; $('sl_t').value = FS.t; }
    ctx.clearRect(0, 0, cv.width, cv.height);
    const feet = cv.height - 44; ctx.fillStyle = '#7a5a3a'; ctx.fillRect(0, feet, cv.width, 44);
    const wp = FS.orig ? null : weaponSpec(FS.hero, FS.fam, FS.d, FS.img, { always: true, mark: true });
    Rig.draw(ctx, FS.hero, FS.anim, FS.t * dur, true, cv.width * .36, feet, false, FS.zoom, 0, null, wp);
    raf = requestAnimationFrame(frame);
  }
  window.openFit = function openFit() {
    if (!el) build();
    el.classList.add('on'); renderAll(); last = performance.now(); if (!raf) raf = requestAnimationFrame(frame);
  };
  function closeFit() { el.classList.remove('on'); }
})();
