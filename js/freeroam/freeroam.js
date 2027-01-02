// Free Roam: the side-scrolling screen, its HUD, the player's actions and the frame loop. Input is in fr_input.js, drawing in fr_draw.js,
// enemies on screen in fr_enemy_field.js, two players in fr_coop.js. Combat rules (hero stats, damage, abilities) are in js/freeroam/fr_combat.js, enemies in js/freeroam/fr_enemy.js.
// Entry button is placed beside Expedition (#hQuick).
(function () {
  const WORLD_LEN = 3800;
  const MOVE_SPEED_X = 415;   // design units / sec
  const ACCEL = 2200;
  const FRICTION = 1900;
  const DASH_SPEED = 1040;
  const DASH_DUR = 0.22;
  const DASH_CD = 0.55;
  const DASH_GRACE = 0.06;    // still untouchable this long after a dash
  const LANE_TOP = 0.56;      // fraction of viewport height
  const LANE_BOT = 0.87;
  const HERO_SCALE = 0.78;

  const STYLE = `
    #hQuick { gap: .6em; width: auto !important; }
    #frRoot {
      position: fixed; inset: 0; z-index: 9000; display: none;
      background: #120d09; overflow: hidden; user-select: none;
      -webkit-user-select: none; touch-action: none;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #frRoot.on { display: block; }
    #frRoot.noHud > :not(canvas, .frPerf) { visibility: hidden !important; }
    #frRoot.guest #frRightHud > :not(#frNetBtn, #frMenu, #frCombo), #frRoot.guest :is(#frSwap, #frHint) { display: none !important; }
    #frRoot.guest :is(#frCmd, #frAbil), #frRoot.hosting #frCmd { visibility: hidden; }      /* the companion's small window is placed by them */
    #frRoot.hosting :is(#frAlly, #frSwap) { display: none !important; }
    #frCv { width: 100%; height: 100%; display: block; touch-action: none; }
    #frHud {
      position: absolute; top: 10px; left: 12px; right: 12px;
      display: flex; align-items: center; justify-content: space-between;
      pointer-events: none; gap: 10px;
    }
    #frInfo {
      padding: 6px 12px; border-radius: 999px;
      background: rgba(18, 13, 9, 0.72); border: 1px solid rgba(212, 168, 79, 0.45);
      color: #f6e7c1; font-size: 12px; font-weight: 600; letter-spacing: 0.02em;
    }
    #frRightHud { display: flex; align-items: center; gap: 8px; }
    #frCombo {
      padding: 5px 12px; border-radius: 999px;
      background: rgba(158, 49, 29, 0.82); border: 1px solid #ffd28a;
      color: #fff4d6; font-size: 12px; font-weight: 800; letter-spacing: 0.04em;
      opacity: 0; transform: scale(0.9); transition: opacity 0.12s ease, transform 0.08s ease;
    }
    #frCombo.on { opacity: 1; transform: scale(1); }
    #frMenu, #frExit {
      pointer-events: auto; padding: 7px 14px; border-radius: 999px;
      background: rgba(18, 13, 9, 0.84); border: 1px solid #d4a84f;
      color: #f5d98e; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    #frJoyZone {
      position: absolute; left: 0; bottom: 0; width: 42%; height: 52%;
      touch-action: none;
    }
    #frJoy {
      position: absolute; left: 26px; bottom: 26px;
      width: 128px; height: 128px; border-radius: 50%;
      background: rgba(18, 13, 9, 0.38);
      border: 2px solid rgba(245, 217, 142, 0.45);
      pointer-events: none; display: flex; align-items: center; justify-content: center;
      box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.4);
    }
    #frKnob {
      width: 54px; height: 54px; border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffe6a8, #c7933e);
      border: 2px solid #fff3d1; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
      transform: translate(0, 0); pointer-events: none;
    }
    #frBtns {
      position: absolute; right: 24px; bottom: 24px;
      width: 196px; height: 156px; pointer-events: none;
    }
    .frAct {
      position: absolute; pointer-events: auto; touch-action: none; overflow: hidden;
      border-radius: 50%; border: 2px solid rgba(255, 240, 200, 0.72);
      color: #fff6de; font-weight: 800; letter-spacing: 0.04em;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.48); cursor: pointer;
      transition: transform 0.06s ease, filter 0.06s ease;
    }
    .frAct:active, .frAct.down { transform: scale(0.91); filter: brightness(1.18); }
    .frAct.cd { filter: grayscale(0.45) brightness(0.75); }
    .frCd {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      background: rgba(12, 9, 6, 0.62); color: #fff6de; font-size: 13px; font-weight: 800;
      pointer-events: none; opacity: 0;
    }
    .frAct.cd .frCd { opacity: 1; }
    #frAtk {
      right: 6px; bottom: 8px; width: 80px; height: 80px; font-size: 13px;
      background: radial-gradient(circle at 35% 30%, #e8724c, #9e311d);
    }
    #frSkill {
      right: 96px; bottom: 48px; width: 64px; height: 64px; font-size: 11px;
      background: radial-gradient(circle at 35% 30%, #5ea4e6, #28568f);
    }
    #frDash {
      right: 12px; bottom: 96px; width: 58px; height: 58px; font-size: 10px;
      background: radial-gradient(circle at 35% 30%, #5ec79a, #246e52);
    }
    #frSwap { right: 15px; bottom: 164px; width: 52px; height: 52px; border: 0; background: none; box-shadow: none; --hp: 100%; font-size: 13px; text-shadow: 0 1px 3px #000, 0 0 3px #000; }
    #frSwap i { position: absolute; inset: 4px; border-radius: 50%; background: center top / cover no-repeat; }
    #frSwap u { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#6fce6a var(--hp), rgba(0,0,0,.35) 0); -webkit-mask: radial-gradient(circle, transparent 21px, #000 22px); mask: radial-gradient(circle, transparent 21px, #000 22px); }
    #frSwap em { position: relative; font-style: normal; }
    #frSwap.cd i { filter: brightness(.45); }
    #frSwap.out i { filter: grayscale(1) brightness(.55); }
    #frDots { position: absolute; left: 0; right: 0; bottom: 5px; font: normal 8px system-ui; letter-spacing: 1px; }
    #frCmd { position: absolute; z-index: 5; left: max(16px, env(safe-area-inset-left)); bottom: 172px; display: flex; gap: 6px; }
    #frCmd .frTog { min-width: 76px; min-height: 38px; font-size: 12px; }
    #frLeftHud { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
    #frHpBar { width: 180px; height: 10px; border-radius: 6px; background: rgba(18,13,9,0.8); border: 1px solid rgba(212,168,79,0.55); overflow: hidden; }
    #frHpFill { display: block; height: 100%; width: 100%; background: #5fc46b; }
    #frAbil { color: #ffe0a0; font-size: 11px; font-weight: 700; text-shadow: 0 1px 3px #000; }
    .frTog {
      pointer-events: auto; padding: 7px 12px; border-radius: 999px;
      background: rgba(18, 13, 9, 0.84); border: 1px solid rgba(212, 168, 79, 0.5);
      color: #f6e7c1; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .frTog.on { background: #9e311d; border-color: #ffd28a; }
    #frRoot #frRightHud { align-items: flex-start; }
    #frRoot #frMenu { order: 2; }
    #frRoot #frMenu, #frRoot #frNetBtn, #frRoot #frResume, #frRoot #frHeroBtn, #frRoot #frAlly, #frRoot #frExit { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 56px; height: auto; padding: 0; margin: 0; border: 0; border-radius: 0; background: none; box-shadow: none; color: #fff; font: 600 12px system-ui, sans-serif; text-shadow: 0 1px 3px #000; cursor: pointer; }
    #frRoot #frMenu::before, #frRoot #frNetBtn::before, #frRoot #frResume::before, #frRoot #frHeroBtn::before, #frRoot #frAlly::before, #frRoot #frExit::before { content: ""; width: 44px; height: 44px; border-radius: 50%; background: var(--ic) center / 20px no-repeat, rgba(20,18,16,.7); box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); }
    #frPanel { position: absolute; inset: 0; z-index: 8; display: none; align-items: center; justify-content: center; background: rgba(10,8,6,.62); pointer-events: auto; }
    #frPanel.on { display: flex; }
    #frPanel > div { display: flex; flex-direction: column; align-items: center; gap: 16px; max-width: 92%; max-height: 94%; overflow: auto; padding: 20px 24px; border-radius: 16px; background: #1f1b17; border: 1px solid rgba(255,255,255,.14); color: #fff; font: 600 20px system-ui, sans-serif; }
    #frPanelMain { display: flex; gap: 32px; align-items: flex-start; }
    #frPanelDebug { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    #frRoot #frPanelDebug > button { min-height: 44px; }
    #frRoot.guest #frPanelMain > :not(#frResume, #frExit, #frHeroBtn), #frRoot.hosting #frAlly { display: none !important; }
    #frRoot #frAtk, #frRoot #frSkill, #frRoot #frDash { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #fff; }
    #frRoot #frAtk::before, #frRoot #frSkill::before, #frRoot #frDash::before { content: ""; width: 34%; aspect-ratio: 1; background: #fff; -webkit-mask: var(--ic) center / contain no-repeat; mask: var(--ic) center / contain no-repeat; }
    #frRoot #frAtk { background: #a8432a; border: 2px solid #f0c39a; }
    #frRoot #frSkill { background: #2d2440; border: 2px solid #e8cfa4; }
    #frRoot #frDash { background: rgba(20,18,16,.72); border: 2px solid rgba(255,255,255,.3); }
    /* top left, joystick and action buttons as in the mockup */
    #frRoot #frHud { align-items: flex-start; }
    #frRoot #frLeftHud { display: flex; flex-direction: row; gap: 10px; align-items: flex-start; }
    #frFace { width: 52px; height: 52px; flex: none; border-radius: 50%; background: rgba(20,18,16,.7) center top / cover no-repeat; box-shadow: inset 0 0 0 1px rgba(255,255,255,.16); }
    #frRoot #frInfo { padding: 0; background: none; border: 0; color: #fff; font-size: 14px; letter-spacing: 0; text-shadow: 0 1px 3px #000; }
    #frRoot #frHpBar { position: relative; width: 190px; height: 16px; margin: 3px 0; border: 0; border-radius: 8px; overflow: hidden; background: rgba(20,18,16,.75); }
    #frRoot #frHpFill { display: block; height: 100%; background: #3f9e4a; }
    #frHpText { position: absolute; inset: 0; font: 600 11px/16px system-ui, sans-serif; text-align: center; color: #fff; text-shadow: 0 1px 2px #000; font-variant-numeric: tabular-nums; }
    #frLv { font: 600 11px system-ui, sans-serif; color: #fff; text-shadow: 0 1px 3px #000; }
    #frBoss { position: absolute; left: 50%; top: 10px; transform: translateX(-50%); width: min(340px, 38%); display: none; text-align: center; pointer-events: none; color: #fff; font: 600 13px system-ui, sans-serif; text-shadow: 0 1px 3px #000; }
    #frBoss > div { position: relative; height: 16px; margin-top: 3px; border-radius: 8px; overflow: hidden; background: rgba(20,18,16,.78); box-shadow: 0 0 0 1px rgba(255,255,255,.22); }
    #frBoss i { display: block; height: 100%; background: #b9382c; }
    #frBoss p { display: flex; justify-content: center; gap: 4px; margin: 4px 0 0; }
    #frBoss p span { position: relative; inset: auto; width: 20px; height: 20px; border: 1px solid currentColor; border-radius: 50%; background: rgba(18,13,9,.82); }
    #frBoss p svg { width: 14px; height: 14px; margin: 3px; display: block; fill: currentColor; }
    #frBoss p small { position: absolute; right: -3px; bottom: -4px; font: 900 10px system-ui, sans-serif; color: #fff; }
    #frBoss span { position: absolute; inset: 0; font: 600 11px/16px system-ui, sans-serif; }
    #frRoot #frJoy { left: 36px; bottom: 28px; background: rgba(20,18,16,.3); border: 2px solid rgba(255,255,255,.3); box-shadow: none; }
    #frRoot #frKnob { width: 52px; height: 52px; background: #f4e3c1; border: 0; box-shadow: 0 2px 8px rgba(0,0,0,.4); }
    #frRoot #frBtns { right: 0; bottom: 0; width: 230px; height: 230px; }
    #frRoot :is(#frAtk, #frSkill, #frDash) { display: block; overflow: visible; font-size: 12px; letter-spacing: 0; white-space: nowrap; text-shadow: 0 1px 3px #000; box-shadow: none; }
    #frRoot :is(#frAtk, #frSkill, #frDash)::before { position: absolute; left: 33%; top: 33%; width: 34%; }
    #frRoot #frAtk { right: 20px; bottom: 36px; width: 88px; height: 88px; line-height: 196px; }
    #frRoot #frSkill { right: 132px; bottom: 40px; width: 64px; height: 64px; line-height: 148px; }
    #frRoot #frDash { right: 40px; bottom: 154px; width: 56px; height: 56px; line-height: 132px; }
    #frRoot :is(#frAtk, #frSkill, #frDash) .frCd { border-radius: 50%; line-height: 20px; }
    #frRoot #frDots { bottom: 4px; line-height: 10px; }
    #frRoot #frSwap { right: 140px; bottom: 140px; }
    #frRoot.guest #frPanelDebug { display: flex !important; }
    #frRoot.guest #frPanelDebug > :not(#frStatsBtn), #frRoot.hosting #frAlly, #frRoot.watching #frHeroBtn { display: none !important; }
    #frNet #frNetBox { background: #1f1b17; border: 1px solid rgba(255,255,255,.14); color: #fff; }
    #frNet #frNetBox .frTog { background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.18); color: #fff; min-height: 36px; }
    @media (pointer: coarse) { #frHint { display: none !important; } }
    #frRoot #frMenu { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%207h16M4%2012h16M4%2017h16%27/%3E%3C/svg%3E"); }
    #frRoot #frNetBtn { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M9%2011a3.5%203.5%200%201%200%200-7%203.5%203.5%200%200%200%200%207zM2.5%2020a6.5%206.5%200%200%201%2013%200M16%204.5a3.5%203.5%200%200%201%200%206.5M18%2014.5a6%206%200%200%201%203.5%205.5%27/%3E%3C/svg%3E"); }
    #frRoot #frResume { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M8%205l11%207-11%207z%27/%3E%3C/svg%3E"); }
    #frRoot #frHeroBtn { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2012a4%204%200%201%200%200-8%204%204%200%200%200%200%208zM4%2021a8%208%200%200%201%2016%200%27/%3E%3C/svg%3E"); }
    #frRoot #frAlly { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2021s-8-4.8-8-11a4.5%204.5%200%200%201%208-2.8A4.5%204.5%200%200%201%2020%2010c0%206.2-8%2011-8%2011z%27/%3E%3C/svg%3E"); }
    #frRoot #frExit { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M10%204H5v16h5M15%208l4%204-4%204M19%2012H9%27/%3E%3C/svg%3E"); }
    #frRoot #frAtk { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M14.5%203.5H20v5.5L9%2020l-5-5zM6%2013l5%205M4%2020l3-3%27/%3E%3C/svg%3E"); }
    #frRoot #frSkill { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203l2.2%206.8L21%2012l-6.8%202.2L12%2021l-2.2-6.8L3%2012l6.8-2.2z%27/%3E%3C/svg%3E"); }
    #frRoot #frDash { --ic: url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27white%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M5%206l6%206-6%206M13%206l6%206-6%206%27/%3E%3C/svg%3E"); }
    #frHint {
      position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%);
      color: rgba(246, 231, 193, 0.58); font-size: 11px; pointer-events: none;
      white-space: nowrap;
    }
  `;

  const st = document.createElement('style');
  st.textContent = STYLE;
  document.head.appendChild(st);

  // Inject "Free Roam" button beside Expedition on the main menu (#hQuick)
  const addMenuButton = () => {
    const q = document.getElementById('hQuick');
    if (!q || document.getElementById('mFreeRoam')) return;
    const b = document.createElement('button');
    b.id = 'mFreeRoam';
    b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6 6 .9-4.5 4.2 1.1 6.2L12 16.4 6.4 19.3l1.1-6.2L3 8.9 9 8z"/></svg>Free Roam';
    b.onclick = e => { e.stopPropagation(); open(); };
    q.prepend(b);
  };
  addMenuButton();
  setTimeout(addMenuButton, 300);

  // Build sandbox DOM
  const root = document.createElement('div');
  root.id = 'frRoot';
  root.innerHTML = `
    <canvas id="frCv"></canvas>
    <div id="frHud">
      <div id="frLeftHud"><div id="frFace"></div><div><div id="frInfo"></div><div id="frHpBar"><i id="frHpFill"></i><b id="frHpText"></b></div><div id="frLv"></div><div id="frAbil"></div></div></div>
      <div id="frBoss"><b></b><div><i></i><span></span></div><p></p></div>
      <div id="frRightHud">
        <div id="frCombo">0 HIT</div>
        <button id="frAlly" class="frTog" type="button"></button>
        <button id="frMode" class="frTog" type="button"></button>
        <button id="frHitBack" class="frTog" type="button"></button>
        <button id="frMenu" type="button">Menu</button>
        <button id="frExit" type="button">Leave</button>
      </div>
    </div>
    <div id="frJoyZone" aria-label="Move area"></div>
    <div id="frJoy"><div id="frKnob"></div></div>
    <div id="frCmd"><button type="button" class="frTog" data-m="follow">Follow</button></div>
    <div id="frBtns">
      <button id="frSwap" class="frAct" type="button"><i></i><u></u><em></em></button>
      <button id="frDash" class="frAct" type="button">Dash<i id="frDots"></i><span class="frCd" id="frDashCd"></span></button>
      <button id="frSkill" class="frAct" type="button">SMITE<span class="frCd" id="frSkillCd"></span></button>
      <button id="frAtk" class="frAct" type="button">Attack</button>
    </div>
    <div id="frHint">Drag left side or WASD · J Attack · K Skill · Space Dash</div>
  `;
  document.body.appendChild(root);

  const cv = document.getElementById('frCv');
  const ctx = cv.getContext('2d');
  const infoEl = document.getElementById('frInfo');
  const comboEl = document.getElementById('frCombo');
  const joyZone = document.getElementById('frJoyZone');
  const joyEl = document.getElementById('frJoy');
  const knobEl = document.getElementById('frKnob');
  const btnAtk = document.getElementById('frAtk');
  const btnSkill = document.getElementById('frSkill');
  const btnDash = document.getElementById('frDash');
  const cdSkillEl = document.getElementById('frSkillCd');
  const cdDashEl = document.getElementById('frDashCd');
  const hpFill = document.getElementById('frHpFill');
  const abilEl = document.getElementById('frAbil');
  const btnHit = document.getElementById('frHitBack');
  const btnMode = document.getElementById('frMode');
  const btnAlly = document.getElementById('frAlly');
  const btnSwap = document.getElementById('frSwap'), cmdEl = document.getElementById('frCmd'), dotsEl = document.getElementById('frDots');
  document.getElementById('frExit').onclick = close;

  const { ENEMY_DEFS, DUMMY_DEFS, GROUP_DEFS, MODES, goblin, make } = FREnemyField;
  let mode = 'group';
  const targets = MODES[mode].map(make);      // shared with the shots, the rules and the panels: change it in place
  // 24 fps flipbooks, pivot (ax, ay) on the ground; u = world px per cell px, so the ground cracks match the Smite's full-damage width
  const SMITE_FX = { smite: { src: 'assets/fx/smite.webp', fw: 360, fh: 480, cols: 8, n: 56, ax: 180, ay: 408, u: 270 / 241 }, judge: { src: 'assets/fx/smite_judgement.webp', fw: 400, fh: 320, cols: 10, n: 74, ax: 200, ay: 272, u: 390 / 251 } };
  for (const f of Object.values(SMITE_FX)) { f.img = new Image(); f.img.src = f.src + '?v=' + VER; }

  // State
  let running = false, raf = 0, lastTs = 0, W = 0, H = 0, dpr = 1;
  let ZM = 1, VW = 0, VH = 1;      // characters' size, and the world's view in its own px (the screen / ZM)
  const fitView = () => { ZM = FRMove.size(); VW = W / ZM; VH = H / ZM; };
  let camX = 0, lookAhead = 0;
  let hitStop = 0, shakeT = 0, shakeAmp = 0;
  let combo = 0, comboT = 0;
  const p = {
    x: 420, y: 0.72, z: 0,
    vx: 0, vy: 0,
    facing: 1,
    anim: 'idle', animT: 0, loop: true,
    act: null,
    bufAtk: false,
    held: false,      // ATK is held down: the facing stays
    legs: null,       // { an: 'walk', t } while he walks under his own attack
    hurtT: 0,
    dashCd: 0,
    safeT: 0,
    skillRing: 0,
    afterT: 0,
  };
  const dust = [];
  const ghosts = [];
  const slashes = []; // { x, y, dir, radius, skill, t, dur }
  const floats = [];  // { x, y, text, color, big, t, dur }
  const bolts = [];   // Smite effects { tg, kind, small, t }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, FRGfx.low() ? 1 : 2);
    W = window.innerWidth;
    H = window.innerHeight;
    fitView();
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let ctrl = null;      // the hero you swapped to
  function getHeroDef() {
    if (ctrl) return ctrl;
    const h = FRDebug.pick() || hero();
    return h && h.spr ? h : HEROES[0];
  }

  function isRanged(def) {
    if (typeof def.ranged === 'boolean') return def.ranged;
    return def.spr === 'ranger1' || def.spr === 'ranger2';
  }

  function doShake(sec, amp) {
    if (amp >= shakeAmp || shakeT <= 0) { shakeT = sec; shakeAmp = amp; }
  }

  function spawnDust(x, yNorm, count, color) {
    for (let i = 0; i < count; i++) {
      dust.push({
        x: x + (Math.random() - 0.5) * 34,
        yNorm: yNorm + (Math.random() - 0.5) * 0.025,
        vx: (Math.random() - 0.5) * 140,
        vy: -20 - Math.random() * 55,
        r: 3 + Math.random() * 5,
        t: 0, dur: 0.25 + Math.random() * 0.22,
        color: color || '#e9dcc0',
      });
    }
  }

  function addFloat(x, yNorm, text, color, big) {
    const f = {
      x: x + (Math.random() - 0.5) * 26,
      yNorm,
      text, color, big: big === 'crit' ? big : !!big,
      t: 0, dur: big === 'crit' ? .95 : big ? 0.78 : 0.62,
    };
    floats.push(f);
    return f;
  }

  // range of a dummy's swing, and of yours against it
  const inReach = tg => Math.abs(tg.x - p.x) < 150 && Math.abs(tg.y - p.y) < 0.1;
  const heroY = () => p.y - 0.13;

  const fx = FRShots.create({ targets, land: (shot, tg, dir) => fr.land(shot, tg, dir), dust: (x, y) => spawnDust(x, y, 4, '#d8c49a') });

  const pillars = FRPillar.create(targets, inColumn => crows.scorch(inColumn));
  const bursts = FRBurn.bursts();
  // Corvin's servants (rank 5): raised by whichever of you has the ability. view = the screen of the one who plays him
  const crowOwner = () => {
    const mine = !!(fr.p && fr.p.servant);
    if (!mine && !(ally.on && ally.fight.p && ally.fight.p.servant)) return null;
    const who = mine ? p : ally, l = !mine && coop.friend ? ally.x - VW / 2 : camX;      // a friend's camera follows him
    return { fight: mine ? fr : ally.fight, x: who.x, y: who.y, facing: who.facing, view: { l, r: l + VW } };
  };
  const crows = FRCrow.create({
    targets, owner: crowOwner,
    float: (c, text, color) => addFloat(c.x, c.y - 0.13, text, color),
    hurt(c, tg, dmg) {
      tg.flash = 0.9; tg.hurtT = 0.28;
      if (tg.ai) FREnemy.hurt(tg, c.id);
      if (tg.parryT > 0) dmg = Math.round(dmg * FRBoss.RULE.bonus);
      tg.curHp = Math.max(0, tg.curHp - dmg); addFloat(tg.x, tg.y - 0.09, String(dmg), DMG_COL[c.p.atype]);
      if (tg.curHp <= 0) fell(tg);
      else (crowOwner() || { fight: fr }).fight.kindle(tg, c.p);
    },
    blast(spot, build) {
      bursts.add(spot);
      const f = (crowOwner() || { fight: fr }).fight;
      // a burst with no burning enemy of its own: the nearest takes all of it, the others a splash share; each gets a stack
      const far = t => Math.hypot(t.x - spot.x, (t.y - spot.y) / FRMove.lane(1));
      targets.filter(t => !t.dead && FRBurn.near(spot, t)).sort((a, b) => far(a) - far(b)).forEach((t, i) => {
        if (t.dead) return;
        f.sear(t, FRBurn.amount(build, t, FRBurn.full() * (i ? FRBurn.splash(t) : 1), !!t.burn), true); f.kindle(t, build);
      });
    },
  });
  function fell(tg) { tg.dead = true; tg.deadT = 0; tg.respawnT = 2.2; spawnDust(tg.x, tg.y, 14, '#f5d98e'); crows.slain(tg); }

  // seconds from the press until the shot leaves the hand (a third into the attack animation)
  function releaseTime(def) {
    if (typeof Rig === 'undefined' || def.legacy) return 0;
    const act = p.act && p.act.kind === 'attack' ? p.act : null;
    const an = act ? act.anim : typeof attackAnim === 'function' ? attackAnim(def) : 'attack';
    return Rig.has(def.spr, an) ? Rig.dur(def.spr, an) / (act ? act.rate : 1) * 0.33 : 0;
  }

  function launch(shot, homing) {
    const def = getHeroDef();
    const o = {
      who: p, def, fight: fr, shot, fx, slashes, ranged: isRanged(def), sc: () => scaleAt(p.y), delay: 0,
      dir: homing ? (homing.x >= p.x ? 1 : -1) : p.facing,
      rate: p.act && p.act.kind === 'attack' ? p.act.rate : 1,
      // a counter knife has no throw animation, so it leaves at once
      shoot: () => FRAttacks.shoot(o, homing ? 0 : releaseTime(def), homing),
      hit: row => FRAttacks.swingAt(targets, p, row, o.dir, shot, fr, homing),
    };
    FRAttacks.strike(o);
  }

  // the pictures of a cancelled attack
  function cutFx(who) {
    fx.cancel(who); allyFx.cancel(who);
    for (let i = slashes.length - 1; i >= 0; i--) if (slashes[i].who === who) slashes.splice(i, 1);
  }

  // what both of you show the same way; who = p or the companion
  const casts = who => {
    const turn = spot => { if (spot.x !== who.x) who.facing = spot.x > who.x ? 1 : -1; };
    return {
      smiteFx(spot, judge) { turn(spot); bolts.push({ x: spot.x, y: spot.y, kind: judge ? 'judge' : 'smite', t: 0 }); },
      pillarFx(spot, onHit) { turn(spot); pillars.cast(spot, onHit); },
    };
  };
  // what the combat rules show on screen
  const fr = FRFight.create({
    targets,
    burstFx: bursts.add,
    launch,
    counter: launch,
    float: (tg, text, color, big) => addFloat(tg.x, tg.y - 0.09, text, color, big),
    heroFloat: (text, color) => addFloat(p.x, heroY() - Math.random() * 0.05, text, color),
    hurtTarget(tg, dir, big) {
      if (dir) aimed = tg;
      react(tg, dir, big, 'you');
      hitStop = Math.max(hitStop, big ? 0.042 : 0.024);
      doShake(big ? 0.16 : 0.09, big ? 7 : 3.5);
      combo += 1; comboT = 2.6;
    },
    killTarget: fell,
    safe: () => p.safeT > 0,
    swing(tg) { tg.atkT = 0; tg.facing = p.x >= tg.x ? 1 : -1; },
    ...casts(p),
    // Shadow Step: appear behind the nearest enemy in range, stab, then hop back. Returns him, or null when nobody is near
    blink(range) {
      const step = FRAttacks.behind(targets, p, range, WORLD_LEN);
      if (!step) return null;
      const { tg, at } = step;
      spawnDust(p.x, p.y, 10, '#c9a8ff');
      Object.assign(p, at, { vx: 0, vy: 0 });
      const spr = getHeroDef().spr, an = Rig.has(spr, 'slash') ? 'slash' : 'attack';
      p.act = { kind: 'stab', anim: an, t: 0, dur: .22, rate: Math.max(1, Rig.dur(spr, an) / .22), dx: 0, dy: 0, hop: -tg.facing };
      p.anim = an; p.animT = 0; p.loop = false; p.bufAtk = false;
      spawnDust(p.x, p.y, 10, '#c9a8ff');
      return tg;
    },
    heroDodge() { spawnDust(p.x, p.y, 5, '#9fe3ff'); },
    heroHurt(heavy) { p.hurtT = 0.22; combo = 0; doShake(heavy ? 0.18 : 0.08, heavy ? 8 : 3); },
    heroDown() { p.act = null; p.bufAtk = false; p.z = 0; p.vx = p.vy = 0; p.anim = 'die'; p.animT = 0; p.loop = false; fx.clear(); addFloat(p.x, heroY(), 'Down!', '#ff9f9f', true); },
    heroUp() { p.anim = 'idle'; p.animT = 0; p.loop = true; spawnDust(p.x, p.y, 14, '#fff2c2'); },
  });

  let allyPick = null, aimed = null, swapCd = 0;
  const allyFx = FRShots.create({ targets, land: (shot, tg, dir) => ally.fight.land(shot, tg, dir), dust: (x, y) => spawnDust(x, y, 4, '#d8c49a') });
  // what the companion's shots and swings share
  const allyStrike = (a, shot, dir) => ({ who: a, def: a.def(), fight: a.fight, shot, dir, fx: allyFx, slashes, sc: () => scaleAt(a.y) });
  function allyShot(a, shot, dir, homing) {
    const o = allyStrike(a, shot, dir), def = o.def;
    // like the player's: the lance leaves a third into the attack animation, sooner with more Attack Speed
    const an = typeof attackAnim === 'function' ? attackAnim(def) : 'attack';
    FRAttacks.shoot(o, def.lance && !homing && Rig.has(def.spr, an) ? Math.min(Rig.dur(def.spr, an), a.fight.attackTime()) * 0.33 : 0, homing);
  }
  const allyFloat = (text, color) => addFloat(ally.x, ally.y - 0.13 - Math.random() * 0.05, text, color);
  const ally = FRAlly.create({
    cut: who => cutFx(who),
    targets, leader: () => p, aimed: () => aimed, screen: () => ({ l: camX, r: camX + VW }),
    leaderHp: () => fr.hp / fr.p.maxhp, leaderMoving: () => Math.hypot(p.vx, p.vy) > 22 || !!readInput().x,
    facesEnemy: (def, who) => facesEnemy(def, who, { l: who.x - VW * .6, r: who.x + VW * .6 }), dash: { get speed() { return FRDebug.tune('dashSpeed', DASH_SPEED); }, friction: FRICTION, cd: DASH_CD, dur: () => FRDebug.tune('dashDur', DASH_DUR), grace: () => FRDebug.tune('grace', DASH_GRACE), tune: (k, d) => FRDebug.tune(k, d) }, range: def => isRanged(def) ? FRAttacks.of(def).range : 0, speedX: MOVE_SPEED_X, height: () => VH, leaderWalking: () => p.anim === 'walk', top: LANE_TOP, bot: LANE_BOT, len: WORLD_LEN,
    view: (a, play) => ({
      targets,
      burstFx: bursts.add,
      launch: shot => {
        const dir = a.facing, def = a.def();
        FRAttacks.strike(Object.assign(allyStrike(a, shot, dir), {
          ranged: isRanged(def), rate: a.rate,
          delay: FRAttacks.of(def).anim ? 0 : FRAlly.NEAR.hit,      // a slow swing: the hit time alone, so it lands with the blade
          shoot: () => allyShot(a, shot, dir),
          hit: row => FRAttacks.swingAt(targets, a, row, dir, shot, a.fight),
        }));
      },
      counter: (shot, tg) => allyShot(a, shot, tg.x >= a.x ? 1 : -1, tg),
      float: (tg, text, color, big) => addFloat(tg.x, tg.y - 0.09, text, color, big),
      heroFloat: allyFloat,
      ...casts(a),
      hurtTarget(tg, dir) { react(tg, dir, false, 'ally'); },
      killTarget: fell,
      safe: () => a.safe > 0,
      blink(range) {
        const step = FRAttacks.behind(targets, a, range, WORLD_LEN);
        if (!step) return null;
        const { tg, at } = step;
        spawnDust(a.x, a.y, 10, '#c9a8ff');
        Object.assign(a, at, { act: .22, doing: 'skill', buf: false, anim: '' });
        play(Rig.has(a.def().spr, 'slash') ? 'slash' : 'attack', false);
        spawnDust(a.x, a.y, 10, '#c9a8ff');
        return tg;
      },
      heroDodge() { spawnDust(a.x, a.y, 5, '#9fe3ff'); },
      heroHurt() { a.hurtT = 0.22; },
      heroDown() { a.act = 0; a.anim = ''; play('die', false); allyFloat('Down!', '#ff9f9f'); },
      heroUp() { play('idle', true); spawnDust(a.x, a.y, 14, '#fff2c2'); },
    }),
  });

  // enemies: their shots, hits and drawing (fr_enemy_field.js)
  const foes = FREnemyField.create({ ctx, targets, p, ally, fr, fx, crows, spawnDust, addFloat, doShake, scaleAt, HERO_SCALE, WORLD_LEN, LANE_TOP, friend: () => coop.friend });
  const { react, strike, lagOf, parry, foeShoot, foeArrowStep, foeOrbStep, foeArrows, foeOrbs, keyOf, count, addFoe } = foes;

  // you take over the companion; he takes over your hero
  function swap() {
    const f = ally.fight;
    if (coop.guest || coop.friend || !ally.on || f.down || (swapCd > 0 && !fr.down)) return;
    for (const k of ['h', 'p', 'hp', 'down', 'attacks', 'opened', 'k', 'idle', 'rgnT', 'stealth', 'skillCd', 'enhT', 'guard', 'guardCd', 'healT']) [fr[k], f[k]] = [f[k], fr[k]];
    for (const k of ['x', 'y', 'facing']) [p[k], ally[k]] = [ally[k], p[k]];
    const mine = getHeroDef().id; ctrl = ally.def(); ally.id = mine;
    fr.queue.length = f.queue.length = slashes.length = 0; fx.clear(); allyFx.clear(); pillars.clear(); bursts.clear(); foeArrows.length = foeOrbs.length = 0; aimed = null;
    const other = id => id === 'you' ? 'ally' : id === 'ally' ? 'you' : id;      // enemies stay on the same hero
    for (const t of targets) { t.tgt = other(t.tgt); t.aim = other(t.aim); t.taunter = other(t.taunter); if (t.hits) t.hits = Object.fromEntries(Object.entries(t.hits).map(([k, v]) => [other(k), v])); }
    Object.assign(p, { act: null, bufAtk: false, legs: null, vx: 0, vy: 0, z: 0, hurtT: 0, safeT: 0, anim: fr.down ? 'die' : 'idle', animT: fr.down ? 9 : 0, loop: !fr.down });
    Object.assign(ally, { legs: null, anim: 'idle', animT: 0, loop: true, hurtT: 0, act: 0, cd: 0, back: 0 }); ally.command(ally.mode);
    swapCd = FRDebug.tune('swap', 5);
    hud();
  }

  function startAct(kind, auto) {
    if (coop.guest) { coop.sendPress(kind); return; }
    if (fr.down) return false;
    if (kind === 'attack' && !auto) parry('you');      // a press of his own, not a held attack repeating
    if (kind === 'dash') {
      if (p.dashCd > 0) return false;
      const inp = readInput();
      const len = Math.hypot(inp.x, inp.y);
      const dx = len > 0.15 ? inp.x / len : p.facing;
      const dy = len > 0.15 ? inp.y / len : 0;
      if (Math.abs(dx) > 0.1) p.facing = dx > 0 ? 1 : -1;
      const def = getHeroDef();
      const hasRig = typeof Rig !== 'undefined' && !def.legacy;
      const hasSlide = hasRig && Rig.has(def.spr, 'slide');
      const an = hasSlide ? 'slide' : (hasRig && Rig.has(def.spr, 'jump') ? 'jump' : 'run');
      p.act = { kind, anim: an, grounded: hasSlide, t: 0, dur: FRDebug.tune('dashDur', DASH_DUR), dx: dx * FRDebug.tune('dashSpeed', DASH_SPEED), dy: dy * FRDebug.tune('dashSpeed', DASH_SPEED) * 0.52 };
      p.anim = an; p.animT = 0; p.loop = !hasSlide && an === 'run';
      p.bufAtk = false;
      fr.cut(); cutFx(p);      // a dash cancels the attack
      p.dashN = (p.dashN || 0) + 1; p.dashIdle = 0;
      if (p.dashN >= FRDebug.tune('dashN', 3)) { p.dashCd = FRDebug.tune('dashLock', 3); p.dashN = 0; p.dashLocked = true; }
      else { p.dashCd = FRDebug.tune('dashCd', DASH_CD); p.dashLocked = false; }
      p.safeT = p.act.dur + FRDebug.tune('grace', DASH_GRACE);
      p.afterT = 0;
      spawnDust(p.x, p.y, 9, '#f5d98e');
      return;
    }

    if (kind === 'skill') {
      const kit = fr.kit(), instant = kit && kit.skill.instant;
      if (!instant && p.act && p.act.kind === 'dash') return false;
      if (!kit || !fr.cast({ foes: targets.filter(t => t.x >= camX && t.x <= camX + VW), targets, x: p.x, y: p.y, facing: p.facing, by: 'you' })) return false;
      parry('you');
      if (kit.skill.dropBuffered) p.bufAtk = false;
      if (instant) { spawnDust(p.x, p.y, 12, instant); return; }      // no cast animation
      const spr = getHeroDef().spr;
      const hasRig = typeof Rig !== 'undefined';
      const an = hasRig && Rig.has(spr, 'cast') ? 'cast' : 'attack';
      const dur = hasRig ? Math.max(0.32, Rig.dur(spr, an)) : 0.42;
      p.act = { kind, anim: an, t: 0, dur, rate: 1, dx: 0, dy: 0 };
      p.anim = an; p.animT = 0; p.loop = false;
      p.bufAtk = false;
      p.skillRing = 0.5;
      spawnDust(p.x, p.y, 12, '#fff3a0');
      return;
    }

    if (p.act) {
      if (p.act.kind === 'attack' && p.act.t > p.act.dur * 0.45) p.bufAtk = true;
      return;
    }
    const def = getHeroDef();
    const spr = def.spr;
    const hasRig = typeof Rig !== 'undefined' && !def.legacy;
    const inp = readInput();
    const an = typeof attackAnim === 'function' ? attackAnim(def) : 'attack';
    const dur = fr.attackTime();                                  // Attack Speed sets how fast you attack
    const slow = FRAttacks.of(def).anim;
    const rate = !hasRig ? 1 : slow ? Rig.dur(spr, an) / Math.min(slow, dur) : Math.max(1, Rig.dur(spr, an) / dur);
    if (Math.abs(inp.x) > 0.1 && !facesEnemy(def, p)) p.facing = inp.x > 0 ? 1 : -1;      // each swing: an enemy ahead keeps him facing it
    p.act = { kind: 'attack', anim: an, t: 0, dur, rate, dx: 0 };
    p.anim = an; p.animT = 0; p.loop = false;
    fr.attack();
  }

  function readInput() { return input.read(); }

  function approach(cur, target, maxDelta) {
    if (cur < target) return Math.min(target, cur + maxDelta);
    if (cur > target) return Math.max(target, cur - maxDelta);
    return target;
  }

  // does `who` have an enemy ahead for his basic attack? (FRTarget.ahead) The view is his own screen, or about one around the friend
  const facesEnemy = (def, who, view = { l: camX, r: camX + VW }) => FRTarget.ahead(targets, def, who.x, who.y, who.facing, view);
  const moveMul = () => fr.p.spd / 100 * fr.haste();      // Movement Speed: 100 = the pace above

  // one step toward a wanted speed, speeding up or slowing down
  function steer(tvx, tvy, dt) {
    p.vx = approach(p.vx, tvx, (Math.abs(tvx) > Math.abs(p.vx) ? ACCEL : FRICTION) * dt);
    p.vy = approach(p.vy, tvy, (Math.abs(tvy) > Math.abs(p.vy) ? ACCEL : FRICTION) * dt);
    p.x += p.vx * dt;
    p.y += (p.vy / VH) * dt;
  }
  // the walk cycle's clock step: with the ground covered, backwards when he backs away
  const stepTime = dt => dt * Math.max(.6, Math.hypot(p.vx, p.vy / FRMove.depth()) / MOVE_SPEED_X / FRMove.WALK) * (p.vx * p.facing < -5 ? -1 : 1);

  function step(dt) {
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }

    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.hurtT > 0) p.hurtT = Math.max(0, p.hurtT - dt);
    if (p.dashCd <= 0) p.dashLocked = false;
    if ((p.dashIdle = (p.dashIdle || 0) + dt) >= FRDebug.tune('dashReset', 1.5)) p.dashN = 0;
    if (swapCd > 0) swapCd = Math.max(0, swapCd - dt);
    if (p.safeT > 0) p.safeT = Math.max(0, p.safeT - dt);
    fr.update(dt, targets, inReach);
    pillars.update(dt);
    bursts.update(dt);
    if (ally.on) ally.update(dt);
    const heroes = [{ id: 'you', x: p.x, y: p.y, threat: fr.p.threat, down: !!fr.down }];
    heroes[0].hidden = fr.stealth > 0;
    heroes[0].noise = p.act && p.act.kind === 'dash' ? 'dash' : p.anim === 'run' ? 'run' : null;
    if (ally.on) heroes.push(Object.assign(ally.entry(), { hidden: ally.fight.stealth > 0, noise: !coop.friend ? null : ally.dashT > 0 ? 'dash' : ally.anim === 'run' ? 'run' : null }));      // your own companion sneaks
    crows.update(dt);
    heroes.push(...crows.heroes());
    if (mode === 'waves' && !coop.guest) waves.step(dt);
    if (mode === 'stage' && !coop.guest) { waves.fade(dt); stage.step(); }
    FREnemy.direct(targets, dt, heroes, { l: camX, r: camX + VW, h: VH });
    if (!FRPerf.f.freeze) for (const tg of targets) if (tg.ai && !tg.dead) FREnemy.update(tg, dt, { heroes, strike, shoot: foeShoot, lag: lagOf, walk: FREnemy.move, mad: t => addFloat(t.x, t.y - 0.2, 'Enraged!', '#ff6b4a', true) });
    foeArrowStep(dt, heroes);
    foeOrbStep(dt, heroes);
    if (p.skillRing > 0) p.skillRing = Math.max(0, p.skillRing - dt);
    if (comboT > 0) { comboT = Math.max(0, comboT - dt); if (comboT === 0) combo = 0; }

    const inp = fr.down ? { x: 0, y: 0 } : readInput();
    const moving = Math.hypot(inp.x, inp.y) > 0.1;
    const legT = p.legs ? p.legs.t : 0;
    p.legs = null;

    if (fr.down) {
      p.animT += dt;
    } else if (p.act) {
      p.act.t += dt;
      if (p.act.kind === 'dash') {
        p.vx = p.act.dx;
        p.vy = p.act.dy;
        p.x += p.vx * dt;
        p.y += (p.vy / VH) * dt;
        p.z = p.act.grounded ? 0 : Math.sin(Math.min(1, p.act.t / p.act.dur) * Math.PI) * 28;
        if (p.act.grounded && Math.random() < dt * 28) spawnDust(p.x - p.facing * 16, p.y, 1, 'rgba(245,217,142,0.75)');
        p.afterT -= dt;
        if (p.afterT <= 0) {
          p.afterT = 0.045;
          ghosts.push({ x: p.x, y: p.y, z: p.z, facing: p.facing, anim: p.anim, animT: p.animT, loop: p.loop, t: 0, dur: 0.2 });
        }
      } else if (p.act.kind === 'attack') {      // walks while he swings, facing where he attacks
        const g = FRMove.stroll(inp.x, inp.y);
        steer(g.x * MOVE_SPEED_X * moveMul(), g.y * MOVE_SPEED_X * FRMove.depth() * moveMul(), dt);
        if (Math.hypot(p.vx, p.vy) > 22) p.legs = { an: 'walk', t: legT + stepTime(dt) };
        p.z = 0;
      } else {
        p.vx = p.vy = 0;
        p.z = p.act.kind === 'skill' ? Math.sin(Math.min(1, p.act.t / p.act.dur) * Math.PI) * 20 : 0;
      }
      p.anim = p.act.anim;
      p.animT += dt * (p.act.rate || 1);
      if (p.act.t >= p.act.dur && p.act.hop) {      // after the stab: a hop back, still facing the enemy
        const spr = getHeroDef().spr, an = Rig.has(spr, 'jump') ? 'jump' : 'run';
        p.act = { kind: 'dash', anim: an, t: 0, dur: .22, dx: p.act.hop * 640, dy: 0 };
        p.anim = an; p.animT = 0; p.loop = an === 'run'; p.afterT = 0;
      } else if (p.act.t >= p.act.dur) {
        const chainAtk = p.bufAtk;
        p.bufAtk = false;
        p.act = null;
        p.z = 0;
        if (chainAtk) startAct('attack', true);
        else { p.anim = !moving ? 'idle' : FRMove.gait(inp.x, inp.y).walk ? 'walk' : 'run'; p.animT = 0; p.loop = true; }
      }
    } else {
      p.z = 0;
      // ATK held between swings: walking pace, and he keeps facing an enemy ahead
      const g = p.held ? Object.assign(FRMove.stroll(inp.x, inp.y), { walk: true }) : FRMove.gait(inp.x, inp.y);
      steer(g.x * MOVE_SPEED_X * moveMul(), g.y * MOVE_SPEED_X * FRMove.depth() * moveMul(), dt);
      if (Math.hypot(p.vx, p.vy) > 22) {
        if (Math.abs(inp.x) > 0.08 && !(p.held && facesEnemy(getHeroDef(), p))) p.facing = inp.x > 0 ? 1 : -1;
        const an = g.walk || (!g.x && !g.y && p.anim === 'walk') ? 'walk' : 'run';      // slowing down keeps the gait
        if (p.anim !== an) { p.anim = an; p.animT = 0; p.loop = true; }
        const pace = Math.hypot(p.vx, p.vy / FRMove.depth()) / MOVE_SPEED_X;      // 1 = a plain run
        p.animT += an === 'walk' ? stepTime(dt) : dt * Math.max(.75, pace);
        if (an === 'run' && Math.random() < dt * 9) spawnDust(p.x - p.facing * 12, p.y, 1, 'rgba(235,218,185,0.6)');
      } else {
        if (p.anim !== 'idle') { p.anim = 'idle'; p.animT = 0; p.loop = true; }
        p.animT += dt;
      }
    }

    p.x = Math.max(60, Math.min(WORLD_LEN - 60, p.x));
    p.y = Math.max(LANE_TOP, Math.min(LANE_BOT, p.y));

    fx.update(dt);
    allyFx.update(dt);

    // Update slash arcs
    for (let i = slashes.length - 1; i >= 0; i--) {
      slashes[i].t += dt;
      if (slashes[i].t >= slashes[i].dur) slashes.splice(i, 1);
    }

    // Update practice targets
    for (const tg of targets) {
      tg.animT += dt;
      if (tg.flash > 0) tg.flash = Math.max(0, tg.flash - dt * 5.2);
      if (tg.hurtT > 0) tg.hurtT = Math.max(0, tg.hurtT - dt);
      tg.atkT += dt;
      tg.off *= Math.exp(-dt * 11);
      if (tg.dead) {
        tg.deadT += dt;
        tg.respawnT -= dt;
        if (tg.respawnT <= 0 && !tg.wave && !tg.once) {
          fr.revive(tg);
          tg.flash = 0.5;
          spawnDust(tg.x, tg.y, 10, '#fff2c2');
        }
      }
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.t += dt;
      if (b.kind === 'judge' && !b.shook && b.t >= SmiteFX.HIT.judge) { b.shook = true; if (b.x > camX && b.x < camX + VW) { shakeT = .25; shakeAmp = 7; } }
      if (b.t * 24 >= SMITE_FX[b.kind].n) bolts.splice(i, 1);
    }

    // Camera look-ahead
    const targetLook = p.facing * Math.min(110, VW * 0.12);
    lookAhead += (targetLook - lookAhead) * Math.min(1, dt * 3.5);
    const maxCam = Math.max(0, WORLD_LEN - VW);
    const targetCam = Math.max(0, Math.min(maxCam, p.x + lookAhead - VW * 0.5));
    camX += (targetCam - camX) * Math.min(1, dt * 8.5);

    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.t += dt;
      d.x += d.vx * dt;
      if (d.t >= d.dur) dust.splice(i, 1);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      ghosts[i].t += dt;
      if (ghosts[i].t >= ghosts[i].dur) ghosts.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].t += dt;
      if (floats[i].t >= floats[i].dur) floats.splice(i, 1);
    }

    // Update HUD overlays
    btnDash.classList.toggle('cd', p.dashCd > 0);
    cdDashEl.textContent = p.dashCd > 0 ? p.dashCd.toFixed(1) : '';
    const max = FRDebug.tune('dashN', 3), left = p.dashLocked ? 0 : max - (p.dashN || 0);
    dotsEl.textContent = '●'.repeat(Math.max(0, left)) + '○'.repeat(Math.max(0, max - left));
    cmdEl.style.display = btnSwap.style.display = ally.on ? '' : 'none';
    if (ally.on) {
      const cmd = cmdEl.firstChild; cmd.dataset.m = ally.mode; setText(cmd, { follow: 'Follow', attack: 'Attack', hold: 'Hold' }[ally.mode]);
      const face = `url("${portrait(ally.def().spr)}")`, cool = fr.down ? 0 : swapCd;
      const [pic, ring, text] = btnSwap.children, f = ally.fight;
      if (btnSwap.dataset.face !== face) { btnSwap.dataset.face = face; pic.style.backgroundImage = face; }
      btnSwap.classList.toggle('cd', cool > 0);
      btnSwap.classList.toggle('out', !!f.down);
      btnSwap.style.setProperty('--hp', 100 * Math.max(0, f.hp) / f.p.maxhp + '%');
      btnSwap.setAttribute('aria-label', 'Swap to ' + ally.def().name);
      setText(text, f.down ? 'Down' : cool > 0 ? cool.toFixed(1) : '');
    }
    Controls.attack(btnAtk, getHeroDef(), fr.enhT > 0);
    const P = fr.p, kit = fr.kit(), label = kit ? kit.skill.label : '';
    const skillCd = fr.skillCd;
    btnSkill.style.display = label ? '' : 'none';
    if (btnSkill.firstChild.nodeValue !== label) btnSkill.firstChild.nodeValue = label;
    btnSkill.classList.toggle('cd', skillCd > 0);
    cdSkillEl.textContent = skillCd > 0 ? skillCd.toFixed(1) : '';
    hud();
    comboEl.classList.toggle('on', combo > 0);
    if (combo > 0) comboEl.textContent = `${combo} HIT`;
  }


  const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const faceEl = document.getElementById('frFace'), hpText = document.getElementById('frHpText'), lvEl = document.getElementById('frLv'), bossEl = document.getElementById('frBoss');
  function heroHud(def, lv, hp, max) {
    if (faceEl.dataset.id !== def.spr) { faceEl.dataset.id = def.spr; faceEl.style.backgroundImage = `url("${portrait(def.spr)}")`; }
    setText(hpText, `${Math.ceil(hp)} / ${max}`); setText(lvEl, 'Level ' + lv);
  }
  // the boss's bar across the top, once he is after you
  function bossHud() {
    const b = targets.find(t => t.boss && !t.dead && !t.calm);
    bossEl.style.display = b ? 'block' : 'none';
    if (!b) return;
    setText(bossEl.firstChild, `${b.name}, level ${b.lv}${b.mad ? ' (enraged)' : ''}`);
    bossEl.querySelector('i').style.width = Math.max(0, 100 * b.curHp / b.hp) + '%';
    setText(bossEl.querySelector('span'), `${Math.max(0, Math.ceil(b.curHp))} / ${Math.ceil(b.hp)}`);
    const icons = FRStatus.html(b), row = bossEl.querySelector('p');
    if (row.dataset.k !== icons) { row.dataset.k = icons; row.innerHTML = icons; }
  }
  function hud() {
    const def = getHeroDef();
    setText(infoEl, def.name);
    heroHud(def, FRDebug.heroLv(def.id), fr.hp, fr.p.maxhp);
    setText(abilEl, fr.abilityText());
    hpFill.style.width = (100 * fr.hp / fr.p.maxhp) + '%';
    setText(btnMode, 'Enemy: ' + mode);
    setText(btnAlly, 'Companion: ' + (ally.on ? ally.def().name : 'none'));
    btnHit.style.display = mode === 'dummies' ? '' : 'none';
    setText(btnHit, 'Hit back: ' + (fr.hitBack ? 'on' : 'off'));
    btnHit.classList.toggle('on', fr.hitBack);
  }

  function scaleAt(yNorm, mult) {
    const depth = (yNorm - LANE_TOP) / Math.max(0.01, LANE_BOT - LANE_TOP);
    return (H / 520) * (mult || HERO_SCALE) * (0.86 + depth * 0.24);
  }

  function draw() {
    fitView();
    scene.draw({ W, H, dpr, ZM, VW, VH, camX, shakeT, shakeAmp, guest: coop.guest, friend: coop.friend, ctrl });
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const began = performance.now();
    const paused = panelOpen() && !coop.friend || FRDebug.isOpen() || FRPicker.isOpen() || FRNet.isOpen() || Loading.busy();
    if (coop.guest) coop.guestFrame(dt);
    else {
      if (coop.friend) coop.friendCheck();
      if (!paused) { FRPerf.drive(ts); step(dt); }      // the game waits while a panel or the loading screen is open
      coop.hostSend(ts, paused);
    }
    const mid = performance.now();
    if (FRPerf.f.draw) ctx.clearRect(0, 0, W, H); else draw();
    Sheets.warm(ctx);
    bossHud();
    FRGfx.tick(ts);
    const done = performance.now();
    FRPerf.tick(ts, done - began);
    FRLive.tick(ts, mid - began, done - mid, paused);
    raf = FRPerf.raf(loop);
  }

  // unpack the big sheets this team casts, before the fight
  function teamSheets() {
    const team = [fr, ally.on && ally.fight].filter(Boolean);
    const has = tag => team.some(f => tag === 'lance' ? f.h.lance : tag === 'spear' ? !f.h.ranged && heroHeld(f.h).fam === 'spear'
      : (FRSkills.of(f.p) || {}).stat === tag);
    return ['smite', 'pillar', 'lance', 'spear'].filter(has);
  }
  const artReady = new Set();
  function readyArt() {
    const ids = [fr.h, ally.on && ally.fight && ally.fight.h, getHeroDef(), ...ENEMY_DEFS, ...DUMMY_DEFS, ...Object.values(FREnemy.KINDS)]
      .map(d => d && (d.spr || d.rig)).filter(id => id && RIGS[id] && !artReady.has(id));
    if (!ids.length) return;
    const list = [...new Set(ids)];
    Loading.wait(Promise.all(list.flatMap(id => Rig.load(id)).map(i => i.decode().catch(() => {}))).then(() => list.forEach(id => artReady.add(id))), running);
  }
  // the main menu stays hidden while you play (its loops skip what is not on screen, its scene canvas is emptied)
  function showMenu(on) {
    document.getElementById('wrap').style.display = on ? '' : 'none';
    if (on) { fit(); }
  }
  // the Menu button's panel: solo, the game waits behind it
  let panel = null;
  const panelOpen = () => !!panel && panel.classList.contains('on');
  function setPanel(on) {
    if (on) { const { joy, keys } = input; keys.clear(); joy.id = null; joy.dx = joy.dy = 0; joyEl.classList.remove('on'); knobEl.style.transform = 'translate(0, 0)'; }
    panel.classList.toggle('on', on);
  }
  function buildPanel() {
    panel = document.createElement('div'); panel.id = 'frPanel';
    panel.innerHTML = '<div>Menu<div id="frPanelMain"><button type="button" id="frResume">Resume</button></div><div id="frPanelDebug"></div></div>';
    root.appendChild(panel);
    const main = panel.querySelector('#frPanelMain'), debug = panel.querySelector('#frPanelDebug');
    const rest = [...document.getElementById('frRightHud').children].filter(e => !['frCombo', 'frNetBtn', 'frMenu'].includes(e.id));
    const first = ['frHeroBtn', 'frAlly', 'frExit'];
    first.forEach(id => { const e = document.getElementById(id); if (e) main.appendChild(e); });
    rest.filter(e => !first.includes(e.id)).forEach(e => debug.appendChild(e));
    panel.addEventListener('click', e => {      // anything that opens its own window closes the panel
      const b = e.target.closest('button');
      if (b && !['frMode', 'frHitBack'].includes(b.id)) setPanel(false);
    });
    document.getElementById('frMenu').onclick = () => setPanel(true);
  }

  function readySheets(has = teamSheets()) {
    readyArt();
    const list = [];
    if (has.includes('smite')) list.push(...Object.values(SMITE_FX).map(f => f.img));
    if (has.includes('pillar')) list.push(...Object.values(pillars.sheets), ...crows.sheets, ...FRBurn.sheets(), ...fx.sheets.blade);
    if (has.includes('lance')) list.push(...fx.sheets.lance);
    if (has.includes('spear')) list.push(...fx.sheets.spear);
    list.push(...FRVfx.sheets());
    Sheets.keep(list, running);
  }

  // two players (fr_coop.js)
  const playerName = () => typeof profileName === 'function' ? profileName() : 'Wanderer';
  // the camera follows one hero, looking a little ahead
  function follow(me, dt) {
    const look = me.facing * Math.min(110, VW * 0.12);
    lookAhead += (look - lookAhead) * Math.min(1, dt * 3.5);
    camX += (Math.max(0, Math.min(Math.max(0, WORLD_LEN - VW), me.x + lookAhead - VW * 0.5)) - camX) * Math.min(1, dt * 8.5);
  }
  // what is drawn and must also show on the friend's screen: a new effect gets its line here and packs itself
  const effects = {
    fx: fx.net(0), allyFx: allyFx.net(1), pillars: pillars.net, bursts: bursts.net, crows: crows.net, foeArrows: foes.net.arrows, foeOrbs: foes.net.orbs,
    dust: FRSync.plain(dust, ['x', 'yNorm', 'vx', 'vy', 'r', 't', 'dur', 'color'], (d, dt) => { d.x += d.vx * dt; }),
    ghosts: FRSync.plain(ghosts, ['x', 'y', 'z', 'facing', 'anim', 'animT', 'loop', 't', 'dur']),
    slashes: FRSync.plain(slashes, ['x', 'y', 'dir', 'radius', 'skill', 't', 'dur']),
    floats: FRSync.plain(floats, ['x', 'yNorm', 'text', 'color', 'big', 't', 'dur']),
    bolts: FRSync.plain(bolts, ['x', 'y', 'kind', 't']),
  };
  const coop = FRCoop.create({ effects, p, ally, fr, targets, root, hud, setText, heroHud, parry, facesEnemy, readInput, teamSheets, readySheets, getHeroDef, playerName, follow,
    waves: { pack: () => waves.pack(), apply: v => waves.apply(v) }, lists: { dust, ghosts },
    btnAtk, btnSkill, btnDash, cmdEl, infoEl, hpFill, cdSkillEl, cdDashEl, dotsEl, comboEl, WORLD_LEN, LANE_TOP, LANE_BOT, MOVE_SPEED_X,
    input: () => input,
    screen: () => ({ shakeT, shakeAmp, combo }), setScreen: s => { ({ shakeT, shakeAmp, combo } = s); },
    VH: () => VH, ctrl: () => ctrl, setCtrl: d => { ctrl = d; }, seatAlly: () => seatAlly(), setup: () => setup(),
    restock: () => { targets.length = 0; targets.push(...MODES[mode].map(make)); } });

  // a fresh hero and fresh dummies: stats are read from the save every time the screen opens
  function seatAlly() {
    const friend = coop.friend;
    ally.remote = friend;
    ally.on = !!friend || (!!allyPick && allyPick !== getHeroDef().id);
    if (ally.on) ally.id = friend ? friend.def.id : allyPick;
    ally.setup(); allyFx.clear(); aimed = null;
    readySheets();
    root.classList.toggle('hosting', !!friend);
  }

  function setup() {
    ctrl = null; aimed = null; swapCd = 0; allyFx.clear(); Object.assign(p, { dashN: 0, dashLocked: false });
    fr.reset(getHeroDef(), targets);
    if (mode === 'stage') { Object.assign(p, { x: FRStage.START, y: .72, facing: 1 }); camX = lookAhead = 0; }      // from the start of the road
    if (mode === 'boss') Object.assign(p, { x: 420, y: .72, facing: 1 });
    seatAlly();
    slashes.length = floats.length = bolts.length = 0; fx.clear(); pillars.clear(); bursts.clear(); crows.clear(); foeArrows.length = foeOrbs.length = 0; FREnemy.clearPress(); waves.reset(); stage.reset();
    Object.assign(p, { safeT: 0, dashCd: 0, act: null, bufAtk: false, legs: null, anim: 'idle', animT: 0, loop: true, hurtT: 0, z: 0, vx: 0, vy: 0 });
    combo = 0;
    hud();
  }
  // waves (js/freeroam/fr_waves.js): each comes in just off screen and hunts you
  const waves = FRWaves.create({ targets, spawn(key, side, i) {
    const x = Math.max(60, Math.min(WORLD_LEN - 60, (side > 0 ? camX + VW : camX) + side * (60 + i * 50)));
    const tg = make(goblin(x, LANE_TOP + .03 + Math.random() * .25, key), targets.length);
    targets.push(tg); fr.dress(tg); Object.assign(tg, { wave: true, hunt: true, angry: true, facing: -side });
  } });
  const stage = FRStage.create({ targets, say: text => waves.say(text) });      // shares the waves' words, which the friend also sees
  btnHit.onclick = () => { fr.hitBack = !fr.hitBack; hud(); };
  btnAlly.onclick = () => {
    const own = (FRDebug.pick() || hero()).id;      // your own hero, also while you control the companion
    FRPicker.open({ title: 'Companion', ids: FRAlly.IDS.filter(id => id !== own), cur: ally.on && ally.id !== own ? ally.id : allyPick, none: true, lv: FRDebug.heroLv,
      pick: id => { ctrl = null; allyPick = id; setup(); } });
  };
  FRPicker.build(root);
  btnSwap.addEventListener('pointerdown', e => { e.preventDefault(); swap(); });
  const CMDS = { follow: 'Follow', attack: 'Attack', hold: 'Hold' };      // one button: each tap gives the next command
  cmdEl.firstChild.addEventListener('pointerdown', e => { e.preventDefault(); const m = Object.keys(CMDS); ally.command(m[(m.indexOf(ally.mode) + 1) % m.length]); hud(); });
  btnMode.onclick = () => {
    const names = Object.keys(MODES); mode = names[(names.indexOf(mode) + 1) % names.length];
    targets.length = 0; targets.push(...MODES[mode].map(make));
    setup();
  };
  FRDebug.mount({ allyId: () => ally.on ? ally.id : null, group: () => mode === 'group', count, add: addFoe, root, bar: document.getElementById('frRightHud'), before: document.getElementById('frExit'), fr, targets, hero: getHeroDef,
    setup: () => {
      input.joy.dx = input.joy.dy = 0; input.keys.clear();
      if (!coop.guest) return setup();
      coop.newPick();
    } });

  FRPerf.mount({ root, shared: () => !!(coop.guest || coop.friend), size: () => cv.width + ' x ' + cv.height,
    refill: () => { fr.hp = fr.p.maxhp; },
    restore: () => { targets.length = 0; targets.push(...MODES[mode].map(make)); setup(); },
    attack: () => startAct('attack', true),
    cast() { fr.skillCd = 0; startAct('skill'); return !!(fr.skillCd > 0 || (p.act && p.act.kind === 'skill')); },
    pin() {
      Object.assign(p, { x: camX + VW * .3, y: .72, facing: 1 });
      targets.forEach((t, i) => Object.assign(t, { x: p.x + 70 + (i % 5) * 28, y: p.y + (i % 3 - 1) * .025, }));
      const blow = 3 * (fr.p.atype === 'mag' ? fr.p.mp : fr.p.atk);
      let died = 0;
      targets.forEach((t, i) => {
        if (i < 2) return Object.assign(t, { curHp: 1e9, dead: false });
        if (t.dead && t.deadT >= .9) { fr.revive(t); t.testHp = false; died++; }
        if (!t.dead && !t.testHp) { t.testHp = true; t.curHp = Math.min(t.curHp, blow); }
      });
      return died;
    },
    crowd(n) {      // n plain goblins spread over the view
      setup(); targets.length = 0;
      for (let i = 0; i < n; i++) {
        const tg = make(goblin(Math.min(WORLD_LEN - 60, camX + VW * (.45 + .05 * i)), LANE_TOP + .03 + (i % 4) * .08, GROUP_DEFS[0] && keyOf(make(GROUP_DEFS[0], 0))), i);
        targets.push(tg); fr.dress(tg); Object.assign(tg, { hunt: true, angry: true });
      }
    } });

  FRLive.mount({ root, info() {
    const n = (...a) => a.reduce((t, x) => t + x.length, 0), both = k => n(fx[k], allyFx[k]);
    return { enemies: targets.filter(t => !t.dead).length, attack: p.act && p.act.kind === 'attack' ? 1 : 0, skill: p.act && p.act.kind === 'skill' ? 1 : 0,
      'two-player': coop.guest || coop.friend ? 1 : 0, pillar: n(pillars.items(ctx, camX, VH)), 'burn burst': n(bursts.items(ctx, camX, VH)), crows: n(crows.items(ctx, camX, VH, H, scaleAt)),
      smite: n(bolts), slash: both('slashes'), shot: both('shots'), thrust: both('thrusts'), flash: both('flashes'), 'sword arc': n(slashes), dust: n(dust), numbers: n(floats), 'enemy shot': n(foeArrows, foeOrbs) };
  } });

  FREmote.mount(root);
  FRChat.mount(root, playerName);

  coop.mount();

  function open() {
    if (running) return;
    showMenu(false);
    scene.loadBg();
    resize();
    setup();
    running = true;
    lastTs = 0;
    root.classList.add('on');
    raf = requestAnimationFrame(loop);
    FRNet.resume();
  }

  function close() {
    running = false;
    FRPerf.close();
    setPanel(false);
    showMenu(true);
    FRDebug.close(); FRPicker.close();
    FRNet.close(); FRNet.leave();
    Sheets.keep([]);
    cancelAnimationFrame(raf);
    root.classList.remove('on');
    const { joy, keys } = input;
    joy.id = null; joy.dx = 0; joy.dy = 0; joyEl.classList.remove('on');
    knobEl.style.transform = 'translate(0, 0)';
    keys.clear();
  }

  const scene = FRDraw.create({ ctx, p, ally, fr, targets, foes, crows, pillars, bursts, fx, allyFx, waves, cmdEl, abilEl, getHeroDef, playerName, scaleAt, SMITE_FX,
    ghosts, dust, slashes, floats, bolts, HERO_SCALE, LANE_TOP, LANE_BOT, WORLD_LEN });
  const input = FRInput.create({ p, joyZone, joyEl, knobEl, btnAtk, btnSkill, btnDash, startAct, swap, close,
    H: () => H, running: () => running, guest: () => coop.guest, held: () => { if (coop.guest) coop.sendPad(true); } });
  buildPanel();
  window.addEventListener('resize', () => { if (running) resize(); });

  window.FreeRoam = { open, close, isOpen: () => running, _test: { asFriend: coop.test, sync: coop.sync, waves, lists: { dust, ghosts, slashes, floats, bolts, foeArrows, foeOrbs }, fx2: allyFx, pillars, bursts, swap, ally, crows, step, fr, fx, targets, pos: p, act: startAct } };
})();
