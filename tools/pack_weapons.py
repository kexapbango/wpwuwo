#!/usr/bin/env python3
"""Packs the weapon art pack into ONE sheet per family: assets/weapons/<family>.png, with every weapon in the rig's STANDARD BOX.

Usage:  python3 tools/pack_weapons.py <weapon pack root> [--imgs N]

Reads <root>/extracted_sheets_group/<axes|bows|cudgels|daggers|sabers|spears|swords>/PNG/<Name>_<design 1..8>/<image 1..5>.png
and <root>/group/<shields|staves>/PNG/... The pack's pictures are cropped to odd sizes, but the rigs hold weapons in fixed boxes:
  - held melee weapons (sword, saber, axe, cudgel, spear, dagger): 400 x 128, the hilt at the left end (left edge x = 7, vertical middle y = 66), like every creature weapon and the Warden's rig part;
    a family in CELLW gets a wider cell (spear 512 x 128), the extra width on the tip side;
  - bow: 200 x 320, the grip (the right-most middle of the curve) at x = 137, y = 160, like the Forest Ranger bow part;
  - staff and shield: kept as the pack has them (400 x 128 and 160 x 160), no hero uses them yet.
Each weapon is scaled by one factor per family (so the family keeps its own proportions) and placed by its picture's bounding box, so the weapon can replace the rig's own part by a plain image swap.
Axes keep their pack length (about 80% of a sword): their heads already fill the box height, so they cannot be scaled up, and they are not lengthened.
Spears: the packer lengthens only the plain SHAFT (the longest run of thin columns) to STRETCH; the head, grip and outline stay as drawn.
A sheet is a plain grid: column = image - 1 (the first N images, default 5 = Common .. Legendary, Magical), row = design - 1. WPACK in js/heroes/weapons.js has the cell sizes and `cols`.
Designs listed in FLIPV are turned upside down so every curved blade smiles (edge down, back on top).
It also writes js/scene/wlen.js: the drawn length of every weapon (WLEN), which the slash effect follows. Never ship the pack's files one by one.
"""
import sys, os, glob, statistics, json
from PIL import Image

# family key -> (subfolder of the pack root, kind, scale target). kind: 'melee' | 'bow' | 'raw'. For melee the target is the long-side width of a typical creature weapon of that type
# (measured from the user's grouped creature weapons: sword 360, dagger 270, spear 342, axe 338, cudgel 325; the saber follows the sword).
FAMS = {
    'sword': ('extracted_sheets_group/swords', 'melee', 360), 'saber': ('extracted_sheets_group/sabers', 'melee', 360),
    'axe': ('extracted_sheets_group/axes', 'melee', 338), 'cudgel': ('extracted_sheets_group/cudgels', 'melee', 325),
    'spear': ('extracted_sheets_group/spears', 'melee', 342), 'dagger': ('extracted_sheets_group/daggers', 'melee', 270),
    'bow': ('extracted_sheets_group/bows', 'bow', 280),
    'staff': ('group/staves', 'raw', 0), 'shield': ('group/shields', 'raw', 0),
}
MELEE_BOX, MELEE_LEFT, MELEE_MID = (400, 128), 7, 66
FLIPV = {'sword': [3, 5, 6, 7], 'spear': [5, 8], 'saber': [3]}     # family -> designs the pack draws upside down: a curved blade must SMILE (belly = cutting edge down, tip up, back on top) because the hero cuts from the sky to the ground
LEFT = {'spear': 28}                      # family -> x of the butt end in the box (default MELEE_LEFT): the Warden's own spear has its butt at 28 and the hand holds it 52 px in, so the pack's spears sit the same way
STRETCH = {'spear': 470}                  # family -> drawn length every look's shaft is lengthened to (spear: about 470, longer than the Warden's own 344)
CELLW = {'spear': 512}                    # family -> cell width when the lengthened weapon does not fit the 400 box: the extra width is on the tip side, so the left 400 x 128 still lines up with the standard box (js/heroes/weapons.js WPACK box)
BOW_BOX, BOW_RIGHT, BOW_MID = (200, 320), 137, 160


def load(root, sub, imgs):
    dirs = {}
    for d in glob.glob(os.path.join(root, sub, 'PNG', '*')):
        n = os.path.basename(d).rsplit('_', 1)[-1]
        if n.isdigit(): dirs[int(n)] = d
    designs = sorted(dirs)
    return designs, {(dn, c): Image.open(os.path.join(dirs[dn], f'{c + 1}.png')).convert('RGBA') for dn in designs for c in range(imgs)}


def lengthen(c, target):
    """lengthen only the SHAFT so the picture is `target` wide (every look of a family ends equally long): the shaft is the longest run of columns clearly thinner than the head
    (the limit starts at 40% of the tallest column and is relaxed to 80% until the run can reach the target; a plain pole with no taller head uses 15% to 55% of its length); its first and last 12 px (the pommel and the join to the head) keep their size,
    and the run is stretched at most 3 times. A weapon with no shaft run at all is left as drawn."""
    if c.width >= target: return c
    a = c.split()[3].load(); W, H = c.size; ext = []
    for x in range(W):
        ys = [y for y in range(H) if a[x, y] > 20]; ext.append(ys[-1] - ys[0] + 1 if ys else 0)
    mx = max(ext); need = target - W; MARGIN = 12; pick = None
    for thr in (.40, .50, .60, .70, .80):
        best = (0, 0, 0); i = 0
        while i < W:
            if 0 < ext[i] <= mx * thr:
                j = i
                while j < W and 0 < ext[j] <= mx * thr: j += 1
                if j - i > best[0]: best = (j - i, i, j)
                i = j
            else: i += 1
        n, i, j = best
        if n - 2 * MARGIN >= 30:
            pick = (i + MARGIN, j - MARGIN)
            if (n - 2 * MARGIN) * 2 >= need: break                       # long enough to reach the target without more than a x3 stretch
    if not pick:                                              # a plain pole (the head is no taller than the shaft): stretch the part between the butt and the head, 15% to 55% of the length
        pick = (int(W * .15), int(W * .55))
    i, j = pick; n = j - i; new = min(n + need, n * 3)
    out = Image.new('RGBA', (W - n + new, H), (0, 0, 0, 0))
    out.paste(c.crop((0, 0, i, H)), (0, 0)); out.paste(c.crop((i, 0, j, H)).resize((new, H), Image.LANCZOS), (i, 0)); out.paste(c.crop((j, 0, W, H)), (i + new, 0))
    return out


def place(im, scale, box, anchor, stretch=0, left=MELEE_LEFT):
    """scale the picture (and lengthen its shaft when asked), then put its bounding box on the anchor inside a transparent box-sized canvas"""
    bb = im.getbbox()
    if not bb: return Image.new('RGBA', box, (0, 0, 0, 0))
    c = im.crop(bb)
    if scale != 1: c = c.resize((max(1, round(c.width * scale)), max(1, round(c.height * scale))), Image.LANCZOS)
    if stretch: c = lengthen(c, stretch)
    out = Image.new('RGBA', box, (0, 0, 0, 0))
    if anchor == 'left':
        x, y = left, round(MELEE_MID - c.height / 2)
    else:
        x, y = round(BOW_RIGHT - c.width), round(BOW_MID - c.height / 2)
    x = min(max(x, 0), box[0] - c.width); y = min(max(y, 0), box[1] - c.height)       # never cut a weapon off
    out.alpha_composite(c, (x, y))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    imgs = 5
    for a in sys.argv[1:]:
        if a.startswith('--imgs'):
            imgs = int(a.split('=')[1]) if '=' in a else int(sys.argv[sys.argv.index(a) + 1])
    if not args:
        sys.exit(__doc__)
    root = args[0]
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'weapons')
    os.makedirs(out, exist_ok=True)
    lens = {}
    for fam, (sub, kind, target) in FAMS.items():
        designs, src = load(root, sub, imgs)
        for (dn, c) in list(src):
            if dn in FLIPV.get(fam, []): src[(dn, c)] = src[(dn, c)].transpose(Image.FLIP_TOP_BOTTOM)
        if kind == 'raw':
            w, h = src[(designs[0], 0)].size; cells = {k: v for k, v in src.items()}; scale = 1
        else:
            box, anchor = (MELEE_BOX, 'left') if kind == 'melee' else (BOW_BOX, 'right')
            # the family scale comes from looks 1-4, so adding the 5th never resizes them
            bbs = [v.getbbox() for (_, c), v in src.items() if c < 4]; bw = [b[2] - b[0] for b in bbs]; bh = [b[3] - b[1] for b in bbs]
            if kind == 'melee':       # one factor per family: the typical width reaches the target, no weapon may leave the box
                scale = min(target / statistics.median(bw), (box[0] - LEFT.get(fam, MELEE_LEFT) - 1) / max(bw), (box[1] - 4) / max(bh))
            else:                     # the bow: its typical height reaches the target
                scale = min(target / statistics.median(bh), (BOW_RIGHT - 18) / max(bw), (box[1] - 40) / max(bh))
            box = (CELLW.get(fam, box[0]), box[1])        # the scale above uses the standard box, so a wider cell changes only the length, not the thickness
            w, h = box; cells = {k: place(v, scale, box, anchor, STRETCH.get(fam, 0), LEFT.get(fam, MELEE_LEFT)) for k, v in src.items()}
        ncol = 1 + max(c for (_, c) in cells)
        lens[fam] = [[(lambda b: b[2] - b[0] if b else 0)(cells[(dn, c)].getbbox()) for c in range(ncol)] for dn in designs]
        sheet = Image.new('RGBA', (w * ncol, h * len(designs)), (0, 0, 0, 0))
        for (dn, c), im in cells.items(): sheet.paste(im, (c * w, (designs.index(dn)) * h))
        path = os.path.join(out, fam + '.png')
        sheet.save(path, optimize=True)
        print(f'{fam}: {len(designs)} designs x {ncol} images, cell {w}x{h}, scale x{scale:.2f}, sheet {sheet.size[0]}x{sheet.size[1]}, {os.path.getsize(path) // 1024} KB')

    with open(os.path.join(out, '..', '..', 'js', 'scene', 'wlen.js'), 'w') as f:
        f.write('// Generated by tools/pack_weapons.py - do not edit. WLEN[family][design - 1][image - 1] = the drawn length (px) of the weapon in its sheet cell (the slash follows it).\n')
        f.write('const WLEN = {\n' + ',\n'.join(f'  {k}: {json.dumps(v, separators=(",", ":"))}' for k, v in lens.items()) + '\n};\n')


if __name__ == '__main__':
    main()
