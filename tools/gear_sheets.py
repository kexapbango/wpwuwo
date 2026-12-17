"""Cuts the gear art sheets into one picture per item kind and rarity: assets/items/gear/<kind>_<tier>.png (128 x 128, transparent), tier 0 Common to 4 Magical (4 is not used yet).
Each sheet is a transparent PNG with a clean gap between its pictures: columns = the 5 tiers, rows = the kinds, in the order given below.
Run from the project folder (needs Pillow and numpy), with any of the sheets:  python3 tools/gear_sheets.py gear=<png> off=<png> charm=<png> orb=<png>
  gear sheet (4 rows):     head, armor, acc, boots
  off-hand sheet (5 rows): stone, bracer, quiver, emblem, tome
  charm sheet (1 row):     charm
  orb sheet (1 row):       orb"""
import sys
import numpy as np
from PIL import Image

OUT, SIZE, FIT = 'assets/items/gear/', 128, 116
KINDS = {'gear': ['head', 'armor', 'acc', 'boots'], 'off': ['stone', 'bracer', 'quiver', 'emblem', 'tome'], 'charm': ['charm'], 'orb': ['orb']}
SHEETS = [(p, KINDS[k]) for k, p in (a.split('=', 1) for a in sys.argv[1:])]

def runs(v):
    out, s = [], None
    for i, x in enumerate(v):
        if x and s is None: s = i
        if not x and s is not None: out.append((s, i - 1)); s = None
    return out + ([(s, len(v) - 1)] if s is not None else [])

for path, kinds in SHEETS:
    im = Image.open(path).convert('RGBA'); a = np.array(im)[..., 3] > 20
    cols, rows = runs(a.any(axis=0)), runs(a.any(axis=1))
    assert len(cols) == 5 and len(rows) == len(kinds), (path, len(cols), len(rows))
    for r, (y0, y1) in enumerate(rows):
        for c, (x0, x1) in enumerate(cols):
            cell = im.crop((x0, y0, x1 + 1, y1 + 1)); cell = cell.crop(cell.getbbox())
            k = FIT / max(cell.size); cell = cell.resize((max(1, round(cell.width * k)), max(1, round(cell.height * k))), Image.LANCZOS)
            icon = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0)); icon.paste(cell, ((SIZE - cell.width) // 2, (SIZE - cell.height) // 2), cell)
            icon.save(f'{OUT}{kinds[r]}_{c}.png', optimize=True)
    print(path, '->', ', '.join(kinds))
