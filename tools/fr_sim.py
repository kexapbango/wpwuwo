#!/usr/bin/env python3
"""Free Roam sim: every hero through the same scenes, running the game's REAL Free Roam loop (FreeRoam._test.step) with a simple bot.
Nothing in the game is changed. Level 1, no gear, no upgrades, no collection buff, no companion; only the ability rank changes.

usage (from the project root): python3 tools/fr_sim.py [--n 10] [--heroes id,id] [--ranks 1,3,5] [--scenes one,pack,spread,clear,endure] [--def0] [--save out.json]
  --def0   test the planned rule: DEF and Magical DEF 0 for every hero but tanks and fighters (inside the test page only)
scenes: one    = one still target that cannot die, 60 s          pack   = five of them close together, 60 s
        spread = five of them 260 apart on different depths      clear  = the live Goblin group once (90 s at most)
        endure = the live Goblin group, respawning, 60 s
Each scene runs with the skill button used and not used (passives stay on). dps = HP removed per game second (hit stop not counted);
taken = HP lost as % of max HP (healing not subtracted); down = runs in which the hero fell; kill = seconds to clear (90 = not cleared).
The bot: lines up in depth, melee walks in, ranged keeps its distance and steps back, attacks whenever it can, uses the skill when ready
(Scout: hides when an enemy is within 300, then his next attack is the backstab). It never dashes and never walks out of anything, so damage taken is higher than a player's."""
import sys, json, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)

def opt(k, d): return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

SIM = r"""([id, rank, scene, useSkill, seed, def0]) => {
  let a = seed >>> 0;
  Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.requestAnimationFrame = () => 0;
  window.collBuff = () => ({ atk: 0, mp: 0, hp: 0 });
  if (def0) for (const h of HEROES) if (!h.legacy && h.role !== 'tank' && h.role !== 'fighter') Object.assign(h.base, { def: 0, mdef: 0 });
  const T_ = FreeRoam._test, fr = T_.fr, pos = T_.pos, targets = T_.targets;
  const held = new Set();
  const key = (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); };
  S.hero = id; S.up[id] = { ab: { b: rank, u: rank } };
  Object.assign(pos, { x: 420, y: .72, facing: 1, safeT: 0, dashCd: 0 });
  FreeRoam.close(); FreeRoam.open();
  const live = scene === 'clear' || scene === 'endure';
  const mk = (d, i) => ({ id: 'goblin', name: 'Goblin', sc: .85, ...d, hx: d.x, hy: d.y, facing: -1, flash: 0, hurtT: 0, atkT: 9, off: 0, deadT: 0, respawnT: 0, animT: i * .45 });
  if (!live) {
    const at = scene === 'one' ? [[760, .72]] : scene === 'pack' ? [[760, .72], [820, .69], [830, .76], [890, .72], [900, .67]]
      : [[760, .72], [1020, .62], [1280, .82], [1540, .66], [1800, .78]];
    targets.splice(0, targets.length, ...at.map(([x, y], i) => mk({ x, y }, i)));
    fr.reset(fr.h, targets);
    for (const t of targets) t.hp = t.curHp = 1e9;
  }
  const want = { ranger1: 300, ranger2: 220, dark_oracle3: 300 }[id] || 0;
  const DT = .02, limit = scene === 'clear' ? 90 : 60, max = fr.p.maxhp;
  let time = 0, dealt = 0, taken = 0, downs = 0, kills = 0, wasDown = false, turn = 0;
  const dead = new Set();
  let back = false;
  for (let n = 0; time < limit && n < 12000; n++) {
    const alive = targets.filter(t => !t.dead);
    if (scene === 'clear' && !alive.length) break;
    let kx = 0, ky = 0, attack = false;
    // 'spread' rotates the target so that all five are visited
    if (scene === 'spread') turn = Math.floor(time / 6) % 5;
    const near = scene === 'spread' ? alive[turn] : alive.slice().sort((a, b) => Math.abs(a.x - pos.x) + 600 * Math.abs(a.y - pos.y) - Math.abs(b.x - pos.x) - 600 * Math.abs(b.y - pos.y))[0];
    if (near && !fr.down) {
      const dx = near.x - pos.x, dy = near.y - pos.y, d = Math.abs(dx), s = dx >= 0 ? 1 : -1;
      if (Math.abs(dy) > .02) ky = Math.sign(dy);
      if (want) {
        // a standing attack steps forward, so a ranged hero has to back off now and then
        // against live enemies he only gives ground to a wind-up or a body on top of him, otherwise he would never stop running
        const threat = alive.some(t => t.st === 'windup' && Math.abs(t.x - pos.x) < 150 && Math.abs(t.y - pos.y) < .08);
        if (live ? threat || d < 50 : d < 150) back = true; else if (d >= (live ? 130 : want - 20)) back = false;
        if (pos.x <= 120 || pos.x >= 3680) back = false;
        if (back) kx = -s;
        else { if (d > want + 40) kx = s; attack = d <= want + 80 && Math.abs(dy) < .04; }
      } else { if (d > 105) kx = s; attack = d < 140 && Math.abs(dy) < .08; }
    }
    key('KeyA', kx < 0); key('KeyD', kx > 0); key('KeyW', ky < 0); key('KeyS', ky > 0);
    if (near && !fr.down) {
      const d = Math.abs(near.x - pos.x);
      const range = { ranger1: 380, ranger2: 300, ranger3: 400, dark_oracle3: 500, ph_raven: 250 }[id];
      if (useSkill && fr.skillReady() && d < range) T_.act('skill');
      if (attack) { pos.facing = near.x >= pos.x ? 1 : -1; T_.act('attack'); }
    }
    const hp = fr.hp, before = targets.map(t => t.dead ? 0 : t.curHp), clock = targets[0].animT;
    T_.step(DT);
    if (targets[0].animT !== clock) time += DT;
    targets.forEach((t, i) => {
      if (before[i]) dealt += Math.max(0, before[i] - t.curHp);
      if (t.dead && !dead.has(t)) { dead.add(t); kills++; }
      if (!t.dead) dead.delete(t);
      if (t.dead && scene === 'clear') t.respawnT = 1e9;
    });
    if (fr.hp < hp) taken += hp - fr.hp;
    if (fr.down && !wasDown) downs++;
    wasDown = !!fr.down;
  }
  for (const k of [...held]) key(k, false);
  return { dps: dealt / Math.max(time, .1), taken: 100 * taken / max, down: downs ? 1 : 0, kills, time };
}"""

def main():
    n = int(opt('--n', 10))
    heroes = opt('--heroes', 'ranger1,ranger2,ranger3,dark_oracle3,ph_raven').split(',')
    ranks = [int(x) for x in opt('--ranks', '1,3,5').split(',')]
    scenes = opt('--scenes', 'one,pack,spread,clear,endure').split(',')
    def0 = '--def0' in sys.argv
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
    out, errors = {}, []
    save = opt('--save', None)
    if save and pathlib.Path(save).exists(): out = json.loads(pathlib.Path(save).read_text())
    with sync_playwright() as p:
        page = p.chromium.launch().new_page(viewport={'width': 812, 'height': 375})
        page.on('pageerror', lambda e: errors.append(str(e)))
        def load():
            page.goto(url); page.wait_for_function('window.FreeRoam && typeof RIGS !== "undefined"'); page.wait_for_timeout(800)
        for h in heroes:
            for r in ranks:
                for sc in scenes:
                    for skill in (1, 0):
                        k = f'{h}|{r}|{sc}|{skill}'
                        if k in out: continue
                        load()
                        runs = [page.evaluate(SIM, [h, r, sc, skill, 1000 + i, def0]) for i in range(n)]
                        out[k] = {m: sum(x[m] for x in runs) / n for m in runs[0]}
                        print(k, ' '.join(f'{m}={v:.1f}' for m, v in out[k].items()), flush=True)
                        if save: pathlib.Path(save).write_text(json.dumps(out))
    if errors: print('PAGE ERRORS:', errors[:5]); sys.exit(1)

main()
