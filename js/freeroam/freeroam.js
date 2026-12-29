// Free Roam: side-scrolling screen, input and drawing. Combat rules (hero stats, damage, abilities) are in js/freeroam/fr_combat.js, enemies in js/freeroam/fr_enemy.js.
// Isolated from adventure.js / scene.js. Entry button is placed beside Expedition (#hQuick).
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
  const JOY_RADIUS = 52;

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

  // Background & prop images (reuses current arc art with fallback to assets/scene/)
  const BG = {};
  const BG_FILES = {
    path: 'path.jpg',
    strip: 'ground_strip.png',
    bottom: 'bottom_ground.png',
    trees: 'trees.png',
    fence: 'fences.png',
    grass: 'grass.png',
    houseA: 'house_a.png',
    houseB: 'house_b.png',
    sign: 'sign.png',
    crates: 'crates.png',
    barrels: 'barrels.png',
  };
  function loadBg() {
    if (Object.keys(BG).length) return;
    const v = typeof VER !== 'undefined' ? VER : '1';
    for (const [k, f] of Object.entries(BG_FILES)) {
      const im = new Image();
      im.src = 'assets/scene/' + f + '?v=' + v;
      BG[k] = im;
    }
  }
  const imgOk = im => im && im.complete && im.naturalWidth > 0;

  // Scenery layout
  const HOUSES = [
    { key: 'houseA', x: 260, s: 0.72 },
    { key: 'houseB', x: 960, s: 0.76 },
    { key: 'houseA', x: 1720, s: 0.70 },
    { key: 'houseB', x: 2480, s: 0.78 },
    { key: 'houseA', x: 3260, s: 0.73 },
  ];
  const PROPS = [
    { key: 'sign', x: 520, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'barrels', x: 740, y: LANE_TOP - 0.005, s: 0.36 },
    { key: 'crates', x: 1180, y: LANE_BOT + 0.035, s: 0.40 },
    { key: 'sign', x: 1500, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'crates', x: 1960, y: LANE_TOP - 0.006, s: 0.38 },
    { key: 'barrels', x: 2220, y: LANE_BOT + 0.035, s: 0.38 },
    { key: 'sign', x: 2740, y: LANE_TOP - 0.015, s: 0.42 },
    { key: 'barrels', x: 3040, y: LANE_TOP - 0.005, s: 0.36 },
    { key: 'crates', x: 3420, y: LANE_BOT + 0.035, s: 0.40 },
  ];

  // live enemies (js/freeroam/fr_enemy.js): a group of five or one; or the still practice dummies. id = rig
  const ENEMY_DEFS = [{ id: 'goblin', name: 'Goblin', x: 900, y: 0.72, sc: 0.85, ai: true }];
  const goblin = (x, y, key) => { const kind = FREnemy.KINDS[key]; return { ...ENEMY_DEFS[0], x, y, ...(kind && { kind, name: kind.name, sc: 0.85 * kind.size * (kind.fit || 1) }), ...(kind && kind.rig && { id: kind.rig }), ...(kind && kind.boss && { boss: true, once: false }) }; };      // a kind with its own rig (the caster) rides the same list
  const GROUP_DEFS = [goblin(900, 0.72), goblin(1020, 0.61), goblin(1080, 0.82, 'fast'), goblin(1180, 0.68, 'hard'), goblin(1260, 0.78, 'heavy'), goblin(1340, 0.66, 'bow'), goblin(1420, 0.74, 'caster')];
  const DUMMY_DEFS = [
    { id: 'goblin', name: 'Goblin', x: 820, y: 0.72, sc: 0.85 },
    { id: 'satyr1', name: 'Satyr', x: 1140, y: 0.65, sc: 0.92 },
    { id: 'orc', name: 'Orc', x: 1500, y: 0.79, sc: 0.98 },
    { id: 'golem1', name: 'Golem', x: 1940, y: 0.72, sc: 1.08 },
  ];
  // the same group, unaware: further off, some facing away (face 1 = to the right)
  const CAMP_DEFS = GROUP_DEFS.map((d, i) => ({ ...d, x: d.x + 500, camp: true, face: [1, -1, 1, 1, -1, 1, -1][i] }));
  const make = (d, i) => ({ ...d, hx: d.x, hy: d.y, calm: !!d.camp, sus: 0, facing: d.face || -1, flash: 0, hurtT: 0, atkT: 9, off: 0, deadT: 0, respawnT: 0, animT: i * 0.45 });
  // the stage (js/freeroam/fr_stage.js): unaware groups along the road; the fallen stay down
  const STAGE_DEFS = FRStage.GROUPS.map(([x, y, key, face, patrol]) => ({ ...goblin(x, y, key), camp: true, once: true, face, patrol }));
  const MODES = { group: GROUP_DEFS, camp: CAMP_DEFS, waves: [], stage: STAGE_DEFS, boss: [goblin(900, .72, 'boss')], one: ENEMY_DEFS, dummies: DUMMY_DEFS };
  let mode = 'group';
  const targets = MODES[mode].map(make);      // shared with the shots, the rules and the panels: change it in place
  // 24 fps flipbooks, pivot (ax, ay) on the ground; size = drawn px per cell px, as a share of the screen height
  const SMITE_FX = { smite: { src: 'assets/fx/smite.webp', fw: 360, fh: 480, cols: 8, n: 56, ax: 180, ay: 408, size: .95 / 480 }, judge: { src: 'assets/fx/smite_judgement.webp', fw: 400, fh: 320, cols: 10, n: 74, ax: 200, ay: 272, size: 1 / 385 } };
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
  const keys = new Set();
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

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

  const swingAt = (shot, dir, homing) => {
    const row = FRAttacks.of(getHeroDef());
    for (const tg of targets) {
      const dx = (tg.x - p.x) * dir;
      if (homing ? tg === homing : FRAttacks.inBox(row, dx, tg.y - p.y)) fr.land(shot, tg, dir);
    }
  };
  const fx = FRShots.create({ targets, land: (shot, tg, dir) => fr.land(shot, tg, dir), dust: (x, y) => spawnDust(x, y, 4, '#d8c49a') });

  const pillars = FRPillar.create(targets);
  const bursts = FRBurn.bursts();
  // Corvin's servants (rank 5): raised by whichever of you has the ability
  const crowOwner = () => fr.p && fr.p.servant ? { fight: fr, x: p.x, y: p.y, facing: p.facing } : ally.on && ally.fight.p && ally.fight.p.servant ? { fight: ally.fight, x: ally.x, y: ally.y, facing: ally.facing } : null;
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
      for (const t of targets) if (!t.dead && FRBurn.near(spot, t)) { f.sear(t, FRBurn.amount(build, t, FRBurn.full(), !!t.burn), true); f.kindle(t, build); }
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
    const dir = homing ? (homing.x >= p.x ? 1 : -1) : p.facing;
    const on = fr.live(), hit = () => on() && swingAt(shot, dir, homing);
    if (isRanged(def)) {
      // a counter knife has no throw animation, so it leaves at once
      const wait = homing ? 0 : releaseTime(def);
      if (def.lance) fx.charge(p, dir, scaleAt(p.y), wait);
      fx.later(wait, () => on() && fx.fire({
        kind: def.lance ? 'lance' : def.proj, row: FRAttacks.of(def), shot, homing, dir, x: p.x, y: p.y, sc: scaleAt(p.y),
        th: def.proj === 'knife' && typeof heroThrown === 'function' ? heroThrown(def) : null,
      }));
      return;
    }
    const row = FRAttacks.of(def);
    if (typeof heroHeld === 'function' && heroHeld(def).fam === 'spear') {
      fx.thrust(p, dir, scaleAt(p.y), row.reach, shot.crit, hit, row.hit);
      return;
    }
    if (def.slashFx && heroHeld(def).fam === 'sword') {      // the flipbook is his sword's
      fx.slash(p, dir, scaleAt(p.y), fr.enhT > 0 ? def.slashFx + '_enh' : def.slashFx, hit, p.act && p.act.kind === 'attack' ? p.act.rate : 1, row.hit);
      return;
    }
    fx.later(row.hit, () => {
      if (fr.down || !on()) return;
      slashes.push({ who: p, x: p.x + dir * 32, y: p.y, dir, radius: row.reach, skill: shot.charged, t: 0, dur: 0.18 });
      swingAt(shot, dir, homing);
    });
  }

  // the pictures of a cancelled attack
  function cutFx(who) {
    fx.cancel(who); allyFx.cancel(who);
    for (let i = slashes.length - 1; i >= 0; i--) if (slashes[i].who === who) slashes.splice(i, 1);
  }

  // what the combat rules show on screen
  const fr = FRFight.create({
    targets,
    burstFx: bursts.add,
    launch,
    counter: launch,
    float: (tg, text, color, big) => addFloat(tg.x, tg.y - 0.09, text, color, big),
    heroFloat: (text, color) => addFloat(p.x, heroY() - Math.random() * 0.05, text, color),
    hurtTarget(tg, dir, big) {
      tg.flash = 0.9; tg.hurtT = 0.28; tg.off = (dir || 0) * (big ? 16 : 9);
      if (dir) aimed = tg;
      if (tg.ai) FREnemy.hurt(tg, dir ? 'you' : null); else if (dir && !(tg.stunT > 0)) tg.facing = -dir;
      hitStop = Math.max(hitStop, big ? 0.042 : 0.024);
      doShake(big ? 0.16 : 0.09, big ? 7 : 3.5);
      spawnDust(tg.x, tg.y, big ? 8 : 4, big ? '#7cc4ff' : '#ffd28a');
      combo += 1; comboT = 2.6;
    },
    killTarget: fell,
    safe: () => p.safeT > 0,
    swing(tg) { tg.atkT = 0; tg.facing = p.x >= tg.x ? 1 : -1; },
    smiteFx(spot, judge) { if (spot.x !== p.x) p.facing = spot.x > p.x ? 1 : -1; bolts.push({ x: spot.x, y: spot.y, kind: judge ? 'judge' : 'smite', t: 0 }); },
    pillarFx(spot, onHit) { if (spot.x !== p.x) p.facing = spot.x > p.x ? 1 : -1; pillars.cast(spot, onHit); },
    // Shadow Step: appear behind the nearest enemy in range, stab, then hop back. Returns him, or null when nobody is near
    blink(range) {
      const far = t => Math.abs(t.x - p.x) + 600 * Math.abs(t.y - p.y);
      const tg = targets.filter(t => !t.dead && far(t) <= range).sort((a, b) => far(a) - far(b))[0];
      if (!tg) return null;
      spawnDust(p.x, p.y, 10, '#c9a8ff');
      Object.assign(p, { x: Math.max(60, Math.min(WORLD_LEN - 60, tg.x - tg.facing * 60)), y: tg.y, facing: tg.facing, vx: 0, vy: 0 });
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
  function allyShot(a, shot, dir, homing) {
    const def = a.def();
    // like the player's: the lance leaves a third into the attack animation, sooner with more Attack Speed
    const an = typeof attackAnim === 'function' ? attackAnim(def) : 'attack';
    const wait = def.lance && !homing && Rig.has(def.spr, an) ? Math.min(Rig.dur(def.spr, an), ally.fight.attackTime()) * 0.33 : 0;
    if (wait) allyFx.charge(a, dir, scaleAt(a.y), wait);
    const on = ally.fight.live();
    allyFx.later(wait, () => on() && !ally.fight.down && allyFx.fire({ kind: def.lance ? 'lance' : def.proj, row: FRAttacks.of(def), shot, homing, dir, x: a.x, y: a.y, sc: scaleAt(a.y), th: def.proj === 'knife' && typeof heroThrown === 'function' ? heroThrown(def) : null }));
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
        const dir = a.facing, def = a.def(), row = FRAttacks.of(def), on = a.fight.live(), hit = () => on() && a.swing(row, dir, shot);
        // a sword slash starts with the swing, so it follows the blade like the player's
        if (def.slashFx && heroHeld(def).fam === 'sword') { allyFx.slash(a, dir, scaleAt(a.y), a.fight.enhT > 0 ? def.slashFx + '_enh' : def.slashFx, hit, a.rate, row.hit); return; }
        fx.later(row.anim ? 0 : FRAlly.NEAR.hit, () => {      // a slow swing: the hit time alone, so it lands with the blade
          if (a.fight.down || !on()) return;
          if (isRanged(def)) allyShot(a, shot, dir); else if (typeof heroHeld === 'function' && heroHeld(def).fam === 'spear') fx.thrust(a, dir, scaleAt(a.y), row.reach, shot.crit, hit, row.hit);
          else fx.later(row.hit, () => { if (!on()) return; slashes.push({ who: a, x: a.x + dir * 32, y: a.y, dir, radius: row.reach, skill: shot.charged, t: 0, dur: 0.18 }); hit(); });
        });
      },
      counter: (shot, tg) => allyShot(a, shot, tg.x >= a.x ? 1 : -1, tg),
      float: (tg, text, color, big) => addFloat(tg.x, tg.y - 0.09, text, color, big),
      heroFloat: allyFloat,
      smiteFx(spot, judge) { if (spot.x !== a.x) a.facing = spot.x > a.x ? 1 : -1; bolts.push({ x: spot.x, y: spot.y, kind: judge ? 'judge' : 'smite', t: 0 }); },
      pillarFx(spot, onHit) { if (spot.x !== a.x) a.facing = spot.x > a.x ? 1 : -1; pillars.cast(spot, onHit); },
      hurtTarget(tg, dir, big) {
        tg.flash = 0.9; tg.hurtT = 0.28; tg.off = (dir || 0) * 9;
        if (tg.ai) FREnemy.hurt(tg, dir ? 'ally' : null); else if (dir && !(tg.stunT > 0)) tg.facing = -dir;
        spawnDust(tg.x, tg.y, 4, '#ffd28a');
      },
      killTarget: fell,
      safe: () => a.safe > 0,
      blink(range) {
        const far = t => Math.abs(t.x - a.x) + 600 * Math.abs(t.y - a.y);
        const tg = targets.filter(t => !t.dead && far(t) <= range).sort((m, n) => far(m) - far(n))[0];
        if (!tg) return null;
        spawnDust(a.x, a.y, 10, '#c9a8ff');
        Object.assign(a, { x: Math.max(60, Math.min(WORLD_LEN - 60, tg.x - tg.facing * 60)), y: tg.y, facing: tg.facing, act: .22, doing: 'skill', buf: false, anim: '' });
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

  // you take over the companion; he takes over your hero
  function swap() {
    const f = ally.fight;
    if (guest || friend || !ally.on || f.down || (swapCd > 0 && !fr.down)) return;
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

  // an enemy's blow connects
  function strike(tg, h) {
    if (tg.blindT > 0 && Math.random() < T.BLIND_MISS) addFloat(tg.x, tg.y - 0.09, 'Blinded!', '#e8e8f0');
    else if (h.id.startsWith('crow')) crows.hit(h.id, tg);
    else (h.id === 'ally' ? ally.fight : fr).enemyHit(tg);
  }

  // the friend's press arrives late, so a boss hit on him waits this long; his press says what his screen showed
  const lagOf = id => id === 'ally' && friend ? Math.min(.8, (FRNet.ping() || 0) / 1000 + .2) : 0;
  function parry(hero, seen) {
    const tg = FRBoss.press(targets, hero, hero === 'you' ? p : ally, seen);
    if (!tg) return;
    spawnDust(tg.x, tg.y, 16, '#ffffff'); doShake(0.18, 8);
  }

  function startAct(kind, auto) {
    if (guest) {
      guest.saw = FRBoss.seenBy(targets, ally);      // whether his screen showed the flash
      guest.presses[PRESS.indexOf(kind)]++; sendPad(true); return;
    }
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

  function readInput() {
    let ix = joy.dx, iy = joy.dy;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; }
    return { x: ix, y: iy };
  }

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
    if (ally.on) heroes.push(Object.assign(ally.entry(), { hidden: ally.fight.stealth > 0, noise: !friend ? null : ally.dashT > 0 ? 'dash' : ally.anim === 'run' ? 'run' : null }));      // your own companion sneaks
    crows.update(dt);
    heroes.push(...crows.heroes());
    if (mode === 'waves' && !guest) waves.step(dt);
    if (mode === 'stage' && !guest) { waves.fade(dt); stage.step(); }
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

  function tileLayer(im, y, h, parallax) {
    if (!imgOk(im)) return false;
    const scale = h / im.naturalHeight;
    const tw = Math.max(1, im.naturalWidth * scale);
    const off = -(((camX * ZM * parallax) % tw) + tw) % tw;
    for (let x = off - tw; x < W + tw; x += tw) ctx.drawImage(im, x, y, tw + 0.5, h);
    return true;
  }

  function scaleAt(yNorm, mult) {
    const depth = (yNorm - LANE_TOP) / Math.max(0.01, LANE_BOT - LANE_TOP);
    return (H / 520) * (mult || HERO_SCALE) * (0.86 + depth * 0.24);
  }

  function drawProp(pr) {
    const im = BG[pr.key];
    if (!imgOk(im)) return;
    const sc = (H / 520) * pr.s / ZM;      // scenery keeps its size
    const pw = im.naturalWidth * sc;
    const ph = im.naturalHeight * sc;
    const sx = pr.x - camX - pw / 2;
    if (sx > VW + 40 || sx + pw < -40) return;
    const sy = pr.y * VH;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + pw / 2, sy, pw * 0.36, Math.max(4, ph * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(im, sx, sy - ph, pw, ph);
  }

  // an enemy about to strike: drawn alone on a spare canvas so one colour covers his whole body without seams, then leaned back and shaken
  const spare = document.createElement('canvas'), sctx = spare.getContext('2d');
  // the Goblin Archer holds the bow on the rig's own weapon part, fitted as in the fit screen
  const bowOf = tg => tg.kind && tg.kind.ranged && !tg.kind.caster && weaponSheet('bow').complete ? weaponSpec(tg.id, 'bow', 1, 0, { always: true }) : null;

  // his arrows arc like the Archer's but stay in the lane he shot from: step up or down, or dash
  const FOE_ARROW = { speed: 520, range: 520, wide: 30, lane: .05, high: 55 };
  const foeArrows = [], arrowPic = Object.assign(new Image(), { src: 'assets/heroes/ranger1/10.png?v=' + VER });
  // the Satyr's orb: the Oracle's old orb, straight at hand height. It bursts on the first hero it touches and hits everyone close to him.
  // r = half width of the burst, ry = half depth [DRAFT]
  const FOE_ORB = { speed: 450, range: 500, muzzle: 42, hand: 70, wide: 30, lane: .05, r: 70, ry: .06, size: 44 };
  const foeOrbs = [], orbPic = Object.assign(new Image(), { src: 'assets/fx/default_orb.png?v=' + VER });
  function foeShoot(tg) {
    if (tg.kind.caster) {
      foeOrbs.push({ from: tg, x: tg.x + tg.facing * FOE_ORB.muzzle, y: tg.y, dir: tg.facing, d: 0, t: 0, sc: scaleAt(tg.y, HERO_SCALE) });
      return;
    }
    const x = tg.x + tg.facing * 30, sc = scaleAt(tg.y, HERO_SCALE);
    let aim = 0;      // the nearest hero ahead in the lane as the arrow leaves: it sets the arc only, no homing
    for (const h of [fr.down ? null : p, ally.on && !ally.fight.down ? ally : null]) {
      const d = h ? (h.x - x) * tg.facing : 0;
      if (d > 0 && d <= FOE_ARROW.range && Math.abs(h.y - tg.y) <= FOE_ARROW.lane && (!aim || d < aim)) aim = d;
    }
    foeArrows.push({ from: tg, x, y: tg.y, dir: tg.facing, d: 0, sc, path: fx.loft(FOE_ARROW.high * sc, aim, FOE_ARROW.range, sc) });
  }
  const foeAngle = a => Math.atan2(fx.height(a.path, a.d - 4) - fx.height(a.path, a.d + 4), 8);      // nose along the arc, facing right
  function foeArrowStep(dt, heroes) {
    for (let i = foeArrows.length - 1; i >= 0; i--) {
      const a = foeArrows[i], step = FOE_ARROW.speed * dt;
      a.x += a.dir * step; a.d += step;
      const h = heroes.find(h => !h.down && Math.abs(h.x - a.x) <= FOE_ARROW.wide && Math.abs(h.y - a.y) <= FOE_ARROW.lane);
      if (h) strike(a.from, h);
      else if (a.d >= FOE_ARROW.range) {      // a miss sticks in the ground
        const down = Math.max(.35, Math.abs(foeAngle(a)));
        fx.stuck.push({ kind: 'arrow', sc: a.sc, x: a.x, y: a.y, ang: a.dir > 0 ? down : Math.PI - down, t: 0, dur: .9 });
        spawnDust(a.x, a.y, 4, '#d8c49a');
      }
      if (h || a.d >= FOE_ARROW.range) foeArrows.splice(i, 1);
    }
  }
  function foeOrbStep(dt, heroes) {
    for (let i = foeOrbs.length - 1; i >= 0; i--) {
      const o = foeOrbs[i], step = FOE_ORB.speed * dt;
      o.t += dt; o.x += o.dir * step; o.d += step;
      const first = heroes.find(h => !h.down && Math.abs(h.x - o.x) <= FOE_ORB.wide && Math.abs(h.y - o.y) <= FOE_ORB.lane);
      if (first) {
        for (const h of heroes) if (!h.down && Math.abs(h.x - first.x) <= FOE_ORB.r && Math.abs(h.y - first.y) <= FOE_ORB.ry) strike(o.from, h);
        spawnDust(first.x, first.y, 12, '#ffd28a');
      }
      if (first || o.d >= FOE_ORB.range) foeOrbs.splice(i, 1);
    }
  }
  // a red glow marks an enemy shot, built once from the shot's own shape and reused; it pulses between medium and bright, never off
  const glows = new Map();
  function glowOf(im, w, h) {
    if (glows.has(im) || !im.complete || !im.naturalWidth) return glows.get(im);
    const c = Object.assign(document.createElement('canvas'), { width: w + 80, height: h + 80 }), g = c.getContext('2d');      // 40 px of room around it
    g.shadowColor = '#ff2314'; g.shadowBlur = 22; g.shadowOffsetX = 1000;      // only the shadow lands on the canvas
    for (let i = 0; i < 4; i++) g.drawImage(im, -960, 40, w, h);
    glows.set(im, c);
    return c;
  }
  const pulse = t => .8 + .2 * Math.sin(t * Math.PI * 10);      // 5 pulses a second
  function drawFoeOrb(o) {
      const s = FOE_ORB.size, fade = Math.max(0, Math.min(1, (FOE_ORB.range - o.d) / (FOE_ORB.range * .15)));      // fades out at the end, as hers did
      ctx.save(); ctx.translate(o.x - camX, o.y * VH - FOE_ORB.hand * o.sc); ctx.rotate(o.t * 14 * o.dir);
      const glow = glowOf(orbPic, 64, 64), k = s / 64;
      if (glow) { ctx.globalAlpha = fade * pulse(o.t); ctx.drawImage(glow, -72 * k, -72 * k, 144 * k, 144 * k); }
      ctx.globalAlpha = fade;
      if (orbPic.complete && orbPic.naturalWidth) ctx.drawImage(orbPic, -s / 2, -s / 2, s, s);
      ctx.restore();
  }
  function drawFoeArrow(a) {
      const sc = scaleAt(a.y, HERO_SCALE), u = RIGS.ranger1.s * sc;
      ctx.save(); ctx.translate(a.x - camX, a.y * VH - Math.max(0, fx.height(a.path, a.d))); ctx.scale(a.dir, 1); ctx.rotate(foeAngle(a));
      const glow = glowOf(arrowPic, 320, 128);
      if (glow) {
        ctx.globalAlpha = pulse(a.d / FOE_ARROW.speed);
        ctx.drawImage(glow, -203 * u, -104 * u, 400 * u, 208 * u);
        ctx.globalAlpha = 1;
      }
      if (arrowPic.complete) ctx.drawImage(arrowPic, -163 * u, -64 * u, 320 * u, 128 * u);
      ctx.restore();
  }

  function drawWarned(tg, warn, an, t, loop, sx, sy, sc) {
    const half = (tg.boss ? 380 : 260) * sc, up = (tg.boss ? 500 : 340) * sc, h = up + 60 * sc, pw = Math.ceil(half * 2 * dpr), ph = Math.ceil(h * dpr);
    if (FRGfx.low()) {
      FRGfx.ring(ctx, '#ff2314', warn.a * 2, sx, sy, sc);
      ctx.save(); ctx.translate(sx + warn.shake * sc, sy); ctx.rotate(-tg.facing * 0.14 * warn.lean);
      Rig.draw(ctx, tg.id, an, t, loop, 0, 0, tg.facing > 0, sc, tg.flash, null, Object.assign({}, bowOf(tg), { hide: ['SlashFX'], skin: skinOf(tg) }));
      ctx.restore(); return;
    }
    if (spare.width < pw || spare.height < ph) { spare.width = Math.max(spare.width, pw); spare.height = Math.max(spare.height, ph); }
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, spare.width, spare.height);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Rig.draw(sctx, tg.id, an, t, loop, half, up, tg.facing > 0, sc, tg.flash, null, Object.assign({}, bowOf(tg), { hide: warn.rage ? [] : ['SlashFX'], skin: skinOf(tg) }));      // no swing smear while he holds
    sctx.globalCompositeOperation = 'source-atop'; sctx.globalAlpha = warn.a; sctx.fillStyle = warn.color;
    sctx.fillRect(0, 0, half * 2, h);
    sctx.globalCompositeOperation = 'source-over'; sctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(sx + warn.shake * sc, sy);
    ctx.rotate(-tg.facing * 0.14 * warn.lean);                    // leans away from you
    ctx.drawImage(spare, 0, 0, pw, ph, -half, -up, pw / dpr, ph / dpr);
    ctx.restore();
  }

  const skinOf = tg => tg.kind && tg.kind.tint ? Rig.tint(tg.id, tg.kind.tint) : null;

  function drawTarget(tg) {
    const sx = tg.x + tg.off - camX;
    if (sx < -140 || sx > VW + 140) return;
    const sy = tg.y * VH;
    const sc = scaleAt(tg.y, HERO_SCALE * tg.sc);
    const alpha = tg.dead ? Math.max(0, 1 - tg.deadT / 0.9) : 1;
    if (alpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 32 * sc, 10 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    const canRig = typeof Rig !== 'undefined' && typeof RIGS !== 'undefined' && RIGS[tg.id];
    if (canRig) {
      const swinging = Rig.has(tg.id, 'attack') && tg.atkT < Rig.dur(tg.id, 'attack');
      let an = tg.dead && Rig.has(tg.id, 'die') ? 'die' : swinging ? 'attack' : tg.hurtT > 0 && Rig.has(tg.id, 'hurt') ? 'hurt' : 'idle';
      let t = an === 'die' ? tg.deadT : an === 'attack' ? tg.atkT : an === 'hurt' ? (0.28 - tg.hurtT) : tg.animT, loop = an === 'idle';
      if (tg.ai && !tg.dead) [an, t, loop] = FREnemy.pose(tg, name => Rig.has(tg.id, name));
      const w = tg.ai && !tg.dead ? FREnemy.warn(tg) : null;
      if (w) drawWarned(tg, w, an, t, loop, sx, sy, sc);
      else {      // creature rigs face left
        ctx.save();
        if (tg.rush && !tg.dead) { ctx.translate(sx, sy); ctx.rotate(tg.facing * 0.09); ctx.translate(-sx, -sy); }      // leans in when all may attack
        Rig.draw(ctx, tg.id, an, t, loop, sx, sy, tg.facing > 0, sc, tg.flash, null, bowOf(tg) || (tg.kind && tg.kind.caster && { hide: ['SlashFX'] }) || (skinOf(tg) && { skin: skinOf(tg) }));
        ctx.restore();
      }
    } else {
      ctx.fillStyle = tg.flash > 0 ? '#fff' : '#8a5248';
      ctx.fillRect(sx - 20, sy - 68, 40, 68);
    }

    // HP bar, level and status effects
    if (!tg.dead) {
      if (tg.stunT > 0 || tg.parryT > 0) { const h = canRig ? Rig.top(tg.id) * sc : 68; FRVfx.stun(ctx, sx, sy - h, h); }
      if ((tg.calm && tg.sus > 0) || tg.alertT > 0) {      // the "!" fills as he notices
        const top = sy - (canRig ? Rig.top(tg.id) * sc : 68) - 30, k = tg.calm ? tg.sus : 1;
        ctx.save();
        ctx.font = '900 ' + 26 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1b120d';
        ctx.strokeText('!', sx, top); ctx.fillStyle = '#f6e7c1'; ctx.fillText('!', sx, top);
        ctx.beginPath(); ctx.rect(sx - 20, top + 3 - 26 / ZM * k, 40, 26 / ZM * k); ctx.clip();
        ctx.fillStyle = '#ff3b0a'; ctx.fillText('!', sx, top);
        ctx.restore();
      }
      if (tg.boss && !tg.dead) FRBoss.draw(ctx, tg, guest ? ally : p, camX, VH, sx, sy, sc);
      FRBurn.flames(ctx, tg, sx, sy, canRig ? Rig.top(tg.id) * sc : 68, tg.animT);
      const bw = 64;
      const bh = 6;
      const bx = sx - bw / 2;
      const by = sy - (canRig ? Rig.top(tg.id) * sc + 10 : 118 * sc);      // above the head
      if (tg.boss) ctx.globalAlpha = 0;      // his bar is at the top of the screen
      ctx.fillStyle = 'rgba(18,13,9,0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#e05344';
      ctx.fillRect(bx, by, bw * (tg.curHp / tg.hp), bh);
      ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(18,13,9,0.85)';
      const tag = `Lv ${tg.lv} ${tg.name} · T${tg.tier}`;
      ctx.strokeText(tag, sx, by - 5);
      ctx.fillStyle = '#f6e7c1';
      ctx.fillText(tag, sx, by - 5);
      if (!tg.boss) FRStatus.draw(ctx, tg, sx, by + bh + 3, ZM);
    }
    ctx.restore();
  }

  // nothing can hurt you: the hero fades to white and back, on the spare canvas like a warning
  function drawGuarded(id, an, x, y, sc, wp, who = p, f = fr) {
    const legs = who.legs;
    const half = 260 * sc, up = 340 * sc, h = up + 60 * sc, pw = Math.ceil(half * 2 * dpr), ph = Math.ceil(h * dpr);
    if (FRGfx.low()) {
      FRGfx.ring(ctx, '#ffffff', .5 - .5 * Math.cos(Math.PI * 8 * f.guard), x, y, sc);
      Rig.draw(ctx, id, an, who.animT, who.loop, x, y, who.facing < 0, sc, who.hurtT * 3, null, wp, legs);
      return;
    }
    if (spare.width < pw || spare.height < ph) { spare.width = Math.max(spare.width, pw); spare.height = Math.max(spare.height, ph); }
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, spare.width, spare.height);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Rig.draw(sctx, id, an, who.animT, who.loop, half, up, who.facing < 0, sc, who.hurtT * 3, null, wp, legs);
    sctx.globalCompositeOperation = 'source-atop'; sctx.globalAlpha = .8 * (.5 - .5 * Math.cos(Math.PI * 8 * f.guard)); sctx.fillStyle = '#ffffff';
    sctx.fillRect(0, 0, half * 2, h);
    sctx.globalCompositeOperation = 'source-over'; sctx.globalAlpha = 1;
    ctx.drawImage(spare, 0, 0, pw, ph, x - half, y - up, pw / dpr, ph / dpr);
  }

  // a hero's own sword turns pink after his skill
  function enhWeapon(def, wp, f) {
    if (!(wp && wp.swap && def.enhSword && f.enhT > 0) || heroHeld(def).it) return wp;
    const im = wgImg(def.enhSword);
    return im.complete && im.naturalWidth ? Object.assign({}, wp, { img: im }) : wp;
  }

  // two players: the player's name above the hero's name
  function playerTag(name, x, y) {
    ctx.font = '800 ' + 12 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(18,13,9,0.85)'; ctx.strokeText(name, x, y); ctx.fillStyle = '#ffd28a'; ctx.fillText(name, x, y);
  }

  function drawAlly() {
    const def = ally.def(), x = ally.x - camX, y = ally.y * VH, sc = scaleAt(ally.y), f = ally.fight;
    const wp = enhWeapon(def, typeof heroWeaponSpec === 'function' ? heroWeaponSpec(def) : null, f), an = Rig.has(def.spr, ally.anim) ? ally.anim : 'idle';
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)'; ctx.beginPath(); ctx.ellipse(x, y, 34 * sc, 11 * sc, 0, 0, Math.PI * 2); ctx.fill();
    const tall = Rig.top(def.spr) * sc;
    if (f.stealth > 0) { FRVfx.mist(ctx, 'back', x, y, tall); ctx.globalAlpha = .3; }
    if (f.guard > 0 && !f.down && !(f.stealth > 0)) drawGuarded(def.spr, an, x, y, sc, wp, ally, f);
    else Rig.draw(ctx, def.spr, an, ally.animT, ally.loop, x, y, ally.facing < 0, sc, ally.hurtT * 3, null, wp, ally.legs);
    ctx.globalAlpha = 1;
    if (f.stealth > 0) FRVfx.mist(ctx, 'front', x, y, tall);
    FRVfx.heal(ctx, f.healT, x, y, tall);
    const by = y - Rig.top(def.spr) * sc - 10;
    ctx.fillStyle = 'rgba(18,13,9,0.78)'; ctx.fillRect(x - 33, by - 1, 66, 8);
    ctx.fillStyle = '#6fce6a'; ctx.fillRect(x - 32, by, 64 * f.hp / f.p.maxhp, 6);
    ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfeecb'; ctx.fillText(def.name, x, by - 5);
    if (def.pname) playerTag(def.pname, x, by - 18);
    ctx.restore();
  }

  function drawHeroAndGhosts() {
    const def = getHeroDef();
    const canRig = typeof Rig !== 'undefined' && !def.legacy && typeof RIGS !== 'undefined' && RIGS[def.spr];
    const wp = enhWeapon(def, canRig && typeof heroWeaponSpec === 'function' ? heroWeaponSpec(def) : null, fr);

    if (canRig) {
      for (const g of ghosts) {
        const a = Math.max(0, 1 - g.t / g.dur) * 0.4;
        ctx.save();
        ctx.globalAlpha = a;
        Rig.draw(ctx, def.spr, g.anim, g.animT, g.loop, g.x - camX, g.y * VH - g.z, g.facing < 0, scaleAt(g.y), 0.35, null, wp);
        ctx.restore();
      }
    }

    const hx = p.x - camX;
    const hy = p.y * VH;
    const sc = scaleAt(p.y);

    if (p.skillRing > 0) {
      const u = 1 - p.skillRing / 0.5;
      ctx.save();
      ctx.strokeStyle = `rgba(124, 196, 255, ${(1 - u) * 0.88})`;
      ctx.lineWidth = 4 * (1 - u) + 1;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 28 + u * 96, 10 + u * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    const shScale = Math.max(0.62, 1 - p.z / 95);
    ctx.beginPath();
    ctx.ellipse(hx, hy, 34 * sc * shScale, 11 * sc * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (canRig) {
      const an = Rig.has(def.spr, p.anim) ? p.anim : 'idle';
      const tall = Rig.top(def.spr) * sc;
      if (fr.stealth > 0) FRVfx.mist(ctx, 'back', hx, hy - p.z, tall);
      ctx.save();
      if (fr.stealth > 0) ctx.globalAlpha = .3;      // hidden: faint
      if (fr.guard > 0 && !fr.down && !(fr.stealth > 0)) drawGuarded(def.spr, an, hx, hy - p.z, sc, wp);
      else Rig.draw(ctx, def.spr, an, p.animT, p.loop, hx, hy - p.z, p.facing < 0, sc, p.hurtT * 3, null, wp, p.legs);
      ctx.restore();
      if (fr.stealth > 0) FRVfx.mist(ctx, 'front', hx, hy - p.z, tall);
      FRVfx.heal(ctx, fr.healT, hx, hy - p.z, tall);
    } else {
      ctx.fillStyle = '#f5d98e';
      ctx.fillRect(hx - 18, hy - 72 - p.z, 36, 72);
    }

    const owner = guest ? guest.host : friend && playerName();      // the host's hero, on either screen
    if (owner) {
      const shown = guest ? ctrl : def, y = hy - p.z - (canRig ? Rig.top(shown.spr) * sc : 72) - 10;
      ctx.save();
      ctx.font = '700 ' + 11 / ZM + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#cfeecb'; ctx.fillText(shown.name, hx, y - 5);
      playerTag(owner, hx, y - 18);
      ctx.restore();
    }
  }

  // two players: emoji rise from over the sender's name
  function drawEmotes() {
    const over = (who, def, z) => who.y * VH - z - Rig.top(def.spr) * scaleAt(who.y) - 46;
    const lead = guest ? ctrl : getHeroDef();
    FREmote.draw(ctx, 'host', p.x - camX, over(p, lead, p.z));
    if (ally.on) FREmote.draw(ctx, 'friend', ally.x - camX, over(ally, ally.def(), 0));
  }

  function draw() {
    fitView();
    ctx.save();
    if (shakeT > 0) {
      ctx.translate((Math.random() - 0.5) * shakeAmp * 2, (Math.random() - 0.5) * shakeAmp * 2);
    }
    drawScene();
    ctx.save(); ctx.scale(ZM, ZM); drawEmotes(); ctx.restore();
    waves.draw(ctx, W, H);      // empty outside the waves setting
    ctx.restore();
    drawAway();
  }

  // the companion's own small view while he is off your screen
  let away = false;
  const AWAY = { w: 180, h: 85, top: .28 };      // window size, share of the height cut off above
  function drawAway() {
    const who = guest && guest.mine ? p : ally, sx = who.x - camX, m = away ? -40 : 10;      // two edges, so it does not flicker at the border
    away = ally.on && (sx < -m || sx > VW + m);
    if (!away) return;
    // between your HP and the command buttons, whatever the screen height
    const x = cmdEl.offsetLeft, y = abilEl.getBoundingClientRect().bottom + 5, bw = AWAY.w;
    const bh = Math.max(40, Math.min(AWAY.h, cmdEl.offsetTop - 5 - y)), k = bh / (H * (1 - AWAY.top)), w = bw / k / ZM, keep = camX;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, bw, bh); ctx.clip();
    ctx.translate(x, y - H * AWAY.top * k); ctx.scale(k, k);
    camX = Math.max(0, Math.min(WORLD_LEN - w, who.x - w / 2));
    drawScene();
    camX = keep;
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#d4a84f'; ctx.lineWidth = 2; ctx.strokeRect(x, y, bw, bh);
    ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#120d09'; ctx.fillStyle = '#ffd28a';
    const ax = sx < 0 ? x + 10 : x + bw - 10;
    ctx.strokeText(sx < 0 ? '◀' : '▶', ax, y + bh / 2); ctx.fillText(sx < 0 ? '◀' : '▶', ax, y + bh / 2);
    ctx.restore();
  }

  function drawScene() {
    const laneTopY = H * LANE_TOP;
    const laneBotY = H * LANE_BOT;
    if (FRPerf.f.bg) { ctx.fillStyle = '#5d4a36'; ctx.fillRect(-12, -12, W + 24, H + 24); }
    else {
    // Sky backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3a4f66');
    sky.addColorStop(0.45, '#87a0ab');
    sky.addColorStop(0.55, '#a8b099');
    sky.addColorStop(1, '#3a2d21');
    ctx.fillStyle = sky;
    ctx.fillRect(-12, -12, W + 24, H + 24);

    tileLayer(BG.trees, laneTopY - H * 0.38, H * 0.42, 0.32);

    for (const h of HOUSES) {
      const im = BG[h.key];
      if (!imgOk(im)) continue;
      const sc = (H / 520) * h.s;
      const hw = im.naturalWidth * sc;
      const hh = im.naturalHeight * sc;
      const sx = h.x - camX * ZM * 0.82 - hw / 2;
      if (sx > W + 80 || sx + hw < -80) continue;
      ctx.drawImage(im, sx, laneTopY - hh + 8, hw, hh);
    }

    tileLayer(BG.fence, laneTopY - H * 0.14, H * 0.16, 0.9);
    tileLayer(BG.grass, laneTopY - H * 0.055, H * 0.07, 1);
    if (!tileLayer(BG.path, laneTopY - 8, H - laneTopY + 8, 1)) {
      const road = ctx.createLinearGradient(0, laneTopY, 0, H);
      road.addColorStop(0, '#8d795b');
      road.addColorStop(1, '#5d4a36');
      ctx.fillStyle = road;
      ctx.fillRect(0, laneTopY, W, H - laneTopY);
    }
    tileLayer(BG.strip, laneTopY - H * 0.03, H * 0.055, 1);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.13)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 14]);
    ctx.beginPath();
    ctx.moveTo(0, laneTopY); ctx.lineTo(W, laneTopY);
    ctx.moveTo(0, laneBotY); ctx.lineTo(W, laneBotY);
    ctx.stroke();
    ctx.restore();

    }

    ctx.save(); ctx.scale(ZM, ZM);
    // Y-sorted draw list: props, targets, hero
    const drawList = PROPS.map(pr => ({ y: pr.y, fn: () => drawProp(pr) }));
    const front = ally.on ? [p.y, ally.y] : [p.y];
    if (!FRPerf.f.chars && !FRPerf.f.unseen) for (const tg of targets) drawList.push({ y: tg.st !== 'windup' ? tg.y : Math.min(tg.y + 1, ...front.filter(y => y > tg.y).map(y => y - 1e-4)), fn: () => drawTarget(tg) });      // a wind-up is over the other enemies, never over a hero who is in front of it
    if (!FRPerf.f.chars) drawList.push({ y: p.y, fn: drawHeroAndGhosts });
    if (ally.on && !FRPerf.f.chars) drawList.push({ y: ally.y, fn: drawAlly });
    if (!FRPerf.f.chars) drawList.push(...crows.items(ctx, camX, VH, H, scaleAt));
    if (!FRPerf.f.fx) drawList.push(...pillars.items(ctx, camX, VH, H), ...bursts.items(ctx, camX, VH, H)); 
    // what flies is drawn at its own depth, so one passing behind you is hidden behind you
    if (!FRPerf.f.fx) drawList.push(...fx.items(ctx, camX, VH), ...allyFx.items(ctx, camX, VH), ...foeArrows.map(a => ({ y: a.y, fn: () => drawFoeArrow(a) })), ...foeOrbs.map(o => ({ y: o.y, fn: () => drawFoeOrb(o) })));
    if (!FRPerf.f.chars && !FRPerf.f.unseen) drawList.push(...FRBoss.items(ctx, targets, camX, VH));
    FRBoss.ground(ctx, targets, camX, VH);
    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();
    // a parry's burst is over everything that stands on the road
    if (!FRPerf.f.fx) for (const tg of targets) if (tg.boss && !tg.dead) FRBoss.burst(ctx, tg, camX, VH, scaleAt(tg.y, HERO_SCALE * tg.sc));

    if (!FRPerf.f.fx) {
    // Dust puffs
    for (const d of dust) {
      const u = d.t / d.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x - camX, d.yNorm * VH + d.vy * u * 0.35, d.r * (1 + u * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Slash arcs
    for (const sl of slashes) {
      const u = sl.t / sl.dur;
      const sx = sl.x - camX;
      const sy = sl.y * VH - 48;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.strokeStyle = sl.skill ? '#8ad4ff' : '#fff0bd';
      ctx.lineWidth = (sl.skill ? 16 : 10) * (1 - u * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const r = sl.radius * (0.65 + u * 0.35);
      if (sl.dir > 0) ctx.arc(sx, sy, r * 0.55, -0.95, 0.75);
      else ctx.arc(sx, sy, r * 0.55, Math.PI - 0.75, Math.PI + 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // Muzzle flashes, slashes, spear thrusts
    fx.draw(ctx, camX, VH);
    allyFx.draw(ctx, camX, VH);

    // Smite
    for (const b of bolts) {
      const f = SMITE_FX[b.kind];
      if (!imgOk(f.img)) continue;
      const i = Math.min(f.n - 1, Math.floor(b.t * 24)), u = FRMove.full(H * f.size), x = b.x - camX, y = b.y * VH;
      ctx.drawImage(Sheets.pic(f.img), (i % f.cols) * f.fw, Math.floor(i / f.cols) * f.fh, f.fw, f.fh, x - f.ax * u, y - f.ay * u, f.fw * u, f.fh * u);
      if (b.kind === 'judge') SmiteFX.shafts(ctx, b.t - SmiteFX.HIT.judge, x, y, u);
      // rays and flash only when the strike is in this view (your screen, or the companion's window)
      if (x > -100 && x < VW + 100) SmiteFX.draw(ctx, b.kind === 'judge', b.t - SmiteFX.HIT[b.kind], x, y, VW, VH);
    }

    ctx.restore();

    // Floating damage numbers (screen px: the text keeps its size)
    for (const f of floats) {
      const u = f.t / f.dur;
      const sx = (f.x - camX) * ZM;
      const sy = f.yNorm * H - u * 54;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u * u);
      const crit = f.big === 'crit', pop = crit ? 1 + .7 * Math.max(0, 1 - f.t / .14) : 1;      // a critical: larger, gold edge, pops in
      ctx.font = `${crit ? '900 ' + Math.round(31 * pop) + 'px' : f.big ? '900 22px' : '800 17px'} system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(18,13,9,0.85)';
      if (crit) { ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#ffc83d'; ctx.strokeText(f.text, sx, sy); ctx.lineWidth = 4; ctx.strokeStyle = '#1a0f08'; }
      ctx.strokeText(f.text, sx, sy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
      ctx.restore();
    }

    }

    if (!FRPerf.f.bg) tileLayer(BG.bottom, H * 0.92, H * 0.09, 1.08);
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const began = performance.now();
    const paused = panelOpen() && !friend || FRDebug.isOpen() || FRPicker.isOpen() || FRNet.isOpen() || Loading.busy();
    if (guest) guestFrame(dt);
    else {
      if (friend) friendCheck();
      if (!paused) { FRPerf.drive(ts); step(dt); }      // the game waits while a panel or the loading screen is open
      if (ts - sentAt >= 1000 / 15 && FRNet.wantsState()) { sentAt = ts; FRNet.send(sync.pack(paused)); }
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
    if (on) { fit(); Scene.resize(); } else document.getElementById('cv').width = 0;
  }
  // the Menu button's panel: solo, the game waits behind it
  let panel = null;
  const panelOpen = () => !!panel && panel.classList.contains('on');
  function setPanel(on) {
    if (on) { keys.clear(); joy.id = null; joy.dx = joy.dy = 0; joyEl.classList.remove('on'); knobEl.style.transform = 'translate(0, 0)'; }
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

  // co-op, the friend's screen (js/freeroam/fr_sync.js): it shows the host's fight and takes no input
  let guest = null, sentAt = 0;      // guest = { team, sheets, x, y } while watching
  const sync = FRSync.create({
    p, ally, fr, targets, fx, allyFx, pillars, bursts, crows, waves: { pack: () => waves.pack(), apply: v => waves.apply(v) }, lists: { dust, ghosts, slashes, floats, bolts, foeArrows, foeOrbs },
    screen: () => ({ shakeT, shakeAmp, combo }),
    walk: { x: MOVE_SPEED_X, top: LANE_TOP, bot: LANE_BOT, len: WORLD_LEN },
    echo: () => friend && !friend.away ? [friend.n || 0, Math.round(performance.now() - friend.at), ally.fight.haste(), VH] : null,
    setScreen: s => { ({ shakeT, shakeAmp, combo } = s); },
    team: () => guest ? { hero: ctrl } : { hero: getHeroDef(), name: playerName(), lv: FRDebug.heroLv(getHeroDef().id), sheets: teamSheets(), friend: !!friend, pal: friend && friend.def.pname },
    setTeam(t) {
      const seat = (id, net) => Object.assign({}, HEROES.find(h => h.id === id), { net });
      ctrl = seat(t.hero, t.weapons[0]);
      ally.on = !!t.mate; ally.remote = t.mate ? { def: seat(t.mate, t.weapons[1]) } : null; if (t.mate) ally.id = t.mate;
      guest.lv = t.lv; guest.mate = !!t.friend; guest.mine = t.friend && !guest.watch; guest.host = t.name;
      if (t.friend && ally.remote) ally.remote.def.pname = guest.watch ? t.pal : playerName();
      if (guest.sheets !== String(t.sheets)) { guest.sheets = String(t.sheets); readySheets(t.sheets); }
    },
  });
  function watch(text) {
    if (!guest) {
      const me = JSON.parse(myHello || hello());
      guest = { x: p.x, y: p.y, sheets: '', me, presses: [0, 0, 0], sent: '', at: 0, n: 0 };
      guest.watch = FRNet.watching();
      for (const e of [btnAtk, btnSkill, btnDash, cmdEl]) e.classList.add('frWatchHide');
      root.classList.add('guest'); root.classList.toggle('watching', guest.watch);
      joy.id = null; joy.dx = joy.dy = 0; keys.clear(); p.act = null; p.held = false; p.legs = null;
      FRDebug.close(); FRPicker.close(); FRNet.close();
    }
    sync.apply(text);
  }
  function stopWatching() {
    if (!guest) return;
    const at = guest; guest = null; ally.remote = null; sync.reset();
    root.classList.remove('guest', 'watching'); camBtn.hidden = true;
    targets.length = 0; targets.push(...MODES[mode].map(make));
    dust.length = ghosts.length = 0; p.x = at.x; p.y = at.y;
    setup();
  }
  // the stick and the press counts: at once on a change (20 a second at most), and every 0.4 s so the host knows we are here
  function sendPad(press) {
    const inp = readInput(), now = performance.now();
    const state = JSON.stringify([+inp.x.toFixed(2), +inp.y.toFixed(2), ...guest.presses, +p.held]);
    if (!press && !(state !== guest.sent && now - guest.at >= 50) && now - guest.at < 400) return;
    guest.sent = state; guest.at = now;
    FRNet.sendPad(state.slice(0, -1) + ',' + ++guest.n + ',' + (guest.saw ?? -1) + ']');      // the number makes every message a new value
    sync.sentPad(guest.n);
  }
  { const st = document.createElement('style'); st.textContent = '.watching .frWatchHide, .watching #frJoy, .watching #frJoyZone, .frTog[hidden] { display: none !important; }'; document.head.appendChild(st); }      // watching: no controls
  const camBtn = document.createElement('button');
  camBtn.type = 'button'; camBtn.className = 'frTog'; camBtn.textContent = 'Switch view'; camBtn.hidden = true;
  camBtn.style.cssText = 'position:absolute;z-index:8;left:12px;bottom:56px';
  camBtn.onclick = () => { if (guest) guest.eye = !guest.eye; };
  root.appendChild(camBtn);
  function guestFrame(dt) {
    const mine = guest.mine && ally.on;
    const alive = sync.view(dt, mine && !FRNet.status() ? { ...readInput(), spd: guest.me.p.spd, held: p.held, lock: p.held && facesEnemy(ally.def(), ally), atk: typeof attackAnim === 'function' ? attackAnim(ally.def()) : 'attack' } : null);
    if (!guest.watch) sendPad();
    const other = mine || (guest.watch && guest.eye && ally.on);      // whom the camera follows
    camBtn.hidden = !(guest.watch && guest.mate);
    const me = other ? ally : p, def = other ? ally.def() : ctrl, f = other ? ally.fight : fr;
    const look = me.facing * Math.min(110, VW * 0.12);
    lookAhead += (look - lookAhead) * Math.min(1, dt * 3.5);
    camX += (Math.max(0, Math.min(Math.max(0, WORLD_LEN - VW), me.x + lookAhead - VW * 0.5)) - camX) * Math.min(1, dt * 8.5);
    setText(infoEl, !alive || FRNet.status() ? FRNet.status() || 'Waiting for the host…' : def.name);
    heroHud(def, mine ? guest.me.lv : guest.lv, f.hp, f.p.maxhp);
    hpFill.style.width = (100 * f.hp / f.p.maxhp) + '%';
    Controls.attack(btnAtk, def, f.enhT > 0);
    const kit = FRSkills.of(guest.me.p), label = kit ? kit.skill.label : '', cd = ally.fight.skillCd || 0;
    btnSkill.style.display = label ? '' : 'none';
    if (btnSkill.firstChild.nodeValue !== label) btnSkill.firstChild.nodeValue = label;
    btnSkill.classList.toggle('cd', cd > 0); cdSkillEl.textContent = cd > 0 ? cd.toFixed(1) : '';
    const max = FRDebug.tune('dashN', 3), gap = ally.gap > 0 ? ally.gap : 0;
    btnDash.classList.toggle('cd', gap > 0); cdDashEl.textContent = gap > 0 ? gap.toFixed(1) : '';
    dotsEl.textContent = '●'.repeat(Math.max(0, max - (ally.dashes || 0))) + '○'.repeat(Math.min(max, ally.dashes || 0));
    comboEl.classList.toggle('on', combo > 0);
    if (combo > 0) comboEl.textContent = `${combo} HIT`;
  }

  // a fresh hero and fresh dummies: stats are read from the save every time the screen opens
  function seatAlly() {
    ally.remote = friend;
    ally.on = !!friend || (!!allyPick && allyPick !== getHeroDef().id);
    if (ally.on) ally.id = friend ? friend.def.id : allyPick;
    ally.setup(); allyFx.clear(); aimed = null;
    readySheets();
    root.classList.toggle('hosting', !!friend);
  }

  // ---- co-op, the host's side: the friend's hero takes the companion slot (FREEROAM 7) ----
  let friend = null, friendLost = false;      // friend = { def, p, seen, at, away } = his hero with his weapon, his build, the presses already done, when we last heard
  const PRESS = ['attack', 'dash', 'skill'];
  const playerName = () => typeof profileName === 'function' ? profileName() : 'Wanderer';
  const hello = () => JSON.stringify({ id: Date.now(), name: playerName(), hero: getHeroDef().id, weapon: heroHeld(getHeroDef()).it, p: fr.p, lv: FRDebug.heroLv(getHeroDef().id) });
  function friendIn(text) {
    FRPicker.close();      // his hero takes the companion's place
    const m = JSON.parse(text), h = HEROES.find(h => h.id === m.hero);
    if (!h) return;
    friend = { def: Object.assign({}, h, { net: m.weapon, pname: String(m.name || '').slice(0, 14) }), p: m.p, seen: null, at: performance.now(), away: false };
    seatAlly(); hud();
  }
  function friendPad(text) {
    if (!friend) return;
    const [x, y, ...n] = JSON.parse(text);
    friend.seen = friend.seen || n.slice(0, 3);      // the first message only sets the count: an old press is not replayed
    friend.at = performance.now(); friend.n = n[4];
    ally.pad = { x, y }; ally.held = !!n[3];
    PRESS.forEach((kind, i) => { if (n[i] > friend.seen[i] && !FRDebug.isOpen() && !FRPicker.isOpen() && !FRNet.isOpen()) { if (!ally.fight.down && (kind === 'attack' || kind === 'skill' && !(ally.fight.skillCd > 0))) parry('ally', n[5]); ally.press(kind); } friend.seen[i] = n[i]; });
  }
  // lost = the database saw him drop; silent = his game stopped sending (app in the background)
  function friendCheck() {
    const away = friendLost || performance.now() - friend.at > 5000;
    if (away !== friend.away) { friend.away = away; ally.buf = false; ally.foe = null; }
    if (away || performance.now() - friend.at > 1500) { ally.pad = { x: 0, y: 0 }; ally.held = false; }      // quiet for a moment: he stands still
  }
  function friendOut() { friendLost = false; if (!friend) return; friend = null; seatAlly(); hud(); }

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
  // Debug: add or remove a Goblin of one variant; a new one starts a short way off and walks in
  const keyOf = t => Object.keys(FREnemy.KINDS).find(k => FREnemy.KINDS[k] === t.kind) || '';
  const count = key => targets.filter(t => keyOf(t) === key).length;
  function addFoe(key, n) {
    if (n > 0) {
      if (targets.length >= 15) return;
      const side = p.x + 380 < WORLD_LEN - 60 ? 1 : -1, d = goblin(p.x + side * (340 + Math.random() * 60), LANE_TOP + .03 + Math.random() * .25, key);
      const tg = make(d, targets.length);
      GROUP_DEFS.push(d); targets.push(tg); fr.dress(tg);
    } else {
      for (let i = targets.length - 1; i >= 0; i--) if (keyOf(targets[i]) === key) { targets[i].dead = true; targets.splice(i, 1); GROUP_DEFS.splice(i, 1); break; }
    }
  }
  FRDebug.mount({ allyId: () => ally.on ? ally.id : null, group: () => mode === 'group', count, add: addFoe, root, bar: document.getElementById('frRightHud'), before: document.getElementById('frExit'), fr, targets, hero: getHeroDef,
    setup: () => {
      joy.dx = joy.dy = 0; keys.clear();
      if (!guest) return setup();
      const shown = ctrl; ctrl = null;      // hello() is about the hero just picked, not the one on screen
      fr.reset(getHeroDef(), []);
      const text = hello(); ctrl = shown; guest.me = JSON.parse(text); FRNet.sendHello(text);
    } });

  FRPerf.mount({ root, shared: () => !!(guest || friend), size: () => cv.width + ' x ' + cv.height,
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
      'two-player': guest || friend ? 1 : 0, pillar: n(pillars.items(ctx, camX, VH, H)), 'burn burst': n(bursts.items(ctx, camX, VH, H)), crows: n(crows.items(ctx, camX, VH, H, scaleAt)),
      smite: n(bolts), slash: both('slashes'), shot: both('shots'), thrust: both('thrusts'), flash: both('flashes'), 'sword arc': n(slashes), dust: n(dust), numbers: n(floats), 'enemy shot': n(foeArrows, foeOrbs) };
  } });

  FREmote.mount(root);
  FRChat.mount(root, playerName);

  FRNet.mount({ root, bar: document.getElementById('frRightHud'), before: document.getElementById('frExit'), onState: watch, onEnd: () => { stopWatching(); friendOut(); },
    hello: () => (myHello = hello()), onFriend: friendIn, onEmote: FREmote.show, onPad: friendPad, onGone: friendOut, onAway: lost => { friendLost = lost; } });
  let myHello = '';

  function open() {
    if (running) return;
    showMenu(false);
    loadBg();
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
    joy.id = null; joy.dx = 0; joy.dy = 0; joyEl.classList.remove('on');
    knobEl.style.transform = 'translate(0, 0)';
    keys.clear();
  }

  // Responsive left-side virtual thumbstick
  function updateJoy(clientX, clientY) {
    let dx = clientX - joy.ox, dy = clientY - joy.oy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_RADIUS) { dx = dx / dist * JOY_RADIUS; dy = dy / dist * JOY_RADIUS; }
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.dx = Math.abs(dx / JOY_RADIUS) < 0.08 ? 0 : dx / JOY_RADIUS;
    joy.dy = Math.abs(dy / JOY_RADIUS) < 0.08 ? 0 : dy / JOY_RADIUS;
  }
  joyZone.addEventListener('pointerdown', e => {
    e.preventDefault();
    joy.id = e.pointerId;
    joyEl.classList.add('on');
    joyZone.setPointerCapture(e.pointerId);
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < 88) {
      joy.ox = cx; joy.oy = cy;
    } else {
      joy.ox = e.clientX; joy.oy = e.clientY;
      joyEl.style.left = (e.clientX - 64) + 'px';
      joyEl.style.bottom = (H - e.clientY - 64) + 'px';
    }
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  });
  const endJoy = e => {
    if (e.pointerId !== joy.id) return;
    joy.id = null; joy.dx = 0; joy.dy = 0;
    joyEl.classList.remove('on');
    knobEl.style.transform = 'translate(0, 0)';
    joyEl.style.left = '26px';
    joyEl.style.bottom = '26px';
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  // Action buttons
  const ATK_KEYS = ['KeyJ', 'KeyZ'];
  function hold(on) {
    if (p.held === on) return;
    p.held = on;
    if (guest) sendPad(true);
  }
  const bindAct = (el, kind) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.classList.add('down');
      const cooling = el.classList.contains('cd');      // read before the press starts a cooldown
      FRPress.press(el, startAct(kind) !== false && !(guest && cooling));
      if (kind === 'attack') hold(true);      // after the press: a fresh swing still turns with the stick
    });
    const up = () => { el.classList.remove('down'); if (kind === 'attack') hold(false); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };
  bindAct(btnAtk, 'attack');
  bindAct(btnSkill, 'skill');
  bindAct(btnDash, 'dash');

  // Keyboard fallback
  buildPanel();
  window.addEventListener('keydown', e => {
    if (!running) return;
    if (FRPicker.isOpen()) { if (e.code === 'Escape') FRPicker.close(); return; }
    if (FRDebug.isOpen()) { if (e.code === 'Escape') FRDebug.close(); return; }
    if (FRNet.isOpen()) { if (e.code === 'Escape') FRNet.close(); return; }      // typing the room code is not playing
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (ATK_KEYS.includes(e.code)) { startAct('attack'); hold(true); }
    else if (e.code === 'KeyK' || e.code === 'KeyX') startAct('skill');
    else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') startAct('dash');
    else if (e.code === 'KeyQ') swap();
    else if (e.code === 'Escape') close();
  });
  window.addEventListener('keyup', e => { keys.delete(e.code); if (ATK_KEYS.includes(e.code) && !ATK_KEYS.some(k => keys.has(k))) hold(false); });
  window.addEventListener('blur', () => hold(false));
  window.addEventListener('resize', () => { if (running) resize(); });

  window.FreeRoam = { open, close, isOpen: () => running, _test: { asFriend: on => { guest = on ? { sheets: '' } : null; if (!on) ally.remote = null; }, sync, waves, lists: { dust, ghosts, slashes, floats, bolts, foeArrows, foeOrbs }, fx2: allyFx, pillars, bursts, swap, ally, crows, step, fr, fx, targets, pos: p, act: startAct } };
})();
