"""Dizzy baby chicks, flat cartoon style. 24-frame seamless loop, 4x6, 512x256."""
import math
from PIL import Image, ImageDraw

W, H, N = 512, 256, 24
CX, CY, RX, RY = 256, 132, 165, 44
S = 4                                   # supersampling
INK, YEL, SHADE = (58, 32, 22), (255, 214, 45), (242, 170, 30)
ORG, PINK, WHITE = (255, 138, 28), (255, 140, 120), (255, 255, 255)
LINE = 5                                # outline thickness

def ellipse(cx, cy, rx, ry, ang=0, a0=0, a1=math.tau):
    c, s = math.cos(ang), math.sin(ang)
    pts = [(a0+(a1-a0)*k/48) for k in range(49)]
    return [(cx+rx*math.cos(t)*c-ry*math.sin(t)*s, cy+rx*math.cos(t)*s+ry*math.sin(t)*c) for t in pts]

class Pen:
    def __init__(self, size, face=1):
        self.im = Image.new("RGBA", (size*S, size*S))
        self.d = ImageDraw.Draw(self.im)
        self.mid, self.face = size/2, face
    def P(self, pts):
        return [((self.mid+px*self.face)*S, (self.mid+py)*S) for px, py in pts]
    def stroke(self, pts, width, color):
        q, r = self.P(pts), width*S/2
        self.d.line(q, fill=color, width=int(width*S), joint="curve")
        for x, y in (q[0], q[-1]):                      # round caps
            self.d.ellipse((x-r, y-r, x+r, y+r), fill=color)
    def shapes(self, polys, fill, line=LINE):
        """Outline the union of the shapes, then fill: no inner seams."""
        for p in polys:
            self.stroke(p+p[:2], line*2, INK)
        for p in polys:
            self.d.polygon(self.P(p), fill=fill)

def chick(flap, face, spin):
    g = Pen(140, face)                                  # +x = facing
    for fx in (-9, 11):                                 # feet
        g.stroke([(fx, 36), (fx, 46), (fx+9, 47)], 10, INK)
        g.stroke([(fx, 36), (fx, 46), (fx+9, 47)], 4, ORG)
    g.shapes([ellipse(-31, 8, 12, 7, .6),               # tail, body, head, tuft
              ellipse(-4, 15, 30, 26), ellipse(8, -14, 29, 27),
              [(-1, -37), (-2, -53), (8, -44), (14, -56), (18, -36)]], YEL)
    g.d.polygon(g.P(ellipse(-4, 15, 30, 26, a0=.35, a1=2.55)
                    + ellipse(-4, 8, 27, 24, a0=2.4, a1=.5)), fill=SHADE)
    for ex, r in ((5, 10.5), (27, 8.5)):                # dizzy eyes
        g.shapes([ellipse(ex, -18, r, r)], WHITE, 2.5)
        pts = []
        for k in range(61):
            t = k/60*2*math.tau
            rr = .5+(r-3.2)*k/60
            pts.append((ex+rr*math.cos(t+spin*math.tau), -18+rr*math.sin(t+spin*math.tau)))
        g.stroke(pts, 2, INK)
    g.shapes([[(19, -8), (41, 0), (19, 8)]], ORG, 3.5)  # beak
    g.stroke([(21, 1), (37, 0)], 2.5, INK)
    g.d.polygon(g.P(ellipse(4, -2, 6, 3.5)), fill=PINK)
    a = .35+flap*.6                                     # wing
    wx, wy = -13-8*math.cos(a), 14-10*math.sin(a)
    g.shapes([ellipse(wx, wy, 16, 10, a)], SHADE, 4)
    return g.im.convert("RGBa")

def star(rot):
    g = Pen(48)
    pts = [((17 if k % 2 == 0 else 8)*math.cos(rot+k*math.pi/4),
            (17 if k % 2 == 0 else 8)*math.sin(rot+k*math.pi/4)) for k in range(8)]
    g.shapes([pts], YEL, 3)
    return g.im.convert("RGBa")

def frame(i):
    p = i/N
    items = [(math.tau*(k+p)/3 + off, kind) for k in range(3)
             for off, kind in ((0, "chick"), (math.tau/6, "star"))]
    out = Image.new("RGBA", (W, H))
    for a, kind in sorted(items, key=lambda t: math.sin(t[0])):   # back first
        depth = (math.sin(a)+1)/2
        cx, cy = CX+RX*math.cos(a), CY+RY*math.sin(a)
        if kind == "chick":
            face = 1 if math.sin(a) <= 0 else -1
            sp = chick(math.sin(math.tau*p*3), face, -p*2)
            size = int(140*(.62+.3*depth))
            cy += 4*math.sin(math.tau*p*2) - 4
        else:
            sp = star(math.tau*p/4)
            size = int(48*(.5+.45*depth))
            cy -= 10
        sp = sp.resize((size, size), Image.LANCZOS).convert("RGBA")
        layer = Image.new("RGBA", (W, H))
        layer.paste(sp, (round(cx-size/2), round(cy-size/2)))
        out.alpha_composite(layer)
    return out

if __name__ == "__main__":
    sheet = Image.new("RGBA", (W*4, H*6))
    for i in range(N):
        sheet.paste(frame(i), ((i % 4)*W, (i//4)*H))
    sheet.save("stun_chicks_4x6_512x256_20fps.png")
