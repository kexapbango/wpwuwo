#!/usr/bin/env python3
"""Balance sim: plays the game's REAL fights (fight() in js/adventure/combat.js) in headless Chromium with the pauses and animations skipped (about 3-15 ms a fight).
Nothing is changed in the game; the harness only replaces `wait`, `Scene.approach / attack` and `gainXp` inside the test page.
Each fight starts at full HP, one hero against one enemy, no allies, no cards, no gear, no Valkyrie, no intro. Same seed = same numbers, so a --compare shows only real changes.

usage (from the project root, no server needed, the script starts its own):
  python3 tools/balance.py                         all heroes, builds base / core / max, arcs 1-3, 100 fights per cell (about 1-2 min)
  python3 tools/balance.py --n 300                 more fights per cell
  python3 tools/balance.py --heroes dark_oracle3   some heroes (ids), comma separated
  python3 tools/balance.py --arcs 3                some arcs
  python3 tools/balance.py --builds base,max       some builds
  python3 tools/balance.py --save before.json      also write the numbers   |   --compare before.json   print the change against a saved file
Builds (the arc's own level cap is used, S.arc is set per arc): base = nothing bought; core = HP / ATK / DEF at the cap, no specials, no ability; max = core + every special + ability rank 5;
  sNaM = core + every special at level N (0-10) + ability rank M (0-5), e.g. s5a3, s0a2; `--builds ladder` = core, s3a0, s7a0, s10a0, s0a1 ... s0a5, s5a3, max (where does a hero pull ahead?).
Enemies per arc (`--kinds d1,mid,elite,boss`, default d1,mid,boss): d1 = a random creature of the arc's pool on day 1; mid = the same on the middle day of the arc's length range; elite = an elite on that middle day; boss = the arc's boss (solo).
Cell = win % / rounds per fight / hero HP lost as % of max HP (all fights, wins and losses). Boss rows also show, per boss round, how many boss turns were skipped by Stun / Blinded."""
import sys, os, json, threading, functools, http.server, socketserver, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = sys.argv[1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d
N = int(opt('--n', 100)); SAVE = opt('--save'); CMP = opt('--compare')
HEROES = opt('--heroes'); ARCS = [int(x) - 1 for x in opt('--arcs', '1,2,3').split(',')]; BUILDS = opt('--builds', 'base,core,max'); KINDS = opt('--kinds', 'd1,mid,boss').split(',')
LADDER = 'core,s3a0,s7a0,s10a0,s0a1,s0a2,s0a3,s0a4,s0a5,s5a3,max'
BUILDS = (LADDER if BUILDS == 'ladder' else BUILDS).split(',')
KNAME = {'d1': 'normal d1', 'mid': 'normal mid', 'elite': 'elite mid', 'boss': 'boss'}

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

# one scenario = n fights; runs inside the page. Returns the sums.
SCEN = """async([hid, build, arc, kind, n, seed])=>{
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = Math.random; Math.random = rnd;
  try {
    S.arc = arc; window.NO_INTRO = true; S.hero = hid;
    DEBUG.find(d => d[0] === 'Max all heroes')[2]();                       // everything at the arc's cap (coreCap reads S.arc)
    const h = HEROES.find(x => x.id === hid), u = S.up[hid];
    const m = /^s(\\d+)a(\\d+)$/.exec(build);
    if (build === 'base') S.up = {};
    else if (build === 'core') { for (const k of h.sp || []) u[k] = { b: 0, u: 0 }; if (h.ab) u.ab = { b: 0, u: 0 }; }
    else if (m) { for (const k of h.sp || []) { const L = Math.min(+m[1], UP_SPECIAL[k].max); u[k] = { b: L, u: L }; } if (h.ab) { const L = Math.min(+m[2], UP_ABILITY[h.ab].max); u.ab = { b: L, u: L }; } }
    const day = kind === 'mid' || kind === 'elite' ? Math.round((T.ARC_DAYS[arc][0] + T.ARC_DAYS[arc][1]) / 2) : 1;
    let lastT = 0, rounds = 0, skipStun = 0, skipBlind = 0;
    const fl = Scene.float; Scene.float = function (t, c, w) { if (w === 'enemy') { if (t === 'Stunned!' && c === '#ffd23f') skipStun++; else if (t === 'Blinded!') skipBlind++; } return fl.apply(this, arguments); };
    window.wait = () => { if (curSt) lastT = curSt.t + 1; return Promise.resolve(); };
    window.gainXp = async () => {}; Scene.approach = () => Promise.resolve(); Scene.attack = () => Promise.resolve();
    let wins = 0, lost = 0, hpMax = 0, hung = 0;
    for (let i = 0; i < n; i++) {
      run.day = day; run.flags = {}; run.cards = {}; run.effects = []; run.comp = null; run.wins = 0;
      const pool = STAGES[arc].pool, e = kind === 'boss' ? makeBoss() : makeEnemy(pool[Math.floor(rnd() * pool.length)], kind === 'elite' ? 'elite' : 'n');
      S.hp = stats().maxhp; const hp0 = S.hp; hpMax = hp0; lastT = 0;
      const r = await Promise.race([fight(e, false, []), new Promise(res => setTimeout(() => res('hung'), 4000))]);
      if (r === 'hung') { hung++; break; }
      if (r) wins++; lost += Math.min(hp0, hp0 - Math.max(0, S.hp)); rounds += lastT;
    }
    Scene.float = fl;
    return { n, wins, rounds, lost, hpMax, skipStun, skipBlind, hung };
  } finally { Math.random = R; }
}"""

def main():
    h = functools.partial(Quiet, directory=ROOT)
    srv = socketserver.TCPServer(('127.0.0.1', 0), h); srv.allow_reuse_address = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = {}; t0 = time.time()
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 360, 'height': 812}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(1200)
        allh = pg.evaluate("HEROES.filter(h=>!h.legacy && h.ab).map(h=>[h.id,h.name])")
        names = dict(allh); ids = HEROES.split(',') if HEROES else [x[0] for x in allh]
        pg.evaluate("S.hero=%s; S.speed=1; document.querySelector('[data-p=\"adv\"]').click()" % json.dumps(ids[0])); pg.wait_for_timeout(300)
        pg.evaluate("document.getElementById('start').click()"); pg.wait_for_timeout(600)
        assert pg.evaluate("!!run"), 'no run started'
        k = 0
        for a in ARCS:
            for hid in ids:
                for bd in BUILDS:
                    for kind in KINDS:
                        k += 1
                        r = pg.evaluate(SCEN, [hid, bd, a, kind, N, 1000 + k])
                        out['%d|%s|%s|%s' % (a + 1, hid, bd, kind)] = r
        b.close()
    cmp_ = json.load(open(CMP)) if CMP else None
    def cell(r):
        n = max(1, r['n'] - r['hung']); return '%3d%% %4.1fr %3d%%' % (round(100 * r['wins'] / n), r['rounds'] / n, round(100 * r['lost'] / n / r['hpMax']))
    def delta(key, r):
        o = cmp_.get(key) if cmp_ else None
        if not o: return ''
        n, m = max(1, r['n'] - r['hung']), max(1, o['n'] - o['hung'])
        return ' (%+d)' % round(100 * r['wins'] / n - 100 * o['wins'] / m)
    for a in ARCS:
        print('\nARC %d   cell = win%% / rounds / HP lost%%%s   (%d fights per cell)' % (a + 1, '   (change in win %)' if cmp_ else '', N))
        print('%-20s' % 'hero / build' + ''.join(' %-24s' % KNAME[x] for x in KINDS))
        for hid in ids:
            for bd in BUILDS:
                row = '%-20s' % ('%s %s' % (names.get(hid, hid)[:11], bd))
                for kind in KINDS:
                    key = '%d|%s|%s|%s' % (a + 1, hid, bd, kind); r = out[key]; row += ' %-24s' % (cell(r) + delta(key, r))
                print(row)
            print()
        print('Boss turns skipped per boss round (Stun / Blinded):' if 'boss' in KINDS else '')
        for hid in ids:
            for bd in BUILDS:
                r = out.get('%d|%s|%s|boss' % (a + 1, hid, bd))
                if r and (r['skipStun'] or r['skipBlind']): print('  %-15s %-5s stun %.2f  blinded %.2f' % (names.get(hid, hid)[:15], bd, r['skipStun'] / max(1, r['rounds']), r['skipBlind'] / max(1, r['rounds'])))
    bad = [k for k, r in out.items() if r['hung']]
    if bad: print('\nWARNING: fights hung in', bad[:6])
    if errs: print('\nPAGE ERRORS:', errs[:3])
    if SAVE: json.dump(out, open(SAVE, 'w'), indent=1); print('\nsaved', SAVE)
    print('\n%d s' % round(time.time() - t0))

main()
