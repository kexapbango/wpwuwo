#!/usr/bin/env python3
"""Fit Corvin's slash flipbook to the path of his sword tip (does not edit the game).
usage, from anywhere:  python3 tools/corvin/slash_fit.py [sheet.png] [--frame 6] [--delay SEC] [--out strip.png]
  sheet    a 4x4 flipbook of 256 px frames (default assets/fx/slash_void.png)
  --frame  the frame with the full arc
  --delay  seconds before the slash shows, for the strip (default: the one in fr_shots.js)
Prints x, y, w, h, ang for SLASH in js/freeroam/fr_shots.js and saves a strip of the swing with them.
Needs playwright with Chromium, numpy, scipy, Pillow."""
import argparse, base64, functools, http.server, re, socketserver, tempfile, threading
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage, optimize
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT_R, END_R = 15, 9          # how far outside the blade tip the arc and its lower end run
TOP, UNDER = 65, 7            # degrees round the hand: where the arc starts, how far it ends below the resting blade

ap = argparse.ArgumentParser()
ap.add_argument('sheet', nargs='?', default=str(ROOT / 'assets/fx/slash_void.png'))
ap.add_argument('--frame', type=int, default=6)
ap.add_argument('--delay', type=float)
ap.add_argument('--out', default=str(Path(tempfile.gettempdir()) / 'corvin_slash.png'))
a = ap.parse_args()
if a.delay is None:
    a.delay = float(re.search(r'delay: ([\d.]+)', (ROOT / 'js/freeroam/fr_shots.js').read_text()).group(1))
uri = 'data:image/png;base64,' + base64.b64encode(Path(a.sheet).read_bytes()).decode()

# the hand and the blade tip at the end of the swing, from his feet (x forward, y up, screen px at scale 1)
TRACE = '''async () => {
  const id = 'ph_raven', g = Object.assign(document.createElement('canvas'), { width: 1000, height: 1000 }).getContext('2d');
  const pose = () => Rig.draw(g, id, 'attack', 0.2, false, 500, 700, false, 1, 0);
  pose(); await new Promise(r => setTimeout(r, 1500));
  const draw = g.drawImage.bind(g), got = {};
  g.drawImage = (im, x, y, w, h) => {
    const m = g.getTransform(), at = (u, v) => { const p = m.transformPoint(new DOMPoint(x + u * w, y + v * h)); return [p.x - 500, 700 - p.y]; };
    if (im.src.includes(id + '/3.png')) got.hand = at(.5, .5);
    if (im.src.includes(id + '/9.png')) got.tip = at(392 / 400, .5);
    draw(im, x, y, w, h);
  };
  pose(); return got;
}'''

STRIP = '''async ([uri, f, delay]) => {
  const def = HEROES.find(h => h.id === 'ph_raven'), img = new Image(); img.src = uri; await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 2000, height: 1100 }), g = c.getContext('2d');
  g.fillStyle = '#999'; g.fillRect(0, 0, 2000, 1100);
  [33, 50, 66, 83, 100, 116, 133, 150, 183, 233].forEach((ms, n) => {
    const ox = n % 5 * 400 + 170, oy = Math.floor(n / 5) * 550 + 420, t = ms / 1000 - delay, i = Math.floor(t * 60);
    Rig.draw(g, def.spr, 'attack', ms / 1000, false, ox, oy, false, 1, 0, null, { hide: ['SlashFX'] });
    if (t >= 0 && i < 16) {
      g.save(); g.translate(ox + f[0], oy - f[1]); g.rotate(-f[4] * Math.PI / 180);
      g.drawImage(img, i % 4 * 256, Math.floor(i / 4) * 256, 256, 256, 0, 0, f[2], f[3]); g.restore();
    }
    g.fillStyle = '#000'; g.font = '24px sans-serif'; g.fillText(ms + ' ms', ox - 60, oy + 50);
  });
  return c.toDataURL();
}'''

def fit(hand, tip):
    al = np.array(Image.open(a.sheet).convert('RGBA'))[..., 3]
    r0, c0 = a.frame // 4 * 256, a.frame % 4 * 256
    lab, _ = ndimage.label(al[r0:r0 + 256, c0:c0 + 256] > 200)
    m = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1          # the crescent without its loose sparks
    edge = np.array([(np.nonzero(m[r])[0].max(), r) for r in np.nonzero(m.any(1))[0]], float)
    R, low = np.hypot(*(tip - hand)), np.degrees(np.arctan2(*(tip - hand)[::-1])) - UNDER
    def res(p):
        x, y, w, h, ang = p; t = np.radians(ang); u, d = edge[:, 0] / 256 * w, edge[:, 1] / 256 * h
        v = np.c_[x + u * np.cos(t) + d * np.sin(t), y + u * np.sin(t) - d * np.cos(t)] - hand
        r = np.hypot(*v.T); deg = np.degrees(np.arctan2(v[:, 1], v[:, 0]))
        return np.r_[(r - R - OUT_R) / 12 * np.sqrt(20 / len(r)), (deg[-1] - low) / 2, (deg[0] - TOP) / 3, (r[-1] - R - END_R) / 6]
    return [round(float(v)) for v in optimize.least_squares(res, [-20, 290, 260, 320, 25]).x]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(); page = browser.new_page()
    page.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); page.wait_for_timeout(2500)
    got = page.evaluate(TRACE)
    box = fit(np.array(got['hand']), np.array(got['tip']))
    png = page.evaluate(STRIP, [uri, box, a.delay])
    browser.close()
srv.shutdown()
Path(a.out).write_bytes(base64.b64decode(png.split(',')[1]))
print('x: {}, y: {}, w: {}, h: {}, ang: {}'.format(*box))
print('strip:', a.out)
