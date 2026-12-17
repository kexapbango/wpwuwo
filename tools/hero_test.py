#!/usr/bin/env python3
"""Hero test: every hero through the same fixed fights, at mid and max upgrades, in each arc, with the game's real fight(). No gear, no Mythic.

usage (from the project root): python3 tools/hero_test.py [--cards 0|1] [--arcs 0,1,2] [--save out.json]
builds: mid = HP / ATK / DEF level 10 x arc + 5, specials 5, ability rank 3;  max = level 10 x arc + 10, specials 10, rank 5
cards:  0 = none; 1 = 8 new random cards each fight (best rarity of each offer, empty slots first)
The reference enemy is an orc at the arc's 100% day (HP / ATK from T.ENEMY).
  dmg    = damage per round (median of 30 fights) over 30 rounds on a target that cannot die (it hits with reference ATK; the hero is healed every beat);  late = rounds 21-30 / rounds 1-10
  tank   = rounds survived against twice the reference ATK, target cannot die (median, stops at 200)
  single / group / long = how many times stronger (HP and ATK) the enemy can be and still be beaten half the time:
           one reference enemy / three of them / one with 8x HP and 0.5x ATK"""
import sys, json, threading, functools, http.server, multiprocessing as mp
from playwright.sync_api import sync_playwright
from run_sim import ROOT, Quiet, opt

JS = r"""async([hid,cards,a,build])=>{
 for(const k of Object.keys(Scene)) if(typeof Scene[k]==='function' && k[0]!=='_' && !/^lane/.test(k)) Scene[k]=()=>Promise.resolve();
 window.requestAnimationFrame=()=>0; for(const f of ['showStats','drawTrack','renderBag','renderLoot','updateCardsBtn']) window[f]=()=>{};
 window.save=()=>{}; window.Audio=function(){ this.play=()=>Promise.resolve(); }; window.log=()=>{}; window.gainXp=async()=>{}; window.chooseCard=async()=>{}; window.ask=async()=>true; window.message=async()=>{}; window.NO_INTRO=true;
 const R=a=>a[Math.floor(Math.random()*a.length)], best=l=>{const t=Math.max(...l.map(c=>RANK[c.r])); return R(l.filter(c=>RANK[c.r]===t));};
 let tick=null, rounds=0; window.wait=()=>{ if(curSt){rounds=curSt.t+1; if(tick)tick();} return Promise.resolve(); };
 const deal=()=>{ run.cards={}; run.slots={}; if(!cards)return; for(let i=0;i<8;i++){ const off=buildOffer(false);
   const fresh=off.filter(c=>c.type!=='upgrade'&&(c.instant?scrollFree().length:!slotFull(c.slot))), ups=off.filter(c=>c.type==='upgrade'&&upTargets(c.r).length);
   const c=fresh.length?best(fresh):ups.length?best(ups):null; if(!c)continue;
   if(c.type==='upgrade'){const x=best(upTargets(c.r)); run.cards[x.id]=owned(x.id)+upGain(c.r,x);} else if(c.instant){(run.slots=run.slots||{})[R(scrollFree())]=1;} else run.cards[c.id]=1; } };
 const out={};
 {
  S.arc=a; S.hero=hid; const L=10*a+(build==='max'?10:5), sp=build==='max'?10:5, ab=build==='max'?5:3, h=HEROES.find(x=>x.id===hid);
  S.up={}; const u=S.up[hid]={lv:{b:L,u:L}}; for(const k of h.sp||[])u[k]={b:sp,u:sp}; if(h.ab)u.ab={b:ab,u:ab};
  S.gear={bag:[],eq:{},ext:0}; run=S.run=null; S.hunger=100; newRun(); run.day=T.ARC_DAYS[a][1]-1;
  const ref=()=>makeEnemy('orc','fight');
  const go=async(e)=>{ deal(); run.dayFights=0; S.hunger=100; S.hp=stats().maxhp; rounds=0; const ok=await fight(e); return ok; };
  const dummy=(atkMul)=>{ const e=ref(); e.hp=e.maxhp=e.maxhp*200; e.atk*=atkMul; return e; };
  const rate=[], lr=[];          // median of 30 fights: a card can end a fight early (a kill by % of HP, or the hero falls)
  for(let i=0;i<30;i++){ const e=dummy(1), at={}; let done=0, n=0; tick=()=>{ S.hp=stats().maxhp; const t=curSt.t; done=e.maxhp-Math.max(0,e.hp); n=t; for(const m of [10,20,30]) if(t>=m&&at[m]==null) at[m]=done; if(t>=30) throw 'stop'; };
    try{ await go(e); }catch(x){ if(x!=='stop') throw x; } if(n>0) rate.push(done/n); if(at[30]!=null&&at[10]>0) lr.push((at[30]-at[20])/at[10]); }
  const med=l=>l.length?l.sort((x,y)=>x-y)[l.length>>1]:0;
  tick=null;
  const t=[]; for(let i=0;i<30;i++){ const e=dummy(2); tick=()=>{ if(curSt.t>=200) throw 'stop'; }; try{ await go(e); t.push(Math.min(200,rounds)); }catch(x){ if(x!=='stop') throw x; t.push(200); } }
  tick=null; t.sort((x,y)=>x-y);
  const scale=(e,k)=>{ for(const x of [e,...(e.packUnits||[])]){ x.hp=x.maxhp=Math.max(1,Math.round(x.maxhp*k)); x.atk*=k; } return e; };
  const make={ single:()=>ref(), long:()=>{const e=ref(); e.hp=e.maxhp=e.maxhp*8; e.atk*=.5; return e;},
    group:()=>{ const e=ref(); e.pack=true; e.intro=''; e.packUnits=[0,1].map(slot=>{const x=ref(); return Object.assign({id:'min'+slot,slot},x);}); return e; } };
  const r={dmg:med(rate), late:med(lr), tank:t[15]};
  for(const m in make){ let lo=Math.log(.1), hi=Math.log(100);
    for(let i=0;i<9;i++){ const k=Math.exp((lo+hi)/2); let w=0; for(let j=0;j<80;j++){ const e=scale(make[m](),k); if(await go(e) && e.hp<=0) w++; } if(w>=40) lo=(lo+hi)/2; else hi=(lo+hi)/2; }
    r[m]=Math.exp((lo+hi)/2); }
 return r;
 }
}"""

def work(args):
    hid, cards, arcs, port = args
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--disable-dev-shm-usage'])
        for a in arcs:
            for build in ('mid', 'max'):
                pg = b.new_page()          # a fresh page per cell: thousands of fights in one page run out of memory
                pg.goto('http://127.0.0.1:%d/index.html' % port); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(1000)
                pg.evaluate("document.querySelector('[data-p=\"adv\"]').click()"); pg.wait_for_timeout(200)
                pg.evaluate("document.getElementById('start').click()"); pg.wait_for_timeout(500)
                out['%d|%s' % (a + 1, build)] = pg.evaluate(JS, [hid, cards, a, build]); pg.close()
                print(hid, a + 1, build, json.dumps(out['%d|%s' % (a + 1, build)]), file=sys.stderr, flush=True)
        b.close()
    return hid, out

def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    cards = int(opt('--cards', 0)); arcs = [int(x) for x in opt('--arcs', '0,1,2').split(',')]
    heroes = ['ranger1', 'ranger2', 'ranger3', 'dark_oracle3']
    with mp.get_context("spawn").Pool(2) as pool:
        out = dict(pool.map(work, [(h, cards, arcs, srv.server_address[1]) for h in heroes]))
    if opt('--save'): json.dump(out, open(opt('--save'), 'w'), indent=1)
    for key in out[heroes[0]]:
        print('arc|build', key)
        for h in heroes: print('  %-14s' % h, ' '.join('%s %.2f' % kv for kv in out[h][key].items()))

if __name__ == '__main__': main()
