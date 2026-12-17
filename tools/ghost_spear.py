"""Makes assets/weapons/ghost_spear.png: the Blade Warden's own spear part (assets/heroes/ranger3/9.png, 344 px of spear) with only the shaft stretched
to the 470 px of the spear designs (GAME_DESIGN 12, Ghost weapon). The tip and the butt are kept as drawn; the result is a 512 x 128 cell laid out like the cells of assets/weapons/spear.png.
Run once from the project folder (needs Pillow): python3 tools/ghost_spear.py. The packer rewrites assets/heroes/ranger3, so the picture lives in assets/weapons."""
from PIL import Image
SRC, OUT, COL, ADD = 'assets/heroes/ranger3/9.png', 'assets/weapons/ghost_spear.png', 150, 126     # COL: a plain shaft column (columns 41 to 250 are the same); ADD: 470 - 344
im = Image.open(SRC).convert('RGBA'); w, h = im.size
out = Image.new('RGBA', (w + ADD, h))
out.paste(im.crop((0, 0, COL, h)), (0, 0))
col = im.crop((COL, 0, COL + 1, h))
for i in range(ADD): out.paste(col, (COL + i, 0))
out.paste(im.crop((COL, 0, w, h)), (COL + ADD, 0))
out.crop((0, 0, 512, h)).save(OUT)
print(OUT, out.crop((0, 0, 512, h)).getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
