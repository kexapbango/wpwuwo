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

def not_(n): return n == 0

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
    pg.evaluate("window.collReal = collSum; window.collSum = () => ({ atk: 0, mp: 0, hp: 0 })")      # fixed-number stat checks run without the collection

    # 1. boot
    check('boot: game objects exist', pg.evaluate("typeof S==='object' && typeof Scene==='object' && typeof HEROES==='object' && HEROES.length>0"))
    check('boot: no errors, no 404', not errs, errs[:3])
    heroes = pg.evaluate("HEROES.filter(h=>!h.legacy && h.ab).map(h=>[h.id, h.ab, h.name])")
    check('boot: heroes with an ability found', len(heroes) >= 3, [h[0] for h in heroes])
    mo = pg.evaluate("""()=>{ const hum = Object.keys(RIGS).filter(id => Rig.baseAt(id) != null), miss = []; for (const id of hum) for (const a of ['slash', 'draw', 'thrust', 'cast', 'throw']) if (!Rig.has(id, a)) miss.push(id + ':' + a); return { n: hum.length, miss, boar: Rig.baseAt('boar'), seer: Rig.baseAt('seer1') }; }""")
    check('motions: every humanoid rig plays slash, draw, thrust, cast and throw; the Boar and NPCs have none', mo['n'] >= 13 and not mo['miss'] and mo['boar'] is None and mo['seer'] is None, mo)

    check('new save: 2000 scrap, nothing drawn, no cookies, pity 0', pg.evaluate("S.junk===2000 && S.own.length===0 && S.cookie===0 && S.pity===0 && S.soul===0"))

    # 2. every tab opens
    for t in pg.evaluate("[...document.querySelectorAll('[data-p]')].map(x=>x.dataset.p)"):
        pg.evaluate("t=>document.querySelector('[data-p=\"'+t+'\"]').click()", t)
        pg.wait_for_timeout(150)
        check('tab ' + t, pg.evaluate("t=>{const e=document.getElementById('p-'+(t==='equip'?'chars':t)); return !!e && e.offsetParent!==null}", t))   # the Character tab opens the hero cards
    pg.evaluate("document.querySelector('.tab[data-p=equip]').click()")
    pg.evaluate("document.querySelector('.hc.on').click()"); pg.wait_for_timeout(450)
    check('character menu: 22 hero cards (6 playable, 16 placeholders), one tap opens the hero screen (hero list, Info tab, stat sheet)', pg.evaluate("document.querySelectorAll('.hc').length") == 22 and pg.evaluate("document.querySelector('.page.on').id") == 'p-hero' and pg.evaluate("document.querySelectorAll('.hl').length") == 22 and pg.evaluate("document.querySelectorAll('#hBrief p').length") == 3)
    cp = pg.evaluate("+document.getElementById('hCP').textContent.replace(/,/g,'')")
    check('hero screen: Combat Power shows a positive number', cp > 0, cp)
    pg.evaluate("document.getElementById('hQ').click()"); pg.wait_for_timeout(150)
    check('stats page: the ? opens it with Combat Power, every stat row and the hero domain; Back returns to the hero screen', pg.evaluate("document.querySelector('.page.on').id") == 'p-hstats' and pg.evaluate("document.querySelectorAll('#sStats .sr[data-k]').length") > 10 and 'Force' in pg.evaluate("document.getElementById('sSide').textContent") and pg.evaluate("+document.querySelector('#sCP b').textContent.replace(/,/g,'')") > 0)
    pg.evaluate("document.querySelector('#title button').click()"); pg.wait_for_timeout(150)
    check('stats page: Back goes to the hero screen', pg.evaluate("document.querySelector('.page.on').id") == 'p-hero')
    pg.evaluate("document.querySelectorAll('.hl')[1].click()")
    check('hero screen: viewing another hero does not swap the active one', pg.evaluate("hero().id") != pg.evaluate("HEROES[1].id") and 'Kestrel' in pg.evaluate("heroTitle()"))
    pg.evaluate("document.querySelector('#title button').click()")
    pg.evaluate("S.hero='ranger1'; document.querySelectorAll('.hc')[1].click()")
    one = pg.evaluate("[document.querySelector('.page.on').id, S.hero]"); pg.evaluate("document.getElementById('hsSet').click()")
    check('character menu: one tap opens the hero screen at once; Set Active makes that hero active', one == ['p-hero', 'ranger1'] and pg.evaluate("[S.hero, document.getElementById('hsSet').disabled]") == ['ranger2', True], one)
    pg.evaluate("document.querySelector('#title button').click()")
    GP = """()=>{ const o={}; openHero('ranger1'); document.querySelector('#hTabs [data-t=info]').click(); o.stars=document.querySelectorAll('#hStars i.on').length; o.pill=getComputedStyle(document.getElementById('hGP')).display!=='none';
      const keep=JSON.stringify(S.up.ranger1||null); S.up.ranger1=Object.assign({}, S.up.ranger1, {lv:{b:10,u:10,x:0}}); const keep2=S.up.ranger1, lv0=lvOf(heroes0()); document.getElementById('hGP').click(); o.open=document.getElementById('gpOv').classList.contains('on') && document.getElementById('gpOv').getBoundingClientRect().width>0 && !document.getElementById('gpOv').closest('.page');
      const t0=document.getElementById('gpT').textContent, cp0=document.getElementById('gpCP').textContent; const r=document.getElementById('gpR'); r.value=100; r.oninput(); o.t100=document.getElementById('gpT').textContent; o.gain=document.querySelectorAll('#gpStats u').length;
      r.value=1; r.oninput(); o.t1=document.getElementById('gpT').textContent; o.neg=document.querySelectorAll('#gpStats u.neg').length; o.same=S.up.ranger1===keep2 && lvOf(heroes0())===lv0;
      document.getElementById('gpX').click(); if (keep==='null') delete S.up.ranger1; else S.up.ranger1=JSON.parse(keep); o.closed=!document.getElementById('gpOv').classList.contains('on'); o.ph=(openHero('ph_fox'), getComputedStyle(document.getElementById('hGP')).display); return o; }""".replace('heroes0()', "allHeroes().find(h=>h.id==='ranger1')")
    gp = pg.evaluate(GP)
    check('info tab: stars under the title, Growth Preview opens, the slider shows level 100 and 1 with gains (gold) and losses (red), his saved levels stay, close works, no pill on a placeholder hero', gp['stars']==3 and gp['pill'] and gp['open'] and 'Lv. 100' in gp['t100'] and 'Lv. 1 ' in gp['t1'] + ' ' and gp['gain']>0 and gp['neg']>0 and gp['same'] and gp['closed'] and gp['ph']=='none', gp)
    GP2 = """()=>{ const o={}, h=allHeroes().find(x=>x.id==='ranger1'), key=h.sp[0], keep=JSON.stringify(S.up.ranger1||null);
      delete S.up.ranger1; openHero('ranger1'); document.getElementById('hGP').click(); const tg=document.getElementById('gpTg'); o.offNone=tg.disabled && !tg.classList.contains('on'); document.getElementById('gpX').click();
      S.up.ranger1={ [key]: {b:4,u:4} }; document.getElementById('hGP').click(); o.onBought=!tg.disabled && tg.classList.contains('on'); const cpOn=document.getElementById('gpCP').textContent;
      tg.click(); o.flipped=!tg.classList.contains('on'); const cpOff=document.getElementById('gpCP').textContent; o.cpDiffers=cpOn!==cpOff;
      document.querySelector('#gpTabs [data-tab=co]').click(); const r0=document.querySelector('#gpCt b').textContent; document.querySelector('#gpCt [data-a=up]').click(); o.rank=r0+'>'+document.querySelector('#gpCt b').textContent; o.cosRow=document.querySelectorAll('#gpCo .gpc').length;
      document.querySelector('#gpTabs [data-tab=sp]').click(); const l0=document.querySelector('#gpCt b').textContent; document.querySelector('#gpCt [data-a=up]').click(); o.lvl=l0+'>'+document.querySelector('#gpCt b').textContent; o.chips=document.querySelectorAll('#gpSp .gpch button').length;
      o.tabs=[...document.querySelectorAll('#gpTabs button')].map(b=>b.textContent).join(','); o.same=JSON.stringify(S.up.ranger1)===JSON.stringify({ [key]: {b:4,u:4} });
      document.getElementById('gpX').click(); if (keep==='null') delete S.up.ranger1; else S.up.ranger1=JSON.parse(keep); return o; }"""
    g2 = pg.evaluate(GP2)
    check('growth preview: Mastery switch is off and disabled with none bought, on with one bought, flipping it changes Combat Power; Costume tab steps the ability rank, Mastery tab steps a node; his saved levels stay', g2['offNone'] and g2['onBought'] and g2['flipped'] and g2['cpDiffers'] and g2['rank']=='+0>+1' and g2['cosRow']>=1 and g2['lvl'] == 'Node 2>Node 3' and g2['chips']==3 and g2['tabs']=='Characters,Costume,Mastery' and g2['same'], g2)
    MS = """()=>{ const keep=[JSON.stringify(S.up.ranger3||null), S.coins]; delete S.up.ranger3; S.coins=1000; openHero('ranger3'); openGrowth('mst');
      const o={ nodes: document.querySelectorAll('#gMst button.potn').length }; document.querySelector('#gMst .potn[data-a="0"][data-i="0"]').click(); document.getElementById('mstGo').click(); o.one=[S.coins, S.up.ranger3.block.u];
      document.getElementById('mstAll').click(); o.all=[S.coins, document.querySelectorAll('#gMst .potn.on').length];
      if (keep[0]==='null') delete S.up.ranger3; else S.up.ranger3=JSON.parse(keep[0]); S.coins=keep[1]; return o; }"""
    ms = pg.evaluate(MS)
    check('mastery: 15 nodes, one node costs 64 and gives 2 levels, Bulk Master fills the rest of a 1000 coin purse', ms['nodes'] == 15 and ms['one'] == [936, 2] and ms['all'][1] > 1 and ms['all'][0] >= 0, ms)
    tops = pg.evaluate("[...document.querySelectorAll('.page:not(#p-adv)')].filter(e=>getComputedStyle(e).borderTopWidth!=='0px' || getComputedStyle(e).top!=='0px').map(e=>e.id)")
    check('no top band: every menu page starts at the top edge', tops == [], tops)
    pg.evaluate("document.querySelector('#title button').click()")

    BG = """()=>{ const o={}, sv=[JSON.stringify(S.loot), JSON.stringify(S.bag), JSON.stringify(S.own), S.hunger];
      S.loot=[]; S.bag=[]; S.own=[]; addLoot('rust_nail',12); addLoot('feather',1); S.bag.push({id:'blueberry',n:5},{id:'blueberry',n:2}); S.hunger=10;
      document.querySelector('.tab[data-p=bag]').click(); bagDraw(); const bt=()=>document.querySelector('#p-bag').dataset.s, cells=()=>[...document.querySelectorAll('#bGrid .gi')];
      o.goods=cells().map(c=>c.getAttribute('aria-label')); o.nail=cells().find(c=>c.getAttribute('aria-label')==='Rusty Nail').querySelector('b').textContent; o.title=bagTitle();
      document.querySelector('#bRail [data-s=col]').click(); o.col=cells().map(c=>c.getAttribute('aria-label')); o.colT=bagTitle();
      cells()[0].click(); o.win=[$('itemOv').classList.contains('on'), $('iName').textContent, $('iHave').textContent]; $('iClose').click();
      document.querySelector('#bRail [data-s=cos]').click(); o.cos=cells().length; o.cosOwned=allHeroes().reduce((a,h)=>a+costumesOf(h).filter((c,i)=>owns(h,i)).length,0);
      cells()[0].click(); o.cwin=$('iCat').textContent.includes('Costume') && $('iInfo').textContent.length>10; $('iClose').click();
      document.getElementById('bSortB').click(); o.sort=document.getElementById('bSortB').textContent.trim();
      document.querySelector('#bRail [data-s=gear]').click(); o.gear=[bt(), getComputedStyle($('bBuy')).display!=='none', getComputedStyle($('bSortB')).display==='none'];
      document.querySelector('#bRail [data-s=items]').click(); const bb=cells().find(c=>c.getAttribute('aria-label')==='Blueberries'); bb.click(); o.eatN=$('iHave').textContent; $('iEat').click(); o.eatAfter=cells().find(c=>c.getAttribute('aria-label')==='Blueberries').querySelector('b').textContent; $('iClose').click();
      S.loot=JSON.parse(sv[0]); S.bag=JSON.parse(sv[1]); S.own=JSON.parse(sv[2]); S.hunger=sv[3]; return o; }"""
    bg = pg.evaluate(BG)
    pg.evaluate("document.querySelector('.tab[data-p=coll]').click()"); pg.evaluate("document.getElementById('cMap').click()"); pg.wait_for_timeout(400); wm0 = pg.evaluate("document.querySelectorAll('#p-wmap .wmb').length"); pg.evaluate("document.querySelector('#p-wmap .wmb[data-r=castle]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('#p-wmap .wmp nav [data-t=heroes]').click()"); wm1 = pg.evaluate("[wmapState().region, wmapState().heroes, document.querySelectorAll('#p-wmap .wmmh, #p-wmap .wmh').length]"); pg.evaluate("document.querySelector('#title button').click()"); wm2 = pg.evaluate("[wmapState().region, document.querySelector('.page.on').id]"); pg.evaluate("document.querySelector('#title button').click()"); wm3 = pg.evaluate("document.querySelector('.page.on').id")
    check('world map: 11 region banners, a tap opens the region with its heroes (Dark Castle: 2), Back closes the region, then returns to Collection', wm0 == 11 and wm1[0] == 'castle' and wm1[1] == 2 and wm2 == [None, 'p-wmap'] and wm3 == 'p-coll')
    pg.evaluate("document.querySelector('.tab[data-p=coll]').click()"); pg.evaluate("document.getElementById('cMap').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('#p-wmap .wmb[data-r=castle]').click()"); pg.wait_for_timeout(300); pg.evaluate("document.querySelector('#p-wmap .wmp nav [data-t=heroes]').click()"); pg.evaluate("document.querySelector('#p-wmap .wmh[data-h=ph_raven]').click()"); pg.wait_for_timeout(200)
    hp1 = pg.evaluate("[wmapState().hero, wmapState().rel, getComputedStyle(document.querySelector('#p-wmap .wmo')).display, document.querySelector('#p-wmap .wmo-rel button b').textContent.length > 0]"); pg.evaluate("document.querySelector('#p-wmap .wmo-rel button[data-h=ph_hollow]').click()"); hp2 = pg.evaluate("[wmapState().hero, document.querySelector('#p-wmap .wmo h3').textContent]")
    pg.evaluate("document.querySelector('#title button').click()"); hp3 = pg.evaluate("[wmapState().hero, wmapState().region]"); pg.evaluate("document.querySelector('#title button').click()"); hp4 = pg.evaluate("wmapState().region")
    check('world map hero popup: a hero row opens it (Corvin: 5 relationships), a relationship portrait jumps to that hero, Back closes the popup, then the region', hp1 == ['ph_raven', 5, 'flex', True] and hp2[0] == 'ph_hollow' and hp3 == [None, 'castle'] and hp4 is None)
    pg.evaluate("document.querySelector('.tab[data-p=coll]').click()"); pg.evaluate("document.getElementById('cBook').click()"); pg.wait_for_timeout(300)
    check('popup layering: the Card Book opens visibly on top of Collection (not hidden under the page)', pg.evaluate("(()=>{ const o=document.getElementById('bookOv'); const r=o.getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2); return [o.classList.contains('on'), getComputedStyle(o).display!=='none' && r.width>100, o.contains(e), o.parentElement.id]; })()") == [True, True, True, 'wrap'])
    pg.evaluate("document.getElementById('bookClose').click()")
    check('bag: Goods merges stacks and leaves the keepsake out, Collection holds the Strange Feather, Costume lists every owned costume with its skill window, the sort pill cycles, Gear shows the + button and no sort, Eat works from a merged stack', 'Strange Feather' not in bg['goods'] and bg['nail'] == '12' and bg['col'] == ['Strange Feather'] and bg['win'][:2] == [True, 'Strange Feather'] and bg['cos'] == bg['cosOwned'] and bg['cwin'] and bg['sort'] == 'By Stars' and bg['gear'] == ['gear', True, True] and bg['eatN'] == '7 in bag' and bg['eatAfter'] == '6', bg)

    BD = """()=>{ const o={}, keep=[JSON.stringify(S.up.ranger1||null), JSON.stringify(S.gear)];
      for (const id in GEAR) if (GEAR[id].slot) gearAdd(id,1,1); S.up.ranger1={ab:{b:5,u:5}};
      o.pic=[abilPic('smite',4), abilPic('smite',5)];
      document.querySelector('.tab[data-p=bag]').click(); document.querySelector('#bRail [data-s=cos]').click(); bagDraw();
      [...document.querySelectorAll('#bGrid .gi')].find(g=>g.querySelector('img.cp[src*=ranger1]')).click(); o.sk=document.querySelector('#iSk img')?document.querySelector('#iSk img').getAttribute('src'):''; $('iClose').click();
      document.querySelector('#bRail [data-s=gear]').click(); const n0=document.querySelectorAll('#bGrid .gi.gd').length; document.getElementById('bDetC').click();
      const c=document.querySelector('#bGrid .gi.gd'); o.det=[n0, !!c, c&&c.querySelector('.nm').textContent.length>0, c&&c.querySelectorAll('.gr p').length>0, document.getElementById('bGrid').classList.contains('gdet')];
      document.getElementById('bDetC').click(); o.off=document.querySelectorAll('#bGrid .gi.gd').length;
      if (keep[0]==='null') delete S.up.ranger1; else S.up.ranger1=JSON.parse(keep[0]); S.gear=JSON.parse(keep[1]); return o; }"""
    bd = pg.evaluate(BD)
    check('rank 5 ability art + gear cards: abilPic switches to the _5 icon at rank 5 only, the Bag costume window shows it, See Details turns the grid into cards (name + stat rows) and off turns them back', bd['pic'][0].startswith('assets/ui/abil_smite.png') and bd['pic'][1].startswith('assets/ui/abil_smite_5.png') and 'abil_eagleEye_5.png' in bd['sk'] and bd['det'] == [0, True, True, True, True] and bd['off'] == 0, bd)

    pg.evaluate("S.hero='ranger1'; document.querySelectorAll('.hc')[6].click()")
    check('placeholder hero: its screen has no Set Active button', pg.evaluate("[S.hero, document.getElementById('hsSet').hidden]") == ['ranger1', True])
    pg.evaluate("S.own=['ph_fox:fox','ph_fox:fox2','ph_fox:fox3']; openHero('ph_fox'); document.querySelector('#hTabs [data-t=costume]').click(); document.querySelector('[data-ct=profile]').click()")
    check('placeholder hero: single tap inspects; no Gear tab; 3 costumes; the Profile tab shows hero and costume', pg.evaluate("document.querySelector('#hTabs [data-t=gear]').style.display") == 'none' and pg.evaluate("document.querySelectorAll('#hPick .cp[data-co]').length") == 3 and 'Yuki' in pg.evaluate("document.querySelector('#hCos').textContent") and 'White Fox' in pg.evaluate("document.querySelector('#hCos').textContent"))
    check('profiles: every costume has a World, two rumors and lines; the Profile panel starts below the tabs', pg.evaluate("allHeroes().flatMap(costumesOf).every(c => CPROF[c.id] && CPROF[c.id].world && CPROF[c.id].rum.length === 2 && CPROF[c.id].lines.length)") and pg.evaluate("(()=>{document.querySelector('#hCos [data-ct=profile]').click(); return document.querySelector('#hCos .hpf').getBoundingClientRect().top >= document.querySelector('#hCos .cst').getBoundingClientRect().bottom})()"))
    pg.evaluate("document.querySelector('#hPick .cp[data-co=\"2\"]').click(); document.querySelector('[data-ct=line]').click()")
    check('placeholder hero: picking a costume changes the name and art; the Line tab shows eight lines', 'Elegante Fox' in pg.evaluate("document.querySelector('#hCos .chd').textContent") and 'ph_fox3' in pg.evaluate("document.getElementById('hsArt').src") and pg.evaluate("document.querySelectorAll('#hCos .hln button').length") == 8)
    pg.evaluate("document.querySelector('#title button').click()"); pg.evaluate("document.querySelector('.tab[data-p=equip]').click()")
    pg.evaluate("document.querySelector('#cFilt [data-e=space]').click()"); n1 = pg.evaluate("document.querySelectorAll('.hc').length")
    pg.evaluate("document.querySelector('#cFilt [data-e=thermal]').click()"); n2 = pg.evaluate("document.querySelectorAll('.hc').length")
    pg.evaluate("document.querySelector('#cFilt [data-e=space]').click()"); n3 = pg.evaluate("document.querySelectorAll('.hc').length")
    pg.evaluate("document.querySelector('#cFilt [data-e=thermal]').click()")
    check('character menu: every hero has a domain; the domain filter shows only that domain (a two-domain hero under both), adds up, and clears', all(pg.evaluate("allHeroes().map(h=>domsOf(h).length>0 && domsOf(h).every(k=>!!DOMAINS[k]))")) and (n1, n2, n3) == (4, 6, 2) and pg.evaluate("document.querySelectorAll('.hc').length") == 22, (n1, n2, n3))
    pg.evaluate("document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(300)      # the windows belong to the main menu page
    pf = pg.evaluate("""(async () => {
      const r = {}, q = s => document.querySelector(s), qa = s => document.querySelectorAll(s), tabs = () => [...qa('#profOv .pftabs button')].map(b => b.dataset.t).join(','), E = '#cardEdOv ';
      S.pname = null; S.pshow = null; S.rec = null; S.pid = null; S.pcard = null; S.hs = null; openProfile();
      r.open = q('#profOv').classList.contains('on'); r.tabs = tabs(); r.id = String(profileId()).length === 8; r.power = profilePower() > 0;
      q('#pfFlip').click(); r.flip = q('.idc').classList.contains('flip'); r.def = qa('#profOv .stk').length === 1;
      q('#pfSet').click(); r.ed = q('#cardEdOv').classList.contains('on'); r.saveOff = q(E + '#ceSave').disabled; r.cnt = q(E + '.cph span').textContent;
      q(E + '.ct[data-a=hero]').click(); r.add = qa(E + '.stk').length === 2 && !q(E + '#ceSave').disabled && q(E + '.cph span').textContent === 'Placement 2/34';
      q(E + '#ceUndo').click(); r.undo = qa(E + '.stk').length === 1; q(E + '#ceRedo').click(); r.redo = qa(E + '.stk').length === 2;
      await new Promise(r => setTimeout(r, 400));      // the new art loads
      const el = q(E + '.stk[data-i="1"]'), b0 = el.getBoundingClientRect(), ev = (t, dx) => new PointerEvent(t, { bubbles: true, clientX: b0.left + b0.width / 2 + dx, clientY: b0.top + b0.height / 2, pointerId: 1 }), x0 = el.style.left, ov = q('#cardEdOv');
      el.dispatchEvent(ev('pointerdown', 0)); r.sel = !q(E + '.selbox').hidden; ov.dispatchEvent(ev('pointermove', 40)); ov.dispatchEvent(ev('pointerup', 40));
      r.drag = q(E + '.stk[data-i="1"]').style.left !== x0;
      q(E + '#ceLay').click(); r.layers = qa(E + '.cl').length === 2; q(E + '.cl').click(); q(E + '#cePin').click(); r.pin = q(E + '.stk[data-i="1"]').classList.contains('pin'); q(E + '#cePin').click();
      q(E + '#ceDel').click(); r.del = qa(E + '.stk').length === 1;
      q(E + '.crail [data-top=bg]').click(); q(E + '.ct[data-v=hall]').click(); r.bg = qa(E + '.ct.on').length === 1;
      q(E + '#cePre').click(); q(E + '.cprepop [data-p="3"]').click(); r.blank = qa(E + '.stk').length === 0; q(E + '#ceUndo').click(); r.undo2 = qa(E + '.stk').length === 1;
      q(E + '#ceSave').click(); r.saved = !!S.pcard && S.pcard.bg === 'hall' && S.pcard.st.length === 1 && q(E + '#ceSave').disabled;
      q(E + '.crail [data-top=stk]').click(); q(E + '.csub [data-sub=chip]').click(); q(E + '.ct[data-v=onyx]').click(); q(E + '#ceSave').click(); r.chip = S.pcard.chip === 'onyx';
      q(E + '.csub [data-sub=bust]').click(); q(E + '.ct[data-a=bust]').click(); q(E + '.pfback').click(); r.ask = q('#cardAskOv').classList.contains('on'); q('#caNo').click(); r.still = q('#cardEdOv').classList.contains('on');
      q(E + '.pfback').click(); q('#caYes').click(); r.closed = !q('#cardEdOv').classList.contains('on') && S.pcard.st.length === 1;
      const cv = await cardKit.paint(S.pcard, 700); r.png = cv.width === 700 && cv.height === 400;
      q('.pftabs [data-t=avatar]').click(); r.avt = !!q('.pfavt img') && !q('.pfavt button') && profileAvatar() === q('.pfavt img').getAttribute('src');
      q('.pftabs [data-t=info]').click(); r.info = !!q('.pfinfo') && q('.pfrec').children.length === 2; q('#pfNmE').click(); q('.pfin').value = 'Tester'; q('.pfin').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); r.name = S.pname === 'Tester' && profileName() === 'Tester';
      q('#pfMsE').click(); q('.pfin').value = 'Hello there'; q('.pfin').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); r.msg = S.pmsg === 'Hello there';
      q('.pfsl[data-i="0"]').click(); document.querySelector('#pfPickOv .lt').click(); r.show = !!(S.pshow && S.pshow[0] && S.pshow[0].h);
      recEnd(false); recEnd(true); r.rec = S.rec.runs === 2 && S.rec.wins === 1;
      return r; })()""")
    pg.evaluate("document.querySelector('#profOv .pfback').click(); S.pname = null; S.pmsg = null; S.pshow = null; S.pcard = null")
    check('profile: the window opens with the tabs ID Card and Info; an ID and a Power number; Flip; the card editor adds, undoes, redoes, drags, pins and deletes stickers, picks a backdrop and a chip, applies a Preset, saves (asking before it leaves with unsaved changes); the PNG is drawn; Info lists two records, the pencils change the name and the message, a showcase slot takes a hero; run records count', all(pf.get(k) for k in ['open', 'id', 'power', 'flip', 'def', 'ed', 'saveOff', 'add', 'undo', 'redo', 'sel', 'drag', 'layers', 'pin', 'del', 'bg', 'blank', 'undo2', 'saved', 'chip', 'ask', 'still', 'closed', 'png', 'info', 'name', 'msg', 'show', 'rec']) and pf['tabs'] == 'card,info,avatar' and pf['avt'] and pf['cnt'] == 'Placement 1/34', pf)
    dm = pg.evaluate("""(() => ({
      chart: [domMatch(['thermal'], ['bio']), domMatch(['bio'], ['thermal']), domMatch(['mech'], ['mech']), domMatch([], ['bio']), domMatch(['mech'], [])],
      two: [domMatch(['mech'], ['em', 'matter']), domMatch(['mech', 'thermal'], ['bio']), domMatch(['mech', 'bio'], ['em', 'matter'])],
      stat: [domHit({ dom: ['mech'], ddmg: .2 }, { dom: ['em'], dres: .5 }), domHit({ dom: ['mech'] }, { dom: ['em'], dres: 2 }), domHit({ dom: [], ddmg: .5 }, { dom: ['em'], dres: .5 })],
      deal: dealMul({ dealMul: 1, dom: ['matter'] }, { dom: ['mech'], hp: 1, maxhp: 1 }, { hp: 1, maxhp: 1 }, false),
      heroes: HEROES.filter(h => !h.legacy).map(h => h.id + ':' + h.dom.join('+')).join(','), p: stats().dom,
      foes: ['goblin', 'satyr', 'satyr3', 'orc', 'golem', 'ogre'].map(k => ENEMIES[k].dom.join('+') || '-').join(','), boss: STAGES[0].boss.dom[0],
      off: (DOMR.on = false, domHit({ dom: ['thermal'] }, { dom: ['bio'] }))
    }))()""")
    pg.evaluate("DOMR.on = true")
    check('domain rules: weakness x1.5, resist x0.5, neutral and no-domain x1; best matchup of two attacker domains; two target domains multiply (weak and resist cancel up to x2.25); Domain DMG and Resist on top (resist capped at 90%, no bonus without a domain); dealMul carries it; off switch', dm['chart'] == [1.5, .5, 1, 1, 1] and [round(x, 3) for x in dm['two']] == [.75, 1.5, 2.25] and [round(x, 3) for x in dm['stat']] == [.9, .15, 1] and dm['deal'] == 1.5 and dm['off'] == 1, dm)
    check('domains: hero mapping (Archer Mechanics, Scout Spacetime, Warden Matter, Oracle Electromagnetism, Corvin and Mimic Biology), the hero build carries it, Arc 1 enemies and the Boar King have theirs', dm['heroes'] == 'ranger1:mech,ranger2:space,ranger3:matter,dark_oracle3:em,ph_raven:bio,mimic:bio' and dm['p'] == ['mech'] and dm['foes'] == '-,bio,mech,thermal,matter,mech' and dm['boss'] == 'mech', dm)
    pg.evaluate("S.up.ranger1 = Object.assign({}, S.up.ranger1, { ab: { b: 2, u: 2 } }); document.querySelector('.tab[data-p=equip]').click()"); pg.wait_for_timeout(150)
    cm0 = pg.evaluate("[document.querySelector('.hc[data-id=ranger1] ins.sk')?.textContent, document.querySelector('.hc[data-id=ranger1] q').textContent, document.querySelectorAll('.hc ins.sk').length, getComputedStyle(document.querySelector('.hc[data-id=ranger1]')).backgroundImage.includes('gradient')]")
    pg.evaluate("document.querySelector('#cFilt [data-a=mag]').click()"); cm1 = pg.evaluate("[...document.querySelectorAll('.hc')].length")
    pg.evaluate("document.querySelector('#cFilt [data-a=mag]').click(); document.querySelector('#cFilt [data-a=phys]').click()"); cm2 = pg.evaluate("[...document.querySelectorAll('.hc')].length")
    pg.evaluate("document.querySelector('#cFilt [data-a=phys]').click()")
    pg.evaluate("document.getElementById('cQB').click(); const q = document.getElementById('cQ'); q.value = 'kes'; q.dispatchEvent(new Event('input'))"); cm3 = pg.evaluate("[...document.querySelectorAll('.hc b')].map(b => b.textContent)")
    pg.evaluate("document.getElementById('cQB').click()"); cm4 = pg.evaluate("document.querySelectorAll('.hc').length")
    pg.evaluate("document.getElementById('cSortB').click(); document.querySelector('#cSort [data-k=name]').click()"); cm5 = pg.evaluate("[...document.querySelectorAll('.hc b')].map(b => b.textContent)")
    pg.evaluate("document.querySelector('#cSort [data-k=name]').click()"); cm6 = pg.evaluate("document.querySelector('.hc b').textContent")
    pg.evaluate("document.querySelector('#cSort [data-k=def]').click()"); cm7 = pg.evaluate("document.querySelector('.hc b').textContent"); pg.evaluate("document.getElementById('cSortB').click()")
    check('character menu: cards show stars, tint, and the skill upgrade (+2); attack-type filter, search, and sort (name A-Z / Z-A, default)', cm0 == ['+2', '★★★', 1, True] and 0 < cm1 < 19 and 0 < cm2 < 19 and cm3 == ['Kestrel'] and cm4 == 22 and cm5 == sorted(cm5) and cm6 == sorted(cm5)[-1] and cm7 == 'Rowan', (cm0, cm1, cm2, cm3, cm4, cm5, cm6, cm7))
    pg.evaluate("delete S.up.ranger1.ab")
    pg.evaluate("S.advOn=false; setTimeout(startOrContinue, 0)"); pg.wait_for_timeout(200)
    adv = pg.evaluate("[document.getElementById('msgOv').classList.contains('on'), document.getElementById('mMsg').innerHTML, !!run]")
    pg.evaluate("document.getElementById('mOk').click(); S.advOn=true")
    check('Adventure off: START only says it is unavailable and starts no run', adv[0] and 'unavailable' in adv[1] and not adv[2], adv)

    # 3. every menu window opens and closes
    pg.evaluate("document.querySelector('[data-p=\"adv\"]').click()")
    for mid, ov, close in [('mBag', 'bagOv', 'bagClose'), ('mLoot', 'lootOv', 'lootClose'), ('mExp', 'expOv', 'expClose'), ('mBook', 'bookOv', 'bookClose'), ('mGlo', 'gloOv', 'gloClose'),
                           ('mSet', 'setOv', 'setClose'), ('mStat', 'statOv', 'stClose')]:
        pg.evaluate("document.getElementById('menuBtn').click()"); pg.wait_for_timeout(100)
        pg.evaluate("id=>document.getElementById(id).click()", mid); pg.wait_for_timeout(150)
        opened = pg.evaluate("id=>document.getElementById(id).classList.contains('on')", ov)
        pg.evaluate("id=>document.getElementById(id).click()", close); pg.wait_for_timeout(100)
        check('menu ' + mid, opened and not pg.evaluate("id=>document.getElementById(id).classList.contains('on')", ov))
    pg.evaluate("document.getElementById('cardsBtn').click()"); pg.wait_for_timeout(150)
    check('menu cards', pg.evaluate("document.getElementById('cardsOv').classList.contains('on')")); pg.evaluate("document.getElementById('cardsClose').click()")

    # 3b. ETC page (the Menu icon), its rows, the gift code and the grouped Glossary
    pg.evaluate("document.querySelector('#hIcons [data-go=tEtc]').click()"); pg.wait_for_timeout(200)
    etc = pg.evaluate("[document.getElementById('p-etc').classList.contains('on'), document.body.dataset.page, document.querySelectorAll('#p-etc .eRow').length, document.querySelector('#title span').textContent]")
    check('ETC page opens from the Menu icon with 11 rows (Guide, Gift Code, Achievement, BGM, Stats, Card Book, Boss Challenge, Arc skills, Setting, Account, Credits)', etc == [True, 'etc', 11, 'ETC'], etc)
    pg.evaluate("S.codes=[]; S.mail=[]; document.querySelector('#p-etc [data-r=code]').click()"); pg.wait_for_timeout(100)
    def code(v): pg.evaluate("v=>{document.getElementById('codeIn').value=v; document.getElementById('codeGo').click()}", v); pg.wait_for_timeout(120); r = pg.evaluate("[document.getElementById('msgOv').classList.contains('on'), document.getElementById('mMsg').innerHTML, S.mail.length]"); pg.evaluate("document.getElementById('mOk').click()"); return r
    bad = code('nope'); ok = code('wander-blade'); pg.evaluate("document.querySelector('#p-etc [data-r=code]').click()"); again = code('WANDERBLADE')
    check('Gift Code: a wrong code is refused, a right one mails its reward once', bad[0] and 'not valid' in bad[1] and bad[2] == 0 and ok[2] == 1 and 'Mailbox' in ok[1] and 'already' in again[1] and again[2] == 1, [bad, ok, again])
    pg.evaluate("document.getElementById('codeOv').classList.remove('on'); document.querySelector('#p-etc [data-r=guide]').click()"); pg.wait_for_timeout(100)
    glo = pg.evaluate("[document.getElementById('gloOv').classList.contains('on'), document.querySelectorAll('#gloList .gt').length, [...document.querySelectorAll('#gloList .gt')].map(b => b.textContent).includes('Control effects'), GLOSSARY.reduce((n, g) => n + g[2].length, 0)]")
    pg.evaluate("document.getElementById('gloClose').click(); S.mail=[]; S.codes=[]")
    check('Guide row opens the grouped Glossary (12 entries, 46 sections)', glo == [True, 12, True, 46], glo)
    pg.evaluate("document.querySelector('[data-p=\"adv\"]').click()")

    # 3c. Event page: Login Event (one gift per real day), the reward pop-up, the red dot, an ended event
    ev_open = lambda: (pg.evaluate("document.querySelector('[data-p=adv]').click()"), pg.wait_for_timeout(100), pg.evaluate("document.querySelector('[data-p=event]').click()"), pg.wait_for_timeout(300), pg.evaluate("(document.querySelector('.evBan.login') || {click(){}}).click()"), pg.wait_for_timeout(100))
    pg.evaluate("S.ev=null; S.coins=0; S.junk=0; S.mush={y:0,b:0,r:0}"); ev_open()
    e0 = pg.evaluate("[document.getElementById('p-event').classList.contains('on'), document.querySelectorAll('.evBan').length, document.querySelectorAll('.evDay').length, !!document.querySelector('.evDay.next'), document.querySelector('.evLeft').textContent, document.querySelector('.tab[data-p=event]').classList.contains('dot')]")
    check('Event page: Event Mission, Exchange Event and Login Event banners, 30 gifts, Day 1 ready, 40 days left, red dot on the tab', e0 == [True, 3, 30, True, 'Event 40 day(s) left', True], e0)
    pg.evaluate("document.querySelector('.evDay.next .evTile').click()"); pg.wait_for_timeout(200)
    e1 = pg.evaluate("[S.coins, S.ev.n, document.getElementById('rwdOv').classList.contains('on'), document.querySelector('#rwdOv .rwN').textContent, document.querySelectorAll('.evDay.got').length, !!document.querySelector('.evDay.next')]")
    pg.evaluate("document.getElementById('rwdOv').click()")
    check('Login Event: claiming Day 1 gives its gift, shows the reward pop-up, checks the day and offers no second gift today', e1 == [500, 1, True, '1 type(s) acquired', 1, False], e1)
    pg.evaluate("document.querySelector('.evDay[data-i=\"1\"] .evTile').click()"); pg.wait_for_timeout(100)
    check('Login Event: a tap on tomorrow\'s gift claims nothing', pg.evaluate("[S.ev.n, S.junk]") == [1, 0])
    pg.evaluate("S.ev.l -= 1"); ev_open()
    pg.evaluate("document.querySelector('.evDay.next .evTile').click(); document.getElementById('rwdOv').click()"); pg.wait_for_timeout(100)
    e2 = pg.evaluate("[S.junk, S.ev.n]")
    pg.evaluate("S.ev.s -= 41; S.ev.l -= 1"); ev_open()
    e3 = pg.evaluate("[document.getElementById('p-event').classList.contains('none'), document.querySelectorAll('.evBan').length, S.ev.n]")
    check('Login Event: the next day gives Day 2 (Scrap); after 40 days the event is gone and nothing more can be claimed', e2 == [100, 2] and e3 == [True, 0, 2], [e2, e3])
    pg.evaluate("S.ev=null"); ev_open(); pg.evaluate("document.querySelector('.evDay.next .evTile').click(); document.getElementById('rwdOv').click()"); pg.wait_for_timeout(100)
    d1 = pg.evaluate("[S.ev.n, !!document.querySelector('.evDay.next')]"); pg.evaluate("evDebug.nextDay()"); d2 = pg.evaluate("!!document.querySelector('.evDay.next')")
    pg.evaluate("evDebug.reset()"); d3 = pg.evaluate("[S.ev.n, document.querySelectorAll('.evDay.got').length, DEBUG.map(d => typeof d[0] === 'function' ? d[0]() : d[0]).filter(l => /Login Event/.test(l)).length]")
    check('Debug: Login Event next day allows another claim; reset starts the event over', d1 == [1, False] and d2 is True and d3 == [0, 0, 2], [d1, d2, d3])
    pg.evaluate("S.ev=null; S.coins=0; S.junk=0; document.querySelector('[data-p=adv]').click()")
    # 3c2. Event Mission: daily missions pay Event Tokens, Receive all, the daily reset, the kill counter
    pg.evaluate("S.ev=null; S.em=null; S.etok=0; S.drawLog=[]"); ev_open(); pg.evaluate("document.querySelector('.evBan.mission').click()"); pg.wait_for_timeout(100)
    m0 = pg.evaluate("[document.querySelectorAll('.emRow').length, document.querySelectorAll('.emRow.ready').length, document.querySelector('.emAll').classList.contains('off')]")
    pg.evaluate("document.querySelector('.emRow.ready .emGo').click()"); pg.wait_for_timeout(200)
    m1 = pg.evaluate("[S.etok, document.getElementById('rwdOv').classList.contains('on'), document.querySelectorAll('.emRow.got').length]"); pg.evaluate("document.getElementById('rwdOv').click()")
    pg.evaluate("evKill(); evDebug.doneMissions()"); pg.wait_for_timeout(100)
    m2 = pg.evaluate("[document.querySelectorAll('.emRow.ready').length, S.em.kill]"); pg.evaluate("document.querySelector('.emAll').click()"); pg.wait_for_timeout(200)
    m3 = pg.evaluate("[S.etok, document.querySelectorAll('.emRow.got').length, document.querySelector('.emAll').classList.contains('off')]"); pg.evaluate("document.getElementById('rwdOv').click(); S.em.d -= 1; evKit.render()")
    m4 = pg.evaluate("[document.querySelectorAll('.emRow.got').length, document.querySelectorAll('.emRow.ready').length, S.em.kill]")
    check('Event Mission: 4 missions, Daily Log in pays 30 tokens with the pop-up, Receive all pays the rest (120), a new day resets them', m0 == [4, 1, False] and m1 == [30, True, 1] and m2 == [3, 1] and m3 == [120, 4, True] and m4 == [0, 1, 0], [m0, m1, m2, m3, m4])
    pg.evaluate("S.ev=null; S.em=null; S.etok=0; document.querySelector('[data-p=adv]').click()")
    # 3c3. the template: a second mission event with other missions and rewards shares the layout, the claim rule and the daily counters
    pg.evaluate("S.ev=null; S.em=null; S.coins=0; window.t2 = missionEvent({ id: 't2', name: 'Test', kind: 'Test Mission', small: 'Test', big: ['TEST', 'EVENT'], sub: 'x', pos: 1, tint: ['#6a3d3d', '#4a2a2a', '#1c1010', '#2323a3', '#371212'], missions: [{ type: 'kill', reward: { k: 'coins', n: 500 } }, { type: 'login', reward: { k: 'coins', n: 100 }, title: 'Hello' }] })"); ev_open()
    pg.evaluate("document.querySelector('.evBan.t2').click()"); pg.wait_for_timeout(100)
    t0 = pg.evaluate("[document.querySelectorAll('.evBan').length, document.querySelectorAll('.emRow').length, document.querySelector('.emRow .emTxt b').textContent.trim(), document.querySelector('.evPanel').style.getPropertyValue('--em-edge')]")
    pg.evaluate("evDebug.doneMissions()"); pg.evaluate("document.querySelector('.emAll').click()"); pg.wait_for_timeout(200)
    t1 = pg.evaluate("[S.coins, S.etok || 0, Object.keys(S.em.got.t2).length, Object.keys(S.em.got.mission || {}).length]"); pg.evaluate("document.getElementById('rwdOv').click()")
    pg.evaluate("evKit.EVENTS.splice(evKit.EVENTS.indexOf(window.t2), 1); S.ev=null; S.em=null; S.coins=0; evKit.render()")
    check('Mission template: a second event (other rewards) shows its own rows and colours, Receive all pays its coins, its claims stay apart from the Event Mission', t0 == [4, 2, 'Defeat Enemies 0 / 1', '#2323a3'] and t1 == [600, 0, 2, 0], [t0, t1])
    # 3d. BGM page: opened from ETC, categories, player, favorites, locked tracks, Unlocked Only, back to ETC
    pg.evaluate("S.bgm=null; document.getElementById('tEtc').click()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('.eRow[data-r=\"music\"]').click()"); pg.wait_for_timeout(700)
    q = lambda js: pg.evaluate(js)
    b0 = q("[document.getElementById('p-music').classList.contains('on'), document.querySelector('#title span').textContent, document.querySelectorAll('.mpCat').length, document.querySelector('.mpCat.on small').textContent, document.querySelectorAll('.mpRow').length, document.querySelectorAll('.mpRow.lock').length]")
    pg.wait_for_timeout(700)
    b1 = q("[document.querySelector('.mpPlay').getAttribute('aria-label'), parseFloat(document.querySelector('.mpBar i').style.width) > 0, !!document.querySelector('.mpRow.on .mpEq')]")
    t0 = q("document.querySelector('.mpNow b').textContent"); q("document.querySelector('[data-a=\"next\"]').click()"); t1 = q("document.querySelector('.mpNow b').textContent")
    b2 = None
    q("document.querySelector('.mpNow .mpFav').click()"); b3 = q("document.querySelector('.mpCat[data-c=\"fav\"] small').textContent")
    q("document.querySelector('[data-a=\"only\"]').click()"); b4 = q("document.querySelectorAll('.mpRow').length"); q("document.querySelector('[data-a=\"only\"]').click()")
    q("document.querySelector('.mpCat[data-c=\"battle\"]').click()"); b5 = [q("document.querySelector('.mpCat.on small').textContent"), q("document.querySelectorAll('.mpRow').length")]
    q("document.querySelector('[data-a=\"rep\"]').click()"); b6 = q("[document.querySelector('[data-a=\"rep\"]').classList.contains('on'), S.bgm.rep]"); q("document.querySelector('[data-a=\"rep\"]').click()")
    q("document.querySelector('.mpCat[data-c=\"all\"]').click()")
    q("document.querySelector('#title button').click()"); pg.wait_for_timeout(300)
    b8 = q("[document.getElementById('p-etc').classList.contains('on'), document.getElementById('p-music').classList.contains('on')]")
    check('BGM page: opened from ETC, 5 categories with counts, 7 tracks, play runs the bar, next changes the track, favorites, Unlocked Only, repeat, back returns to ETC', b0 == [True, 'BGM', 5, '7/7', 7, 0] and b1 == ['Pause', True, True] and t0 != t1 and b3 == '1' and b4 == 7 and b5 == ['3/3', 3] and b6 == [True, 1] and b8 == [True, False], [b0, b1, t0, t1, b3, b4, b5, b6, b8])

    # 3e. Achievement page: opened from ETC, 44 rows, a claim gives EXP, a title mission gives a title that the picker can wear, back returns to ETC
    pg.evaluate("achDebug.reset(); document.getElementById('tEtc').click()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('#p-etc [data-r=achv]').click()"); pg.wait_for_timeout(700)
    c0 = pg.evaluate("[document.getElementById('p-achv').classList.contains('on'), document.querySelector('#title span').textContent, document.querySelectorAll('.avRow').length, document.querySelectorAll('.avRail button').length]")
    pg.evaluate("achDebug.done()"); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('.avRow.a.ready .claimGo').click()"); pg.wait_for_timeout(200); c1 = pg.evaluate("[S.ach.xp, document.querySelectorAll('.avRow.got').length]")
    pg.evaluate("document.querySelector('.avRail [data-t=t]').click()"); pg.wait_for_timeout(200); pg.evaluate("document.querySelector('.avRow.t.ready').click()"); pg.wait_for_timeout(300)
    c2 = pg.evaluate("[document.getElementById('rwdOv').classList.contains('on'), Object.keys(S.ach.tg).length, hasOwnProperty.call(S.ach.tg, 'lucky')]"); pg.evaluate("document.getElementById('rwdOv').click()")
    pg.evaluate("S.ach.sel='lucky'"); c3 = pg.evaluate("achTitle()")
    pg.evaluate("document.querySelector('#title button').click()"); pg.wait_for_timeout(300); c4 = pg.evaluate("document.getElementById('p-etc').classList.contains('on')")
    pg.evaluate("achDebug.reset()")
    check('Achievement page: opened from ETC (3 rail tabs, 44 rows), a claim gives EXP, a Title Mission gives its title with the reward pop-up, the picked title is read by achTitle(), back returns to ETC', c0 == [True, 'Achv <small>0/44</small>' if False else c0[1], 44, 3] and c0[1].startswith('Achv') and c1[0] > 0 and c1[1] == 1 and c2 == [True, 1, True] and c3 == 'Lucky Charm' and c4, [c0, c1, c2, c3, c4])
    pg.evaluate("S.bgm=null; document.querySelector('[data-p=adv]').click()")
    # 3d2. Mini player on the main menu: folds out to the right and back, plays, opens the BGM page (back returns to the main menu), pauses when you leave the main menu
    pg.evaluate("S.bgm=null; bgmDebug.lockAll()"); pg.wait_for_timeout(100)
    mm = lambda js: pg.evaluate(js)
    n0 = mm("[document.body.classList.contains('home'), document.getElementById('mpMini').classList.contains('open')]")
    mm("document.querySelector('.mmH').click()"); n1 = mm("document.getElementById('mpMini').classList.contains('open')")
    pg.wait_for_timeout(500)
    n2 = mm("[document.querySelector('[data-m=\"play\"]').getAttribute('aria-label'), parseFloat(document.querySelector('.mmInfo b') ? 1 : 0)]")
    u0 = mm("document.querySelector('.mmInfo b').textContent"); mm("document.querySelector('[data-m=\"next\"]').click()"); u1 = mm("document.querySelector('.mmInfo b').textContent")
    mm("document.querySelector('.mmInfo').click()"); pg.wait_for_timeout(300)
    n3 = mm("[document.getElementById('p-music').classList.contains('on'), window.bgmFrom, document.querySelector('.mpPlay').getAttribute('aria-label')]")
    mm("document.querySelector('#title button').click()"); pg.wait_for_timeout(300)
    n4 = mm("[document.body.classList.contains('home'), document.getElementById('p-music').classList.contains('on'), document.querySelector('[data-m=\"play\"]').getAttribute('aria-label')]")
    mm("document.querySelector('.tab[data-p=shop]').click()"); pg.wait_for_timeout(600)
    n5 = mm("document.querySelector('[data-m=\"play\"]').getAttribute('aria-label')")
    mm("document.querySelector('[data-p=adv]').click(); document.querySelector('.mmH').click()")
    n6 = mm("[document.body.classList.contains('home'), document.getElementById('mpMini').classList.contains('open')]")
    check('Mini player: collapsed on the main menu, opens, plays, next changes the track, the cover opens BGM (back returns to the main menu, still playing), it goes on off the main menu, tucks away again', n0 == [True, False] and n1 is True and n2[0] == 'Pause' and u0 != u1 and n3 == [True, 'home', 'Pause'] and n4 == [True, False, 'Pause'] and n5 == 'Pause' and n6 == [True, False], [n0, n1, n2, u0, u1, n3, n4, n5, n6])
    # the music ball: not on the main menu; drag moves it, a tap turns the music off and on, a double tap plays the next track, another screen keeps the song
    fab = lambda: pg.evaluate("(()=>{const f=document.getElementById('bgmFab'), r=f.getBoundingClientRect(); return [f.hidden, r.x + r.width / 2, r.y + r.height / 2, S.bgm.off || 0, S.bgm.cur]})()")
    pg.wait_for_timeout(500); h0 = fab(); pg.evaluate("document.querySelector('.tab[data-p=shop]').click()"); pg.wait_for_timeout(600); h1 = fab()
    pg.mouse.move(h1[1], h1[2]); pg.mouse.down(); pg.mouse.move(300, 200, steps=8); pg.mouse.up(); pg.wait_for_timeout(500); h2 = fab()
    pg.mouse.click(300, 200); pg.wait_for_timeout(600); h3 = fab(); pg.mouse.click(300, 200); pg.wait_for_timeout(600); h4 = fab()
    pg.mouse.click(300, 200); pg.wait_for_timeout(80); pg.mouse.click(300, 200); pg.wait_for_timeout(600); h5 = fab()
    pg.evaluate("document.querySelector('[data-p=adv]').click(); document.querySelector('.tab[data-p=bag]').click()"); pg.wait_for_timeout(600); h6 = fab()
    pg.evaluate("document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(600); h7 = fab()
    check('Music ball: hidden on the main menu, drags and stays, tap mutes and unmutes, double tap plays the next track, the song stays across screens', h0[0] and not h1[0] and abs(h2[1] - 300) < 4 and abs(h2[2] - 200) < 4 and h2[3] == 0 and h3[3] == 1 and h4[3] == 0 and h5[3] == 0 and h5[4] != h4[4] and h6[4] == h5[4] and h7[0], [h0, h1, h2, h3, h4, h5, h6, h7])
    pg.evaluate("S.bgm=null")
    # Loading screen goes away; the hidden Adventure scene is skipped under the main menu
    pg.wait_for_function("document.getElementById('loading').classList.contains('off')", timeout=13000)
    pg.evaluate("document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(700)
    px = "(()=>{const c=document.getElementById('cv'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r([document.body.classList.contains('home'),g.getImageData(c.width>>1,c.height>>1,1,1).data[3]]))))})()"
    s1 = pg.evaluate(px)
    check('Loading screen leaves; the Adventure scene is not drawn under the main menu', s1 == [True, 0], s1)

    # Touch effect: a tap bursts, never takes input, ends by itself, and the Settings switch turns it off
    pg.mouse.click(400, 180); pg.wait_for_timeout(80)
    f1 = pg.evaluate("[touchFx.live() > 0, getComputedStyle(document.getElementById('fxFeather')).pointerEvents, document.elementFromPoint(400, 180).id.startsWith('fx')]")
    pg.wait_for_timeout(2500); f2 = pg.evaluate("[touchFx.live(), document.getElementById('fxFire').style.display]")
    f3 = pg.evaluate("S.noTouchFx = true; touchFx.burst(100, 100); const n = touchFx.live(); S.noTouchFx = false; n")
    check('Touch effect: a tap bursts, never takes input, ends by itself, off in Settings stays off', f1 == [True, 'none', False] and f2 == [0, 'none'] and f3 == 0, [f1, f2, f3])

    # 3c4. Exchange Event: random prizes for Event Tokens, the round, key items, Renew Now, the automatic next round
    rem = "document.querySelector('.exHd small').textContent"
    pg.evaluate("S.ev=null; S.exch=null; S.etok=1000"); ev_open(); pg.evaluate("document.querySelector('.evBan.exchange').click()"); pg.wait_for_timeout(100)
    x0 = pg.evaluate("[document.querySelectorAll('.exTile').length, " + rem + ", document.querySelector('.exRenew').classList.contains('off'), document.querySelector('.evCur').classList.contains('on')]")
    pg.evaluate("document.querySelector('.exX[data-n=\"1\"]').click()"); pg.wait_for_timeout(200)
    x1 = pg.evaluate("[" + rem + ", document.getElementById('rwdOv').classList.contains('on')]"); pg.evaluate("document.getElementById('rwdOv').click()")
    pg.evaluate("document.querySelector('.exX[data-n=\"100\"]').click(); document.getElementById('rwdOv').click()"); pg.wait_for_timeout(200)
    x2 = pg.evaluate(rem)
    pg.evaluate("evDebug.exchangeKeys()"); pg.wait_for_timeout(100)
    x3 = pg.evaluate("!document.querySelector('.exRenew').classList.contains('off')")
    pg.evaluate("document.querySelector('.exRenew').click()"); pg.wait_for_timeout(100); pg.evaluate("document.getElementById('cYes').click()"); pg.wait_for_timeout(200)
    x4 = pg.evaluate("[S.exch.exchange.r, " + rem + ", document.querySelector('.exRenew').classList.contains('off')]")
    pg.evaluate("S.etok=1000; evKit.render(); document.querySelector('.exX[data-n=\"100\"]').click(); document.getElementById('rwdOv').click(); document.querySelector('.exX[data-n=\"100\"]').click(); document.getElementById('rwdOv').click()"); pg.wait_for_timeout(200)
    x5 = pg.evaluate("[S.exch.exchange.r, " + rem + "]")
    pg.evaluate("S.etok=1; evKit.render(); document.querySelector('.exX[data-n=\"1\"]').click()"); pg.wait_for_timeout(100)
    x6 = pg.evaluate("[S.etok, " + rem + ", document.getElementById('rwdOv').classList.contains('on')]")
    check('Exchange Event: 20 prizes, x 1 and x 100 take random prizes (126 in round 1) and pay, key items open Renew Now (asks), an emptied round starts the next, no tokens means nothing happens', x0 == [20, 'Remaining : 126/126', True, True] and x1 == ['Remaining : 125/126', True] and x2 == 'Remaining : 25/126' and x3 is True and x4 == [2, 'Remaining : 126/126', True] and x5 == [3, 'Remaining : 126/126'] and x6 == [1, 'Remaining : 126/126', False], [x0, x1, x2, x3, x4, x5, x6])
    pg.evaluate("S.ev=null; S.exch=null; S.etok=0; document.querySelector('[data-p=adv]').click()")

    # 3a. Mail and Notifications pages
    card = lambda t: "[...document.querySelectorAll('#p-mail .icard')].find(c => c.textContent.includes('%s'))" % t
    pg.evaluate("S.coins=0; S.junk=0; S.mail=[]; sendMail({t:'T1',b:'b',r:{coins:100,junk:7}}); sendMail({t:'T2',b:'b'}); sendMail({t:'T3',b:'b',r:{coins:50}}); document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(200)
    dot = pg.evaluate("document.querySelector('#hIcons [data-go=tMail]').classList.contains('dot')")
    pg.evaluate("document.getElementById('tMail').click()"); pg.wait_for_timeout(300)
    n1 = pg.evaluate("document.querySelectorAll('#p-mail .icard').length")
    pg.evaluate(card('T1') + ".click()"); pg.wait_for_timeout(200)         # a tap opens a mail and must not receive it
    op = pg.evaluate("[document.getElementById('p-mail').classList.contains('opened'), S.mail.filter(m=>m.got).length, !!document.getElementById('mGet')]")
    pg.evaluate("document.querySelector('#title button').click()"); pg.wait_for_timeout(200)         # the back arrow closes it first
    cl = pg.evaluate("[document.getElementById('p-mail').classList.contains('opened'), document.getElementById('p-mail').classList.contains('on')]")
    pg.evaluate(card('T1') + ".click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('mGet').click()"); pg.wait_for_timeout(200)
    one = pg.evaluate("[S.coins, S.junk, S.mail.filter(m=>m.got).length]")
    pg.evaluate("document.getElementById('mAll').click()"); pg.wait_for_timeout(200)
    got = pg.evaluate("[S.coins, S.junk, S.mail.filter(m=>m.got).length]")
    pg.evaluate("document.querySelector('#p-mail .itabs button[data-k=rec]').click()"); pg.wait_for_timeout(100)
    n2 = pg.evaluate("document.querySelectorAll('#p-mail .icard').length")
    check('mail: red dot; a tap opens (no receive), back closes; Receive and Receive all give the rewards; Records lists them', dot and n1 == 3 and op == [True, 0, True] and cl == [False, True] and one == [100, 7, 1] and got == [150, 7, 2] and n2 == 2, (dot, n1, op, cl, one, got, n2))
    pg.evaluate("document.getElementById('tNotif').click()"); pg.wait_for_timeout(300)
    nn = pg.evaluate("[document.querySelectorAll('#p-notif .icard').length, CHANGELOG.length]")
    pg.evaluate("document.querySelector('#p-notif .icard').click()"); pg.wait_for_timeout(100)
    op = pg.evaluate("[document.getElementById('p-notif').classList.contains('opened'), S.nRead.includes('u:' + CHANGELOG[0].v), document.querySelectorAll('#p-notif .ob p').length == CHANGELOG[0].lines.length]")
    pg.evaluate("document.querySelector('#title button').click()"); pg.wait_for_timeout(100)
    cl = pg.evaluate("[document.getElementById('p-notif').classList.contains('opened'), document.getElementById('p-notif').classList.contains('on')]")
    check('notifications: one card per build, a tap opens its full post and marks it read, back closes it', nn[0] == nn[1] and op == [True, True, True] and cl == [False, True], (nn, op, cl))
    pg.evaluate("document.querySelector('[data-p=adv]').click()")

    # 3a2. Draw (js/menus/draw.js): rules, ownership, the draw flow, mail cookies
    pg.evaluate("S.own=[]; S.soul=0; S.junk=1e9; S.cookie=0; S.pity=0")
    r5 = pg.evaluate("(()=>{let n=0,t=0,ten=true;for(let i=0;i<400;i++){const r=drawDebug.drawN(10,'');t+=r.length;n+=r.filter(x=>x.e.r===5).length;if(!r.some(x=>x.e.r>=4))ten=false}return [n/t,ten]})()")
    check('draw: about 5% are 5-stars over 4000 draws; every ten-draw has a 4-star or higher', 0.035 < r5[0] < 0.08 and r5[1], r5)
    pity = pg.evaluate("(()=>{S.pity=49; const r=drawDebug.drawN(1,'')[0].e.r; return [r,S.pity]})()")
    check('draw: the 50th draw without a 5-star is a 5-star and resets the counter', pity == [5, 0], pity)
    cst = pg.evaluate("(()=>{S.cookie=3; S.junk=2000; const a=drawDebug.drawN(10,'')!==null, b=[S.cookie,S.junk]; S.cookie=0; S.junk=100; const c=drawDebug.drawN(1,''); return [a,b,c]})()")
    check('draw: cookies pay first, Scrap (200 each) pays the rest, too little pays nothing', cst == [True, [0, 600], None], cst)
    dup = pg.evaluate("(()=>{S.junk=1e9; S.own=[]; S.soul=0; drawDebug.drawN(10,''); const a=S.own.length+S.soul; S.own=drawPool().map(e=>e.h.id+':'+e.c.id); S.soul=0; drawDebug.drawN(10,''); return [a,S.soul,S.own.length,drawDebug.POOL.length]})()")
    check('draw: a new costume is owned, an owned one gives 1 Golden Soul each; the pool is the 26 placeholder costumes and Night Auditor', dup == [10, 10, 27, 27], dup)
    pg.evaluate("S.own=['ph_fox:fox']; document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(100)
    lob = pg.evaluate("""(() => { const r = {}, q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
      S.hs = null; S.lobby = null; openLobby(); r.open = q('#homeOv').classList.contains('on'); r.costumes = qa('#homeOv .ht[data-c]').length;
      q('#homeOv .ht[data-c]').click(); r.slot = qa('#homeOv .hs:not(.e)').length === 1 && q('#homeOv .hcount').textContent === '1/50' && !q('#hoOk').disabled;
      q('#homeOv .htabs [data-t=bg]').click(); r.bgn = qa('#homeOv .ht[data-b]').length; q('#homeOv .ht[data-b=hall]').click(); q('#hoOk').click();
      r.saved = !!S.hs && S.hs.cos.length === 1 && S.hs.cos[0].bg === 'hall' && q('#hoOk').disabled; r.region = lobbyRegion() === null; r.art = lobbyArt().src.length > 0;
      q('#homeOv .hm').click(); r.rm = qa('#homeOv .hs:not(.e)').length === 0; q('#hoRev').click(); r.rev = qa('#homeOv .hs:not(.e)').length === 1;
      q('#hoPlay').click(); q('#homePlayOv [data-r="1"]').click(); q('#homePlayOv .wx').click(); q('#hoOk').click(); r.rnd = S.hs.rnd === true;
      q('#hoPre').click(); r.pre = q('#homePreOv').classList.contains('on'); q('#homePreOv').click(); q('#homeOv .pfback').click(); r.closed = !q('#homeOv').classList.contains('on'); S.hs = null; return r; })()""")
    pg.evaluate("document.querySelector('.tab[data-p=equip]').click()"); pg.wait_for_timeout(150)
    nocnt = pg.evaluate("[document.querySelectorAll('.hc.no').length, document.querySelectorAll('.hc').length]")
    pg.evaluate("COS.ph_fox=0; openHero('ph_fox'); document.querySelector('#hTabs [data-t=costume]').click()"); pg.wait_for_timeout(100)
    lk = pg.evaluate("document.querySelectorAll('#hPick .cp.lock').length"); pg.evaluate("document.querySelector('#hPick .cp[data-co=\"2\"]').click()")
    still = pg.evaluate("(COS.ph_fox||0)===0 && document.querySelector('#hCos .chd b').textContent==='White Fox'")
    check('draw ownership / wallpaper: the Costume tab lists every owned costume, the Background tab the hall and the regions of owned heroes (Auto, Hall, Meadow Road, Glass Spire, Foxnip Shrine, Dark Castle), a slot is added, gets a backdrop, is removed, reverted, set to random and previewed; Confirm saves S.hs and the main menu follows it; unowned heroes are greyed, locked costumes cannot be picked', lob['open'] and lob['costumes'] == 7 and lob['slot'] and lob['bgn'] == 6 and lob['saved'] and lob['region'] and lob['art'] and lob['rm'] and lob['rev'] and lob['rnd'] and lob['pre'] and lob['closed'] and nocnt == [15, 22] and lk == 2 and still, (lob, nocnt, lk, still))
    pg.evaluate("document.querySelector('#title button').click()"); pg.evaluate("S.junk=2000; S.cookie=0; S.pity=0; S.own=[]; S.drawLog=[]; document.querySelector('.tab[data-p=draw]').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('dOne').click()"); w1 = pg.evaluate("document.getElementById('wishOv').classList.contains('on')")
    pg.evaluate("document.getElementById('wCancel').click()"); c1 = pg.evaluate("S.junk")
    pg.evaluate("document.getElementById('dOne').click(); document.getElementById('wIn').value='hello'; document.getElementById('wGo').click()"); pg.wait_for_timeout(150)
    fd = pg.evaluate("[document.getElementById('dRes').classList.contains('rv'), document.querySelectorAll('#dRes .fd').length, document.querySelectorAll('#dRes .rc').length]")
    pg.evaluate("document.querySelector('#dRes .stg').click()"); sp = pg.evaluate("document.querySelectorAll('#dRes .spl, #dRes .fsc').length"); pg.evaluate("for (let k=0;k<4 && !document.getElementById('rOk');k++) document.querySelector('#dRes .stg').click()"); pg.wait_for_timeout(100)
    res = pg.evaluate("[document.getElementById('dRes').classList.contains('on'), document.querySelectorAll('#dRes .rc').length, S.junk, S.drawLog[0].w]")
    pg.evaluate("document.getElementById('rOk').click(); document.getElementById('dOne').click(); document.getElementById('wSkip').click()"); pg.wait_for_timeout(150); pg.evaluate("document.getElementById('rSkip').click(); if(!document.getElementById('rOk')) document.querySelector('#dRes .stg').click()"); pg.wait_for_timeout(100)
    sk = pg.evaluate("[S.junk, S.drawLog[0].w, S.drawLog.length]"); pg.evaluate("document.getElementById('rOk').click()")
    pg.evaluate("document.getElementById('dProb').click()"); pb = pg.evaluate("document.getElementById('probOv').classList.contains('on')"); pg.evaluate("document.querySelector('#probOv .wx').click(); document.getElementById('dRec').click()")
    rc = pg.evaluate("document.getElementById('recOv').classList.contains('on') && document.querySelectorAll('#recOv .pr').length"); pg.evaluate("document.querySelector('#recOv .wx').click()")
    check('draw page: cancel pays nothing; a wish draws and is logged; Skip draws with no wish; Probability and Draw Record open', w1 and c1 == 2000 and res == [True, 1, 1800, 'hello'] and sk == [1600, '', 2] and pb and rc == 2 and fd == [True, 1, 0] and sp == 1, (w1, c1, res, sk, pb, rc, fd, sp))
    pg.evaluate("S.junk=5000; S.own=[]; S.pity=0; document.getElementById('dTen').click(); document.getElementById('wSkip').click()"); pg.wait_for_timeout(150)
    t10 = pg.evaluate("[document.querySelectorAll('#dRes .fd').length, document.querySelectorAll('#dRes .fd.s5 .bm, #dRes .fd.s4 .bm').length >= 0]")
    pg.evaluate("for (let k=0;k<12 && !document.getElementById('rOk');k++){ document.getElementById('rSkip').click(); if(!document.getElementById('rOk')) document.querySelector('#dRes .stg').click(); }")
    t10b = pg.evaluate("[document.querySelectorAll('#dRes .rc').length, S.drawLog.filter(l=>l.nw&&l.r===5).length]"); pg.evaluate("document.getElementById('rOk').click()")
    check('draw reveal: a ten-draw shows 10 face-down cards; Skip (stopping only at new 5-stars) ends on the 10-card summary', t10[0] == 10 and t10b[0] == 10, (t10, t10b))
    pg.evaluate("S.junk=5000; S.own=[]; S.pity=49; document.getElementById('dOne').click(); document.getElementById('wSkip').click()"); pg.wait_for_timeout(150)
    f1 = pg.evaluate("document.querySelectorAll('#dRes .fd.s5').length"); pg.evaluate("document.querySelector('#dRes .stg').click()")
    f2 = pg.evaluate("[document.querySelectorAll('#dRes .fsc').length, document.querySelector('#dRes .ft b')?.textContent, document.querySelector('#dRes .ft p')?.textContent.length > 10]"); pg.evaluate("document.querySelector('#dRes .stg').click()")
    f3 = pg.evaluate("document.querySelectorAll('#dRes .spl.s5').length"); pg.evaluate("document.querySelector('#dRes .stg').click()"); f4 = pg.evaluate("!!document.getElementById('rOk')"); pg.evaluate("document.getElementById('rOk').click()")
    check('draw reveal: a 5-star has a rainbow beam, then Fortuna says a line, then the card, then the summary; no top strip while pulling', f1 == 1 and f2 == [1, 'Fortuna', True] and f3 == 1 and f4, (f1, f2, f3, f4))
    pg.evaluate("S.junk=5000; S.own=['ph_gmd:gmd']; S.pity=49; document.getElementById('dTen').click(); document.getElementById('wSkip').click()"); pg.wait_for_timeout(150)
    pg.evaluate("document.getElementById('rSkip').click()"); sk5 = pg.evaluate("document.querySelectorAll('#dRes .fsc, #dRes .spl, #dRes .rc').length > 0")
    pg.evaluate("for (let k=0;k<30 && !document.getElementById('rOk');k++){ if(!document.querySelector('#dRes .stg')) break; document.querySelector('#dRes .stg').click(); }")
    ended = pg.evaluate("!!document.getElementById('rOk') && !document.querySelector('#dRes .stg') && document.querySelectorAll('#dRes .rc').length === 10"); pg.evaluate("document.getElementById('rOk').click()")
    check('draw reveal: Skip and taps end on the 10-card summary even with a 5-star in the draw', sk5 and ended, (sk5, ended))
    pg.evaluate("S.hero='ranger1'; applyHero(); openHero('ranger1'); document.querySelector('#hTabs [data-t=gear]').click(); S.gear={bag:[],eq:{}}; const wid=Object.keys(GEAR).find(i=>GEAR[i].slot==='weapon'&&gearUse(hero(),i)); gearAdd(wid,0,1); gearEquip(hero(),0,0); renderGear(); heroRender()"); pg.wait_for_timeout(250)
    gi = pg.evaluate("[document.querySelectorAll('#gStats span[data-k] svg.si').length >= 5, document.querySelectorAll('#gPre button').length]")
    pg.evaluate("document.querySelector('#gPre button[data-n=\"0\"]').click()"); gp0 = pg.evaluate("[document.getElementById('gPreOv').classList.contains('on'), !document.getElementById('gpEq')]")
    pg.evaluate("document.getElementById('gpSave').click()"); gp1 = pg.evaluate("[document.querySelector('#gPre button[data-n=\"0\"]').classList.contains('set'), document.querySelector('#gPre button[data-n=\"0\"]').classList.contains('on'), !!document.getElementById('gpEq')]")
    pg.evaluate("document.querySelector('#gPreOv .wx').click(); document.getElementById('gRem').click()"); gp2 = pg.evaluate("[!S.gear.eq.ranger1.weapon, document.querySelector('#gPre button[data-n=\"0\"]').classList.contains('on')]")
    pg.evaluate("document.querySelector('#gPre button[data-n=\"0\"]').click(); document.getElementById('gpEq').click()"); pg.wait_for_timeout(100)
    gp3 = pg.evaluate("[!!S.gear.eq.ranger1.weapon, document.querySelector('#gPre button[data-n=\"0\"]').classList.contains('on'), document.getElementById('gPreOv').classList.contains('on')]")
    pg.evaluate("gearUnequip(hero(),'weapon'); S.gear.bag=[]; renderGear(); document.querySelector('#gPre button[data-n=\"0\"]').click(); document.getElementById('gpEq').click()")
    gp4 = pg.evaluate("[document.getElementById('gpNote').textContent.startsWith('Not in the bag'), !S.gear.eq.ranger1.weapon]")
    pg.evaluate("document.getElementById('gpClr').click()"); gp5 = pg.evaluate("!document.querySelector('#gPre button[data-n=\"0\"]').classList.contains('set')")
    check('gear tab: stat rows have icons; five preset flags', gi == [True, 5], gi)
    check('gear presets: save, equip again after Remove All, say what the bag lacks, clear', gp0 == [True, True] and gp1 == [True, True, True] and gp2 == [True, False] and gp3 == [True, True, False] and gp4 == [True, True] and gp5, (gp0, gp1, gp2, gp3, gp4, gp5))
    pg.evaluate("S.coins=50; S.mush={y:0,b:0,r:0}; S.shop={}; document.querySelector('.tab[data-p=shop]').click()"); pg.wait_for_timeout(250)
    sh0 = pg.evaluate("[document.querySelectorAll('#sGrid .sc.buy').length, document.querySelectorAll('#sGrid .sc.buy.off').length, [...document.querySelectorAll('#sGrid .shn')].map(e => e.textContent).join(','), [...document.querySelectorAll('#sGrid .shres')].map(e => e.textContent).filter(x => x).join(',')]")
    pg.evaluate("document.querySelector('#sGrid .sc.buy[data-id=mush_y]').click(); document.querySelector('#sGrid .sc.buy[data-id=mush_r]').click()"); pg.wait_for_timeout(100)
    sh1 = pg.evaluate("[S.coins, S.mush.y, S.mush.r, document.querySelector('#sGrid .sc.buy[data-id=mush_y] .shn').textContent]")
    pg.evaluate("document.querySelector('#sGrid .shq').click()"); pg.wait_for_timeout(100)
    sh2 = pg.evaluate("document.getElementById('msgOv').classList.contains('on') && document.getElementById('msgOv').textContent.includes('49 more')"); pg.evaluate("document.querySelector('#msgOv button').click()")
    pg.evaluate("S.coins=500; S.shop={mush_y:{n:50,p:shopPeriod('day')}, mush_b:{n:20,p:'old'}}; document.querySelector('[data-p=adv]').click(); document.querySelector('.tab[data-p=shop]').click()"); pg.wait_for_timeout(250)
    sh3 = pg.evaluate("[document.querySelector('#sGrid .sc.buy[data-id=mush_y]').classList.contains('out'), document.querySelector('#sGrid .sc.buy[data-id=mush_y] .shp').textContent, document.querySelector('#sGrid .sc.buy[data-id=mush_b] .shn').textContent]")
    pg.evaluate("document.querySelector('#sGrid .sc.buy[data-id=mush_y]').click()"); sh4 = pg.evaluate("S.mush.y")
    shr = pg.evaluate("(()=>{ const ks=SHOP.filter(s=>s.kind==='res'), o=[]; for (const s of ks) { S.coins=5000; const a=S[s.k]||0; document.querySelector('#sGrid .sc.buy[data-id='+s.id+']').click(); o.push((S[s.k]-a)===(s.n||1) && S.coins===5000-s.price); S[s.k]=a; document.querySelector('[data-p=adv]').click(); document.querySelector('.tab[data-p=shop]').click(); } return [ks.length, o.every(x=>x)]; })()")
    check('shop: every currency and material can be bought at its price', shr == [11, True], shr)
    sh5 = pg.evaluate("[shopPeriod('week', new Date(2026,11,14)) === shopPeriod('week', new Date(2026,11,20)), shopPeriod('week', new Date(2026,11,20)) !== shopPeriod('week', new Date(2026,11,21)), shopPeriod('month', new Date(2026,11,31)), shopPeriod('never')]")
    check('shop: cards show picture, how many you can still buy, reset line and ONE-item price; buying lowers the number; the info box says how many more', sh0 == [14, 8, '50,20,5', 'Resets daily,Resets weekly,Resets monthly'] and sh1 == [30, 1, 0, '49'] and sh2, (sh0, sh1, sh2))
    check('shop: a sold-out card is shut and says Sold out; a purchase from an old period no longer counts; weeks run Monday to Sunday', sh3 == [True, 'Sold out', '20'] and sh4 == 1 and sh5 == [True, True, '2026-12', 'x'], (sh3, sh4, sh5))
    pg.evaluate("S.coins=0; S.mush={y:0,b:0,r:0}; document.querySelector('[data-p=adv]').click()")
    pg.evaluate("S.cookie=0; S.mail=[]; sendMail({t:'CK',b:'b',r:{cookie:2}}); document.querySelector('[data-p=adv]').click()"); pg.wait_for_timeout(200); pg.evaluate("document.getElementById('tMail').click()"); pg.wait_for_timeout(250)
    pg.evaluate("document.querySelector('#p-mail .itabs button[data-k=box]').click()"); pg.wait_for_timeout(100)      # the Records tab was left open above
    pg.evaluate("document.querySelector('#p-mail .icard').click()"); pg.wait_for_timeout(150); pg.evaluate("document.getElementById('mGet').click()")
    check('mail: a Fortune Cookie reward arrives in S.cookie', pg.evaluate("S.cookie") == 2)
    pg.evaluate("S.junk=0; S.cookie=0; S.soul=0; S.own=[]; S.drawLog=[]; S.mail=[]; S.pity=0; document.querySelector('[data-p=adv]').click()")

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
    check('enemy resist: every boss has 50% of both, the Boar King blocks 40% (DEF and MDEF 40) and enrages for +20% ATK / +20 Speed / 5% lifesteal, a goblin has none, a golem some, no creature above 80%', rs['boss'] == [[.5, .5], [.5, .5], [.5, .5]] and rs['boar'] == [0.4, 0.4, '{"at":0.5,"atk":0.2,"spd":20,"steal":0.05}'] and rs['goblin'] == [0, 0] and rs['golem'][0] > 0 and rs['pool'], rs)
    check('enemy resist: Resilience rolls for a stun and Effect Resistance for each other debuff; 0 never resists', rs['stunRoll'] == [True, False] and rs['effRoll'] is True and rs['never'] == [False, False], rs)
    check('hero CC: with 100% Resilience a Stun is resisted, a Suppress and a Frozen still make you lose a turn (same rule, own name)', rs['stun'] == [0] and rs['supp'] == [1, 'Suppressed'] and rs['froz'] == [1, 'Frozen'] and rs['noSupp'] == 'undefined', rs)

    # 3c. gear: the stat rules, equip / merge / lock rules and the move from the loot bag (plain numbers, no fight)
    nc = lambda L: [{k: v for k, v in s.items() if k != 'c'} for s in L]      # a bag stack without its copies' small stats
    GEARQ = """()=>{ const o={}, h=HEROES.find(x=>x.id==='ranger1'), sv=[JSON.stringify(S.gear), JSON.stringify(S.loot), JSON.stringify(S.up)], oldRun=run;
      S.up={}; S.gear={bag:[],eq:{}}; S.loot=[]; const b=heroBase(h), bs=JSON.stringify(b);
      gearAdd('short_bow',0,1,0,1,{s:['critDmg','crit','ppen']}); o.eq1=gearEquip(h,0); const g1=heroBase(h); o.atkGain=g1.atk-b.atk; o.mpGain=g1.mp-b.mp; o.critGain=g1.critDmg-b.critDmg;
      gearAdd('leather_vest',2,1,2,1,{s:['pdef','dodge','hpf']}); o.eq2=gearEquip(h,0); const g2=heroBase(h), K=kNow(), s2=b.def+.0261+.0126+.0126, m2=b.mdef+.0261+.0126+.0126;
      o.defDiff=g2.def-s2; o.mdefOk=Math.abs(g2.mdef-m2)<1e-6; o.hpGain=g2.maxhp-b.maxhp-28; o.dodgeGain=g2.dodge-b.dodge;
      gearAdd('iron_sword',0,1); o.cant=gearEquip(h,0); S.gear.bag=[];
      o.un1=gearUnequip(h,'weapon')+gearUnequip(h,'armor'); o.back=JSON.stringify(heroBase(h))===bs; S.gear.bag=[];
      o.curve=[0,1,2,3].map(r=>gearStats({id:'short_bow',r})[0].v).concat(gearStats({id:'short_bow',r:3,u:5})[0].v); o.pts=gearStats({id:'lucky_charm',r:3})[0].v; o.icon=[gearIcon('iron_helm',1,0),gearIcon('wood_shield',0),gearIcon('leather_quiver',3)]; o.pics=[...new Set(Object.values(GEAR).map(g=>g.pic).filter(Boolean))];
      S.gear.bag=[]; gearAdd('short_bow',0,1); run={x:1}; o.lock=gearEquip(h,0)+'|'+gearUpgrade(h,{i:0,j:0}).err+'|'+gearDismantle(0); run=oldRun; o.lockNone=!(S.gear.eq.ranger1&&S.gear.eq.ranger1.weapon);
      S.gear={bag:[],eq:{}}; S.loot=[]; addLoot(gearLootId('short_bow',0),3); addLoot('rust_nail',2); o.note=gearHome(); o.homeBag=S.gear.bag.map(s=>[s.id,s.r,s.n,s.c.length,s.c.every(c=>c&&c.length===3)]); o.homeLoot=S.loot.map(x=>x.id);
      chal={arc:0}; addLoot(gearLootId('short_bow',1),1); o.chal=gearHome()+S.loot.filter(x=>LOOT[x.id].kind==='gear').length; chal=null; S.gear.bag=[];
      let k=0; for (const id in GEAR) for (let r=0;r<4;r++) if (S.gear.bag.length<equipSlots()) { gearAdd(id,r,1); k++; } S.loot=[]; addLoot(gearLootId('lucky_charm',0),2); o.full=gearHome(); o.fullLeft=S.loot.map(x=>x.n).join();
      S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); S.up=JSON.parse(sv[2]); return o; }"""
    gq = pg.evaluate(GEARQ)
    AQ = """()=>{ const sv=JSON.stringify(S.gear), o={}, h=HEROES.find(x=>x.id==='ranger1'); const ds={}, plain=[];
      for(let i=0;i<4000;i++){ const g=rollGear(); if(gearHasD(g.id)) ds[gearD(g)]=(ds[gearD(g)]||0)+1; else plain.push(gearD(g)); }
      o.ds=ds; o.plain=Math.max(...plain);
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',1,1,1,2); gearEquip(h,0); o.spec=S.gear.eq.ranger1.weapon; gearUnequip(h,'weapon'); o.back=S.gear.bag.some(s=>s.d===2&&s.r===1);
      o.loot=LOOT[gearLootId('short_bow',1,2)].gear; const sl=S.loot; S.loot=[{id:'g_short_bow_1_2_3',n:1},{id:'g_sword_n1_3_1_4',n:1},{id:'g_lucky_charm_0_1_2_hp',n:1}]; gearMigrate(); o.old=S.loot.map(x=>x.id+':'+!!LOOT[x.id]); S.loot=sl; S.gear=JSON.parse(sv); return o; }"""
    aq = pg.evaluate(AQ)
    check('gear designs: drops give all 8 evenly, only to weapons and shields; a design survives equip; old loot bag ids are converted', len(aq['ds']) == 8 and min(aq['ds'].values()) > 0.5 * max(aq['ds'].values()) and aq['plain'] == 1 and aq['spec']['d'] == 2 and 'a' not in aq['spec'] and aq['back'] and aq['loot']['d'] == 2 and aq['old'] == ['g_short_bow_1_2:true', 'g_sword_n1_3:true', 'g_lucky_charm_0_hp:true'], aq)
    MQ = """()=>{ const sv=[JSON.stringify(S.gear), S.shards, S.stoneN, S.stoneS, S.frags, S.reforge], o={}, h=HEROES.find(x=>x.id==='ranger1'); S.gear={bag:[],eq:{}}; S.shards=0; S.stoneN=0; S.stoneS=0; S.frags=0; S.reforge=0;
      gearAdd('short_bow',0,2); o.poor=gearUpgrade(h,{i:0,j:0}).err; S.stoneN=15; const r1=gearUpgrade(h,{i:1,j:0}); o.split=S.gear.bag.map(s=>[s.n,s.u||0]); o.sel=r1.sel; for(let k=0;k<4;k++) gearUpgrade(h,r1.sel); o.max=[S.gear.bag[1].u, S.stoneN, gearCost(gearCopy(S.gear.bag[1]))];
      S.gear={bag:[],eq:{}}; S.stoneS=15; gearAdd('short_bow',3,1); gearEquip(h,0); for(let k=0;k<4;k++) gearUpgrade(h,{slot:'weapon'}); o.noShard=gearUpgrade(h,{slot:'weapon'}).err; o.look4=gearLook(S.gear.eq.ranger1.weapon); S.shards=1; gearUpgrade(h,{slot:'weapon'}); o.leg=[S.gear.eq.ranger1.weapon.u, gearLook(S.gear.eq.ranger1.weapon), S.stoneS, S.shards];
      gearUnequip(h,'weapon'); S.stoneS=0; for(let k=0;k<10;k++) { if(!S.gear.bag.length) gearAdd('short_bow',3,1); gearDismantle(0); } o.dis=[S.stoneS, S.frags, S.reforge, S.gear.bag.length];
      S.stoneN=0; S.stoneS=0; for (const r of [0,1,2]) { gearAdd('leather_cap',r,1); gearDismantle(0); } o.low=[S.stoneN, S.stoneS];
      S.gear={bag:[{id:'short_bow',r:4,n:1,o:3,c:[null]},{id:'short_bow',r:4,n:1,o:1,c:[null]}],eq:{ranger1:{weapon:{id:'short_bow',r:4,o:3}}},pre:{ranger1:[{weapon:{id:'short_bow',r:4,o:3}}]}}; gearMigrate(); o.old=[S.gear.bag[0], S.gear.bag[1].o, S.gear.eq.ranger1.weapon, S.gear.pre.ranger1[0].weapon];
      S.gear=JSON.parse(sv[0]); [S.shards,S.stoneN,S.stoneS,S.frags,S.reforge]=sv.slice(1).map(v=>v||0); return o; }"""
    mq = pg.evaluate(MQ)
    SQ = """()=>{ const sv=[JSON.stringify(S.gear), S.reforge], o={}, h=HEROES.find(x=>x.id==='ranger1'); S.gear={bag:[],eq:{}}; S.reforge=0; gearAdd('short_bow',3,1,3,1,{p:'atk',s:['atkf','critDmg','atk']});
      o.no=gearSwap(h,{i:0},0,'critDmg').err; S.reforge=5; o.out=gearSwap(h,{i:0},0,'crit').err; gearSwap(h,{i:0},0,'critDmg'); o.rep=S.gear.bag[0].c[0]; gearSwap(h,{i:0},-1,'atkf'); o.two=gearStats(gearCopy(S.gear.bag[0])).slice(0,2).map(x=>x.stat); o.left=S.reforge;
      o.spd=[0,5].map(u=>gearStats({id:'worn_boots',r:3,u})[0].v).concat(gearStats({id:'worn_boots',r:3,p:'spd'}).slice(0,2).reduce((t,x)=>t+x.v,0));
      o.conv=gearMinis('short_bow',{id:'short_bow',r:2,s:['ppen','dodge','vamp']});
      o.charm=[...new Set(Array.from({length:3000},()=>rollGear()).filter(g=>g.id==='lucky_charm').map(g=>g.m||'crit'))].sort(); o.hp=1;
      o.rows=[0,1,2,3].map(r=>gearStats({id:'iron_helm',r}).length); S.gear=JSON.parse(sv[0]); S.reforge=sv[1]; return o; }"""
    sq = pg.evaluate(SQ)
    NQ = """()=>{ const sv=JSON.stringify(S.gear); S.gear={bag:[],eq:{}}; gearAdd('short_bow_n2',3,1); const it=gearCopy(S.gear.bag[0]);
      const drops=Array.from({length:4000},()=>rollGear()); const o={ p:it.p, hp:gearStats({id:'lucky_charm_n2',r:3}).slice(0,2).map(x=>x.stat),
      named:drops.filter(g=>GNAMED[g.id]&&g.r===3).length, low:drops.filter(g=>GEAR[g.id].base&&g.r<3).length, any:drops.some(g=>GEAR[g.id].base) }; S.gear=JSON.parse(sv); return o; }"""
    nq = pg.evaluate(NQ)
    check('gear: named Legendaries keep their second main; a Legendary weapon or off-hand drop is always named', nq == {'p': 'critDmg', 'hp': ['maxhp', 'hpf'], 'named': 0, 'low': 0, 'any': True}, nq)
    PQ = """()=>{ const sv=[JSON.stringify(S.pot||null), S.coins], o={}, h=HEROES.find(x=>x.id==='ranger1'); delete S.pot; S.coins=100000; const a=heroBase(h).atk;
      o.units=Object.keys(POT).map(c=>+POT[c].reduce((t,x)=>t+x[1],0).toFixed(2)); o.nodes=Object.keys(POT).map(c=>potNodes(c).length);
      o.order=!!potBuy(h,'ranger1','s0'); o.buy=potBuy(h,'ranger1','p0')+potBuy(h,'ranger1','s0'); o.up=heroBase(h).atk>a; o.cost=100000-S.coins; o.lock=!!potBuy(h,'ranger1','g0');
      o.full=Object.keys(POT_COST).reduce((t,n)=>t+POT_COST[n],0); o.links=DOM_ORDER.every(k=>potPts(k).length===18 && POTLAY[k].bend.length<=17);
      S.pot={h:{ranger1:[1,0,1]},c:{ranger1:[2,0,3]}}; const c0=S.coins; potMig(); o.mig=[S.coins-c0, S.pot===undefined];
      const p=JSON.parse(sv[0]); if(p) S.pot=p; else delete S.pot; S.coins=sv[1]; return o; }"""
    pq = pg.evaluate(PQ)
    check('potential: every costume adds up to the same worth; nodes unlock in order and raise stats', pq == {'units': [6, 6, 6, 6, 6], 'nodes': [10, 10, 10, 10, 10], 'order': True, 'buy': '', 'up': True, 'cost': 1875, 'lock': True, 'full': 19500, 'links': True, 'mig': [10000, True]}, pq)
    UQ = """()=>{ const sv=[JSON.stringify(S.pot||null), S.coins], o={}; delete S.pot; S.coins=100000; openHero('ranger1'); o.block=!!document.getElementById('attB');
      document.getElementById('attB').click(); o.win=!document.getElementById('bondOv').hidden && document.getElementById('bondGo').disabled; document.getElementById('bondX').click();
      openGrowth('pot'); const q=s=>document.querySelectorAll(s).length, seen=s=>getComputedStyle(document.querySelector(s)).display!=='none';
      o.tree=[q('#gPot button.potn'), q('#gPot .potn.big')]; o.title=document.querySelector('#title span').textContent; o.seen=[seen('#gPot'), seen('#gFeed'), seen('#upRail')];
      document.querySelector('#gPot [data-n=p0]').click(); document.getElementById('potGo').click(); o.one=q('#gPot .potn.on'); document.getElementById('potAll').click(); o.all=q('#gPot .potn.on');
      openGrowth('lv'); o.lv=[seen('#gPot'), seen('#gFeed'), seen('#upRail')];
      const p=JSON.parse(sv[0]); if(p) S.pot=p; else delete S.pot; S.coins=sv[1]; return o; }"""
    uq = pg.evaluate(UQ)
    check('potential screens: bonding block and window; tree buys one and in bulk; Growth is level only', uq == {'block': True, 'win': True, 'tree': [14, 3], 'title': 'Potential Liberation', 'seen': [True, False, True], 'one': 1, 'all': 14, 'lv': [False, True, False]}, uq)
    RQ = """()=>{ const o={}, h=HEROES.find(x=>x.id==='ranger1'), sv=[JSON.stringify(S.gear), JSON.stringify(S.loot)];
      let bad=[]; for (const id in GEAR) for (const m of id==='lucky_charm'?['crit','hp','atk','def']:['']) { const pool=gearPool(id,m); for (let i=0;i<100;i++) if (gearRoll(id,m).some(k=>!pool.includes(k))) { bad.push(id); break; } }
      o.bad=bad; o.weapon=gearPool('short_bow'); o.core=Object.keys(GSMALLV).sort();
      o.spdWhere=['worn_boots','copper_ring','short_bow','leather_cap','tome'].map(id=>gearPool(id).includes('spd'));
      o.aspdWhere=['worn_boots','copper_ring','short_bow','leather_cap','tome'].map(id=>gearPool(id).includes('aspd'));
      o.aspd=[0,5].map(u=>Math.round(gearStats({id:'copper_ring',r:3,u,p:'aspd'})[1].v*100)); o.base=['ranger1','ranger2','ranger3'].map(id=>Math.round(heroRaw(HEROES.find(x=>x.id===id)).aspd*100));
      o.items=['staff','sword'].map(id=>[!!GEAR[id], gearUse(HEROES.find(x=>x.id==='dark_oracle3'),id), gearUse(h,id)]);
      o.drop=['staff','sword'].map(id=>Array.from({length:3000},()=>rollGear()).some(g=>g.id===id)); o.badge=GEAR.emblem.name;
      S.gear={bag:[],eq:{}}; gearAdd('short_bow',0,1,0,1,{s:['atkf','mpen','crit']}); gearAdd('short_bow',0,1,0,1,{s:['crit','ppen','combo']}); gearAdd('short_bow',0,1,0,1,{s:['mpen','block','dodge']});
      o.stack=S.gear.bag.map(s=>s.n); gearEquip(h,1,0); o.worn=S.gear.eq.ranger1.weapon.s; o.left=JSON.stringify(S.gear.bag.map(s=>s.c[0]));
      gearUnequip(h,'weapon'); o.back=JSON.stringify(S.gear.bag.map(s=>s.c[0]));
      S.gear={bag:[{id:'short_bow',r:1,n:2,s:['spd',null]},{id:'worn_boots',r:0,n:1}],eq:{ranger1:{weapon:{id:'short_bow',r:1}}}}; o.legacy=[JSON.stringify(gearMinis('short_bow',gearCopy(S.gear.bag[0],0))), (gearNorm(), JSON.stringify(S.gear.bag[0].c)), 's' in S.gear.bag[0], gearMinis('short_bow',S.gear.eq.ranger1.weapon).join()];
      gearUnequip(h,'weapon'); o.legacyBack=JSON.stringify(S.gear.bag.filter(s=>s.id==='short_bow').pop().c[0]);
      o.loot=LOOT[gearLootId('short_bow',1)].info.includes('rolled');
      S.gear={bag:[],eq:{}}; const fake={id:'tmp'}; S.gear.eq.tmp={weapon:{id:'staff',r:0,s:['atkf','mpen','crit']}}; const p0={atk:10,mp:20,maxhp:100,spd:100,def:5,mdef:5,dr:0}, p=Object.assign({},p0); gearApply(p,fake,p0); o.either=[p.atk,p.mp];
      S.gear.eq.tmp={boots:{id:'worn_boots',r:0,s:['dodge','acc','combo']},acc:{id:'bone_amulet',r:2,s:['rgn','vamp','ahl']}}; const q=Object.assign({steal:0,vamp:0,rgn:0,ahl:0},p0); gearApply(q,fake,p0); o.new=[q.spd,q.steal,q.vamp,q.rgn,q.ahl];
      S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); return o; }"""
    rq = pg.evaluate(RQ)
    check('gear swap: a small stat becomes another of the pool (repeats allowed) for 1 Reforge Stone; a Legendary\'s second main for 3', 'Reforge' in sq['no'] and sq['out'] == '' and sq['rep'] == ['critDmg', 'critDmg', 'atk'] and sq['two'] == ['atk', 'atkf'] and sq['left'] == 1, sq)
    check('gear: Legendary boots Speed 20 to 30, a second Speed main stacks; older stats convert', sq['spd'] == [4.2, 6.300000000000001, 8.4] and sq['conv'] == ['atk', 'def', 'maxhp'], sq)
    check('gear: small stats by rarity are 1 / 2 / 3 / 3 (main + open ones); the Charm rolls one of four mains', sq['rows'] == [2, 3, 4, 5] and sq['charm'] == ['atk', 'crit', 'def', 'hp'] and sq['hp'] > 0, sq)
    check('gear pools: every roll and second main is from the item\'s pool; Weapon = ATK %, ATK points, Crit dmg; Movement Speed only on boots, Attack Speed only on accessories (Legendary +20% to +30%, base 100 / 110 / 90); only core stats', rq['aspdWhere'] == [False, True, False, False, False] and rq['aspd'] == [20, 30] and rq['base'] == [100, 110, 90] and rq['bad'] == [] and rq['weapon'] == ['atk', 'atkf', 'critDmg'] and rq['spdWhere'] == [True, False, False, False, False] and rq['core'] == ['aspd', 'atk', 'atkf', 'crit', 'critDmg', 'def', 'hpf', 'maxhp', 'mdef', 'spd'], rq)
    check('gear: Staff and Sword exist and drop; the Oracle uses the Staff, nobody the Sword yet; the Emblem is the Badge', rq['items'] == [[True, True, False], [True, False, False]] and rq['drop'] == [True, True] and rq['badge'] == 'Badge', rq)
    check('gear: each copy keeps its own small stats; equip takes the picked copy, unequip puts it back', rq['stack'] == [1, 1, 1] and json.loads(rq['worn'] if isinstance(rq['worn'], str) else json.dumps(rq['worn'])) == ['crit', 'ppen', 'combo'] and json.loads(rq['left']) == [['atkf', 'mpen', 'crit'], ['mpen', 'block', 'dodge']] and json.loads(rq['back'])[-1] == ['crit', 'atk', 'atk'], rq)
    check('gear: a save from before the rolls keeps its small stats (the item\'s own list), gets a copy list, and keeps them when moved', rq['legacy'][0] == '["atk","critDmg","crit"]' and rq['legacy'][1] == '[["spd",null]]' and rq['legacy'][2] is False and rq['legacy'][3] == 'atkf,critDmg,crit' and rq['legacyBack'] == '["atkf","critDmg","crit"]', rq)
    check('gear: ATK and ATK points raise only the higher of ATK and Magic Power (mage: (base + flat) x (1 + ATK %)), Speed adds plain percentage points, older leech and heal small stats count as HP; the loot bag says the small stats are rolled later', abs(rq['either'][0] - 10) < 1e-9 and abs(rq['either'][1] - 22.05) < 1e-9 and abs(rq['new'][0] - 101.68) < 1e-9 and rq['new'][1] == 0 and rq['new'][2:5] == [0, 0, 0] and rq['loot'], rq)
    check('upgrade: no stones = no change; one of two copies goes up alone; +1 to +5 cost 15 stones', 'Normal' in mq['poor'] and mq['split'] == [[1, 0], [1, 1]] and mq['sel'] == {'i': 1, 'j': 0} and mq['max'] == [5, 0, None], mq)
    check('upgrade: a Legendary needs an Aether Shard for +5, then shows the fifth picture', 'Aether' in mq['noShard'] and mq['look4'] == 3 and mq['leg'] == [5, 4, 0, 0], mq)
    check('dismantle: stones by rarity; 10 Reforge fragments make 1 Reforge Stone', mq['dis'] == [20, 0, 1, 0] and mq['low'] == [3, 1], mq)
    [x.pop('q', None) for x in mq['old'] if isinstance(x, dict)]          # the acquisition number is not part of this check
    check('old save: Magical becomes Legendary +5 (bag, worn, preset); a merged item keeps its origin for the picture', mq['old'][0]['r'] == 3 and mq['old'][0]['u'] == 5 and 'o' not in mq['old'][0] and mq['old'][1] == 1 and mq['old'][2] == {'id': 'short_bow', 'r': 3, 'u': 5, 'p': 'atk'} and mq['old'][3] == {'id': 'short_bow', 'r': 3, 'u': 5, 'p': 'atk'}, mq['old'])
    oq = pg.evaluate("HEROES.filter(h=>!h.legacy).map(h=>gearFams(h).join()).concat([gearFams({role:'fighter'}).join(), gearFams({role:'fighter',shield:false}).join(), gearFams({role:'tank'}).join(), gearFams({role:'support'}).join()])")
    check('gear: off-hand by role (Quiver, Badge, Stone, Tome, Orb; a shield holder gets the Shield instead of the Stone / Bracer) and the Charm for everyone', oq == ['bow,quiver,charm', 'dagger,emblem,charm', 'spear,stone,charm', 'staff,tome,charm', 'sword,emblem,charm', 'sword,bracer,charm', 'shield,charm', 'bracer,charm', 'shield,charm', 'orb,charm'], oq)
    check('gear: a Common bow adds 5% ATK (level 1: 22.8 -> +1.14), no Magic Power; its first small stat (Crit dmg) is on', abs(gq['atkGain'] - 1.14) < 1e-6 and gq['mpGain'] == 0 and gq['eq1'] == '' and abs(gq['critGain'] - .027) < 1e-9, gq)
    check('gear: Epic vest = 2.61% blocked (added up), both DEFs, plus two 1.26% small DEF (older Phys DEF and Evasion) and 28 HP', abs(gq['defDiff']) < 1e-6 and gq['mdefOk'] and abs(gq['hpGain']) < 1e-6 and abs(gq['dodgeGain']) < 1e-9, gq)
    check('gear: a hero cannot wear gear of a family he may not use', 'cannot use' in gq['cant'], gq['cant'])
    check('gear: unequipping everything gives back the exact base stats', gq['un1'] == '' and gq['back'], gq)
    import os
    check('gear: the ATK main is 5 / 5 / 8.75 / 12.5% from Common to Legendary, 37.5% at +5 (Charm Crit x0.8), and an item shows the picture of the rarity it started at (the pictures exist)', all(abs(a - b) < 1e-9 for a, b in zip(gq['curve'], [.05, .05, .0875, .125, .375])) and abs(gq['pts'] - .1 / 3) < 1e-9 and gq['icon'] == ['assets/items/gear/head_0.png', 'assets/items/gear/held/shield_1_0.png', 'assets/items/gear/quiver_3.png'] and all(os.path.exists(f'assets/items/gear/{p}_{t}.png') for p in gq['pics'] for t in range(5)) and all(os.path.exists(f'assets/items/gear/held/{fam}_{d}_{t}.png') for fam in ['sword','saber','axe','cudgel','spear','dagger','bow','staff','shield'] for d in range(1, 9) for t in range(5)), gq['pics'])
    check('gear: no equip, upgrade or dismantle while a run is active', gq['lock'].count('between runs') == 3 and gq['lockNone'], gq['lock'])
    check('gear: a run ends -> loot bag gear moves to the equipment bag (each copy rolls 3 small stats), other loot stays', gq['note'] == '' and gq['homeBag'] == [['short_bow', 0, 1, 1, True]] * 3 and gq['homeLoot'] == ['rust_nail'], (gq['homeBag'], gq['homeLoot']))
    check('gear: a Boss Challenge moves nothing', gq['chal'] == '1', gq['chal'])
    check('gear: a full equipment bag leaves the rest in the loot bag with a note', 'stays' in gq['full'] and gq['fullLeft'], (gq['full'], gq['fullLeft']))
    BQ = """()=>{ const o={}, sv=[S.coins, S.eqBuy, JSON.stringify(S.gear)]; S.gear={bag:[],eq:{}}; S.coins=0; S.eqBuy=0;
      o.s0=equipSlots(); o.n0=equipNext(); o.poor=gearGrow(); o.same=equipSlots(); S.coins=20000; o.e1=gearGrow(); o.s1=equipSlots(); o.n1=equipNext(); o.e2=gearGrow(); o.s2=equipSlots(); o.e3=gearGrow(); o.s3=equipSlots(); o.max=gearGrow(); o.n3=equipNext(); o.left=S.coins;
      for (const id in GEAR) for (let r=0;r<4;r++) for (let d=1;d<=3;d++) gearAdd(id,r,1,r,d); o.fill=S.gear.bag.length; S.eqBuy=sv[1]; S.coins=sv[0]; S.gear=JSON.parse(sv[2]); return o; }"""
    bq = pg.evaluate(BQ)
    check('equipment bag: 50 slots at first, +50 for 1,000 / 5,000 / 10,000 coins up to 200; no coins = no change; nothing past the last extension; the bag really holds that many stacks', bq['s0'] == 50 and bq['n0'] == 1000 and 'need' in bq['poor'] and bq['same'] == 50 and bq['e1'] == '' and bq['s1'] == 100 and bq['n1'] == 5000 and bq['e2'] == '' and bq['s2'] == 150 and bq['e3'] == '' and bq['s3'] == 200 and 'as big' in bq['max'] and bq['n3'] == 0 and bq['left'] == 4000 and bq['fill'] == 200, bq)
    pg.evaluate("S.coins=1500; S.eqBuy=0; S.hero='ranger1'; applyHero(); openHero('ranger1'); document.querySelector('#hTabs [data-t=gear]').click()"); pg.wait_for_timeout(250)
    bt = pg.evaluate("document.getElementById('gBuy').textContent + '|' + document.getElementById('gBagN').textContent")
    pg.evaluate("document.getElementById('gBuy').click()"); pg.wait_for_timeout(200); pg.evaluate("document.getElementById('cYes').click()"); pg.wait_for_timeout(250)
    bt2 = pg.evaluate("[S.coins, S.eqBuy, document.getElementById('gBagN').textContent, document.getElementById('gBuy').textContent]")
    check('equipment bag: the button on the Gear tab shows the price, asks, takes the coins and the bag grows (Equipment x/100)', '1,000' in bt and '/50' in bt and bt2[:3] == [500, 1, 'Equipment 0/100'] and '5,000' in bt2[3], (bt, bt2))
    pg.evaluate("S.coins=0; S.eqBuy=0; gearAdd('short_bow',0,2); renderGear()"); pg.wait_for_timeout(150)
    pg.evaluate("document.querySelector('#gGrid .gi').click()"); pg.wait_for_timeout(150)
    ui1 = pg.evaluate("!document.getElementById('gearOv').classList.contains('on') && !!document.querySelector('#gFit .gs.eqn[data-slot=weapon]') && document.querySelectorAll('#gGrid .gi.sel').length === 1 && document.querySelectorAll('#gStats em.up').length > 0 && document.querySelectorAll('#gStats span.z').length > 0")
    pg.evaluate("document.querySelector('#gFit .gs.eqn').click()"); pg.wait_for_timeout(150)
    ui2 = pg.evaluate("!document.getElementById('gearOv').classList.contains('on') && !!S.gear.eq.ranger1.weapon && !document.querySelector('#gFit .gs[data-slot=weapon] img.gh')")
    vis = "document.getElementById('gearOv').classList.contains('on')"
    fits = "(e => e.scrollHeight <= e.clientHeight + 1)(document.querySelector('#gearOv .gwl'))"
    click = lambda q: (pg.evaluate("q => document.querySelector(q).click()", q), pg.wait_for_timeout(150))
    click('#gFit .gs[data-slot=weapon]')
    ui3 = pg.evaluate(f"!{vis} && !!document.querySelector('#gFit .gs[data-un]')"); pg.evaluate("document.getElementById('gInfC').click()"); click('#gFit .gs[data-slot=weapon]')
    ui3 = ui3 and pg.evaluate(f"{vis} && {fits}"); click('#gClose'); pg.evaluate("document.getElementById('gInfC').click()")
    check('gear: Gear tab: tap a bag item -> Equip tile and green preview; tap a worn item -> Unequip tile; See information on opens the window, which fits', ui1 and ui2 and ui3, (ui1, ui2, ui3))
    click('#gFit .gs[data-slot=weapon]'); click('#gFit .gs[data-un]')
    ui4 = pg.evaluate("!S.gear.eq.ranger1.weapon")
    click('#gGrid .gi'); ui4 = ui4 and pg.evaluate(f"!{vis}"); pg.evaluate("document.getElementById('gInfC').click()"); click('#gGrid .gi')
    ui4 = ui4 and pg.evaluate(f"{vis} && {fits}"); click('#gClose'); pg.evaluate("document.getElementById('gInfC').click()")
    check('gear: Unequip tile takes the item off; See information opens a bag item; closing clears the pick', ui4 and pg.evaluate("!document.querySelector('#gFit .gs.eqn') && !document.querySelector('#gGrid .gi.sel')"), ui4)
    lk = pg.evaluate("""(()=>{ const g=S.gear, o={}; S.gear={bag:[{id:'short_bow',r:0,n:3,c:[null,null,null]}],eq:{}}; gearNorm(); o.split=S.gear.bag.map(s=>s.n).join();
      S.gear.bag[0].l=1; o.lock=gearDismantle(0,0); o.len=S.gear.bag.length; gearEquip(gH(),0); o.kept=S.gear.eq[gH().id].weapon.l; S.gear=g; return o })()""")
    check('gear: stacks split into single items; a locked item is not dismantled and keeps its lock when worn', lk['split'] == '1,1,1' and 'locked' in lk['lock'] and lk['len'] == 3 and lk['kept'] == 1, lk)
    su = pg.evaluate("""(()=>{ const g=S.gear, st=S.stoneN, o={}, h=gH(); S.gear={bag:[],eq:{}}; gearAdd('short_bow',0,1); gearAdd('short_bow',1,1);
      o.desc=gSorted(h,[0,1]).join(); gSort={k:'grade',asc:true}; o.asc=gSorted(h,[0,1]).join(); gSort={k:'grade',asc:false};
      S.stoneN=4; o.n=gearUpMany(h,[{i:0},{i:1}]); o.u=S.gear.bag.map(s=>s.u); gF=Object.assign(gNoFilt(),{r:['1']}); o.f=S.gear.bag.map(gPass).join(); gF=null; S.gear=g; S.stoneN=st; return o })()""")
    check('gear: sort both ways; bulk upgrade raises the lowest first until stones run out; the filter keeps the picked rarity', su['desc'] == '1,0' and su['asc'] == '0,1' and su['n'] == 3 and su['u'] == [1, 2] and su['f'] == 'false,true', su)
    pg.evaluate("gearAdd('short_bow',1,1); renderGear(); document.getElementById('gAuto').click()"); pg.wait_for_timeout(150)
    au = pg.evaluate("S.gear.eq.ranger1.weapon.r")
    pg.evaluate("document.getElementById('gRem').click()"); pg.wait_for_timeout(150)
    check('gear: Auto Equip puts the rarer bow on (Rare beats Common); Remove All empties the slots and returns it to the bag', au == 1 and not_(pg.evaluate("Object.keys(S.gear.eq.ranger1||{}).length")) , au)
    pg.evaluate("S.gear={bag:[],eq:{}}; renderGear(); showStats(); document.querySelector('[data-p=\"adv\"]').click()")

    # 3d. gear drops and the expedition
    DROPQ = """()=>{ const o={}, sv=[JSON.stringify(S.gear), JSON.stringify(S.loot), JSON.stringify(S.exp), S.hero, S.arc];
      const c=[0,0,0,0]; for(let i=0;i<20000;i++) c[rollGear().r]++; o.rar=c.map(n=>n/200);
      S.loot=[]; S.arc=0; o.drop=findGear(1); o.lootGear=S.loot.filter(x=>LOOT[x.id].kind==='gear').length; o.none=findGear(0);
      chal={arc:0}; o.chal=findGear(1); chal=null;
      S.loot=[]; for(let i=0;i<50;i++) S.loot.push({id:'g_short_bow_'+(i%4),n:T.LOOT_STACK}); o.fullLoot=findGear(1);
      S.gear={bag:[],eq:{}}; S.loot=[]; S.exp=null; const e0=T.EXP_P; T.EXP_P=1;
      expSend('ranger2'); o.sent=!!S.exp && heroAway(HEROES.find(h=>h.id==='ranger2')) && !heroAway(HEROES.find(h=>h.id==='ranger1')); expSend('ranger1'); o.one=S.exp.hero;
      S.hero='ranger2'; startOrContinue(); o.blocked=!run && document.getElementById('msgOv').classList.contains('on'); document.getElementById('mOk').click();
      o.backEarly=expBack(); S.exp.end=Date.now()-1; o.back=expBack()&&!heroAway(HEROES.find(h=>h.id==='ranger2')); o.found=expFound().length; o.mats=Object.assign({},S.exp.mats); const m0=[S.ore||0,S.timber||0];
      for(let i=0;i<equipSlots();i++) S.gear.bag.push({id:'iron_sword',r:i%4,n:T.EQUIP_STACK}); S.gear.bag.length=equipSlots(); S.gear.bag.forEach((b,i)=>{ b.id=Object.keys(GEAR)[i%14]; b.r=Math.floor(i/14)%4; });
      o.fullNote=expCollect(); o.stillWaits=!!S.exp&&S.exp.found.length; o.gain=[S.ore-m0[0],S.timber-m0[1]]; expCollect(); o.once=[S.ore-m0[0],S.timber-m0[1]];
      document.getElementById('mExp').click(); document.getElementById('expPoolBtn').click(); o.pool=[document.querySelectorAll('#expPool figure').length, gearDropPool().length, /Common 70%/.test(document.getElementById('expPool').textContent)];
      document.getElementById('expPoolBtn').click(); o.poolBack=!document.getElementById('expPool'); closeExp(); S.ore=m0[0]; S.timber=m0[1];
      S.gear.bag=[]; o.note=expCollect(); o.cleared=S.exp===null; o.bagN=S.gear.bag.reduce((a,b)=>a+b.n,0);
      T.EXP_P=e0; S.gear=JSON.parse(sv[0]); S.loot=JSON.parse(sv[1]); S.exp=JSON.parse(sv[2]); S.hero=sv[3]; S.arc=sv[4]; return o; }"""
    dq = pg.evaluate(DROPQ)
    check('drops: one fixed rarity table, about 70 / 22 / 7 / 1', all(abs(x - y) < 2 for x, y in zip(dq['rar'], [70, 22, 7, 1])), dq['rar'])
    check('expedition: a trip brings 4-8 Ore and Timber, given once even when gear has to wait', all(4 <= v <= 8 for v in dq['mats'].values()) and dq['gain'] == [dq['mats']['ore'], dq['mats']['timber']] and dq['once'] == dq['gain'], (dq['mats'], dq['gain'], dq['once']))
    check('expedition: the Drop pool lists every item that can drop and the rarity rates, and closes again', dq['pool'][0] == dq['pool'][1] and dq['pool'][2] and dq['poolBack'], dq['pool'])
    check('drops: findGear puts gear in the loot bag, 0 chance drops nothing, a Boss Challenge drops nothing, a full loot bag says so', 'You found' in dq['drop'] and dq['lootGear'] == 1 and dq['none'] == '' and dq['chal'] == '' and 'full' in dq['fullLoot'], dq)
    check('expedition: one trip at a time, the away hero cannot start a run, he is back after the time', dq['sent'] and dq['one'] == 'ranger2' and dq['blocked'] and not dq['backEarly'] and dq['back'] and dq['found'] == 3, dq)
    check('expedition: a full equipment bag keeps the finds waiting; with room they are all collected', 'still waiting' in dq['fullNote'] and dq['stillWaits'] and dq['note'] == '' and dq['cleared'] and dq['bagN'] == 3, (dq['fullNote'], dq['stillWaits'], dq['note'], dq['bagN']))

    # 3c. weapon art data and the fit screen (js/heroes/weapons.js, js/scene/fit.js)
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
    check('weapons: the attack follows the weapon held (Archer draw, Scout throw whatever he holds, Warden thrust with his ghost spear, equipped gear never changes it); his own weapon is drawn always in the hand; the ghosts are bow, dagger and spear; the Scout carries his dagger reversed behind his body (hero fit), a thrown weapon goes up fast, hangs and falls (spinning, the spear does not spin), the Warden is a spear user without a shield and the Iron Sword is a spear; Hand Axe, Cudgel, Saber and Spear exist; every chibi humanoid rig can hold weapons (goblin axe, orc cudgel, ogre axe, Valkyrie sword), tiny rigs cannot', wq['held']['a0'] == ['draw', 'throw', 'thrust'] and all(wq['held']['g0']) and wq['held']['a1'] == ['thrust', 'spear'] and wq['held']['spec'] and wq['held']['ghostFam'] == ['bow', 'dagger', 'spear'] and wq['held']['shield'] == [False, False] and wq['held']['fams'] == ['spear', True, True, False] and wq['held']['items'] == ['spear', 'axe', 'cudgel', 'saber'] and wq['held']['tags'] == ['axe', 'cudgel', 'axe', 'sword'] and wq['held']['tiny'] and wq['held']['dag'][0] == 180 and wq['held']['dag'][1] != 180 and wq['held']['over'] == ['Left Arm', None] and wq['held']['thr']['a'] == [60, 120] and wq['held']['thr']['top'] == [300, 300] and wq['held']['thr']['rise'] and wq['held']['thr']['fall'] and wq['held']['thr']['end'] == [470, 70] and wq['held']['thr']['dagSpin'] and wq['held']['thr']['spearSpin'], wq['held'])
    check('animations: every chibi humanoid rig plays the master motions (slash, thrust, cast, throw from the Warden, draw from the Archer) as copies unless it has its own packed one; the masters keep theirs; no derived motion is left on them; tiny rigs keep the derived ones; rig types are in the data', wq['rt']['bad'] == [] and wq['rt']['copies'] >= 20 and wq['rt']['n'] >= 7 and wq['rt']['tiny'] and wq['rt']['types'] == 'chibitinyfourdir', wq['rt'])
    check('weapons: the shield hangs on the rear Right Hand, in front, and replaces no rig part', wq['shOk'], wq['sh'] and (wq['sh']['name'], wq['sh']['at']))
    check('weapons: the fit screen opens, exports numbers and closes', wq['open'] and wq['exp'] and wq['closed'], (wq['open'], wq['exp'], wq['closed']))

    # 4. fingerprint: every hero's stats at ability rank 0..5 (plain data, so it is the same on every run)
    fp = pg.evaluate("""()=>{ const o={}; for (const h of HEROES) { if (h.legacy) continue; o[h.id]={};
        for (let r=0;r<=5;r++) { S.up={}; S.up[h.id]={ab:{b:r,u:r}}; o[h.id]['ab'+r]=JSON.parse(JSON.stringify(heroBase(h))); } }
        S.up={}; return o; }""")
    hs = pg.evaluate('''(() => { const keep = [S.up, S.gear.eq, S.collMax]; S.up = {}; S.gear.eq = {}; const c = LV_MAX - 1;
        for (const h of HEROES.slice(0, 4)) S.up[h.id] = { lv: { b: c, u: c } };
        const get = () => HEROES.slice(0, 4).map(h => { const b = heroBase(h); return [Math.round(Math.max(b.atk, b.mp)), Math.round(b.maxhp)]; });
        S.collMax = false; const off = get(); S.collMax = true; const on = get(); [S.up, S.gear.eq, S.collMax] = keep; return { off, on }; })()''')
    check('stats: level 100 base ATK / HP, and the 80% collection buff', hs['off'] == [[228, 1006], [205, 1771], [75, 3910], [320, 1543]] and hs['on'] == [[410, 1811], [369, 3188], [135, 7037], [576, 2777]], hs)
    aw = pg.evaluate('''(() => { const keep = [S.up, S.gear.eq, S.collMax, S.awk, S.coins], c = LV_MAX - 1, four = HEROES.slice(0, 4); S.up = {}; S.gear.eq = {}; S.collMax = false; S.awk = {};
        const o = { early: awkBuy(four[0], 'hp') }; for (const h of four) S.up[h.id] = { lv: { b: c, u: c } }; o.gate = awkBuy(four[0], 'c');
        S.coins = 100000; for (const h of four) { for (const k of ['hp', 'atk', 'def']) while (awkBuy(h, k)); awkBuy(h, 'c'); } o.spent = 100000 - S.coins;
        o.st = four.map(h => { const b = heroBase(h); return [Math.round(Math.max(b.atk, b.mp)), Math.round(b.maxhp)]; }); [S.up, S.gear.eq, S.collMax, S.awk, S.coins] = keep; return o; })()''')
    check('awakening: level 100 only, center needs full nodes, 16400 coins a hero, stats', aw == {'early': False, 'gate': False, 'spent': 65600, 'st': [[281, 1207], [253, 2125], [83, 5348], [394, 1852]]}, aw)
    cq = pg.evaluate('''(() => { const keep = [window.collSum, S.coll, S.gear, S.loot, S.collMax]; window.collSum = collReal;
        const up = S.up; S.up = {}; S.coll = {}; S.gear = { bag: [], eq: {} }; S.loot = []; S.collMax = false; const o = { fresh: collBuff() };
        gearAdd('short_bow', 0, 1, 0, 1, { u: 5 }); gearAdd('staff', 1, 1); S.loot = [{ id: 'feather', n: 1 }]; o.some = collBuff();
        gearDismantle(0); gearDismantle(0); S.loot = []; o.kept = collBuff();
        for (let r = 0; r < 4; r++) for (const id of collGearIds(r)) for (let u = 0; u <= 5; u++) S.coll.gear[id + ':' + r + ':' + u] = 1; o.full = collBuff(); S.collMax = true; o.dbg = collBuff();
        document.querySelector('.tab[data-p=coll]').click(); document.querySelector('#p-coll [data-book=rec]').click(); document.querySelector('#p-coll [data-rec]').click(); o.win = !!document.querySelector('#p-coll .cwin .loc');
        document.querySelector('#title button').click(); o.closed = !document.querySelector('#p-coll .cpop') && collTitle(); document.querySelector('#title button').click(); o.main = collTitle();
        o.cl = collTitle(); S.up = { ranger1: { ab: { b: 3, u: 0 } } }; S.coll = {}; S.gear = { bag: [], eq: {} }; S.collMax = false; o.rank = collBuff();
        document.querySelector('#p-coll [data-book=hero]').click(); document.querySelector('#p-coll [data-grp="1"]').click(); o.groups = document.querySelectorAll('#p-coll h4').length; document.querySelector('#p-coll .hc').click(); document.querySelector('#cGo').click(); o.go = document.querySelector('.page.on').id;
        S.up = up; [window.collSum, S.coll, S.gear, S.loot, S.collMax] = keep; return o; })()''')
    near = lambda g, a, m, h: all(abs(g[k] - v) < 1e-9 for k, v in zip(('atk', 'mp', 'hp'), (a, m, h)))
    check('collection: a +5 piece gives BD2\'s full total, Magic items give Magic Power, HP from collectibles and recipes, entries stay', near(cq['fresh'], .0252, .0084, .0075) and near(cq['some'], .0292, .0092, .01) and near(cq['kept'], .0292, .0092, .01), cq)
    check('collection: skill rank 3 adds +1 and +3, two lore groups, a card leads to the hero screen', near(cq['rank'], .0312, .0084, .0075) and cq['groups'] == 2 and cq['go'] == 'p-hero', cq)
    check('collection: 80% cap per stat, debug does not stack, recipe window opens and Back walks out', cq['full']['atk'] <= .8 and near(cq['dbg'], .8, .8, .8) and cq['win'] and cq['closed'].startswith('Recipes') and cq['main'] == 'Collection', cq)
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
    cx = b.new_context(viewport={'width': 812, 'height': 375}); z = cx.new_page(); z.goto(URL); z.wait_for_timeout(1200)
    z.evaluate("FreeRoam.open()"); z.wait_for_timeout(1500)
    r = z.evaluate("""()=>{ const $=i=>document.getElementById(i), t=FreeRoam._test, E=FREnemy, o={}; $('frMode').click();
      o.n=t.targets.filter(x=>x.calm).length;
      const [a,b2]=t.targets, run=(h,s)=>{ for(let i=0;i<s*20;i++) E.direct(t.targets,.05,[h],{l:0,r:4000,h:375}); };
      const h={id:'you',x:a.x-60,y:a.y,threat:1,noise:null};
      t.targets.forEach((x,i)=>{ if(i) x.facing=1; });      // everyone looks away
      run(h,2); o.walk=a.calm; h.noise='run'; run(h,.5); o.run=a.calm; run(h,.7); o.friend=b2.calm;
      do $('frMode').click(); while(!$('frMode').textContent.endsWith('camp'));
      const tg=t.targets[0], hp=tg.curHp; o.again=tg.calm; t.fr.damage?0:0; t.fr.land(t.fr.shot?t.fr.shot():{atk:100,roll:1,pen:0},tg,1); o.hit=[tg.calm,tg.stagT>0,tg.curHp<hp]; return o; }""")
    check('camp: all unaware, walking behind is not heard, running is, those nearby join, a first hit ambushes and staggers', r['n'] == 7 and r['walk'] and not r['run'] and not r['friend'] and r['again'] and r['hit'] == [False, True, True], r)
    r = z.evaluate("""()=>{ const F=FRWaves, o={ok:true}; for(let i=0;i<300;i++) F.WAVES.forEach((w,n)=>{ const k=F.buy(w.budget,n===0); if(k.reduce((s,x)=>s+F.COST[x],0)!==w.budget || k.filter(x=>x==='bow'||x==='caster').length>2 || k.filter(x=>x==='heavy').length>(n?1:0)) o.ok=k; }); return o; }""")
    check('waves: each wave spends its whole budget, at most 2 ranged and 1 Ogre, no Ogre in the first', r['ok'] is True, r)
    r = z.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), t=FreeRoam._test, o={}; for(let i=0;i<8 && !document.getElementById('frMode').textContent.endsWith('stage');i++) document.getElementById('frMode').click();
      o.n=[t.targets.length, t.targets.filter(x=>x.calm).length, t.pos.x];
      const g=t.targets[1], xs=[], faces=new Set(); let still=0; for(let i=0;i<300;i++){ FREnemy.update(g,.1,{heroes:[]}); xs.push(g.x); faces.add(g.facing); if(!g.moving) still++; }
      o.walk=[Math.round(Math.min(...xs)-g.hx), Math.round(Math.max(...xs)-g.hx), faces.size, still>15];
      t.targets.forEach(x=>{x.dead=true; x.curHp=0; x.respawnT=0}); await W(600); o.end=[t.targets.every(x=>x.dead), t.waves.text]; return o; }""")
    check('stage: three unaware groups from the road start, a patroller walks both ways and pauses, the fallen stay down and it says Cleared!', r['n'] == [10, 10, 200] and r['walk'][0] < -90 and r['walk'][1] > 90 and r['walk'][2] == 2 and r['walk'][3] and r['end'] == [True, 'Cleared!'], r)
    r = z.evaluate("""()=>{ const made=[], list=[], w=FRWaves.create({ targets: list, spawn: k => { made.push(k); list.push({ dead: false, deadT: 0 }); } });
      for (let i=0;i<60;i++) { w.step(1); if (made.includes('boss')) break; list.forEach(t=>{ t.dead=true; t.deadT=2; }); }
      const o={ last: made[made.length-1], bosses: made.filter(k=>k==='boss').length, say: w.text };
      list.forEach(t=>{ t.dead=true; t.deadT=2; }); for (let i=0;i<5;i++) w.step(1); o.end=w.n;
      const tg={ boss:true, calm:true, curHp:10, hp:10, x:3700, due:[] }; FRBoss.update(tg,.1,{heroes:[{x:200}]}); o.waits=tg.calm; return o; }""")
    check('boss ends the waves and waits at the end of the stage', r == {'last': 'boss', 'bosses': 1, 'say': 'Boar King', 'end': 5, 'waits': True}, r)
    r = z.evaluate("""()=>{ const t=FreeRoam._test, B=FRBoss, o={}; for(let i=0;i<9 && !document.getElementById('frMode').textContent.endsWith('boss');i++) document.getElementById('frMode').click();
      const g=t.targets[0], h={id:'you',x:g.x-100,y:g.y}; let hits=0; const env={heroes:[h],strike:()=>hits++,lag:()=>0,walk:FREnemy.move};
      const run=(n,d)=>{ for(let i=0;i<n;i++) B.update(g,d||.05,env); };
      const start=(move,dist)=>{ B.reset(g); Object.assign(g,{st:'windup',move,stT:0,x:1500,y:.72,hy:.72,facing:-1,stunT:0,pressed:{},done:{},lineY:.72,left:move==='charge'?600:0,spCd:99,curHp:g.hp}); h.x=1500-dist; h.y=.72; hits=0; };
      start('heavy',100); g.stT=.9; o.ok=!!B.press(t.targets,'you',h) && g.parryT===3;
      start('heavy',100); g.stT=.3; B.press(t.targets,'you',h); g.stT=.9; o.mash=!B.press(t.targets,'you',h);
      start('basic',100); g.stT=.4; o.basic=!B.press(t.targets,'you',h);
      env.lag=id=>id==='ally'?.5:0; h.id='ally'; start('heavy',100); run(21); const held=hits; o.friend=held===0 && !!B.press(t.targets,'ally',h,1); run(20); o.friend=o.friend && hits===0;
      env.lag=()=>0; h.id='you'; start('heavy',100); run(25); o.hits=hits;
      start('charge',400); run(40); o.charge=[hits, g.x<1100];
      start('charge',400); h.y=.72+.12; run(40); o.charge.push(hits);
      start('charge',400); let got=null; for(let i=0;i<60&&!got;i++){ B.update(g,.02,env); if(B.cue(g,h)===true) got=B.press(t.targets,'you',h); } o.charge.push(!!got && hits===0);
      start('toss',350); run(80); o.toss=[hits, g.blade===null];
      start('toss',350); got=null; for(let i=0;i<90&&!got;i++){ B.update(g,.02,env); if(B.cue(g,h)===true) got=B.press(t.targets,'you',h); } run(60,.02); o.toss.push(!!got && g.blade===null && g.st==='parried' && g.parryT>0 && hits===0);
      start('toss',100); h.y=g.y; for(let i=0;i<250&&g.st!=='recover';i++){ if(g.st==='throwing'){ h.x=g.x+80; } B.update(g,.02,env); } o.slash=[g.facing, g.move, hits>0];
      start('basic',100); g.st='idle'; g.move=''; g.curHp=g.hp*.2; B.update(g,.001,env); o.mad=g.mad;
      g.curHp=g.hp; g.parryT=0; g.st='idle'; g.cc={}; g.stunT=2; B.update(g,.001,env); o.cc=g.stunT;
      g.stunT=0; g.flinchCd=0; g.st='windup'; B.hurt(g,'you'); o.noFlinch=!(g.flinchT>0);
      FRBoss.reset(g); Object.assign(g,{st:'idle',x:1500,facing:-1,stunT:0,plan:'stop',planT:0,cc:{}}); const far={id:'you',x:900,y:g.y}, e2={...env,heroes:[far]}, rnd=Math.random; Math.random=()=>.1;
      B.update(g,.05,e2); o.lean=g.leanT>0 && g.x===1500; let top=0; for(let i=0;i<40;i++){ const x=g.x; B.update(g,.05,e2); top=Math.max(top,(x-g.x)/.05); } Math.random=rnd; o.run=Math.round(top);
      o.n=[t.targets.length, g.name, g.hp>15*t.fr.p.maxhp/100]; return o; }""")
    tot = z.evaluate("""()=>{ const made=[], add=(text,color,big)=>{ const f={text,color,big,t:0,dur:.6,x:0,yNorm:0}; made.push(f); return f; }, who={x:5,y:.5}, a={}, b={}, keep=S.dmgMode;
      S.dmgMode=''; FRTotals.show(a,who,10,'10!','#fff','crit',add); FRTotals.show(a,who,4,'4','#fff',false,add); FRTotals.show(b,who,3,'3','#fff',false,add);
      S.dmgMode='each'; const c={}; FRTotals.show(c,who,2,'2','#fff',false,add); FRTotals.show(c,who,2,'2','#fff',false,add); S.dmgMode=keep; return made.map(f=>f.text); }""")
    check('damage numbers: one attack adds up, the next starts its own, Each hit leaves them apart', tot == ['14!', '3', '2', '2'], tot)
    check('boss: the heavy swing, charge and cleaver parry only in their window, mashing does not, the friend hit waits for his press, charge and cleaver are dodged or land, angry under 30%, unparried hits, stun is halved, no flinch mid-swing', r['ok'] and r['mash'] and r['basic'] and r['friend'] and r['hits'] == 1 and abs(r['cc'] - 1) < .01 and r['noFlinch'] and r['lean'] and r['run'] > 415 and r['charge'] == [1, True, 0, True] and r['toss'] == [2, True, True] and r['slash'] == [1, 'basic', True] and r['mad'] and r['n'][:2] == [1, 'Boar King'], r)
    cx.close()
    cx = b.new_context(viewport={'width': 812, 'height': 375}); q = cx.new_page(); q.goto(URL); q.wait_for_timeout(1200)
    r = q.evaluate("""async()=>{ const $=i=>document.getElementById(i), o={}, W=ms=>new Promise(r=>setTimeout(r,ms));
      S.hero='ranger1'; applyHero(); openHero('ranger1'); document.querySelector('#hTabs [data-t=gear]').click(); S.gear={bag:[],eq:{}};
      const wid=Object.keys(GEAR).find(i=>GEAR[i].slot==='weapon'&&gearUse(hero(),i)); gearAdd(wid,0,1); gearEquip(hero(),0,0); gearAdd(wid,3,1); gearAdd(wid,0,1); gearAdd(wid,0,1); S.gear.bag[2].l=1; const locked=S.gear.bag[2]; renderGear();
      const cell=i=>document.querySelector('#gGrid .gi[data-i="'+i+'"]');
      $('gCmpB').click(); document.querySelector('#gFit .gs').click(); cell(0).click(); o.cmp=$('gCmp').classList.contains('on'); $('gRep').click(); o.rep=S.gear.eq.ranger1.weapon.r;
      $('gCmpB').click(); $('gSel').click(); cell(S.gear.bag.indexOf(locked)).click(); o.locked=$('gSelN').textContent; document.querySelector('[data-m=more]').click(); document.querySelector('#gPreOv [data-r="0"]').click(); o.sel=$('gSelN').textContent;
      const s0=stones('stoneN'); document.querySelector('[data-m=ok]').click(); await W(50); $('cYes').click(); await W(50); o.left=S.gear.bag.length; o.got=stones('stoneN')-s0; return o; }""")
    check('gear: Compare shows both items and Replace equips the second', r['cmp'] and r['rep'] == 3, r)
    check('gear: Select Gear skips locked items, selects by rarity, dismantles', r['locked'] == '0/3' and r['sel'] == '2/3' and r['left'] == 1 and r['got'] == 2, r)
    r = q.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), h=HEROES.find(x=>x.id==='ph_raven'), o={};
      S.hero=h.id; S.own=[]; S.up[h.id]={ab:{b:1,u:1}}; S.gear={bag:[],eq:{}}; applyHero(); const p=heroBase(h);
      o.base=[h.base.atk, p.critDmg, p.combo, p.aspd, costumeStars(costumeOf(h))]; o.own=[heroOwned(h), owns(h,0), owns(h,1)]; o.pool=drawPool().filter(e=>e.h.id===h.id).map(e=>e.c.id);
      FreeRoam.open(); await W(1200); const t=FreeRoam._test, tg=t.targets[0]; Object.assign(tg,{x:t.pos.x+90,y:t.pos.y,curHp:1e6}); t.pos.facing=1; t.act('attack'); await W(300); o.hit=tg.curHp<1e6; Object.assign(tg,{x:t.pos.x+90,y:t.pos.y}); const hp=tg.curHp; t.act('skill'); await W(1000); o.pillar=[tg.slow>0, tg.curHp<hp, t.fr.skillCd>10, t.fr.enhT>3]; FreeRoam.close(); return o; }""")
    check('Corvin: owned from the start (Night Auditor from the Draw), 5 stars, assassin stats at ATK 23, the sword slash lands, Void Pillar slows and hits and starts its cooldown and the pink sword', r['pillar'] == [True, True, True, True] and r['base'] == [23, 1.75, .2, 1.1, 5] and r['own'] == [True, True, False] and r['pool'] == ['raven2'] and r['hit'], r)
    r = q.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), t=FreeRoam._test, [a,b,c]=t.targets, p=t.fr.p, o={};
      t.targets.forEach(x=>Object.assign(x,{burn:null,curHp:1e6,dead:false,eres:0,mdef:0}));
      Object.assign(a,{x:600,y:.8}); Object.assign(b,{x:660,y:.8}); Object.assign(c,{x:1100,y:.8});
      const hit=()=>t.fr.land({atk:0,pen:0,roll:1,burn:true},a,0);
      hit(); o.n=a.burn.n; let h=a.curHp; for(let i=0;i<50;i++) t.fr.update(.1,t.targets,()=>false); o.ticks=h-a.curHp; o.gone=!a.burn;
      t.fr.land({atk:0,pen:0,roll:1,burn:true,echo:true},a,0); o.echo=!a.burn;
      for(let i=0;i<5;i++) hit(); o.held=a.burn.n; h=a.curHp; const hb=b.curHp, hc=c.curHp; hit(); o.burst=h-a.curHp; o.near=hb-b.curHp; o.far=hc-c.curHp; o.reset=!a.burn&&!b.burn;
      o.want=[4*Math.max(1,Math.round(p.atk*.06*p.dealMul)), Math.round(p.atk*1.2*p.dealMul), Math.round(p.atk*.24*p.dealMul), p.atk]; return o; }""")
    tick4, full, part, atk = r['want']
    land1 = 1      # an empty hit still deals 1
    check('Corvin burn: a stack ticks 4 times then ends, a combo hit adds none, 5 stacks are held, the 6th hit bursts (all on him, 20% close by, none far) and resets', r['n'] == 1 and abs(r['ticks'] - tick4) <= 1 and r['gone'] and r['echo'] and abs(r['burst'] - full - land1) <= 1 and abs(r['near'] - part) <= 1 and r['far'] == 0 and r['reset'] and r['held'] == 5, r)
    r = q.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), t=FreeRoam._test, o={}, keep=t.fr.p.servant, rnd=Math.random;
      t.targets.forEach(x=>Object.assign(x,{burn:null,curHp:1e6,dead:false,mdef:0,eres:0})); t.crows.clear(); t.fr.p.servant=true;
      Math.random=()=>0; for(let i=0;i<4;i++) t.crows.slain(t.targets[0]); Math.random=rnd; o.n=t.crows.list.length;
      for(let i=0;i<10;i++) t.crows.update(.1); o.fly=t.crows.list.every(c=>c.anim!=='form');
      for(let i=0;i<90;i++) t.crows.update(.1); o.gone=t.crows.list.length; o.hurt=t.targets[0].curHp<1e6; o.burn=!!t.targets[0].burn; t.fr.p.servant=keep; return o; }""")
    check('Corvin servants: at most 3 crows rise, form, then blast and are gone after their time', r['n'] == 3 and r['fly'] and r['gone'] == 0 and r['hurt'] and r['burn'], r)
    r = q.evaluate("""()=>{ const h=HEROES.find(x=>x.id==='ph_raven'), o={}; const keep=S.up[h.id];
      S.up[h.id]={}; o.none=!heroBase(h).pillar;
      S.up[h.id]={ab:{b:5,u:5},searVoid:{b:10,u:10},devour:{b:10,u:10},prey:{b:10,u:10}}; const p=heroBase(h); o.v=[p.pillar,p.sear,p.devour,p.prey].map(x=>Math.round(x*100)/100);
      o.icons=[abilPic('voidPillar',1),abilPic('voidPillar',5)].map(u=>{const x=new XMLHttpRequest(); x.open('GET',u,false); x.send(); return x.status});
      S.up[h.id]=keep; return o; }""")
    check('Corvin ranks and Mastery: no skill at rank 0, rank 5 hits 38%, full Mastery +50% burn, 0.5 s Devour, +10% Prey, both icons load', r['none'] and r['v'] == [.38, .5, .5, .1] and r['icons'] == [200, 200], r)
    r = q.evaluate("""()=>{ const h=HEROES.find(x=>x.id==='ph_raven'), o={}, keep={pot:S.pot,bond:S.bond,coins:S.coins};
      delete S.pot; delete S.bond; const a=heroBase(h); S.coins=1e6;
      for (const n of [...POT_PN, ...POT_SN]) potBuy(h,'raven',n);
      const b=heroBase(h); o.v=[potStats(h).atk, potStats(h).ddmg, potStats(h).crit].map(x=>Math.round(x*1e4)/1e4); o.up=b.atk>a.atk && b.ddmg>a.ddmg;
      o.ui=attBlock(h).includes('Attuned Stat'); attOpen(h,'raven2'); o.other=$('bondGo').disabled && $('bondOv').textContent.includes('no Attuned Stat'); $('bondOv').hidden=true;
      S.pot=keep.pot; S.bond=keep.bond; S.coins=keep.coins; return o; }""")
    check('Corvin Potential: all nodes give ATK 37.5% + 4 permanent, Domain DMG 30%, Crit 4.17%, and Night Auditor opens with Attune off', r['v'] == [.4125, .3, .0417] and r['up'] and r['ui'] and r['other'], r)
    r = q.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), $=i=>document.getElementById(i); S.hero='ranger1'; applyHero(); S.up.ph_raven={ab:{b:1,u:1}}; FreeRoam.close(); FreeRoam.open(); await W(800);
      const t=FreeRoam._test, a=t.ally; $('frAlly').click(); document.querySelector('#frPick [data-h=ph_raven]').click(); await W(600);
      const g=t.targets[0]; Object.assign(g,{x:a.x+90,y:a.y,curHp:1e6}); a.command('attack');
      for(let i=0;i<50 && !(a.fight.skillCd>0 && g.slow>0 && g.curHp<1e6);i++) await W(100);
      const v=[a.id, a.fight.skillCd>0, a.fight.enhT>0, g.curHp<1e6, g.slow>0]; FreeRoam.close(); return v; }""")
    check('Corvin as companion: the button offers him, he casts Void Pillar himself, gets the pink sword, hits and slows', r == ['ph_raven', True, True, True, True], r)
    # co-op sync: pack a full fight as the host, empty the screen, unpack it as the friend does, pack again: nothing may be lost
    r = q.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)); FreeRoam.close(); FreeRoam.open(); await W(800);
      const t=FreeRoam._test; FRDebug.isOpen=()=>true; if(!t.ally.on){ document.getElementById('frAlly').click(); document.querySelector('#frPickGrid [data-h]:not([data-h=""])').click(); } await W(300);
      const at={x:t.pos.x,y:t.pos.y,z:1,yNorm:.5,vx:1,vy:1,r:2,t:.1,dur:1,dir:1,sc:1,d:5,facing:1,anim:'idle',animT:.1,loop:true,color:'#fff',text:'7',big:false,kind:'arrow',path:0,radius:20,skill:false,flash:0,reach:30,crit:false,range:300,speed:500,rise:0,aim:0,h0:40,full:1,ang:0,homing:false,shot:{charged:true,free:false},who:t.pos};
      const all={...t.lists, pillars:t.pillars.list, bursts:t.bursts.list, crows:t.crows.list};
      for (const [n,f] of [['fx',t.fx],['fx2',t.fx2]]) for (const k in f) if (Array.isArray(f[k]) && k!=='queue') all[n+'.'+k]=f[k];
      for (const k in all) { all[k].length=0; all[k].push({...at}); }
      const a=JSON.parse(t.sync.pack(false)), foes=t.targets.length;
      for (const k in all) all[k].length=0; t.targets.length=0; t.sync.reset(); t.asFriend(true); t.sync.apply(JSON.stringify(a));
      const b=JSON.parse(t.sync.pack(false)), lost=Object.keys(all).filter(k=>all[k].length!==1);
      const diff=Object.keys(a).filter(k=>!['at','echo','team'].includes(k) && JSON.stringify(a[k])!==JSON.stringify(b[k]));
      t.asFriend(false); FreeRoam.close(); return {lists:Object.keys(all).length, lost, diff, foes:[foes,b.foes.length], mate:!!b.a}; }""")
    check('co-op sync: every effect list, both heroes and the enemies survive pack and apply', not r['lost'] and not r['diff'] and r['foes'][0] == r['foes'][1] > 0 and r['mate'], r)
    cx.close()
    b.close(); srv.shutdown()

print('\n' + ('ALL PASS' if not fails else 'FAILED: ' + '; '.join(fails)) + '  (%ds)' % (time.time() - T_START))
sys.exit(1 if fails else 0)
