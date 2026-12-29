"""Small on-hit self heal. 10 frames, 5x2, 256x256, 25 fps (0.4 s). Pivot = character centre."""
import math
from PIL import Image, ImageDraw

W, S, N = 256, 4, 10
INK, GREEN, LIGHT = (35,58,42,255), (86,206,104,255), (178,244,150,255)
PLUS = [(46, 30, 9, 0), (58, 8, 6, 2)]          # x, start y, size, first frame: beside the body

def frame(i):
    im = Image.new("RGBA", (W*S, W*S))
    d = ImageDraw.Draw(im)
    for x, y, size, start in PLUS:
        a = (i-start)/7
        if not 0 <= a < 1:
            continue
        s = size*(1.15 if a < .2 else 1) * (1-max(0, a-.6)/.4)
        if s < 2:
            continue
        cx, cy = W/2+x, W/2+y-28*(1-(1-a)**2)
        k = s*.38
        pts = [(-k,-s),(k,-s),(k,-k),(s,-k),(s,k),(k,k),(k,s),(-k,s),(-k,k),(-s,k),(-s,-k),(-k,-k)]
        q = [((cx+u)*S, (cy+v)*S) for u, v in pts]
        d.line(q+q[:2], fill=INK, width=int(5*S), joint="curve")
        d.polygon(q, fill=GREEN if a > .15 else LIGHT)
    return im.resize((W, W), Image.LANCZOS)

if __name__ == "__main__":
    sheet = Image.new("RGBA", (W*5, W*2))
    for i in range(N):
        sheet.paste(frame(i), ((i % 5)*W, (i//5)*W))
    sheet.save("heal_tick_5x2_256x256_25fps.png")
