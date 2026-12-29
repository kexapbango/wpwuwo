#!/usr/bin/env python3
"""Proves the game runs without the old Adventure: loads it with every js/adventure/ file blocked, plays Free Roam,
presses the menu buttons at random and fails on any page error. Also run with a saved Adventure run in the save."""
import functools, http.server, json, pathlib, random, socketserver, sys, threading
from playwright.sync_api import sync_playwright
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
CLICK = """n => { const l = [...document.querySelectorAll('button, [data-p], [data-i], [data-id]')].filter(e => e.offsetParent && !e.disabled
  && !/reset|remove|clear/i.test(e.textContent)); if (!l.length) return null; const e = l[Math.floor(n * l.length)]; const k = e.id || e.textContent.trim().slice(0, 30); e.click(); return k; }"""
bad = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for label, seed in [('new save', None), ('save with a run in progress', {'run': {'id': 1, 'day': 2, 'node': 0, 'lv': 3, 'xp': 0, 'coins': 5, 'junk': 2, 'cards': {'atk': 1}, 'flags': {}, 'effects': [], 'plan': []}})]:
        pg = b.new_context(viewport={'width': 812, 'height': 375}).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/js/adventure/**', lambda r: r.fulfill(body='', content_type='application/javascript'))
        pg.goto(URL); pg.wait_for_timeout(1200)
        if seed: pg.evaluate('x => { Object.assign(S, x); run = S.run; save(); }', seed); pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate('FreeRoam.open()'); pg.wait_for_timeout(3000); pg.evaluate('FreeRoam.close()')
        rnd, last = random.Random(1), []
        for i in range(400):
            last = (last + [pg.evaluate(CLICK, rnd.random())])[-4:]
            pg.wait_for_timeout(25)
            if errs: break
        print(label, ':', 'OK' if not errs else 'FAIL %s after %s' % (errs[:3], last))
        bad += errs
    b.close()
sys.exit(1 if bad else 0)
