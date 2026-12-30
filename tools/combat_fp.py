"""Free Roam combat fingerprint, used by smoke.py --save / --compare: seeded, scripted fights in the game's real loop
(FreeRoam._test.step), with the state of every fighter written down each 3 s. Any change in movement, attacks, skills, the companion,
enemies or damage changes it. NOT covered: drawing, sound, menus, two players over the network (coop_test.py)."""
# seeded random and a simulated clock from the first script on, so one build always gives the same numbers
INIT = """(()=>{ let a=12345; Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  window.__ms=1000; performance.now=()=>window.__ms; Date.now=()=>1800000000000+Math.round(window.__ms); window.requestAnimationFrame=()=>0; })();"""

FIGHT = """([id, rank, mode, mate, tough, secs]) => {
  const $ = i => document.getElementById(i), T_ = FreeRoam._test, fr = T_.fr, pos = T_.pos, targets = T_.targets, ally = T_.ally;
  window.collBuff = () => ({ atk: 0, mp: 0, hp: 0 });
  S.hero = id; applyHero(); S.up[id] = { ab: { b: rank, u: rank } };
  if (mate) S.up[mate] = { ab: { b: rank, u: rank } };
  FreeRoam.open();
  for (let i = 0; i < 12 && !$('frMode').textContent.trim().endsWith(mode); i++) $('frMode').click();
  if (!$('frMode').textContent.trim().endsWith(mode)) return { error: 'no mode ' + mode };
  if (mate) { $('frAlly').click(); document.querySelector('#frPick [data-h=' + mate + ']').click(); }
  if (tough) { fr.p.maxhp = 1e6; fr.p.hp = 1e6; } else fr.p.hp = 60;      // low HP: hurt, falling and what follows
  const held = new Set();
  const key = (code, on) => { if (on === held.has(code)) return; on ? held.add(code) : held.delete(code); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); };
  const DT = .02, ranged = !!(HEROES.find(h => h.id === id) || {}).ranged, r = v => v === undefined ? '-' : Math.round(v * 100) / 100;
  const out = {}, seen = { dealt: 0, taken: 0, skills: 0 };
  for (let n = 1; n <= secs / DT; n++) {
    const near = targets.filter(t => !t.dead).sort((a, b) => Math.abs(a.x - pos.x) - Math.abs(b.x - pos.x))[0];
    let kx = 0, ky = 0;
    if (near && !fr.down) {
      const dx = near.x - pos.x, dy = near.y - pos.y, d = Math.abs(dx), reach = ranged ? 320 : 120;
      if (Math.abs(dy) > .02) ky = Math.sign(dy);
      if (d > reach) kx = Math.sign(dx); else if (ranged && d < 120) kx = -Math.sign(dx);
    } else if (!fr.down) kx = 1;      // nobody left: walk on (a stage's next group)
    key('KeyA', kx < 0); key('KeyD', kx > 0); key('KeyW', ky < 0); key('KeyS', ky > 0);
    if (near && !fr.down && Math.abs(near.x - pos.x) < 450) {
      if (fr.skillReady()) { T_.act('skill'); seen.skills++; }
      if (n % 400 === 200) T_.act('dash');
      else { pos.facing = near.x >= pos.x ? 1 : -1; T_.act('attack'); }
    }
    if (mate && n === 600) T_.swap();
    const hp = fr.hp, before = targets.map(t => t.curHp);
    window.__ms += DT * 1000; T_.step(DT);
    targets.forEach((t, i) => { if (before[i] > t.curHp) seen.dealt += before[i] - t.curHp; });
    if (fr.hp < hp) seen.taken += hp - fr.hp;
    if (n % 150 === 0) {
      out['at ' + String(Math.round(n * DT)).padStart(2, '0') + ' s'] = [
        'hero ' + [r(pos.x), r(pos.y), r(fr.hp), pos.facing].join(' '),
        'mate ' + (mate ? [ally.id, r(ally.x), r(ally.y), ally.facing, ally.anim].join(' ') : '-'),
        'foes ' + targets.map(t => [r(t.x), r(t.y), r(t.curHp), t.dead ? 'dead' : t.st || ''].join(',')).join(' '),
        'shots ' + Object.values(T_.lists).map(l => l.length).join(',')].join(' | ');
    }
  }
  for (const k of [...held]) key(k, false);
  out.totals = [r(seen.dealt), r(seen.taken), seen.skills].join(' ');
  return out;
}"""

def scenarios():
    heroes = ['ranger1', 'ranger2', 'ranger3', 'dark_oracle3', 'ph_raven', 'mimic']
    s = [(h, k, 'group', '', True, 30) for h in heroes for k in (1, 5)]
    mates = heroes[:5]
    s += [(h, 3, 'group', m, True, 30) for h, m in zip(mates, mates[1:] + mates[:1])]      # each of them also as a companion
    s += [('ranger1', 3, 'group', 'mimic', True, 30)]      # Mimic as a companion
    s += [('ranger1', 3, m, 'ranger3', True, 45) for m in ('boss', 'waves', 'stage', 'camp')]
    s += [('ranger3', 1, 'group', '', False, 30)]      # low HP: being hurt and falling
    return s

def combat_fingerprint(browser, url):
    out, errs = {}, []
    for sc in scenarios():
        cx = browser.new_context(viewport={'width': 812, 'height': 375}, service_workers='block'); cx.add_init_script(INIT)
        pg = cx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_function('window.FreeRoam && typeof RIGS !== "undefined"'); pg.wait_for_timeout(900)
        name = 'fight %s rank %d %s%s%s' % (sc[0], sc[1], sc[2], ' with ' + sc[3] if sc[3] else '', '' if sc[4] else ' low HP')
        res = pg.evaluate(FIGHT, list(sc))
        if 'error' in res: errs.append(name + ': ' + res['error'])
        else: out[name] = res
        cx.close()
    return out, errs
