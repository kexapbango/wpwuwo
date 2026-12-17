#!/usr/bin/env python3
"""Run sim: plays whole Arc 1 runs with the game's REAL day plan, encounters, fights, rest, food, EXP and card offers (animations and text skipped).
Nothing in the game is changed; the harness only replaces waits, the scene and the player's choices inside the test page. Results are logged by hand in docs/SIM_LOG.md.

usage (from the project root): python3 tools/run_sim.py [--n 300] [--builds bare,geared] [--atk .75,.6] [--boss 3] [--heroes id,id] [--save out.json]
builds: bare   = nothing bought, no cards, no rest, no food, no hunger
        normal = nothing bought, no gear; cards, rest, food
        early  = HP / ATK / DEF and specials level 3, ability rank 1; cards, rest, food
        geared = early + a Common Arc 1 item in every gear slot (random item, random small stats each run)
        max    = everything at the Arc 1 cap; no gear
player choices: rests below 40% HP or at 0 hunger until 70% HP; eats at 60 hunger; takes the best rarity, fills empty card slots first and replaces a lower card only
when all 9 are full; pays at the Mythic altar half the time (not with HP below 60%); declines duels below 60% HP; other choices are random.
atk = enemy ATK share per HP share (T.ENEMY.atk); boss = Arc 1 boss HP share (T.ENEMY.boss[0][0]); left out or 0 = the game's own value."""
import sys, os, json, threading, functools, http.server, multiprocessing as mp
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = sys.argv[1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d

JS = r"""async([hid,build,atk,bossHp,N])=>{
 for(const k of Object.keys(Scene)) if(typeof Scene[k]==='function' && k[0]!=='_' && !/^lane/.test(k)) Scene[k]=()=>Promise.resolve();
 window.requestAnimationFrame=()=>0; for(const f of ['showStats','drawTrack','renderBag','renderLoot','updateCardsBtn']) window[f]=()=>{};
 window.save=()=>{}; window.Audio=function(){ this.play=()=>Promise.resolve(); }; window.log=()=>{}; window.ask=async()=>true; window.message=async()=>{};
 let rounds=0; window.wait=()=>{ if(curSt) rounds=curSt.t+1; return Promise.resolve(); };
 window.NO_INTRO=true; S.arc=0; S.hero=hid; T.ENEMY.lvAtk*=atk/.75; if(bossHp) T.ENEMY.boss[0][0]=bossHp;
 const bare=build==='bare', hero0=HEROES.find(h=>h.id===hid), R=a=>a[Math.floor(Math.random()*a.length)];
 if(['early','geared','max'].includes(build)){ DEBUG.find(d=>d[0]==='Max all heroes')[2]();
   if(build!=='max'){const u=S.up[hid]; for(const k in u){const L=k==='ab'?1:Math.min(3,u[k].u); u[k]={b:L,u:L};}} } else S.up={};
 window.talk=async(w,t,ch)=>{ let ok=ch.map((c,i)=>({c,i})).filter(x=>!x.c.off); const low=S.hp<stats().maxhp*.6;
   if(ch.some(c=>/^Give blood/.test(c.label))){ const pay=ok.filter(x=>/^Give/.test(x.c.label)&&!(low&&/blood/.test(x.c.label))); return pay.length&&Math.random()<.5?R(pay).i:ch.length-1; }
   if(low){const f=ok.filter(x=>!/duel|Wake|Offer 20/.test(x.c.label)); if(f.length)ok=f;} return R(ok).i; };
 const best=l=>{const top=Math.max(...l.map(c=>RANK[c.r])); return R(l.filter(c=>RANK[c.r]===top));};
 window.chooseCard=async(o={})=>{ if(bare)return; const off=buildOffer(!!o.mythic); if(!off.length)return;
   const fresh=off.filter(c=>c.type!=='upgrade'&&(c.instant?scrollFree().length:!slotFull(c.slot))), ups=off.filter(c=>c.type==='upgrade'&&upTargets(c.r).length);
   let c=fresh.length?best(fresh):ups.length?best(ups):null;
   if(!c){ if(['skill','unique','stat'].every(slotFull)){ const n=best(off.filter(x=>x.type!=='upgrade')); const old=slotCards(n.slot).sort((a,b)=>RANK[a.r]-RANK[b.r])[0];
       if(RANK[n.r]>RANK[old.r]){delete run.cards[old.id]; run.cards[n.id]=1;} } return; }
   if(c.type==='upgrade'){const x=best(upTargets(c.r)); run.cards[x.id]=owned(x.id)+upGain(c.r,x);}
   else if(c.instant){(run.slots=run.slots||{})[R(scrollFree())]=1;} else run.cards[c.id]=1; };
 const gearUp=()=>{ S.gear={bag:[],eq:{},ext:0}; gearNorm(); const fams=gearFams(hero0);
   for(const sl of GSLOTS){ const ids=Object.keys(GEAR).filter(id=>GEAR[id].slot===sl&&GEAR[id].arc===0&&gearUse(hero0,id));
     if(!ids.length) continue; const id=R(ids); S.gear.bag=[]; gearAdd(id,0,1); gearEquip(hero0,0); } };
 let last='', bossLv=0, bossCards=0, bossGear=0;
 const realFight=fight; window.fight=async(e,...a)=>{ last=e.boss?'boss':e.pack?'pack':e.elite?'elite':'single';
   if(e.boss){bossLv=run.lv; bossCards=['skill','unique','stat'].reduce((s,t)=>s+slotCards(t).length,0);} return realFight(e,...a); };
 const o={n:0,win:0,reach:0,rounds:0,myth:0,lv:[],len:{},cards:0,dieDay:{},dieBy:{},err:0,gearSlots:0};
 for(let i=0;i<N;i++){
  run=S.run=null; S.bag=[]; S.loot=[]; S.coins=0; S.junk=0; S.hunger=100; if(build==='geared') gearUp(); o.gearSlots=Object.keys((S.gear&&S.gear.eq[hid])||{}).length;
  newRun(); S.hp=stats().maxhp; last=''; const len=run.arcDays; let dead=false,won=false,steps=0,reached=false;
  try{ while(!dead&&!won&&steps++<80){
    let p=stats();
    if(bare) S.hunger=100; else {
      while(S.hunger<=60&&S.bag.length){bagSel=0; eatSel();}
      if(S.hp<p.maxhp*.4||S.hunger<=0){ let g=0; while((S.hp<stats().maxhp*.7||S.hunger<50)&&g++<200) restFor(30); }
      p=stats(); if(S.hunger>0) S.hunger=Math.max(0,S.hunger-T.HUNGER_STEP*p.hungerMul); else S.hp=Math.max(1,S.hp-Math.max(1,Math.round(p.maxhp*T.STARVE_HP)));
    }
    if(p.stepDrain){S.hp-=p.maxhp*p.stepDrain; if(S.hp<=0){dead=true;last='drain';break;}}
    const n=run.plan[run.node]; if(n.real==='boss') reached=true;
    if(!await resolve(n)){dead=true;break;}
    if(n.real==='boss'){won=true;break;}
    if(owned('finaldest')&&run.day<daysInArc()){run.day=daysInArc();run.node=0;planDay();consume('finaldest');newDay();}
    else { run.node++; if(run.node>=T.NODES_PER_DAY){run.day++;run.node=0;planDay();newDay();} }
  }}catch(e){o.err++; o.msg=String(e&&e.stack||e); continue;}
  o.n++; if(slotCards('mythic').length)o.myth++; const L=o.len[len]||(o.len[len]={n:0,win:0,reach:0,lv:0}); L.n++;
  if(reached){o.reach++;L.reach++; o.lv.push(bossLv); L.lv+=bossLv; o.cards+=bossCards;}
  if(won){o.win++;L.win++;o.rounds+=rounds;} else {o.dieDay[run.day]=(o.dieDay[run.day]||0)+1; o.dieBy[last]=(o.dieBy[last]||0)+1;}
 }
 return o;}"""

def work(args):
    hid, cells, n, port = args
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for build, atk, boss in cells:
            pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % port); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(1000)
            pg.evaluate("S.hero=%s; document.querySelector('[data-p=\"adv\"]').click()" % json.dumps(hid)); pg.wait_for_timeout(200)
            pg.evaluate("document.getElementById('start').click()"); pg.wait_for_timeout(500)
            r = pg.evaluate(JS, [hid, build, atk, boss, n]); r['pageErrors'] = errs[:2]; out['%s|%s|%s|%s' % (hid, build, atk, boss)] = r; pg.close()
        b.close()
    return out

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    n = int(opt('--n', 300)); boss = float(opt('--boss', 0))
    heroes = opt('--heroes', 'ranger1,ranger2,ranger3,dark_oracle3').split(',')
    cells = [(b, float(a), boss) for a in opt('--atk', '.75').split(',') for b in opt('--builds', 'bare,geared').split(',')]
    out = {}
    with mp.get_context('spawn').Pool(len(heroes)) as pool:
        for r in pool.map(work, [(h, cells, n, srv.server_address[1]) for h in heroes]): out.update(r)
    if opt('--save'): json.dump(out, open(opt('--save'), 'w'), indent=1)
    print('%-32s %6s %6s %5s %5s %5s %5s %5s' % ('hero|build|atk|boss', 'reach%', 'clear%', 'lv', 'lvTop', 'cards', 'myth%', 'rnds'))
    for k, r in out.items():
        lv = sorted(r['lv']) or [0]
        print('%-32s %6.0f %6.0f %5.1f %5d %5.1f %5.0f %5.1f' % (k, 100 * r['reach'] / max(1, r['n']), 100 * r['win'] / max(1, r['n']), sum(lv) / len(lv), lv[int(len(lv) * .95)] if len(lv) > 1 else lv[0],
              r['cards'] / max(1, r['reach']), 100 * r['myth'] / max(1, r['n']), r['rounds'] / max(1, r['win'])))
        if r['err'] or r['pageErrors']: print('   ERRORS', r['err'], r.get('msg'), r['pageErrors'])

if __name__ == '__main__': main()
