// Free Roam prototype (Step 3: projectiles/slash arcs, respawning creature targets, hit-stop, knockback & combo).
// Isolated from adventure.js / scene.js. Entry button is placed beside Expedition (#hQuick).
(function () {
  const WORLD_LEN = 3800;
  const MOVE_SPEED_X = 415;   // design units / sec
  const MOVE_SPEED_Y = 245;   // depth axis speed (scaled by viewport)
  const ACCEL = 2200;
  const FRICTION = 1900;
  const DASH_SPEED = 1040;
  const DASH_DUR = 0.22;
  const DASH_CD = 0.55;
  const SKILL_CD = 1.8;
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
    #frExit {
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
      <div id="frInfo">Free Roam Prototype</div>
      <div id="frRightHud">
        <div id="frCombo">0 HIT</div>
        <button id="frExit" type="button">Exit</button>
      </div>
    </div>
    <div id="frJoyZone" aria-label="Move area"></div>
    <div id="frJoy"><div id="frKnob"></div></div>
    <div id="frBtns">
      <button id="frDash" class="frAct" type="button">DASH<span class="frCd" id="frDashCd"></span></button>
      <button id="frSkill" class="frAct" type="button">SKILL<span class="frCd" id="frSkillCd"></span></button>
      <button id="frAtk" class="frAct" type="button">ATK</button>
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
  let bgArc = -1;
  function loadBg() {
    const a = typeof arcNow === 'function' ? arcNow() : 0;
    if (bgArc === a && Object.keys(BG).length) return;
    bgArc = a;
    const v = typeof VER !== 'undefined' ? VER : '1';
    for (const [k, f] of Object.entries(BG_FILES)) {
      const im = new Image();
      let fell = false;
      im.onerror = () => {
        if (!fell && a > 0) { fell = true; im.src = 'assets/scene/' + f + '?v=' + v; }
      };
      im.src = (a > 0 ? 'assets/scene/arc' + (a + 1) + '/' : 'assets/scene/') + f + '?v=' + v;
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

  // Respawning practice targets using real creature rigs from js/rigs_creatures.js
  const TARGET_DEFS = [
    { id: 'goblin', name: 'Goblin', x: 820, y: 0.72, hp: 100, sc: 0.85 },
    { id: 'satyr1', name: 'Satyr', x: 1140, y: 0.65, hp: 140, sc: 0.92 },
    { id: 'orc', name: 'Orc', x: 1500, y: 0.79, hp: 180, sc: 0.98 },
    { id: 'golem1', name: 'Golem', x: 1940, y: 0.72, hp: 280, sc: 1.08 },
  ];
  const targets = TARGET_DEFS.map((d, i) => ({
    ...d, homeX: d.x, homeY: d.y, curHp: d.hp,
    facing: -1, flash: 0, hurtT: 0, kb: 0,
    dead: false, deadT: 0, respawnT: 0,
    animT: i * 0.45,
  }));

  // State
  let running = false, raf = 0, lastTs = 0, W = 0, H = 0, dpr = 1;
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
    dashCd: 0, skillCd: 0,
    skillRing: 0,
    afterT: 0,
  };
  const dust = [];
  const ghosts = [];
  const projs = [];   // { x, y, vx, vy, dmg, skill, dir, color, t, dur }
  const slashes = []; // { x, y, dir, radius, skill, t, dur }
  const floats = [];  // { x, y, text, color, big, t, dur }
  const keys = new Set();
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getHeroDef() {
    if (typeof hero === 'function') {
      const h = hero();
      if (h && h.spr) return h;
    }
    return { spr: 'ranger1', name: 'Hero', atkAnim: 'attack', ranged: true };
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
    floats.push({
      x: x + (Math.random() - 0.5) * 26,
      yNorm,
      text, color, big: !!big,
      t: 0, dur: big ? 0.78 : 0.62,
    });
  }

  function hitTarget(tg, dmg, dir, isSkill) {
    if (tg.dead) return;
    tg.curHp = Math.max(0, tg.curHp - dmg);
    tg.flash = 0.9;
    tg.hurtT = 0.28;
    tg.kb = dir * (isSkill ? 340 : 185);
    tg.facing = -dir;
    hitStop = Math.max(hitStop, isSkill ? 0.042 : 0.024);
    doShake(isSkill ? 0.16 : 0.09, isSkill ? 7 : 3.5);
    spawnDust(tg.x, tg.y, isSkill ? 8 : 4, isSkill ? '#7cc4ff' : '#ffd28a');
    addFloat(tg.x, tg.y - 0.09, String(dmg), isSkill ? '#9be0ff' : '#ffe39a', isSkill);
    combo += 1;
    comboT = 2.6;
    if (tg.curHp <= 0) {
      tg.dead = true;
      tg.deadT = 0;
      tg.respawnT = 2.2;
      spawnDust(tg.x, tg.y, 14, '#f5d98e');
    }
  }

  function fireAttack(def, isSkill) {
    const ranged = isRanged(def);
    if (ranged) {
      const dmg = isSkill ? 42 : 24;
      const spreads = isSkill ? [-0.06, 0, 0.06] : [0];
      for (const sy of spreads) {
        projs.push({
          x: p.x + p.facing * 42,
          y: p.y + sy * 0.35,
          vx: p.facing * (isSkill ? 960 : 880),
          vy: sy * 1.4,
          dmg,
          skill: isSkill,
          dir: p.facing,
          color: isSkill ? '#7cc4ff' : '#ffe08a',
          t: 0,
          dur: 0.72,
        });
      }
      return;
    }

    // Melee crescent slash arc
    const reach = isSkill ? 220 : 145;
    slashes.push({ x: p.x + p.facing * 32, y: p.y, dir: p.facing, radius: reach, skill: isSkill, t: 0, dur: isSkill ? 0.28 : 0.18 });
    const dmg = isSkill ? 58 : 30;
    for (const tg of targets) {
      if (tg.dead) continue;
      const dx = (tg.x - p.x) * p.facing;
      const dy = Math.abs(tg.y - p.y);
      if (dx > -36 && dx < reach && dy < (isSkill ? 0.14 : 0.095)) {
        hitTarget(tg, dmg, p.facing, isSkill);
      }
    }
  }

  function startAct(kind) {
    if (kind === 'dash') {
      if (p.dashCd > 0) return;
      const inp = readInput();
      const len = Math.hypot(inp.x, inp.y);
      const dx = len > 0.15 ? inp.x / len : p.facing;
      const dy = len > 0.15 ? inp.y / len : 0;
      if (Math.abs(dx) > 0.1) p.facing = dx > 0 ? 1 : -1;
      const def = getHeroDef();
      const hasRig = typeof Rig !== 'undefined' && !def.legacy;
      const hasSlide = hasRig && Rig.has(def.spr, 'slide');
      const an = hasSlide ? 'slide' : (hasRig && Rig.has(def.spr, 'jump') ? 'jump' : 'run');
      p.act = { kind, anim: an, grounded: hasSlide, t: 0, dur: DASH_DUR, dx: dx * DASH_SPEED, dy: dy * DASH_SPEED * 0.52 };
      p.anim = an; p.animT = 0; p.loop = !hasSlide && an === 'run';
      p.bufAtk = false;
      p.dashCd = DASH_CD;
      p.afterT = 0;
      spawnDust(p.x, p.y, 9, '#f5d98e');
      return;
    }

    if (kind === 'skill') {
      if (p.skillCd > 0) return;
      if (p.act && p.act.kind === 'dash') return;
      const def = getHeroDef();
      const spr = def.spr;
      const hasRig = typeof Rig !== 'undefined' && !def.legacy;
      const an = hasRig && Rig.has(spr, 'run_throw') ? 'run_throw' : hasRig && Rig.has(spr, 'throw') ? 'throw' : hasRig && Rig.has(spr, 'taunt') ? 'taunt' : (typeof attackAnim === 'function' ? attackAnim(def) : 'attack');
      const dur = hasRig ? Math.max(0.32, Rig.dur(spr, an)) : 0.42;
      p.act = { kind, anim: an, t: 0, dur, dx: p.facing * 150, dy: 0 };
      p.anim = an; p.animT = 0; p.loop = false;
      p.bufAtk = false;
      p.skillCd = SKILL_CD;
      p.skillRing = 0.5;
      spawnDust(p.x, p.y, 12, '#7cc4ff');
      fireAttack(def, true);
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
    const moving = Math.hypot(inp.x, inp.y) > 0.15;
    const baseAn = typeof attackAnim === 'function' ? attackAnim(def) : 'attack';
    const useRunShoot = moving && hasRig && Rig.has(spr, 'run_shoot');
    const an = useRunShoot ? 'run_shoot' : baseAn;
    const dur = hasRig ? Math.max(0.24, Rig.dur(spr, an)) : 0.3;
    if (Math.abs(inp.x) > 0.1) p.facing = inp.x > 0 ? 1 : -1;
    p.act = { kind: 'attack', anim: an, freeMove: useRunShoot, t: 0, dur, dx: useRunShoot ? 0 : p.facing * 90, dy: 0 };
    p.anim = an; p.animT = 0; p.loop = false;
    fireAttack(def, false);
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

  function step(dt) {
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }

    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.skillCd > 0) p.skillCd = Math.max(0, p.skillCd - dt);
    if (p.skillRing > 0) p.skillRing = Math.max(0, p.skillRing - dt);
    if (comboT > 0) { comboT = Math.max(0, comboT - dt); if (comboT === 0) combo = 0; }

    const inp = readInput();
    const moving = Math.hypot(inp.x, inp.y) > 0.1;

    if (p.act) {
      p.act.t += dt;
      if (p.act.kind === 'dash') {
        p.vx = p.act.dx;
        p.vy = p.act.dy;
        p.x += p.vx * dt;
        p.y += (p.vy / Math.max(1, H)) * dt;
        p.z = p.act.grounded ? 0 : Math.sin(Math.min(1, p.act.t / p.act.dur) * Math.PI) * 28;
        if (p.act.grounded && Math.random() < dt * 28) spawnDust(p.x - p.facing * 16, p.y, 1, 'rgba(245,217,142,0.75)');
        p.afterT -= dt;
        if (p.afterT <= 0) {
          p.afterT = 0.045;
          ghosts.push({ x: p.x, y: p.y, z: p.z, facing: p.facing, anim: p.anim, animT: p.animT, loop: p.loop, t: 0, dur: 0.2 });
        }
      } else if (p.act.freeMove) {
        const tvx = inp.x * MOVE_SPEED_X * 0.92;
        const tvy = inp.y * MOVE_SPEED_Y * 0.92;
        p.vx = approach(p.vx, tvx, (Math.abs(tvx) > Math.abs(p.vx) ? ACCEL : FRICTION) * dt);
        p.vy = approach(p.vy, tvy, (Math.abs(tvy) > Math.abs(p.vy) ? ACCEL : FRICTION) * dt);
        p.x += p.vx * dt;
        p.y += (p.vy / Math.max(1, H)) * dt;
        if (Math.abs(inp.x) > 0.08) p.facing = inp.x > 0 ? 1 : -1;
        p.z = 0;
      } else {
        const k = Math.max(0, 1 - p.act.t / p.act.dur);
        p.vx = p.act.dx * k * 0.65;
        p.vy = 0;
        p.x += p.vx * dt;
        p.z = p.act.kind === 'skill' ? Math.sin(Math.min(1, p.act.t / p.act.dur) * Math.PI) * 20 : 0;
      }
      p.anim = p.act.anim;
      p.animT += dt;
      if (p.act.t >= p.act.dur) {
        const chainAtk = p.bufAtk;
        p.bufAtk = false;
        p.act = null;
        p.z = 0;
        if (chainAtk) startAct('attack');
        else { p.anim = moving ? 'run' : 'idle'; p.animT = 0; p.loop = true; }
      }
    } else {
      p.z = 0;
      const tvx = inp.x * MOVE_SPEED_X;
      const tvy = inp.y * MOVE_SPEED_Y;
      p.vx = approach(p.vx, tvx, (Math.abs(tvx) > Math.abs(p.vx) ? ACCEL : FRICTION) * dt);
      p.vy = approach(p.vy, tvy, (Math.abs(tvy) > Math.abs(p.vy) ? ACCEL : FRICTION) * dt);
      p.x += p.vx * dt;
      p.y += (p.vy / Math.max(1, H)) * dt;
      if (Math.hypot(p.vx, p.vy) > 22) {
        if (Math.abs(inp.x) > 0.08) p.facing = inp.x > 0 ? 1 : -1;
        if (p.anim !== 'run') { p.anim = 'run'; p.animT = 0; p.loop = true; }
        p.animT += dt * Math.max(0.75, Math.hypot(p.vx, p.vy) / MOVE_SPEED_X);
        if (Math.random() < dt * 9) spawnDust(p.x - p.facing * 12, p.y, 1, 'rgba(235,218,185,0.6)');
      } else {
        if (p.anim !== 'idle') { p.anim = 'idle'; p.animT = 0; p.loop = true; }
        p.animT += dt;
      }
    }

    p.x = Math.max(60, Math.min(WORLD_LEN - 60, p.x));
    p.y = Math.max(LANE_TOP, Math.min(LANE_BOT, p.y));

    // Update projectiles
    for (let i = projs.length - 1; i >= 0; i--) {
      const pr = projs[i];
      pr.t += dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      let hit = false;
      for (const tg of targets) {
        if (tg.dead) continue;
        if (Math.abs(pr.x - tg.x) < 42 && Math.abs(pr.y - tg.y) < 0.085) {
          hitTarget(tg, pr.dmg, pr.dir, pr.skill);
          hit = true;
          break;
        }
      }
      if (hit || pr.t >= pr.dur) projs.splice(i, 1);
    }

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
      if (Math.abs(tg.kb) > 1) {
        tg.x += tg.kb * dt;
        tg.kb *= Math.exp(-dt * 11);
      } else {
        tg.kb = 0;
      }
      tg.x = Math.max(120, Math.min(WORLD_LEN - 120, tg.x));
      if (tg.dead) {
        tg.deadT += dt;
        tg.respawnT -= dt;
        if (tg.respawnT <= 0) {
          tg.dead = false;
          tg.curHp = tg.hp;
          tg.x = tg.homeX;
          tg.y = tg.homeY;
          tg.kb = 0;
          tg.flash = 0.5;
          spawnDust(tg.x, tg.y, 10, '#fff2c2');
        }
      }
    }

    // Camera look-ahead
    const targetLook = p.facing * Math.min(110, W * 0.12);
    lookAhead += (targetLook - lookAhead) * Math.min(1, dt * 3.5);
    const maxCam = Math.max(0, WORLD_LEN - W);
    const targetCam = Math.max(0, Math.min(maxCam, p.x + lookAhead - W * 0.5));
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
    btnSkill.classList.toggle('cd', p.skillCd > 0);
    cdSkillEl.textContent = p.skillCd > 0 ? p.skillCd.toFixed(1) : '';
    comboEl.classList.toggle('on', combo > 0);
    if (combo > 0) comboEl.textContent = `${combo} HIT`;
  }

  function tileLayer(im, y, h, parallax) {
    if (!imgOk(im)) return false;
    const scale = h / im.naturalHeight;
    const tw = Math.max(1, im.naturalWidth * scale);
    const off = -(((camX * parallax) % tw) + tw) % tw;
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
    const sc = (H / 520) * pr.s;
    const pw = im.naturalWidth * sc;
    const ph = im.naturalHeight * sc;
    const sx = pr.x - camX - pw / 2;
    if (sx > W + 40 || sx + pw < -40) return;
    const sy = pr.y * H;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + pw / 2, sy, pw * 0.36, Math.max(4, ph * 0.08), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.drawImage(im, sx, sy - ph, pw, ph);
  }

  function drawTarget(tg) {
    const sx = tg.x - camX;
    if (sx < -140 || sx > W + 140) return;
    const sy = tg.y * H;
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
      const an = tg.dead && Rig.has(tg.id, 'die') ? 'die' : tg.hurtT > 0 && Rig.has(tg.id, 'hurt') ? 'hurt' : 'idle';
      const t = an === 'die' ? tg.deadT : tg.hurtT > 0 ? (0.28 - tg.hurtT) : tg.animT;
      Rig.draw(ctx, tg.id, an, t, an === 'idle', sx, sy, tg.facing < 0, sc, tg.flash, null, null);
    } else {
      ctx.fillStyle = tg.flash > 0 ? '#fff' : '#8a5248';
      ctx.fillRect(sx - 20, sy - 68, 40, 68);
    }

    // HP bar (shows whenever damaged and alive)
    if (!tg.dead && tg.curHp < tg.hp) {
      const bw = 64;
      const bh = 6;
      const bx = sx - bw / 2;
      const by = sy - 118 * sc;
      ctx.fillStyle = 'rgba(18,13,9,0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#e05344';
      ctx.fillRect(bx, by, bw * (tg.curHp / tg.hp), bh);
    }
    ctx.restore();
  }

  function drawHeroAndGhosts() {
    const def = getHeroDef();
    const canRig = typeof Rig !== 'undefined' && !def.legacy && typeof RIGS !== 'undefined' && RIGS[def.spr];
    const wp = canRig && typeof heroWeaponSpec === 'function' ? heroWeaponSpec(def) : null;

    if (canRig) {
      for (const g of ghosts) {
        const a = Math.max(0, 1 - g.t / g.dur) * 0.4;
        ctx.save();
        ctx.globalAlpha = a;
        Rig.draw(ctx, def.spr, g.anim, g.animT, g.loop, g.x - camX, g.y * H - g.z, g.facing < 0, scaleAt(g.y), 0.35, null, wp);
        ctx.restore();
      }
    }

    const hx = p.x - camX;
    const hy = p.y * H;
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
      Rig.draw(ctx, def.spr, p.anim, p.animT, p.loop, hx, hy - p.z, p.facing < 0, sc, 0, null, wp);
    } else {
      ctx.fillStyle = '#f5d98e';
      ctx.fillRect(hx - 18, hy - 72 - p.z, 36, 72);
    }
  }

  function draw() {
    ctx.save();
    if (shakeT > 0) {
      ctx.translate((Math.random() - 0.5) * shakeAmp * 2, (Math.random() - 0.5) * shakeAmp * 2);
    }

    // Sky backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3a4f66');
    sky.addColorStop(0.45, '#87a0ab');
    sky.addColorStop(0.55, '#a8b099');
    sky.addColorStop(1, '#3a2d21');
    ctx.fillStyle = sky;
    ctx.fillRect(-12, -12, W + 24, H + 24);

    const laneTopY = H * LANE_TOP;
    const laneBotY = H * LANE_BOT;

    tileLayer(BG.trees, laneTopY - H * 0.38, H * 0.42, 0.32);

    for (const h of HOUSES) {
      const im = BG[h.key];
      if (!imgOk(im)) continue;
      const sc = (H / 520) * h.s;
      const hw = im.naturalWidth * sc;
      const hh = im.naturalHeight * sc;
      const sx = h.x - camX * 0.82 - hw / 2;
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

    // Y-sorted draw list: props, targets, hero
    const drawList = PROPS.map(pr => ({ y: pr.y, fn: () => drawProp(pr) }));
    for (const tg of targets) drawList.push({ y: tg.y, fn: () => drawTarget(tg) });
    drawList.push({ y: p.y, fn: drawHeroAndGhosts });
    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.fn();

    // Dust puffs
    for (const d of dust) {
      const u = d.t / d.dur;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x - camX, d.yNorm * H + d.vy * u * 0.35, d.r * (1 + u * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Slash arcs
    for (const sl of slashes) {
      const u = sl.t / sl.dur;
      const sx = sl.x - camX;
      const sy = sl.y * H - 48;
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

    // Projectiles (arrows / bolts)
    for (const pr of projs) {
      const sx = pr.x - camX;
      const sy = pr.y * H - 56;
      ctx.save();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = pr.skill ? 5 : 3.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(sx - pr.dir * (pr.skill ? 34 : 24), sy);
      ctx.lineTo(sx + pr.dir * 10, sy);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx + pr.dir * 10, sy, pr.skill ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating damage numbers
    for (const f of floats) {
      const u = f.t / f.dur;
      const sx = f.x - camX;
      const sy = f.yNorm * H - u * 54;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - u * u);
      ctx.font = `${f.big ? '900 22px' : '800 17px'} system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(18,13,9,0.85)';
      ctx.strokeText(f.text, sx, sy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
      ctx.restore();
    }

    tileLayer(BG.bottom, H * 0.92, H * 0.09, 1.08);
    ctx.restore();

    const def = getHeroDef();
    infoEl.textContent = `${def.name || def.spr} · x ${Math.round(p.x)} · ${p.anim}`;
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function open() {
    loadBg();
    resize();
    running = true;
    lastTs = 0;
    root.classList.add('on');
    raf = requestAnimationFrame(loop);
  }

  function close() {
    running = false;
    cancelAnimationFrame(raf);
    root.classList.remove('on');
    joy.id = null; joy.dx = 0; joy.dy = 0;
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
    knobEl.style.transform = 'translate(0, 0)';
    joyEl.style.left = '26px';
    joyEl.style.bottom = '26px';
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);

  // Action buttons
  const bindAct = (el, kind) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.classList.add('down');
      startAct(kind);
    });
    const up = () => el.classList.remove('down');
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };
  bindAct(btnAtk, 'attack');
  bindAct(btnSkill, 'skill');
  bindAct(btnDash, 'dash');

  // Keyboard fallback
  window.addEventListener('keydown', e => {
    if (!running) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyJ' || e.code === 'KeyZ') startAct('attack');
    else if (e.code === 'KeyK' || e.code === 'KeyX') startAct('skill');
    else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') startAct('dash');
    else if (e.code === 'Escape') close();
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('resize', () => { if (running) resize(); });

  window.FreeRoam = { open, close };
})();
