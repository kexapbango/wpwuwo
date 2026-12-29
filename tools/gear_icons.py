#!/usr/bin/env python3
"""Weapon and shield tile icons, cut from the weapon sheets (run from the project root after a sheet changes).
assets/weapons/<family>.png -> assets/items/gear/held/<family>_<design>_<image>.png, 128 x 128 (image 0..4 = gearLook).
Long weapons are tilted 45 degrees, tip up; bows and shields stay upright."""
import os
from PIL import Image

OUT = 'assets/items/gear/held'
CELLS = {'sword': (400, 128), 'saber': (400, 128), 'axe': (400, 128), 'cudgel': (400, 128), 'spear': (512, 128),
         'dagger': (400, 128), 'staff': (400, 128), 'bow': (200, 320), 'shield': (160, 160)}      # as WPACK in js/heroes/weapons.js

os.makedirs(OUT, exist_ok=True)
for fam, (w, h) in CELLS.items():
    sheet = Image.open('assets/weapons/%s.png' % fam).convert('RGBA')
    for d in range(sheet.height // h):
        for c in range(sheet.width // w):
            im = sheet.crop((c * w, d * h, (c + 1) * w, (d + 1) * h))
            if w > h: im = im.rotate(45, Image.BICUBIC, expand=True)
            box = im.getbbox()
            if not box: continue
            im = im.crop(box); im.thumbnail((124, 124), Image.LANCZOS)
            out = Image.new('RGBA', (128, 128)); out.paste(im, ((128 - im.width) // 2, (128 - im.height) // 2))
            out.save('%s/%s_%d_%d.png' % (OUT, fam, d + 1, c), optimize=True)
