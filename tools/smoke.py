#!/usr/bin/env python3
"""Smoke test for the current build: does the game still boot and does the last change work? (NOT a balance sim: no formulas are measured.)
Default run (about 30 s): boot with no errors / 404s, every tab and menu window, every hero's base stats at ability rank 0..5 (plain data), and the fight's own stats at the start of
a few seeded fights for ONE hero (Underdog + Coin Toss, Fresh Legs + Shield Bash, Berserk, run effects, card stats): the numbers every stat rule shows up in. No fight is played to the end.
--full adds all heroes, two long seeded fights (pills and HP at the end) and a real run per hero (fights are won, his own ability fires, rest mode works): for wide or risky changes.
usage (from the project root, no server needed, the script starts its own):
  python3 tools/smoke.py                       the default run, hero ranger3 (Blade Warden)
  python3 tools/smoke.py --hero ranger1        the same with another hero (when a step touches his ability)
  python3 tools/smoke.py --full                everything, all heroes (about 3 min)
  python3 tools/smoke.py --save before.json    also write the fingerprint (do this BEFORE a refactor)
  python3 tools/smoke.py --compare before.json also compare the fingerprint with a saved one (AFTER the refactor): any change = FAIL; only entries that both files have are compared
Exit code 0 = all PASS, 1 = something FAILED. Needs python3 playwright with Chromium."""
import sys, os, json, threading, functools, http.server, socketserver, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ARGS = sys.argv[1:]
FULL = '--full' in ARGS
HERO = ARGS[ARGS.index('--hero') + 1] if '--hero' in ARGS else 'ranger3'
T_START = time.time()
SAVE = ARGS[ARGS.index('--save') + 1] if '--save' in ARGS else None
CMP = ARGS[ARGS.index('--compare') + 1] if '--compare' in ARGS else None
fails = []

def check(name, cond, info=''):
    print(('PASS ' if cond else 'FAIL ') + name + (('  ' + str(info)) if info != '' else ''))
    if not cond: fails.append(name)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    h = functools.partial(Quiet, directory=ROOT)
    srv = socketserver.TCPServer(('127.0.0.1', 0), h); srv.allow_reuse_address = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

# The bot: one tick = deal with whatever is on screen, else press CONTINUE. Returns what it did (for debugging).
BOT = """(()=>{
  const on = id => { const e = document.getElementById(id); return e && e.classList.contains('on'); }, vis = e => e && e.offsetParent !== null && !e.disabled;
  if (on('confirmOv')) { document.getElementById('cYes').click(); return 'confirm'; }
  if (on('msgOv')) { document.getElementById('mOk').click(); return 'msg'; }
  if (on('cardOv')) {
    const c = document.querySelector('#cardList > *'); if (c && !document.getElementById('cardGo').offsetParent) { c.click(); }
    const go = document.getElementById('cardGo'); if (vis(go)) { go.click(); return 'card go'; }
    if (c) { c.click(); return 'card pick'; }
    const sk = document.getElementById('cardSkip'); if (vis(sk)) { sk.click(); return 'card skip'; }
    return 'card wait';
  }
  if (on('lootOv') || on('bagOv') || on('statOv') || on('cardsOv')) return 'window';
  const tb = [...document.querySelectorAll('#talkBtns button')].find(vis); if (tb && document.getElementById('talk').offsetParent) { tb.click(); return 'talk'; }      // first button that is not greyed out
  if (typeof busy !== 'undefined' && busy) return 'busy';
  const nx = document.getElementById('next'); if (vis(nx)) { nx.click(); return 'next'; }
  return 'idle';
})()"""

def hero_run(pg, hid, label, lose_ok=True, secs=100):
    """Play a real run with this hero until his ability label shows and a fight is won (or time is up)."""
    pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.evaluate("""(hid)=>{ DEBUG.find(d=>d[0]==='Max all heroes')[2](); S.hero=hid; S.up[hid].lv={b:10,u:10};      /* strong but at a low level: fights last long enough for the ability to fire */ S.speed=2; applySpeed(); S.hp=stats().maxhp; S.hunger=100;
      window.__fl=[]; const f=Scene.float; Scene.float=function(t,c,w,b){ try{ window.__fl.push(String(t)); }catch(e){} return f.apply(this,arguments); };
      document.querySelector('[data-p="adv"]').click(); }""", hid)
    pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('start').click()")
    t0 = time.time(); seen = False; won = False; acts = {}
    while time.time() - t0 < secs:
        a = pg.evaluate(BOT); acts[a] = acts.get(a, 0) + 1
        pg.wait_for_timeout(350)
        fl = pg.evaluate("window.__fl")
        seen = seen or any(label in x for x in fl)
        won = won or 'defeated' in pg.evaluate("document.getElementById('log').innerText")
        if seen and won: break
        if pg.evaluate("!S.run"):                        # a lost run ends it: start a new one
            if not lose_ok: break
            pg.evaluate("S.hp=stats().maxhp; document.getElementById('start').click()")
    return seen, won, acts, round(time.time() - t0)


FIGHT_FP = """async([cards,hpfrac,quick,eff])=>{       /* seeded fight: the pills (ATK / DEF / MDEF as shown) at every change, the enemy's and your HP at the end; quick = only the fight's own stats at its start */
  let seed=12345; const rnd=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const R=Math.random, sa=showAtk; Math.random=rnd; let rec=null; const log=[];
  Object.assign(run.cards, cards); if(eff) run.effects.push(...eff); S.hp=Math.round(stats().maxhp*hpfrac); const hp0=S.hp;
  window.showAtk=function(){ const r=sa.apply(this,arguments); if(!rec && curSt && curP) rec={atk:curP.atk,def:curP.def,mdef:curP.mdef}; log.push([$('sAtk').textContent,$('sDef').textContent,$('sMdef').textContent].join('/')); return r; };
  const e=makeEnemy(Object.keys(ENEMIES)[quick?0:1],'elite'); if(quick) DBG.win=true; else e.hp=e.maxhp=e.maxhp*3;
  try { await Promise.race([fight(e), new Promise(r=>setTimeout(r,quick?8000:20000))]); } finally { Math.random=R; window.showAtk=sa; }
  return quick ? rec : {hp0, hp:Math.round(S.hp), ehp:Math.round(e.hp), pills:log.filter((x,i)=>i===0||x!==log[i-1]).slice(0,14).join(' ')}; }"""
SCENARIOS = [('fight', {'underdog': 2, 'cointoss': 3}, 1.0, True),          # Underdog + Coin Toss, stats at the start of the fight
             ('fight_fresh_bash', {'fresh': 2, 'shieldbash': 2, 'underdog': 1}, 1.0, True),      # Fresh Legs + Shield Bash + Underdog
             ('fight_berserk', {'fresh': 3, 'berserk': 2}, 0.4, True),      # Berserk needs HP under 50%
             ('fight_effects', {'fresh': 1, 'berserk': 1}, 0.4, True, [{'stat': 'atk', 'mult': 1.2, 'fights': 3, 'src': 'Hot meal'}, {'stat': 'atk', 'mult': 0.9, 'fights': 2, 'src': 'Weather'}, {'stat': 'def', 'mult': 1.3, 'fights': 3, 'src': 'Polished armor'}])]      # run effects add with the card buffs: ATK 1 + .2 - .1 + Berserk + Fresh Legs, DEF 1 + .3
SCENARIOS.append(('fight_cards', {'s_atk_c': 3, 'borrowed': 1, 'endless': 1, 'fort': 2}, 1.0, True))      # card stats add: ATK 1 + .15 + 2 - .3, DEF 1 + .5 x 2
LONG = [('long_fresh_bash', {'fresh': 2, 'shieldbash': 2, 'underdog': 1}, 1.0, False),      # --full only: a whole fight, the pills and the HP at the end
        ('long_berserk', {'fresh': 3, 'berserk': 2}, 0.4, False)]

def fight_fp(pg, hid, cards, hpfrac, quick, eff=None):
    """One seeded fight in a brand-new browser context (empty storage): the game saves on pagehide, so reloading the same page would bring the last run (and its cards) back."""
    cx = pg.context.browser.new_context(viewport={'width': 812, 'height': 375}); q = cx.new_page()
    try:
        q.goto(pg.url.split('#')[0]); q.evaluate('S.advOn=true'); q.wait_for_timeout(800)
        q.evaluate("""(hid)=>{ DEBUG.find(d=>d[0]==='Max all heroes')[2](); S.hero=hid; S.speed=3; applySpeed(); S.hp=stats().maxhp; S.hunger=100; document.querySelector('[data-p="adv"]').click(); }""", hid)
        q.wait_for_timeout(300); q.evaluate("document.getElementById('start').click()"); q.wait_for_timeout(500)
        return q.evaluate(FIGHT_FP, [cards, hpfrac, quick, eff])
    finally: cx.close()

with sync_playwright() as p:
    srv, port = serve(); URL = 'http://127.0.0.1:%d/index.html' % port
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 812, 'height': 375}); pg.set_default_timeout(12000)
    errs = []; pg.on('pageerror', lambda e: errs.append('JS ' + str(e)))
    pg.on('response', lambda r: errs.append('HTTP %d %s' % (r.status, r.url)) if r.status >= 400 else None)
    pg.on('console', lambda m: errs.append('console ' + m.text) if m.type == 'error' else None)
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.evaluate('S.advOn=true'); pg.wait_for_timeout(1200)

    # 1. boot
    check('boot: game objects exist', pg.evaluate("typeof S==='object' && typeof Scene==='object' && typeof HEROES==='object' && HEROES.length>0"))
    check('boot: no errors, no 404', not errs, errs[:3])
    heroes = pg.evaluate("HEROES.filter(h=>!h.legacy && h.ab).map(h=>[h.id, h.ab, h.name])")
    check('boot: heroes with an ability found', len(heroes) >= 3, [h[0] for h in heroes])
    mo = pg.evaluate("""()=>{ const hum = Object.keys(RIGS).filter(id => Rig.baseAt(id) != null), miss = []; for (const id of hum) for (const a of ['slash', 'draw', 'thrust', 'cast', 'throw']) if (!Rig.has(id, a)) miss.push(id + ':' + a); return { n: hum.length, miss, boar: Rig.baseAt('boar'), seer: Rig.baseAt('seer1') }; }""")
    check('motions: every humanoid rig plays slash, draw, thrust, cast and throw; the Boar and NPCs have none', mo['n'] >= 13 and not mo['miss'] and mo['boar'] is None and mo['seer'] is None, mo)

    # 2. every tab opens
    for t in pg.evaluate("[...document.querySelectorAll('[data-p]')].map(x=>x.dataset.p)"):
        pg.evaluate("t=>document.querySelector('[data-p=\"'+t+'\"]').click()", t)
        pg.wait_for_timeout(150)
        check('tab ' + t, pg.evaluate("t=>{const e=document.getElementById('p-'+(t==='equip'?'chars':t)); return !!e && e.offsetParent!==null}", t))   # the Character tab opens the hero cards
    pg.evaluate("document.querySelector('.tab[data-p=equip]').click()")
    pg.evaluate("document.querySelector('.hc.on').click()"); pg.wait_for_timeout(450)
    check('character menu: 4 hero cards, one tap opens the hero screen (hero list, Info tab, stat sheet)', pg.evaluate("document.querySelectorAll('.hc').length") == 4 and pg.evaluate("document.querySelector('.page.on').id") == 'p-hero' and pg.evaluate("document.querySelectorAll('.hl').length") == 4 and pg.evaluate("document.querySelectorAll('#hStats span[data-k]').length") > 10)
    pg.evaluate("document.querySelectorAll('.hl')[1].click()")
    check('hero screen: viewing another hero does not swap the active one', pg.evaluate("hero().id") != pg.evaluate("HEROES[1].id") and 'Knife' in pg.evaluate("heroTitle()"))
    pg.evaluate("document.querySelector('#title button').click()")
    pg.evaluate("S.hero='ranger1'; document.querySelectorAll('.hc')[1].click(); document.querySelectorAll('.hc')[1].click()"); pg.wait_for_timeout(450)
    check('character menu: a double fast tap makes the hero active and opens nothing', pg.evaluate("S.hero") == 'ranger2' and pg.evaluate("document.querySelector('.page.on').id") == 'p-chars')
    pg.evaluate("S.advOn=false; setTimeout(startOrContinue, 0)"); pg.wait_for_timeout(200)
    adv = pg.evaluate("[document.getElementById('msgOv').classList.contains('on'), document.getElementById('mMsg').innerHTML, !!run]")
    pg.evaluate("document.getElementById('mOk').click(); S.advOn=true")
    check('Adventure off: START only says it is unavailable and starts no run', adv[0] and 'unavailable' in adv[1] and not adv[2], adv)

    # 3. every menu window opens and closes
    pg.evaluate("document.querySelector('[data-p=\"adv\"]').click()")
    for mid, ov, close in [('mBag', 'bagOv', 'bagClose'), ('mLoot', 'lootOv', 'lootClose'), ('mExp', 'expOv', 'expClose'), ('mBook', 'bookOv', 'bookClose'), ('mGlo', 'gloOv', 'gloClose'),
                           ('mLog', 'logOv', 'logClose'), ('mSet', 'setOv', 'setClose'), ('mStat', 'statOv', 'stClose')]:
        pg.evaluate("document.getElementById('menuBtn').click()"); pg.wait_for_timeout(100)
        pg.evaluate("id=>document.getElementById(id).click()", mid); pg.wait_for_timeout(150)
        opened = pg.evaluate("id=>document.getElementById(id).classList.contains('on')", ov)
        pg.evaluate("id=>document.getElementById(id).click()", close); pg.wait_for_timeout(100)
        check('menu ' + mid, opened and not pg.evaluate("id=>document.getElementById(id).classList.contains('on')", ov))
    pg.evaluate("document.getElementById('cardsBtn').click()"); pg.wait_for_timeout(150)
    check('menu cards', pg.evaluate("document.getElementById('cardsOv').classList.contains('on')")); pg.evaluate("document.getElementById('cardsClose').click()")

    # 3b. the stat modifier layer's own rules (plain numbers, no fight): converted stats
    CONV = """()=>{ const mk=(extra)=>{ const p={atk:100,mp:0,def:10,mdef:10}, st={t:0}; for(const m of extra) addMod(p,st,m); return [p.atk,p.def,p.mdef].map(x=>Math.round(x*100)/100); };
      const cv=(o)=>({convert:Object.assign({from:['def','mdef'],to:'atk',rate:2},o||{}),src:'test'});
      return { all: mk([cv()]), atkPct: mk([cv(),{stats:['atk'],pct:.5,src:'t'}]), srcPct: mk([cv(),{stats:['def','mdef'],pct:.5,src:'t'},{stats:['atk'],pct:.5,src:'t'}]),
               half: mk([cv({share:.5})]), off: mk([Object.assign(cv(),{when:()=>false})]), loop: mk([cv({from:['def'],to:'atk'}),cv({from:['atk'],to:'def',rate:1})]) }; }"""
    cv = pg.evaluate(CONV)
    check('layer: convert all DEF into ATK x2 (100 ATK, 10 + 10 DEF -> 140 / 0 / 0)', cv['all'] == [140, 0, 0], cv['all'])
    check('layer: converted ATK is scaled by ATK percent buffs (+50% -> 210)', cv['atkPct'] == [210, 0, 0], cv['atkPct'])
    check('layer: the source counts after its own percent buffs ((10 + 10) x 1.5 x 2, then +50% ATK -> 240)', cv['srcPct'] == [240, 0, 0], cv['srcPct'])
    check('layer: convert half (120 / 5 / 5)', cv['half'] == [120, 5, 5], cv['half'])
    check('layer: an inactive conversion does nothing', cv['off'] == [100, 10, 10], cv['off'])
    check('layer: two conversions that feed each other finish with valid numbers', all(isinstance(x, (int, float)) and 0 <= x < 1e6 for x in cv['loop']), cv['loop'])

    # 3b2. enemy Resilience (stun) and Effect Resistance (every other debuff); Suppress is a stun that Resilience cannot stop (plain numbers, rolls forced)
    RES = """async()=>{ const R=Math.random, fl=Scene.float, w=window.wait, had=run, arc0=S.arc; run=had||{day:1,cards:{},flags:{}}; window.wait=()=>Promise.resolve(); Scene.float=()=>{}; const out={};
      try { const bos=[0,1,2].map(a=>{ S.arc=a; const b=makeBoss(); return [b.resil,b.eres]; }); S.arc=0; run.day=1;
        out.boss=bos; S.arc=0; const b1=makeBoss(); out.boar=[b1.def,b1.mdef,JSON.stringify(b1.abil.enrage)]; out.sm=[smDue({}),smDue({smFast:true})]; out.pool=Object.keys(ENEMIES).every(k=>(ENEMIES[k].resil||0)<=.8 && (ENEMIES[k].eres||0)<=.8); const g=makeEnemy('goblin','n'), o=makeEnemy('golem','n'); out.goblin=[g.resil,g.eres]; out.golem=[o.resil,o.eres];
        const t={resil:.6,eres:.3}; Math.random=()=>.5; out.stunRoll=[foeResist(t,'stun'), foeResist(t,'eff')];      // .5 < .6 resists the stun, .5 >= .3 does not resist the debuff
        Math.random=()=>.1; out.effRoll=foeResist(t,'eff'); Math.random=()=>.99; out.never=[foeResist({resil:.8,eres:.8},'stun'), foeResist({},'stun')]; Math.random=R;
        const p={resil:1}, st={skip:0,ccName:'Stunned'}; await heroCC(p,st,'stun',1); out.stun=[st.skip]; await heroCC(p,st,'suppress',1); out.supp=[st.skip, st.ccName]; const st2={skip:0,ccName:'Stunned'}; await heroCC(p,st2,'frozen',1); out.froz=[st2.skip, st2.ccName]; out.noSupp = typeof st.supp; }
      finally { Math.random=R; Scene.float=fl; window.wait=w; run=had; S.arc=arc0; } return out; }"""
    rs = pg.evaluate(RES)
    check('Oracle: the Smite comes every 3 rounds, every 2 with the hero card', rs['sm'] == [3, 2], rs['sm'])
    check('enemy resist: every boss has 50% of both, the Boar King blocks 40% (DEF and MDEF 40) and enrages for +20% ATK / +20 Speed / 5% lifesteal, a goblin has none, a golem some, no creature above 80%', rs['boss'] == [[.5, .5], [.5, .5], [.5, .5]] and rs['boar'] == [40, 40, '{"at":0.5,"atk":0.2,"spd":20,"steal":0.05}'] and rs['goblin'] == [0, 0] and rs['golem'][0] > 0 and rs['pool'], rs)
    check('enemy resist: Resilience rolls for a stun and Effect Resistance for each other debuff; 0 never resists', rs['stunRoll'] == [True, False] and rs['effRoll'] is True and rs['never'] == [False, False], rs)
    check('hero CC: with 100% Resilience a Stun is resisted, a Suppress and a Frozen still make you lose a turn (same rule, own name)', rs['stun'] == [0] and rs['supp'] == [1, 'Suppressed'] and rs['froz'] == [1, 'Frozen'] and rs['noSupp'] == 'undefined', rs)

    # 3c. gear: the stat rules, equip / merge / lock rules and the move from the loot bag (plain numbers, no fight)
    nc = lambda L: [{k: v for k, v in s.items() if k != 'c'} for s in L]      # a bag stack without its copies' small stats
    GEARQ = """()=>{ const o={}, h=HEROES.find(x=>x.id==='ranger1'), sv=[JSON.stringify(S.gear), JSON.stringify(S.loot), JSON.stringify(S.up)], oldRun=run;
      S.up={}; S.gear={bag:[],eq:{}}; S.loot=[]; const b=heroBase(h), bs=JSON.stringify(b);
      gearAdd('short_bow',0,1,0,1,0,{s:['critDmg','crit','ppen']}); o.eq1=gearEquip(h,0); const g1=heroBase(h); o.atkGain=g1.atk-b.atk; o.mpGain=g1.mp-b.mp; o.critGain=g1.critDmg-b.critDmg;
      gearAdd('leather_vest',2,1,2,1,0,{s:['pdef','dodge','hpf']}); o.eq2=gearEquip(h,0); const g2=heroBase(h), K=kNow(), s0=b.def/(b.def+K), s2=1-(1-s0)*(1-.055)*(1-.011), m0=b.mdef/(b.mdef+K), m2=1-(1-m0)*(1-.055);
      o.defDiff=g2.def-s2/(1-s2)*K; o.mdefOk=Math.abs(g2.mdef-m2/(1-m2)*K)<1e-6; o.hpGain=g2.maxhp-b.maxhp-b.maxhp*.011; o.dodgeGain=g2.dodge-b.dodge;
      gearAdd('iron_sword',0,1); o.cant=gearEquip(h,0); S.gear.bag=[];
      o.un1=gearUnequip(h,'weapon')+gearUnequip(h,'armor'); o.back=JSON.stringify(heroBase(h))===bs; S.gear.bag=[];
      gearAdd('short_bow',0,3); o.m1=gearMerge(0); o.m1bag=JSON.stringify(S.gear.bag);
      S.gear.bag=[]; gearAdd('iron_sword',1,3); gearMerge(0); o.short=JSON.stringify(S.gear.bag); gearAdd('iron_sword',1,1); o.m2=gearMerge(0); o.m2bag=JSON.stringify(S.gear.bag);
      o.curve=[0,1,2,3].map(r=>gearStats('short_bow',r)[0].v); o.pts=gearStats('lucky_charm',3)[0].v; o.icon=[gearIcon('iron_helm',1,0),gearIcon('wood_shield',0),gearIcon('leather_quiver',3)]; o.pics=[...new Set(Object.values(GEAR).map(g=>g.pic).filter(Boolean))];
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',1,3,0); o.upA=JSON.stringify(S.gear.bag); o.upM=gearMerge(0); o.upBag=JSON.stringify(S.gear.bag);
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',1,1); gearAdd('short_bow',1,1,0); o.split=S.gear.bag.length;
      o.scale=[gearStats('short_bow',1,0)[0].v/gearStats('short_bow',1)[0].v, gearStats('short_bow',3,0)[0].v/gearStats('short_bow',3)[0].v, gearStats('short_bow',2,1)[0].v/gearStats('short_bow',2)[0].v];
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',2,1,0); gearEquip(h,0); const w=Object.assign({}, S.gear.eq.ranger1.weapon); o.eqS=Array.isArray(w.s)&&w.s.length===3; delete w.s; o.eqO=JSON.stringify(w); gearUnequip(h,'weapon'); o.back=JSON.stringify(S.gear.bag);
      S.gear={bag:[{id:'short_bow',r:1,n:2}],eq:{}}; o.old=[gearOrigin(S.gear.bag[0]),gearUp(S.gear.bag[0])];
      S.gear.bag=[]; gearAdd('iron_sword',3,5); gearMerge(0); o.leg=S.gear.bag.length+':'+S.gear.bag[0].n+':'+S.gear.bag[0].r;
      S.gear.bag=[]; gearAdd('short_bow',0,1); run={x:1}; o.lock=gearEquip(h,0)+'|'+gearMerge(0); run=oldRun; o.lockNone=!(S.gear.eq.ranger1&&S.gear.eq.ranger1.weapon);
      S.gear={bag:[],eq:{}}; S.loot=[]; addLoot(gearLootId('short_bow',0),3); addLoot('rust_nail',2); o.note=gearHome(); o.homeBag=S.gear.bag.map(s=>[s.id,s.r,s.n,s.c.length,s.c.every(c=>c&&c.length===3)]); o.homeLoot=S.loot.map(x=>x.id);
      chal={arc:0}; addLoot(gearLootId('short_bow',1),1); o.chal=gearHome()+S.loot.filter(x=>LOOT[x.id].kind==='gear').length; chal=null; S.gear.bag=[];
      let k=0; for (const id in GEAR) for (let r=0;r<4;r++) if (S.gear.bag.length<equipSlots()) { gearAdd(id,r,1); k++; } S.loot=[]; addLoot(gearLootId('lucky_charm',0),2); o.full=gearHome(); o.fullLeft=S.loot.map(x=>x.n).join();
      S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); S.up=JSON.parse(sv[2]); return o; }"""
    gq = pg.evaluate(GEARQ)
    AQ = """()=>{ const sv=JSON.stringify(S.gear), o={}, h=HEROES.find(x=>x.id==='ranger1'); const ds={}, plain=[];
      for(let i=0;i<4000;i++){ const g=rollGear(2); if(gearHasD(g.id)) ds[gearD(g)]=(ds[gearD(g)]||0)+1; else plain.push(gearD(g)); o.a=gearA(g); }
      o.ds=ds; o.plain=Math.max(...plain); const g0=rollGear(0); o.first=[g0.d,g0.a]; o.cap=[gearA(rollGear(30))];
      o.mul=[gearStats('short_bow',0,0,1)[0].v/gearStats('short_bow',0)[0].v, gearStats('short_bow',0,0,7)[0].v/gearStats('short_bow',0)[0].v];
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',0,1,0,2,1); gearAdd('short_bow',0,2,0,1,1); gearAdd('short_bow',0,3); o.n=S.gear.bag.length;
      o.m=gearMerge(0); o.bag=JSON.stringify(S.gear.bag); gearEquip(h,S.gear.bag.findIndex(s=>s.a)); o.spec=S.gear.eq.ranger1.weapon; gearUnequip(h,'weapon'); o.back=S.gear.bag.some(s=>s.d===2&&s.a===1&&s.r===1);
      o.loot=LOOT[gearLootId('short_bow',1,2,1)].gear; S.gear=JSON.parse(sv); return o; }"""
    aq = pg.evaluate(AQ)
    MQ = """()=>{ const sv=[JSON.stringify(S.gear), S.shards], o={}; S.gear={bag:[],eq:{}}; S.shards=0; gearAdd('short_bow',3,3);
      o.no=gearMerge(0); o.kept=S.gear.bag[0].n; S.shards=2; o.yes=gearMerge(0); o.left=S.shards; o.bag=JSON.stringify(S.gear.bag);
      o.atk=gearStats('short_bow',4,3)[0].v; o.leg=gearStats('short_bow',3,3)[0].v; o.mini=gearStats('short_bow',4,3,0,{s:['crit','critDmg','ppen']})[1].v/gearStats('short_bow',3,3,0,{s:['crit','critDmg','ppen']})[1].v; o.look=[gearLook(S.gear.bag[0]), gearIcon('iron_helm',4,4)]; o.again=gearNeed(S.gear.bag[0]); S.gear=JSON.parse(sv[0]); S.shards=sv[1]; return o; }"""
    mq = pg.evaluate(MQ)
    SQ = """()=>{ const sv=[JSON.stringify(S.gear), S.reforge], o={}, h=HEROES.find(x=>x.id==='ranger1'); S.gear={bag:[],eq:{}}; S.reforge=0; gearAdd('short_bow',2,2,2,1,0,{s:['atkf','critDmg','crit']});
      o.base=gearMinis('short_bow',gearCopy(S.gear.bag[0],0)); o.no=gearSwap(h,{i:0,j:0},0,'ppen').err; S.reforge=4; o.spd=gearSwap(h,{i:0,j:0},0,'spd').err; o.left0=S.reforge; const r=gearSwap(h,{i:0,j:1},0,'ppen'); o.sel=r.sel; o.bag=JSON.stringify(S.gear.bag);
      o.main=gearSwap(h,{i:0,j:0},0,'atk').err; o.dup=gearSwap(h,{i:0,j:0},0,'critDmg').err; o.thorns='thorns' in GSTAT; o.left=S.reforge;
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',0,1,0,1,0,{s:['atkf','critDmg','crit']}); gearSwap(h,{i:0,j:0},0,'critDmg'); o.trade=S.gear.bag[0].c[0];
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',2,1,2,1,0,{s:['ppen','critDmg','crit']}); const b=heroBase(h); gearEquip(h,0); gearSwap(h,{slot:'weapon'},1,'hpf'); o.hp=heroBase(h).maxhp-b.maxhp; o.worn=S.gear.eq.ranger1.weapon.s;
      o.charm=[...new Set(Array.from({length:3000},()=>rollGear(0)).filter(g=>g.id==='lucky_charm').map(g=>g.m||'crit'))].sort();
      S.gear={bag:[],eq:{}}; gearAdd('lucky_charm',0,1,0,1,0,{m:'hp'}); gearAdd('lucky_charm',0,2); gearMerge(0); o.merged=JSON.stringify(S.gear.bag);
      o.rows=[0,1,2,3,4].map(r=>gearStats('iron_helm',r).length); S.gear=JSON.parse(sv[0]); S.reforge=sv[1]; return o; }"""
    sq = pg.evaluate(SQ)
    RQ = """()=>{ const o={}, h=HEROES.find(x=>x.id==='ranger1'), sv=[JSON.stringify(S.gear), JSON.stringify(S.loot)];
      const inCat={}; for (const c in GCAT) for (const k of GCAT[c]) inCat[k]=(inCat[k]||0)+1;
      o.cats=[Object.keys(GMINI).length, Object.keys(GMINI).every(k=>inCat[k]===1), Object.keys(inCat).length, Object.keys(GCAT).length];
      let bad=[]; for (const id in GEAR) for (const m of id==='lucky_charm'?['crit','hp','atk','def']:['']) for (let i=0;i<150;i++) { const s=gearRoll(id,m), main=gearBase(id,m).main[0], pool=gearPool(id,m).flatMap(c=>GCAT[c]);
        if (s.length!==3 || new Set(s).size!==3 || s.includes(main) || s.some(k=>!pool.includes(k)) || (s.includes('spd')&&!gearCanSpd(id))) { bad.push(id+':'+s); break; } }
      o.bad=bad.slice(0,3);
      const first={}; for (let i=0;i<6000;i++) { const k=gearRoll('short_bow')[0]; const c=Object.keys(GCAT).find(c=>GCAT[c].includes(k)); first[c]=(first[c]||0)+1; } o.first=first;
      o.spdWhere=['copper_ring','bone_amulet','short_bow','leather_cap','tome'].map(id=>Array.from({length:400},()=>gearRoll(id).includes('spd')).some(Boolean));
      o.swapSpd=[gearSwapList({id:'short_bow',r:2},0).includes('spd'), gearSwapList({id:'copper_ring',r:2},0).includes('spd'), gearSwapList({id:'bone_amulet',r:2},0).includes('spd')];
      o.items=['staff','sword'].map(id=>[!!GEAR[id], gearUse(HEROES.find(x=>x.id==='dark_oracle3'),id), gearUse(h,id)]);
      o.drop=['staff','sword'].map(id=>Array.from({length:3000},()=>rollGear(0)).some(g=>g.id===id)); o.badge=GEAR.emblem.name;
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',0,1,0,1,0,{s:['atkf','mpen','crit']}); gearAdd('short_bow',0,1,0,1,0,{s:['crit','ppen','combo']}); gearAdd('short_bow',0,1,0,1,0,{s:['mpen','block','dodge']});
      o.stack=[S.gear.bag.length, S.gear.bag[0].n, JSON.stringify(S.gear.bag[0].c)]; gearEquip(h,0,1); o.worn=S.gear.eq.ranger1.weapon.s; o.left=JSON.stringify(S.gear.bag[0].c);
      gearUnequip(h,'weapon'); o.back=JSON.stringify(S.gear.bag[0].c);
      gearMerge(0,2); o.mergeBase=JSON.stringify(S.gear.bag[0]);
      S.gear={bag:[{id:'short_bow',r:1,n:2,s:['spd',null]},{id:'worn_boots',r:0,n:1}],eq:{ranger1:{weapon:{id:'short_bow',r:1}}}}; o.legacy=[JSON.stringify(gearMinis('short_bow',gearCopy(S.gear.bag[0],0))), (gearNorm(), JSON.stringify(S.gear.bag[0].c)), 's' in S.gear.bag[0], gearMinis('short_bow',S.gear.eq.ranger1.weapon).join()];
      gearUnequip(h,'weapon'); o.legacyBack=JSON.stringify(S.gear.bag.find(s=>s.id==='short_bow').c[2]);
      o.loot=LOOT[gearLootId('short_bow',1)].info.includes('rolled');
      S.gear={bag:[],eq:{}}; const fake={id:'tmp'}; S.gear.eq.tmp={weapon:{id:'staff',r:0,s:['atkf','mpen','crit']}}; const p0={atk:10,mp:20,maxhp:100,spd:100,def:5,mdef:5,dr:0}, p=Object.assign({},p0); gearApply(p,fake,p0); o.either=[p.atk,p.mp];
      S.gear.eq.tmp={boots:{id:'worn_boots',r:0,s:['dodge','acc','combo']},acc:{id:'bone_amulet',r:2,s:['rgn','vamp','ahl']}}; const q=Object.assign({steal:0,vamp:0,rgn:0,ahl:0},p0); gearApply(q,fake,p0); o.new=[q.spd,q.steal,q.vamp,q.rgn,q.ahl];
      S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); return o; }"""
    rq = pg.evaluate(RQ)
    check('gear swap: one Reforge Stone changes a small stat of one copy to any other gear stat; not the main, no stat twice, Speed not on a weapon; a locked stat trades places', sq['base'] == ['atkf', 'critDmg', 'crit'] and 'Reforge' in sq['no'] and sq['spd'] == '' and sq['left0'] == 4 and sq['sel'] == {'i': 0, 'j': 1} and [c[0] for c in json.loads(sq['bag'])[0]['c']] == ['atkf', 'ppen'] and sq['main'] == '' and sq['dup'] == '' and sq['left'] == 3 and sq['trade'] == ['critDmg', 'atkf', 'crit'] and not sq['thorns'] and sq['worn'] == ['ppen', 'hpf', 'crit'], sq)
    check('gear: small stats by rarity are 1 / 2 / 3 / 3 / 3 (main + open ones); the Charm rolls one of four mains, and different mains merge (the tapped one stays)', sq['rows'] == [2, 3, 4, 4, 4] and sq['charm'] == ['atk', 'crit', 'def', 'hp'] and nc(json.loads(sq['merged'])) == [{'id': 'lucky_charm', 'r': 1, 'n': 1, 'o': 0, 'm': 'hp'}] and sq['hp'] > 0, sq)
    check('gear rolls: 22 stats in 10 categories (each in one); every roll has 3 different stats of the item\'s pool, never its main; Speed only on boots and accessories (also swapping)', rq['cats'] == [22, True, 22, 10] and rq['bad'] == [] and rq['spdWhere'] == [True, True, False, False, False] and rq['swapSpd'] == [False, True, True], rq)
    check('gear rolls: the category comes first with equal odds (Weapon: 6 categories, about 1000 each in 6000)', all(700 < v < 1300 for v in rq['first'].values()) and len(rq['first']) == 6, rq['first'])
    check('gear: Staff and Sword exist and drop; the Oracle uses the Staff, nobody the Sword yet; the Emblem is the Badge', rq['items'] == [[True, True, False], [True, False, False]] and rq['drop'] == [True, True] and rq['badge'] == 'Badge', rq)
    check('gear: a stack keeps each copy\'s small stats; equip takes the picked copy, unequip puts it back, merge uses the tapped copy as the base', rq['stack'][:2] == [1, 3] and json.loads(rq['worn'] if isinstance(rq['worn'], str) else json.dumps(rq['worn'])) == ['crit', 'ppen', 'combo'] and json.loads(rq['left']) == [['atkf', 'mpen', 'crit'], ['mpen', 'block', 'dodge']] and json.loads(rq['back'])[-1] == ['crit', 'ppen', 'combo'] and json.loads(rq['mergeBase'])['c'] == [['crit', 'ppen', 'combo']] and json.loads(rq['mergeBase'])['r'] == 1, rq)
    check('gear: a save from before the rolls keeps its small stats (the item\'s own list), gets a copy list, and keeps them when moved', rq['legacy'][0] == '["spd","critDmg","crit"]' and rq['legacy'][1] == '[["spd",null],["spd",null]]' and rq['legacy'][2] is False and rq['legacy'][3] == 'atkf,critDmg,crit' and rq['legacyBack'] == '["atkf","critDmg","crit"]', rq)
    check('gear: ATK and ATK points raise only the higher of ATK and Magic Power (mage: Magic Power +12.6%), Speed is plain points, Lifesteal / Spellvamp / Regen / Ally heal add to their stats; the loot bag says the small stats are rolled later', abs(rq['either'][0] - 10) < 1e-9 and abs(rq['either'][1] - 22.52) < 1e-9 and abs(rq['new'][0] - 102) < 1e-9 and abs(rq['new'][1] - .011) < 1e-9 and abs(rq['new'][2] - .0011) < 1e-9 and abs(rq['new'][3] - .0011) < 1e-9 and abs(rq['new'][4] - .0011) < 1e-9 and rq['loot'], rq)
    check('magical: 3 Legendary + 1 Aether Shard make 1 Magical (nothing without the shard), ATK +240% = twice a Legendary, small stats twice too, the fifth picture, it cannot merge again', 'Aether' in mq['no'] and mq['kept'] == 3 and mq['yes'] == '' and mq['left'] == 1 and nc(json.loads(mq['bag'])) == [{'id': 'short_bow', 'r': 4, 'n': 1, 'o': 3}] and abs(mq['atk'] - 2.4) < 1e-9 and abs(mq['atk'] / mq['leg'] - 2) < 1e-9 and abs(mq['mini'] - 2) < 1e-9 and mq['look'] == [4, 'assets/items/gear/head_4.png'] and mq['again'] == 0, mq)
    check('arc drops: Arc 3 drops designs 1-3 with the newest about 3x as often, non-weapons have no design, Arc 1 is the plain item, the arc is capped', sorted(aq['ds']) == ['1', '2', '3'] and aq['ds']['3'] > 2 * max(aq['ds']['1'], aq['ds']['2']) and aq['plain'] == 1 and aq['a'] == 2 and aq['first'] == [None, None] and aq['cap'] == [7], aq)
    check('arc drops: stats follow the arc tier (x1.15 Arc 2, x3 Arc 8); designs merge within one arc and the tapped one keeps its look; equip keeps design and arc', all(abs(a - b) < 1e-9 for a, b in zip(aq['mul'], [1.15, 3])) and aq['n'] == 3 and aq['m'] == '' and nc(json.loads(aq['bag'])) == [{'id': 'short_bow', 'r': 0, 'n': 3}, {'id': 'short_bow', 'r': 1, 'n': 1, 'o': 0, 'd': 2, 'a': 1}] and aq['back'] and aq['loot'] == {'id': 'short_bow', 'r': 1, 'd': 2, 'a': 1}, aq)
    oq = pg.evaluate("HEROES.filter(h=>!h.legacy).map(h=>gearFams(h).join()).concat([gearFams({role:'fighter'}).join(), gearFams({role:'fighter',shield:false}).join(), gearFams({role:'tank'}).join(), gearFams({role:'support'}).join()])")
    check('gear: off-hand by role (Quiver, Badge, Stone, Tome, Orb; a shield holder gets the Shield instead of the Stone / Bracer) and the Charm for everyone', oq == ['bow,quiver,charm', 'dagger,emblem,charm', 'spear,stone,charm', 'staff,tome,charm', 'shield,charm', 'bracer,charm', 'shield,charm', 'orb,charm'], oq)
    check('gear: a Common bow adds 12% of the base ATK (21 -> +2.52, one core upgrade level), no Magic Power; its first small stat (Crit dmg) is on', abs(gq['atkGain'] - 2.52) < 1e-6 and gq['mpGain'] == 0 and gq['eq1'] == '' and abs(gq['critGain'] - .008) < 1e-9, gq)
    check('gear: Epic vest = 5.5% blocked (diminishing returns), both DEFs, plus 1.1% Physical DEF, 1.1% of the base HP and +0.11% evasion from its three small stats', abs(gq['defDiff']) < 1e-6 and gq['mdefOk'] and abs(gq['hpGain']) < 1e-6 and abs(gq['dodgeGain'] - .0011) < 1e-9, gq)
    check('gear: a hero cannot wear gear of a family he may not use', 'cannot use' in gq['cant'], gq['cant'])
    check('gear: unequipping everything gives back the exact base stats', gq['un1'] == '' and gq['back'], gq)
    check('gear: 3 Common of the same item merge into 1 Rare', gq['m1'] == '' and nc(json.loads(gq['m1bag'])) == [{'id': 'short_bow', 'r': 1, 'n': 1, 'o': 0}], gq['m1bag'])
    import os
    check('gear: the ATK main stat is 12 / 18 / 26.4 / 120% from Common to Legendary, every stat uses the same curve (Charm Crit 1.6% -> 16%), and an item shows the picture of the rarity it started at (the pictures exist)', all(abs(a - b) < 1e-9 for a, b in zip(gq['curve'], [.12, .18, .264, 1.2])) and abs(gq['pts'] - .16) < 1e-9 and gq['icon'] == ['assets/items/gear/head_0.png', 'assets/items/gear/shield.svg', 'assets/items/gear/quiver_3.png'] and all(os.path.exists(f'assets/items/gear/{p}_{t}.png') for p in gq['pics'] for t in range(5)), gq['pics'])
    check('gear: 3 Rare do not merge, 4 Rare make 1 Epic', nc(json.loads(gq['short'])) == [{'id': 'iron_sword', 'r': 1, 'n': 3}] and nc(json.loads(gq['m2bag'])) == [{'id': 'iron_sword', 'r': 2, 'n': 1, 'o': 1}], (gq['short'], gq['m2bag']))
    check('gear: an upgraded item keeps its origin: 3 upgraded Rare (origin Common) merge into 1 Epic, equip and unequip keep the origin, stacks are split by origin, stats scale by origin, an old save counts as natural', nc(json.loads(gq['upA'])) == [{'id': 'short_bow', 'r': 1, 'n': 3, 'o': 0}] and gq['upM'] == '' and nc(json.loads(gq['upBag'])) == [{'id': 'short_bow', 'r': 2, 'n': 1, 'o': 0}] and gq['split'] == 2 and all(abs(a - b) < 1e-9 for a, b in zip(gq['scale'], [.9, .7, .9])) and gq['eqS'] and json.loads(gq['eqO']) == {'id': 'short_bow', 'r': 2, 'o': 0} and nc(json.loads(gq['back'])) == [{'id': 'short_bow', 'r': 2, 'n': 1, 'o': 0}] and gq['old'] == [1, False], gq)
    check('gear: Legendary does not merge without Aether Shards', gq['leg'] == '1:5:3', gq['leg'])
    check('gear: no equip or merge while a run is active', 'between runs' in gq['lock'] and gq['lockNone'], gq['lock'])
    check('gear: a run ends -> loot bag gear moves to the equipment bag (each copy rolls 3 small stats), other loot stays', gq['note'] == '' and gq['homeBag'] == [['short_bow', 0, 3, 3, True]] and gq['homeLoot'] == ['rust_nail'], (gq['homeBag'], gq['homeLoot']))
    check('gear: a Boss Challenge moves nothing', gq['chal'] == '1', gq['chal'])
    check('gear: a full equipment bag leaves the rest in the loot bag with a note', 'stays' in gq['full'] and gq['fullLeft'], (gq['full'], gq['fullLeft']))
    BQ = """()=>{ const o={}, sv=[S.coins, S.eqBuy, JSON.stringify(S.gear)]; S.gear={bag:[],eq:{}}; S.coins=0; S.eqBuy=0;
      o.s0=equipSlots(); o.n0=equipNext(); o.poor=gearGrow(); o.same=equipSlots(); S.coins=20000; o.e1=gearGrow(); o.s1=equipSlots(); o.n1=equipNext(); o.e2=gearGrow(); o.s2=equipSlots(); o.e3=gearGrow(); o.s3=equipSlots(); o.max=gearGrow(); o.n3=equipNext(); o.left=S.coins;
      for (const id in GEAR) for (let r=0;r<4;r++) for (let a=0;a<3;a++) gearAdd(id,r,1,r,1,a); o.fill=S.gear.bag.length; S.eqBuy=sv[1]; S.coins=sv[0]; S.gear=JSON.parse(sv[2]); return o; }"""
    bq = pg.evaluate(BQ)
    check('equipment bag: 50 slots at first, +50 for 1,000 / 5,000 / 10,000 coins up to 200; no coins = no change; nothing past the last extension; the bag really holds that many stacks', bq['s0'] == 50 and bq['n0'] == 1000 and 'need' in bq['poor'] and bq['same'] == 50 and bq['e1'] == '' and bq['s1'] == 100 and bq['n1'] == 5000 and bq['e2'] == '' and bq['s2'] == 150 and bq['e3'] == '' and bq['s3'] == 200 and 'as big' in bq['max'] and bq['n3'] == 0 and bq['left'] == 4000 and bq['fill'] == 200, bq)
    pg.evaluate('S.coins=1500; S.eqBuy=0; renderGear(); document.querySelector("[data-p=equip]").click()'); pg.wait_for_timeout(200)
    bt = pg.evaluate("document.getElementById('invBuy').textContent + '|' + document.getElementById('invHandle').textContent")
    pg.evaluate("document.getElementById('invBuy').click()"); pg.wait_for_timeout(200); pg.evaluate("document.getElementById('cYes').click()"); pg.wait_for_timeout(250)
    bt2 = pg.evaluate("[S.coins, S.eqBuy, document.getElementById('invHandle').textContent, document.getElementById('invBuy').textContent, document.querySelectorAll('#grid div').length]")
    check('equipment bag: the button on the drawer shows the price, asks, takes the coins and the drawer grows (My Equipment x/100, the grid has 100 cells)', '1,000' in bt and '/50' in bt and bt2[:3] == [500, 1, 'My Equipment 0/100'] and '5,000' in bt2[3] and bt2[4] == 100, (bt, bt2))
    pg.evaluate("S.coins=0; S.eqBuy=0; renderGear()")
    pg.evaluate("S.hero='ranger1'; applyHero(); gearAdd('short_bow',0,2); renderGear(); document.querySelector('[data-p=\"equip\"]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('#grid .gc').click()"); pg.wait_for_timeout(150)
    ui1 = pg.evaluate("document.getElementById('gearOv').classList.contains('on') && document.getElementById('gMain').textContent==='Equip' && !document.getElementById('gMain').disabled")
    pg.evaluate("document.getElementById('gMain').click()"); pg.wait_for_timeout(150)
    ui2 = pg.evaluate("!document.getElementById('gearOv').classList.contains('on') && !!S.gear.eq.ranger1.weapon && !document.querySelector('#hero .slot[data-slot=weapon] img.gh')")
    pg.evaluate("document.querySelector('#hero .slot[data-slot=weapon]').click()"); pg.wait_for_timeout(150)
    ui3 = pg.evaluate("document.getElementById('gearOv').classList.contains('on') && document.getElementById('gMain').textContent==='Unequip'"); pg.evaluate("document.getElementById('gClose').click()")
    check('gear: Equip tab: tap a bag item -> window -> Equip fills the slot; tap the slot -> Unequip', ui1 and ui2 and ui3, (ui1, ui2, ui3))
    pg.evaluate("S.gear={bag:[],eq:{}}; renderGear(); showStats(); document.querySelector('[data-p=\"adv\"]').click()")

    # 3d. gear drops and the expedition
    DROPQ = """()=>{ const o={}, sv=[JSON.stringify(S.gear), JSON.stringify(S.loot), JSON.stringify(S.exp), S.hero, S.arc];
      const cnt=(arc,n)=>{ const c=[0,0,0,0]; for(let i=0;i<n;i++) c[rollGear(arc).r]++; return c; };
      o.a0=cnt(0,3000); o.a1=cnt(1,3000); o.a3=cnt(3,6000); o.a7=cnt(7,3000); o.a9=cnt(9,3000);
      S.loot=[]; S.arc=0; o.drop=findGear(1); o.lootGear=S.loot.filter(x=>LOOT[x.id].kind==='gear').length; o.none=findGear(0);
      chal={arc:0}; o.chal=findGear(1); chal=null;
      S.loot=[]; for(let i=0;i<50;i++) S.loot.push({id:'g_short_bow_'+(i%4),n:T.LOOT_STACK}); o.fullLoot=findGear(1);
      S.gear={bag:[],eq:{}}; S.loot=[]; S.exp=null; const e0=T.EXP_P; T.EXP_P=1;
      expSend('ranger2'); o.sent=!!S.exp && heroAway(HEROES.find(h=>h.id==='ranger2')) && !heroAway(HEROES.find(h=>h.id==='ranger1')); expSend('ranger1'); o.one=S.exp.hero;
      S.hero='ranger2'; startOrContinue(); o.blocked=!run && document.getElementById('msgOv').classList.contains('on'); document.getElementById('mOk').click();
      o.backEarly=expBack(); S.exp.end=Date.now()-1; o.back=expBack()&&!heroAway(HEROES.find(h=>h.id==='ranger2')); o.found=expFound().length;
      for(let i=0;i<equipSlots();i++) S.gear.bag.push({id:'iron_sword',r:i%4,n:T.EQUIP_STACK}); S.gear.bag.length=equipSlots(); S.gear.bag.forEach((b,i)=>{ b.id=Object.keys(GEAR)[i%14]; b.r=Math.floor(i/14)%4; });
      o.fullNote=expCollect(); o.stillWaits=!!S.exp&&S.exp.found.length;
      S.gear.bag=[]; o.note=expCollect(); o.cleared=S.exp===null; o.bagN=S.gear.bag.reduce((a,b)=>a+b.n,0);
      T.EXP_P=e0; S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); S.exp=JSON.parse(sv[2]); S.hero=sv[3]; S.arc=sv[4]; return o; }"""
    dq = pg.evaluate(DROPQ)
    check('drops: Arc 1 gives only Common and Rare (about 95 / 5)', dq['a0'][2] == 0 and dq['a0'][3] == 0 and 90 < dq['a0'][1] < 230, dq['a0'])
    check('drops: Arc 2 can give an Epic, never a Legendary', dq['a1'][2] > 0 and dq['a1'][3] == 0, dq['a1'])
    check('drops: Arc 4 can give a Legendary; Arc 8 has no Common; later arcs use the Arc 8 row', dq['a3'][3] > 0 and dq['a3'][2] > dq['a1'][2] and dq['a7'][0] == 0 and dq['a9'][0] == 0 and dq['a9'][3] > 0, (dq['a3'], dq['a7'], dq['a9']))
    check('drops: findGear puts gear in the loot bag, 0 chance drops nothing, a Boss Challenge drops nothing, a full loot bag says so', 'You found' in dq['drop'] and dq['lootGear'] == 1 and dq['none'] == '' and dq['chal'] == '' and 'full' in dq['fullLoot'], dq)
    check('expedition: one trip at a time, the away hero cannot start a run, he is back after the time', dq['sent'] and dq['one'] == 'ranger2' and dq['blocked'] and not dq['backEarly'] and dq['back'] and dq['found'] == 3, dq)
    check('expedition: a full equipment bag keeps the finds waiting; with room they are all collected', 'still waiting' in dq['fullNote'] and dq['stillWaits'] and dq['note'] == '' and dq['cleared'] and dq['bagN'] == 3, (dq['fullNote'], dq['stillWaits'], dq['note'], dq['bagN']))

    # 3c. weapon art data and the fit screen (js/weapons.js, js/fit.js)
    wq = pg.evaluate("""async()=>{ const o={};
        o.fams=WFAMS.length; o.sheets=await Promise.all(WFAMS.map(f=>new Promise(r=>{ const i=weaponSheet(f); const ok=()=>r(i.naturalWidth===WPACK[f].w*WPACK[f].cols && i.naturalHeight===WPACK[f].h*WPACK[f].rows); if(i.complete) ok(); else { i.onload=ok; i.onerror=()=>r(false); } })));
        const rig0=WFIT.rig; const f0=weaponFit(null,'sword',1); WFIT.fam.sword={len:111}; WFIT.des['sword:2']={len:222}; WFIT.rig={'ranger3:sword':{len:333}}; WFIT.rigdes['ranger3:sword:2']={len:444};
        o.lay=[weaponFit('ranger3','sword',1).len,weaponFit('ranger3','sword',2).len,weaponFit('ranger1','sword',1).len,weaponFit('ranger1','sword',2).len,weaponFit(null,'sword',1).len]; o.keep=weaponFit('ranger3','sword',2).gx===f0.gx;
        WFIT.fam={}; WFIT.des={}; WFIT.rig=rig0; WFIT.rigdes={};
        o.art=weaponArt('short_bow',0); o.artFam=o.art&&o.art.fam; o.artRare=weaponArt('short_bow',1).sy===o.art.sy&&weaponArt('short_bow',1).sx>0; o.artHigh=weaponArt('short_bow',4).sx>weaponArt('short_bow',3).sx&&weaponArt('short_bow',3).sx>weaponArt('short_bow',1).sx; o.none=weaponArt('leather_cap',0);
        o.sw=[weaponSpec('ranger3','sword',1,0).swap,weaponSpec('ranger3','spear',1,0).swap,weaponSpec('ranger1','bow',1,0).swap,weaponSpec('ranger2','dagger',1,0).swap,weaponSpec('ranger1','sword',1,0).swap]; WFIT.rig['ranger3:sword']={hand:1}; o.swHand=weaponSpec('ranger3','sword',1,0).swap; delete WFIT.rig['ranger3:sword'];
        o.spec=weaponSpec('ranger2','dagger',1,0); o.specOk=!!o.spec&&o.spec.name==='Bow'&&o.spec.at==='Left Hand'&&o.spec.hide.includes('Arrow'); o.specBow=weaponSpec('ranger1','bow',1,0).hide.length===0;
        o.cols=WFAMS.every(f=>WPACK[f].cols===5); o.wlenOk=WFAMS.every(f=>WLEN[f]&&WLEN[f].length===8&&WLEN[f].every(r=>r.length===5&&r.every(v=>v>0)));
        o.axeMin=Math.min(...WLEN.axe.flat()); o.axeMax=Math.max(...WLEN.axe.flat()); o.sl=[weaponSpec('ranger3','sword',1,0).slash,weaponSpec('ranger3','axe',1,0).slash,weaponSpec('ranger2','dagger',1,0).slash]; o.slBow=weaponSpec('ranger1','bow',1,0).slash;
        o.hold=[weaponSpec('ranger3','sword',1,0).dx,weaponSpec('ranger3','saber',1,0).dx,weaponSpec('ranger3','spear',1,0).dx]; o.spearLen=WLEN.spear.flat().every(v=>v===470); o.spearExt=weaponSpec('ranger3','spear',1,0).ext===512/400&&weaponSpec('ranger3','sword',1,0).ext===1; o.spearHand=weaponSpec('ranger1','spear',1,0);
        o.wm=WFAMS.filter(f=>f!=='shield'?!(WMOTION[f]&&['ranger1','ranger2','ranger3'].every(h=>Rig.has(h,WMOTION[f]))):!!WMOTION[f]);
        o.held=(()=>{const ar=HEROES.find(h=>h.id==='ranger1'),sc=HEROES.find(h=>h.id==='ranger2'),wd=HEROES.find(h=>h.id==='ranger3');const a0=[attackAnim(ar),attackAnim(sc),attackAnim(wd)],g0=[ar,sc,wd].map(h=>{const g=heroWeaponSpec(h);return g===null||(g.always===true&&!!g.name)});S.gear=S.gear||{bag:[],eq:{}};const old=S.gear.eq.ranger3;S.gear.eq.ranger3={weapon:{id:'hand_axe',r:0}};const a1=[attackAnim(wd),heroHeld(wd).fam];const sp=heroWeaponSpec(wd);if(old)S.gear.eq.ranger3=old;else delete S.gear.eq.ranger3;return{a0,g0,a1,spec:sp===null||(sp.always===true&&sp.name==='Sword'),ghostFam:[ar,sc,wd].map(h=>heroHeld(h).fam),tags:['goblin','orc','ogre','valkyrie1'].map(id=>WRIG[id]&&WRIG[id].tag),tiny:WRIG.satyr1===undefined,shield:[gearUse(wd,'wood_shield'),gearUse(ar,'wood_shield')],fams:[wd.fams.join(),gearUse(wd,'iron_sword'),gearUse(wd,'spear'),gearUse(wd,'hand_axe')],pool:Object.keys(GEAR).filter(id=>GEAR[id].arc===0&&HEROES.some(h=>gearUse(h,id))).sort().join(),items:['spear','hand_axe','cudgel','saber'].map(id=>GEAR[id]&&GEAR[id].fam),dag:[weaponSpec('ranger2','dagger',1,0).ang,weaponSpec('ranger1','dagger',1,0).ang],over:[weaponSpec('ranger2','dagger',1,0).over,weaponSpec('ranger1','dagger',1,0).over],thr:(()=>{const P=u=>thrownPath(u,60,120,470,70,300);const t1=heroThrown(sc);const old2=S.gear.eq.ranger3;S.gear.eq.ranger3={weapon:{id:'spear',r:0}};const t2=heroThrown(wd);if(old2)S.gear.eq.ranger3=old2;else delete S.gear.eq.ranger3;return{a:P(0),top:[P(.3)[1],P(.4)[1]],rise:P(.1)[1]>120&&P(.1)[1]<300,fall:P(.75)[1]<300&&P(.75)[1]>70,end:P(1),dagSpin:t1===null||t1.spin===true,spearSpin:t2===null||t2.spin===false}})()}})();
        o.rt=(()=>{const hum=Object.keys(RIGS).filter(id=>RIGS[id].type==='chibi'&&Rig.baseAt(id)!=null),M={slash:['ranger3','slash'],thrust:['ranger3','thrust'],draw:['ranger1','draw'],cast:['ranger3','cast'],throw:['ranger3','throw']};const bad=[];let copies=0;for(const id of hum)for(const m in M){const a=RIGS[id].anims[m],mst=id===M[m][0];if(!a){bad.push(id+'/'+m+' missing');continue}if(!mst&&a.der)bad.push(id+'/'+m+' still derived');if(a.from){copies++;if(a.from!==M[m].join(':'))bad.push(id+'/'+m+' from '+a.from);if(Math.abs(Rig.dur(id,m)-Rig.dur(M[m][0],M[m][1]))>1e-9||!a.tl.every(ks=>ks.every(k=>k.slice(0,9).every(Number.isFinite)))||!a.ml.every(q=>q.b.length===RIGS[id].anims.idle.ml[0].b.length)||(m==='draw'?!(a.tn.indexOf('Arrow')>=0&&a.tl[a.tn.indexOf('Arrow')].some(k=>k[8]>0)&&RIGS[id].parts[a.tl[a.tn.indexOf('Arrow')][0][9]]):(a.tn.indexOf('Arrow')>=0&&!a.tl[a.tn.indexOf('Arrow')].every(k=>k[8]===0)))||a.tl[a.tn.indexOf('Body')].length!==a.ml.length)bad.push(id+'/'+m)}}for(const id in RIGS)for(const n in RIGS[id].anims)if(/M$/.test(n)&&n!=='MM')bad.push(id+'/'+n+' leftover');const tiny=['satyr1','golem1'].every(id=>['slash','thrust','draw','cast','throw'].every(m=>RIGS[id].anims[m]&&(m==='slash'||RIGS[id].anims[m].der)));return{bad,copies,n:hum.length,tiny,types:RIGS.ranger1.type+RIGS.satyr1.type+RIGS.boar.type}})();
        o.xa=['ranger1','ranger2','ranger3'].map(h=>[Rig.has(h,'thrust'),Rig.has(h,'cast'),Rig.dur(h,'thrust'),Rig.dur(h,'cast'),Rig.dur(h,'attack')]); const xt=RIGS.ranger3.anims.thrust; o.xaHide=xt.tl[xt.tn.indexOf('SlashFX')].every(k=>k[8]===0);
        o.sh=weaponSpec('ranger3','shield',1,0); o.shOk=!!o.sh&&o.sh.name===null&&o.sh.at==='Right Hand'&&o.sh.hide.length===0&&!o.sh.swap&&o.sh.slash===0&&o.sh.top===1;
        openFit(); await new Promise(r=>setTimeout(r,400)); o.open=document.getElementById('fitOv').classList.contains('on'); document.getElementById('fExp').click(); o.exp=document.getElementById('fitOut').value.includes('const WFIT');
        document.getElementById('fClose').click(); o.closed=!document.getElementById('fitOv').classList.contains('on'); return o; }""")
    check('weapons: all 9 family sheets load at their packed size', wq['fams'] == 9 and all(wq['sheets']), wq['sheets'])
    check('weapons: fit layers (family < design < hero < hero + design); other heroes keep the family value', wq['lay'] == [333, 444, 111, 222, 111] and wq['keep'], wq['lay'])
    check('weapons: a gear item gives its family design and the starting-rarity image (Magical has the fifth image)', wq['artFam'] == 'bow' and wq['artRare'] and wq['artHigh'] and wq['none'] is None, (wq['artFam'], wq['artRare'], wq['artHigh']))
    check('weapons: a weapon in the rig part\'s own box swaps in (Warden sword / spear, Archer bow); others hang on the hand; hand = 1 forces the hand', wq['sw'] == [True, True, True, False, False] and wq['swHand'] is False, (wq['sw'], wq['swHand']))
    check('weapons: a weapon spec hangs on the hand, replaces the rig part and hides the arrow for a non-bow', wq['specOk'] and wq['specBow'], wq['spec'] and wq['spec']['name'])
    check('weapons: every family sheet has 5 looks per design and the drawn-length table covers all of them', wq['cols'] and wq['wlenOk'], (wq['cols'], wq['wlenOk']))
    check('weapons: axes keep their pack length (not lengthened, shorter than swords) and the slash follows the weapon length (axe and dagger smaller than the sword, bow none)', wq['axeMin'] < 300 and wq['axeMax'] < 355 and wq['sl'][1] < wq['sl'][0] and wq['sl'][2] < wq['sl'][0] and 0.6 <= wq['sl'][2] and wq['slBow'] == 0, (wq['axeMin'], wq['axeMax'], wq['sl'], wq['slBow']))
    check('weapons: the hold shift moves swords and sabers along the hand and leaves the spear as the rig has it, and every spear look is 470 px in its wider cell (swaps in on the Warden, drawn 1:1 on other hands)', wq['hold'][0] > 0 and wq['hold'][1] > 0 and wq['hold'][2] == 0 and wq['spearLen'] and wq['spearExt'] and wq['spearHand']['len'] == wq['spearHand']['sw'], (wq['hold'], wq['spearLen'], wq['spearExt']))
    check('animations: every hero has the spear thrust (as long as the Warden\'s slash, 0.4 s, no slash effect) and the staff cast (as long as the bow shot, 0.3 s)', all(a[0] and a[1] and a[2] == 0.4 and a[3] == 0.3 for a in wq['xa']) and wq['xa'][2][4] == 0.4 and wq['xa'][0][4] == 0.3 and wq['xaHide'], (wq['xa'], wq['xaHide']))
    check('weapons: every weapon family except the shield maps to a motion that every hero has, and the shield has none', wq['wm'] == [], wq['wm'])
    check('weapons: the attack follows the weapon held (Archer draw, Scout throw whatever he holds, Warden thrust with his ghost spear, slash with an equipped axe); the equipped weapon or the ghost is drawn always in the hand; the ghosts are bow, dagger and spear; the Scout carries his dagger reversed behind his body (hero fit), a thrown weapon goes up fast, hangs and falls (spinning, the spear does not spin), the Warden is a spear user without a shield and the Iron Sword is a spear; Hand Axe, Cudgel, Saber and Spear exist; every chibi humanoid rig can hold weapons (goblin axe, orc cudgel, ogre axe, Valkyrie sword), tiny rigs cannot', wq['held']['a0'] == ['draw', 'throw', 'thrust'] and all(wq['held']['g0']) and wq['held']['a1'] == ['slash', 'axe'] and wq['held']['spec'] and wq['held']['ghostFam'] == ['bow', 'dagger', 'spear'] and wq['held']['shield'] == [False, False] and wq['held']['fams'] == ['spear', True, True, False] and wq['held']['items'] == ['spear', 'axe', 'cudgel', 'saber'] and wq['held']['tags'] == ['axe', 'cudgel', 'axe', 'sword'] and wq['held']['tiny'] and wq['held']['dag'][0] == 180 and wq['held']['dag'][1] != 180 and wq['held']['over'] == ['Left Arm', None] and wq['held']['thr']['a'] == [60, 120] and wq['held']['thr']['top'] == [300, 300] and wq['held']['thr']['rise'] and wq['held']['thr']['fall'] and wq['held']['thr']['end'] == [470, 70] and wq['held']['thr']['dagSpin'] and wq['held']['thr']['spearSpin'], wq['held'])
    check('animations: every chibi humanoid rig plays the master motions (slash, thrust, cast, throw from the Warden, draw from the Archer) as copies unless it has its own packed one; the masters keep theirs; no derived motion is left on them; tiny rigs keep the derived ones; rig types are in the data', wq['rt']['bad'] == [] and wq['rt']['copies'] >= 20 and wq['rt']['n'] >= 7 and wq['rt']['tiny'] and wq['rt']['types'] == 'chibitinyfourdir', wq['rt'])
    check('weapons: the shield hangs on the rear Right Hand, in front, and replaces no rig part', wq['shOk'], wq['sh'] and (wq['sh']['name'], wq['sh']['at']))
    check('weapons: the fit screen opens, exports numbers and closes', wq['open'] and wq['exp'] and wq['closed'], (wq['open'], wq['exp'], wq['closed']))

    # 4. fingerprint: every hero's stats at ability rank 0..5 (plain data, so it is the same on every run)
    fp = pg.evaluate("""()=>{ const o={}; for (const h of HEROES) { if (h.legacy) continue; o[h.id]={};
        for (let r=0;r<=5;r++) { S.up={}; S.up[h.id]={ab:{b:r,u:r}}; o[h.id]['ab'+r]=JSON.parse(JSON.stringify(heroBase(h))); } }
        S.up={}; return o; }""")
    tested = [h for h in fp if FULL or h == HERO]; scen = SCENARIOS + (LONG if FULL else [])
    check('fingerprint: hero exists', HERO in fp, HERO)
    for hid in tested:
        for key, cards, hpf, quick, *eff in scen: fp[hid][key] = fight_fp(pg, hid, cards, hpf, quick, eff[0] if eff else None)
    check('fingerprint: fight scenarios recorded', all(fp[h][k] for h in tested for k, *_ in scen), {h: fp[h]['fight_fresh_bash'] for h in tested})
    check('fingerprint: built', len(fp) >= 3, list(fp))
    if SAVE:
        json.dump(fp, open(SAVE, 'w'), indent=1, sort_keys=True); print('saved fingerprint ->', SAVE)
    if CMP:
        old = json.load(open(CMP)); bad = []; n = 0
        for hid in sorted(fp):
            for k in sorted(fp[hid]):
                a, c = old.get(hid, {}).get(k), fp[hid][k]
                if a is None: continue                  # not in the saved file (a new scenario, or a hero this run did not play): nothing to compare
                n += 1
                if a != c:
                    d = [x for x in sorted(set(a) | set(c)) if a.get(x) != c.get(x)] if isinstance(a, dict) and isinstance(c, dict) else ['(different)']
                    bad.append('%s %s: %s' % (hid, k, ','.join(d)))
        check('fingerprint: same as %s (%d entries compared)' % (CMP, n), n > 0 and not bad, bad[:6])

    # 5. a real run with every hero: fights are won, his ability fires, rest mode works
    LABELS = {'eagleEye': 'Eagle Eye!', 'shadowStep': 'Shadow Step!', 'ironResolve': 'Resolve x', 'smite': 'Stunned!'}
    if FULL:
        for hid, ab, name in heroes:
            label = LABELS.get(ab)
            if not label: print('SKIP ability check for', hid, ab, '(no label known: add it to LABELS in tools/smoke.py)'); label = ''
            seen, won, acts, secs = hero_run(pg, hid, label)
            check('%s (%s): fight won' % (hid, name), won, '%ds %s' % (secs, acts))
            check('%s (%s): ability fired%s' % (hid, name, (' [' + label + ']') if label else ''), seen or not label)
            check('%s: no errors during the run' % hid, not errs, errs[:3])
        # rest mode (campfire): the last hero's run is still open
        if pg.evaluate("!!S.run"):
            for _ in range(20):
                if pg.evaluate("mode==='run' && !busy"): break
                pg.evaluate(BOT); pg.wait_for_timeout(300)
            pg.evaluate("document.getElementById('rest').click()"); pg.wait_for_timeout(1500)
            check('rest: camp mode on', pg.evaluate("Scene._camp_t.on === true && document.getElementById('start').textContent.indexOf('CONTINUE')===0"))
            pg.evaluate("document.getElementById('start').click()"); pg.wait_for_timeout(600)
            check('rest: continue works', pg.evaluate("Scene._camp_t.on === false"))
        check('no errors at the end', not errs, errs[:3])
    b.close(); srv.shutdown()

print('\n' + ('ALL PASS' if not fails else 'FAILED: ' + '; '.join(fails)) + '  (%ds)' % (time.time() - T_START))
sys.exit(1 if fails else 0)
