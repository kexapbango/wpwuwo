// Free Roam control art (joystick, each hero's attack button) and its opacity: Settings > Button opacity.
// S.ctl = { joy, atk }: idle opacity in percent; a control being touched is solid. A hero's button is `atkIcon` in data/heroes.js
// (`enhAtkIcon` while his sword is enhanced); a hero without one keeps the drawn button. Classic script, loaded after settings.js.
(function () {
  const DEF = { joy: 50, atk: 100 }, MIN = 20;
  const url = src => `url("${src}?v=${VER}")`;
  const art = name => url('assets/ui/controls/' + name + '.png');
  const val = k => (S.ctl && S.ctl[k]) || DEF[k];
  const apply = () => { for (const k in DEF) document.documentElement.style.setProperty('--op-' + k, val(k) / 100); };

  const st = document.createElement('style');
  st.textContent = `
    body #frRoot #frJoy { background: none; border: 0; box-shadow: none; }
    body #frRoot #frJoy::before { content: ''; position: absolute; inset: -3px; background: ${art('joy_base')} center / contain no-repeat; opacity: var(--op-joy); }
    body #frRoot #frJoy.on::before { opacity: 1; }
    body #frRoot #frKnob { position: relative; background: ${art('joy_knob')} center / contain no-repeat; }
    body #frRoot #frAtk.art { background: var(--art) center / contain no-repeat; border: 0; font-size: 0; opacity: var(--op-atk); }
    body #frRoot #frAtk.art::before { display: none; }
    body #frRoot #frAtk.art.down { opacity: 1; }
    #ctlView { display: flex; justify-content: space-around; align-items: center; padding: 1em; border-radius: .8em; background: linear-gradient(#5b7d8c 45%, #c9bf98 45%); }
    #ctlView i { display: block; width: 6em; height: 6em; background: center / contain no-repeat; }
    #ctlPick, #ctlRange { display: flex; align-items: center; gap: .6em; padding-top: .8em; }
    #ctlPick button { flex: 1; padding: .45em; }
    #ctlRange input { flex: 1; min-width: 0; accent-color: var(--gold); }
    #ctlRange b { min-width: 3.2em; text-align: right; }
  `;
  document.head.appendChild(st);

  const heroes = HEROES.filter(h => h.atkIcon);
  heroes.forEach(h => [h.atkIcon, h.enhAtkIcon].forEach(n => { if (n) new Image().src = `assets/ui/controls/${n}.png?v=${VER}`; }));      // so a swap never blinks

  // freeroam.js calls this every frame with the hero being controlled
  function attack(btn, def, enh) {
    const name = (enh && def.enhAtkIcon) || def.atkIcon || '';
    if (btn.dataset.art === name) return;
    btn.dataset.art = name;
    btn.classList.toggle('art', !!name);
    if (name) btn.style.setProperty('--art', art(name)); else btn.style.removeProperty('--art');
    btn.setAttribute('aria-label', 'Attack');
    btn.parentNode.style.setProperty('--press', (enh && def.enhFxColor) || def.fxColor || '#fff');      // FRPress (fr_input.js)
  }

  const row = document.createElement('div'); row.className = 'trow';
  row.innerHTML = '<span><b>Button opacity</b><small>Free Roam. How solid the analog stick and the attack button are.</small></span><button type="button" class="cbtn grey" id="ctlOpen">Adjust</button>';
  document.querySelector('#setOv .wb').appendChild(row);
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'ctlOv';
  ov.innerHTML = `<div class="box win"><div class="wh"><h3>Button opacity</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb">
    <div id="ctlView"><i data-k="joy"></i><i data-k="atk"></i></div>
    <div id="ctlPick"><button type="button" data-k="joy">Analog</button><button type="button" data-k="atk">Attack</button></div>
    <div id="ctlRange"><input type="range" min="${MIN}" max="100" step="5" aria-label="Opacity"><b></b></div></div></div>`;
  document.getElementById('setOv').parentNode.appendChild(ov);
  const q = s => ov.querySelector(s), range = q('input');
  let sel = 'joy';
  function paint() {
    ov.querySelectorAll('#ctlPick button').forEach(b => { b.className = 'cbtn ' + (b.dataset.k === sel ? 'green' : 'grey'); });
    ov.querySelectorAll('#ctlView i').forEach(e => { e.style.opacity = val(e.dataset.k) / 100; });
    range.value = val(sel); q('#ctlRange b').textContent = val(sel) + '%';
  }
  ov.querySelectorAll('#ctlPick button').forEach(b => { b.onclick = () => { sel = b.dataset.k; paint(); SFX('click_001'); }; });
  range.oninput = () => { S.ctl = Object.assign({}, DEF, S.ctl, { [sel]: +range.value }); apply(); paint(); };
  range.onchange = () => save();
  q('.wx').onclick = () => { ov.classList.remove('on'); save(); SFX('close_001'); };
  row.querySelector('button').onclick = () => {
    const h = hero().atkIcon ? hero() : heroes[0];
    q('#ctlView [data-k="joy"]').style.backgroundImage = art('joy_base');
    q('#ctlView [data-k="atk"]').style.backgroundImage = art(h.atkIcon);
    paint(); ov.classList.add('on'); SFX('open_001');
  };
  apply();
  window.Controls = { attack };
})();
