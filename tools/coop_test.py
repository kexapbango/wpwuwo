#!/usr/bin/env python3
"""Two-player Free Roam test: a host and a friend (two frames of one page) joined by a fake Firebase held in memory.
usage (from the project root): python3 tools/coop_test.py [--lag MS] [--shots DIR]
  --lag MS     delay of every database write and read (default: runs at 30 and again at 250)
  --shots DIR  save pictures of both screens
It checks what the friend receives. It does not test the real database rules, a dropping line or phone speed."""
import os, sys, time, functools, threading, socketserver, http.server
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ARGS = sys.argv[1:]
LAGS = [int(ARGS[ARGS.index('--lag') + 1])] if '--lag' in ARGS else [30, 250]
SHOTS = ARGS[ARGS.index('--shots') + 1] if '--shots' in ARGS else None
fails = []

def check(name, cond, info=''):
    print(('PASS ' if cond else 'FAIL ') + name + (('  ' + str(info)) if info != '' else ''))
    if not cond: fails.append(name)

# the database: one tree in the top page, shared by both frames. Only the calls the game makes.
HUB = """<!doctype html><body style="margin:0"><script>
window.DB = (() => {
  const tree = { '.info': { connected: true } }, subs = [];
  let lag = 30, key = 0;
  const parts = p => p.split('/').filter(Boolean), copy = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));
  const read = p => copy(parts(p).reduce((o, k) => o == null ? o : o[k], tree));
  function write(p, v) {
    const k = parts(p), last = k.pop();
    let o = tree;
    for (const x of k) o = o[x] && typeof o[x] === 'object' ? o[x] : (o[x] = {});
    if (v === null || v === undefined) delete o[last]; else o[last] = copy(v);
    for (const s of [...subs]) { const now = JSON.stringify(read(s.path)); if (now !== s.was) { s.was = now; s.cb(JSON.parse(now)); } }
  }
  const later = f => new Promise((ok, no) => setTimeout(() => { try { ok(f()); } catch (e) { no(e); } }, lag));
  return { set lag(v) { lag = v; }, subs, read, write, later, key: () => 'k' + (++key) };
})();
</script>
<iframe name="host" src="index.html" style="width:812px;height:375px;border:0;display:block"></iframe>
<iframe name="friend" src="index.html" style="width:812px;height:375px;border:0;display:block"></iframe>"""

# in each game frame: a `firebase` that is already loaded and signed in, so the SDK is never fetched
MOCK = """if (window !== top && (window.name === 'host' || window.name === 'friend')) {
  const D = top.DB, user = { uid: window.name, displayName: window.name }, snap = v => ({ val: () => v, exists: () => v !== null });
  const ref = path => ({
    key: path.split('/').pop(),
    child: p => ref(path + '/' + p),
    push(v) { const r = ref(path + '/' + D.key()); if (v !== undefined) r.set(v); return r; },
    on(ev, cb) { const s = { path, cb: v => cb(snap(v)), was: undefined, ref: cb }; D.subs.push(s); setTimeout(() => { const v = D.read(path); s.was = JSON.stringify(v); s.cb(v); }, 0); return cb; },
    off(ev, cb) { for (let i = D.subs.length - 1; i >= 0; i--) if (D.subs[i].path === path && (!cb || D.subs[i].ref === cb)) D.subs.splice(i, 1); },
    get: () => D.later(() => snap(D.read(path))),
    set(v) { const x = v === undefined ? null : JSON.parse(JSON.stringify(v, (k, y) => y && y.sv ? Date.now() : y)); return D.later(() => D.write(path, x)); },
    update(o) { const x = JSON.parse(JSON.stringify(o)); return D.later(() => { for (const k in x) D.write(path + '/' + k, x[k]); }); },
    remove: () => D.later(() => D.write(path, null)),
    transaction: fn => D.later(() => { const v = fn(D.read(path)); if (v !== undefined) D.write(path, v); return { committed: v !== undefined, snapshot: snap(D.read(path)) }; }),
    onDisconnect: () => ({ set: async () => {}, update: async () => {}, remove: async () => {}, cancel: async () => {} }),
  });
  const database = () => ({ ref });
  database.ServerValue = { TIMESTAMP: { sv: 1 } };
  const auth = () => ({ onAuthStateChanged: cb => setTimeout(() => cb(user), 0), signOut: async () => {} });
  window.firebase = { apps: [1], initializeApp() {}, auth, database };
}"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def until(f, js, secs=8):
    try: f.wait_for_function(js, timeout=secs * 1000); return True
    except Exception: return False

def click(f, sel): f.evaluate("s=>document.querySelector(s).click()", sel)
def button(f, text): f.evaluate("t=>[...document.querySelectorAll('#frNetBox button')].find(b=>b.textContent===t).click()", text)
def mode(f, name):
    for _ in range(8):
        if f.evaluate("document.getElementById('frMode').textContent").lower().endswith(name): return
        click(f, '#frMode')
    raise RuntimeError('no Enemy setting ' + name)

FOES = "FreeRoam._test.targets.filter(t=>!t.dead).map(t=>[t.id,t.name,Math.round(t.sc*1000)/1000])"
SAFE = "const t=FreeRoam._test; for (const f of [t.fr, t.ally.fight]) { f.hp=f.p.maxhp=1e6; f.down=false; }"

def run(b, url, lag):
    print('--- lag %d ms' % lag)
    pg = b.new_page(viewport={'width': 812, 'height': 750}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.add_init_script(MOCK)
    pg.route('**/__coop.html', lambda r: r.fulfill(body=HUB, content_type='text/html'))
    pg.goto(url + '__coop.html'); pg.wait_for_timeout(2000)
    pg.evaluate('v=>{DB.lag=v}', lag)
    host, friend = pg.frame(name='host'), pg.frame(name='friend')
    for f in (host, friend): f.evaluate('FreeRoam.open()')
    pg.wait_for_timeout(800)
    click(host, '#frNetBtn'); until(host, "[...document.querySelectorAll('#frNetBox button')].some(b=>b.textContent==='Create room')"); button(host, 'Create room')
    until(host, "!!document.querySelector('#frNetBox b.code')")
    code = host.evaluate("document.querySelector('#frNetBox b.code').textContent")
    click(friend, '#frNetBtn'); until(friend, "!!document.querySelector('#frNetBox input')")
    friend.evaluate("c=>{const i=document.querySelector('#frNetBox input'); i.value=c; i.dispatchEvent(new Event('input'))}", code); button(friend, 'Join')
    until(friend, "document.querySelector('.guest')!==null")
    for f in (host, friend): f.evaluate('FRNet.close()')
    check('join: the friend sees the host and plays the second hero', until(host, 'FreeRoam._test.ally.on') and until(friend, "document.querySelector('.guest')!==null && FreeRoam._test.ally.on"))

    # camp: the same enemies and looks, the "!", hearing and the ambush
    mode(host, 'camp'); host.evaluate(SAFE)
    check('camp: the friend gets 7 unaware enemies', until(friend, 'FreeRoam._test.targets.length===7 && FreeRoam._test.targets.every(t=>t.calm)'))
    a, c = host.evaluate(FOES), friend.evaluate(FOES)
    check('camp: same looks and sizes, with the Ogre and the Satyrs', a == c and {'ogre', 'satyr2', 'satyr3'} <= {x[0] for x in c}, c)
    pg.wait_for_timeout(1500)      # the rigs' pictures load on first draw
    if SHOTS: pg.screenshot(path=os.path.join(SHOTS, 'camp_%d.png' % lag))
    # the friend's hero stands in front of the first watcher (it looks right)
    host.evaluate("()=>{const t=FreeRoam._test, e=t.targets[0]; Object.assign(t.ally,{x:e.x+300,y:e.y});}")
    check('camp: the friend sees the "!" fill when his hero is seen', until(friend, 'FreeRoam._test.targets.some(t=>t.calm && t.sus>0 && t.sus<1)', 4))
    check('camp: the friend sees that enemy turn aware', until(friend, '!FreeRoam._test.targets[0].calm', 5))
    # hearing: behind the first watcher, the friend runs with his own keys
    mode(host, 'waves'); mode(host, 'camp'); host.evaluate(SAFE); until(friend, 'FreeRoam._test.targets.length===7 && FreeRoam._test.targets.every(t=>t.calm)')
    host.evaluate("()=>{const t=FreeRoam._test, e=t.targets[0]; Object.assign(t.ally,{x:e.x-190,y:e.y});}")
    pg.wait_for_timeout(600 + lag)
    still = host.evaluate('FreeRoam._test.targets[0].calm')
    friend.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}))")
    heard = until(friend, '!FreeRoam._test.targets[0].calm', 4)
    friend.evaluate("window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}))")
    check('camp: the friend standing behind is not heard, running is', still and heard, [still, heard])
    # ambush with the friend's own attack button
    mode(host, 'waves'); mode(host, 'camp'); host.evaluate(SAFE); until(friend, 'FreeRoam._test.targets.length===7 && FreeRoam._test.targets.every(t=>t.calm)')
    host.evaluate("()=>{const t=FreeRoam._test, e=t.targets[0]; e.curHp=e.hp=1e6; Object.assign(t.ally,{x:e.x-50,y:e.y,facing:1});}")
    pg.wait_for_timeout(200 + lag * 2)
    friend.evaluate("document.getElementById('frAtk').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}))")
    hit = until(host, 'FreeRoam._test.targets[0].curHp<1e6 && FreeRoam._test.targets[0].stagT>0', 5)
    friend.evaluate("document.getElementById('frAtk').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5}))")
    check('camp: the friend\'s first hit ambushes and staggers, and he sees the damage', hit and until(friend, 'FreeRoam._test.targets[0].curHp<1e6', 4), hit)

    # waves: the warning, the number and the same enemies, all three waves and the end
    mode(host, 'waves'); host.evaluate(SAFE)
    friend.evaluate("window.seen={text:[],sides:{},wave:1}; setInterval(()=>{const w=FreeRoam._test.waves; if(w.text && w.textT>0 && !seen.text.includes(w.text)) seen.text.push(w.text); for(const g of w.queue) (seen.sides[seen.wave]=seen.sides[seen.wave]||{})[g.side]=1;},20)")
    shot = False
    for n in (1, 2, 3):
        friend.evaluate('n=>{seen.wave=n}', n)
        if n == 1 and SHOTS:
            until(friend, 'FreeRoam._test.waves.queue.length>0', 8); friend.wait_for_timeout(100); pg.screenshot(path=os.path.join(SHOTS, 'arrow_%d.png' % lag))
        ok = until(host, "()=>{const w=FreeRoam._test.waves; return w.n===%d && !w.queue.length}" % n, 12)
        host.evaluate(SAFE)
        t0 = time.time()      # the friend's screen is a moment behind: wait until it matches, up to 10 s
        while True:
            pg.wait_for_timeout(100)
            a, c = sorted(host.evaluate(FOES)), sorted(friend.evaluate(FOES))
            if (a and a == c) or time.time() - t0 > 10: break
        check('wave %d: the friend has the same enemies' % n, ok and a == c and len(a) > 0, [len(a), len(c), '%.1f s' % (time.time() - t0)])
        if n == 1 and SHOTS: pg.wait_for_timeout(1000); pg.screenshot(path=os.path.join(SHOTS, 'wave_%d.png' % lag))
        host.evaluate("FreeRoam._test.targets.forEach(t=>{t.curHp=0; t.dead=true;})")
    ok = until(host, "()=>{const t=FreeRoam._test; return t.waves.n===4 && !t.waves.queue.length && t.targets.some(x=>x.boss)}", 12)
    check('waves: the boss comes last and the friend has him', ok and until(friend, "FreeRoam._test.targets.some(x=>x.boss)", 4))
    host.evaluate("FreeRoam._test.targets.forEach(t=>{t.curHp=0; t.dead=true;})")
    until(friend, "seen.text.includes('Cleared!')", 6)
    seen = friend.evaluate('seen')
    check('waves: the friend reads Wave 1, 2, 3, Boar King and Cleared!', seen['text'] == ['Wave 1', 'Wave 2', 'Wave 3', 'Boar King', 'Cleared!'], seen['text'])
    sides = [sorted(seen['sides'].get(str(i), {})) for i in (1, 2, 3)]
    check('waves: the friend is warned of the right sides (front, both, both)', sides == [['1'], ['-1', '1'], ['-1', '1']], sides)
    mode(host, 'group')
    check('leaving waves clears the friend\'s warning', until(friend, '!FreeRoam._test.waves.queue.length && !(FreeRoam._test.waves.textT>0)', 4))
    # stage: the same groups, patrols that walk on the friend's screen, and the end
    mode(host, 'stage'); host.evaluate(SAFE)
    check('stage: the friend gets the 10 unaware enemies', until(friend, 'FreeRoam._test.targets.length===10 && FreeRoam._test.targets.every(t=>t.calm)') and host.evaluate(FOES) == friend.evaluate(FOES))
    check('stage: a patrol walks on the friend\'s screen', until(friend, "()=>{const e=FreeRoam._test.targets[1]; return e.moving && Number.isFinite(e.walkT) && Number.isFinite(FREnemy.pose(e,n=>Rig.has(e.id,n))[1])}", 6))
    host.evaluate("FreeRoam._test.targets.forEach(t=>{t.curHp=0; t.dead=true;})")
    check('stage: the friend reads Cleared!', until(friend, "FreeRoam._test.waves.text==='Cleared!' && FreeRoam._test.waves.textT>0", 4))
    # boss: the friend sees him and parries with his own button, pressing when HIS screen shows the flash
    mode(host, 'boss'); host.evaluate(SAFE)
    check('boss: the friend gets the Boar King', until(friend, "FreeRoam._test.targets.length===1 && FreeRoam._test.targets[0].name==='Boar King'"))
    friend.evaluate("document.getElementById('frMenu').click()"); friend.wait_for_timeout(300)
    shown = friend.evaluate("['frResume','frHeroBtn','frExit','frStatsBtn','frAlly','frMode','frDebugBtn'].map(i=>!!document.getElementById(i).offsetParent)")
    check('menu: the friend has Resume, Hero, Leave and Stats only', shown == [True, True, True, True, False, False, False], shown)
    friend.evaluate("document.getElementById('frHeroBtn').click(); document.querySelector('[data-h=dark_oracle3]').click()")
    check('menu: the friend changes hero inside', until(host, "FreeRoam._test.ally.id==='dark_oracle3'", 6) and until(friend, "document.getElementById('frInfo').textContent.includes('Oracle') && document.getElementById('frBoss').style.display==='block'", 6), (host.evaluate("[FreeRoam._test.ally.id, FreeRoam._test.ally.def && String(FreeRoam._test.ally.def().id)]"), friend.evaluate("[document.getElementById('frInfo').textContent, document.getElementById('frBoss').style.display]")))
    # the host forces one attack after another; the friend presses when HIS screen shows the flash
    for move, name, dist in (('heavy', 'heavy swing', 120), ('charge', 'charge', 420), ('toss', 'cleaver', 380)):
        # a busy machine can miss the moment, so each attack gets three tries; a broken parry fails all three
        for attempt in (1, 2, 3):
            host.evaluate("([move,dist])=>{clearInterval(window.keep); const t=FreeRoam._test, g=t.targets[0]; FREnemy.reset(g); Object.assign(g,{x:1500,y:.72,spCd:99,wait:99,plan:'stop',planT:99}); t.pos.x=800; t.pos.y=.86; const put=()=>{t.fr.hp=t.ally.fight.hp=1e6; t.ally.fight.down=false; t.ally.x=1500-dist; t.ally.y=.72;}; put(); window.keep=setInterval(put,30); setTimeout(()=>{g.facing=-1; Object.assign(g,{move,st:'windup',stT:0,pressed:{},done:{},lineY:.72,left:move==='charge'?700:0});},1500)}", [move, dist])
            friend.evaluate("()=>{clearInterval(window.pk); const i=window.pk=setInterval(()=>{const t=FreeRoam._test, g=t.targets[0]; if(FRBoss.cue(g,t.ally)===true){ const b=document.getElementById('frAtk'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:6})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:6})); clearInterval(i); }},10)}")
            got = until(host, 'FreeRoam._test.targets[0].parryT>0', 10)
            if got: break
            print('     retry: %s not parried on try %d' % (name, attempt))
        check('boss: the friend parries the ' + name, got)
        check('boss: the friend sees him parried after the ' + name, until(friend, 'FreeRoam._test.targets[0].parryT>0', 4))
    host.evaluate('clearInterval(window.keep)')
    check('no errors on either side', not errs, errs[:3])
    pg.close()

srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch()
    for lag in LAGS: run(b, 'http://127.0.0.1:%d/' % srv.server_address[1], lag)
    b.close()
srv.shutdown()
print('\n' + ('ALL PASS' if not fails else 'FAILED: ' + '; '.join(fails)))
sys.exit(1 if fails else 0)
