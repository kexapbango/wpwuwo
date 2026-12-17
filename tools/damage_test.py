#!/usr/bin/env python3
"""Damage test: every hero against targets that cannot die, using the game's real fight() and the Fight data counters. No cards, no gear.
The hero cannot die either (HP is set to 60% on every beat), so healing = healing received + excess healing.

usage (from the project root): python3 tools/damage_test.py [--n 60] [--save out.json]
builds: base = nothing bought; starter = HP / ATK / DEF and specials 3, ability rank 1; mid = 5, 5, rank 3; max = 10, 10, rank 5 (Arc 1)
tests:  one   = one Arc 1 creature at the 100% day; three = three of them. Every hero meets the same list of creatures.
        heavy = one orc with 3x ATK and 60 speed, for damage taken, healing and the survival estimate (max HP / (HP lost - healing) per round)
        mortal = three creatures, but the hero CAN die (full HP, no top-up, 30 rounds at most): damage dealt before he falls, and rounds alive"""
import sys, json, threading, functools, http.server, multiprocessing as mp
from playwright.sync_api import sync_playwright
from run_sim import ROOT, Quiet, opt

HEROES = ['ranger1', 'ranger2', 'ranger3', 'dark_oracle3']
BUILDS = {'base': None, 'starter': (3, 3, 1), 'mid': (5, 5, 3), 'max': (10, 10, 5)}   # core level, specials level, ability rank

JS = r"""async([hid,lv,n])=>{
 for(const k of Object.keys(Scene)) if(typeof Scene[k]==='function' && k[0]!=='_' && !/^lane/.test(k)) Scene[k]=()=>Promise.resolve();
 window.requestAnimationFrame=()=>0; for(const f of ['showStats','drawTrack','renderBag','renderLoot','updateCardsBtn','log']) window[f]=()=>{};
 window.save=()=>{}; window.Audio=function(){ this.play=()=>Promise.resolve(); }; window.gainXp=async()=>{}; window.chooseCard=async()=>{}; window.NO_INTRO=true;
 S.arc=0; S.hero=hid; const h=HEROES.find(x=>x.id===hid); S.up={};
 if(lv){ const [c,sp,ab]=lv, u=S.up[hid]={lv:{b:c,u:c}}; for(const k of h.sp||[])u[k]={b:sp,u:sp}; if(h.ab)u.ab={b:ab,u:ab}; }
 S.gear={bag:[],eq:{},ext:0}; run=S.run=null; S.hunger=100; newRun(); run.day=T.ARC_DAYS[0][1]-1; run.cards={}; const maxhp=stats().maxhp;
 const pool=stage(0).pool, key=i=>pool[(i*7+Math.floor(i/pool.length))%pool.length];      // the same creatures for every hero
 const big=e=>{ e.hp=e.maxhp=1e7; return e; };
 const make={ one:i=>big(makeEnemy(key(i),'fight')),
   three:i=>{ const e=big(makeEnemy(key(3*i),'fight')); e.pack=true; e.intro=''; e.packUnits=[0,1].map(slot=>Object.assign(big(makeEnemy(key(3*i+1+slot),'fight')),{id:'min'+slot,slot})); return e; },
   heavy:i=>{ const e=big(makeEnemy('orc','fight')); e.atk*=3; e.spd=60; return e; } };
 const out={maxhp};
 make.mortal=make.three;
 for(const m in make){ const sum={10:{},30:{}}, mortal=m==='mortal'; let dm=0, rd=0;
  for(let i=0;i<n;i++){ const at={}; window.wait=()=>{ if(curSt){ if(!mortal) S.hp=stats().maxhp*.6; for(const r of [10,30]) if(curSt.t>=r&&!at[r]) at[r]=JSON.parse(JSON.stringify(fdCur)); if(curSt.t>=30) throw 'stop'; } return Promise.resolve(); };
    run.dayFights=0; S.hp=mortal?maxhp:maxhp*.6; S.fd=null; try{ await fight(make[m](i)); }catch(x){ if(x!=='stop') throw x; }
    if(mortal){ const l=S.fd.last; dm+=(l.basic+l.skill+l.thorns+l.dot+l.misc)/n; rd+=Math.min(30,l.rounds)/n; continue; }
    if(!at[30]) return {error:m+' fight '+i+' ended before round 30'};
    for(const r of [10,30]){ const d=at[r], s=sum[r]; for(const k in d) if(typeof d[k]==='number') s[k]=(s[k]||0)+d[k]/n;
      for(const src in d.by) for(const as in d.by[src]) s[src+': '+as]=(s[src+': '+as]||0)+d.by[src][as]/n; } }
  out[m]=mortal?{dmg:dm,rounds:rd}:sum; }
 return out;}"""

def work(args):
    hid, n, port = args
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--disable-dev-shm-usage'])
        for name, lv in BUILDS.items():
            pg = b.new_page()
            pg.goto('http://127.0.0.1:%d/index.html' % port); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(1000)
            pg.evaluate("document.querySelector('[data-p=\"adv\"]').click()"); pg.wait_for_timeout(200)
            pg.evaluate("document.getElementById('start').click()"); pg.wait_for_timeout(500)
            out[name] = pg.evaluate(JS, [hid, lv, n]); pg.close()
        b.close()
    return hid, out

def total(d, keys): return sum(d.get(k, 0) for k in keys)
def stopped(d):                              # % of the enemies' attacks that did nothing (evaded, immune, stunned, blinded)
    no = total(d, ['stunned', 'blinded']); return 100 * (total(d, ['dodged', 'immune']) + no) / max(1, d.get('attacks', 0) + no)
def row(r):                                  # the headline numbers of one hero + build
    dmg = lambda m, t: total(r[m][t], ['basic', 'skill', 'thorns', 'dot', 'misc'])
    h = r['heavy']['30']; lost = total(h, ['taken', 'self']); heal = total(h, ['ls', 'sv', 'heal', 'over']); net = (lost - heal) / 30
    return {'one10': dmg('one', '10'), 'one30': dmg('one', '30'), 'three10': dmg('three', '10'), 'three30': dmg('three', '30'),
            'dead': r.get('mortal', {}).get('dmg', 0), 'alive': r.get('mortal', {}).get('rounds', 0), 'stop1': stopped(r['one']['30']), 'stop3': stopped(r['three']['30']), 'lost': lost, 'blocked': total(h, ['bDef', 'bDr', 'bBlock', 'bShield']), 'heal': heal, 'survive': r['maxhp'] / net if net > 0 else None}

def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    n = int(opt('--n', 60))
    with mp.get_context('spawn').Pool(2) as pool:
        out = dict(pool.map(work, [(h, n, srv.server_address[1]) for h in HEROES]))
    if opt('--save'): json.dump(out, open(opt('--save'), 'w'), indent=1)
    for b in BUILDS:
        print('==', b)
        for h in HEROES:
            r = out[h][b]
            if 'error' in r: print(h, r['error']); continue
            print('  %-13s maxhp %d ' % (h, r['maxhp']) + ' '.join('%s %s' % (k, '-' if v is None else round(v)) for k, v in row(r).items()))
            d = r['one']['30']; print('      one30: ' + ', '.join('%s %d' % (k, d[k]) for k in d if ':' in k) + ', thorns %d, burn/poison %d' % (d['thorns'], d['dot']))

if __name__ == '__main__': main()
