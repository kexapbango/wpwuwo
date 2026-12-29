"""Clean white parry, matching the warning flash. 20 frames, 4x5, 512x512, 50 fps, attacker to the right."""
import numpy as np
from PIL import Image

W, SS, N = 512, 2, 20
y, x = (np.mgrid[0:W*SS, 0:W*SS].astype(np.float32)+.5)/SS - W/2
r, th = np.hypot(x, y), np.arctan2(y, x)

clamp = lambda v: np.clip(v, 0, 1)
out = lambda t: 1-(1-clamp(t))**3

def needle(cx, cy, ang, length, width):
    c, s = np.cos(ang), np.sin(ang)
    u, v = (x-cx)*c+(y-cy)*s, -(x-cx)*s+(y-cy)*c
    t = clamp(1-np.abs(u)/max(length, 1e-3))
    return clamp(width*t**1.6-np.abs(v)+.5)*(t > 0)

def over(img, color, a):
    a = clamp(a)[..., None]
    return np.dstack([np.float32(color)/255*a, a]) + img*(1-a)

def lit(img, shape, width_scale, alpha):
    """thin cool rim, then pale body, then white core"""
    for color, k, o in (((185,208,255), 1.0, .45), ((232,240,255), width_scale, .9), ((255,255,255), width_scale*.5, 1)):
        img = over(img, color, shape(k)*o*alpha)
    return img

rng = np.random.default_rng(5)
SPARKS = [(np.radians(a+rng.uniform(-8,8)), rng.uniform(130,190), rng.uniform(.75,1.15))
          for a in (-70,-42,-18,12,38,68,128,-125)]

def frame(i):
    t = i*20                                            # ms after contact
    img = np.zeros((W*SS, W*SS, 4), np.float32)
    pop = float(np.exp(-(t/70)**2))
    die = float(clamp((t-20)/220))
    # halo
    img = over(img, (200,220,255), np.exp(-(r/(55+45*pop))**2)*(.25+.35*pop)*(1-die))
    # thin ring
    if 20 <= t < 260:
        p = (t-20)/240
        R, w = 35+165*out(p), 4.5*(1-p)+.5
        img = over(img, (200,220,255), np.exp(-((r-R)/(w*3))**2)*.3*(1-p))
        img = over(img, (255,255,255), clamp(w-np.abs(r-R)+.5)*(1-p))
    # guard arc facing the attacker
    if t < 200:
        p = t/200
        R = 105+35*out(p)
        taper = clamp(1-(th/1.15)**2)
        arc = lambda k: clamp(9*k*(1-p)*taper-np.abs(np.hypot(x+55, y)-R)+.5)*(taper > 0)
        a = np.arctan2(y, x+55)
        taper = clamp(1-(a/1.0)**2)
        img = lit(img, arc, .65, 1-p**2)
    # slanted cross flash, full on the first frame
    if t < 240:
        g = (1-die)**1.4
        cross = lambda k: np.maximum.reduce([
            needle(0, 0, -.55, 235*(1+.1*die), 13*g*k), needle(0, 0, .75, 150, 9*g*k),
            needle(0, 0, 1.57, 70*(1-die), 5*g*k)])
        img = lit(img, cross, .7, 1-die**3)
        img = over(img, (255,255,255), np.exp(-(r/(5+22*pop))**2)*(1-die))
    # needle sparks: fly out, decelerate, shrink
    if t >= 20:
        for ang, dist, life in SPARKS:
            p = (t-20)/(320*life)
            if p < 1:
                d = 30+dist*out(p)
                L, w = 30*(1-p)+2, 3.4*(1-p)**.7
                sh = lambda k: needle(d*np.cos(ang), d*np.sin(ang), ang, L, w*k)
                img = lit(img, sh, .8, 1-p**3)
    img *= clamp((W/2-6-np.maximum(np.abs(x), np.abs(y)))/22)[..., None]
    img = img.reshape(W, SS, W, SS, 4).mean((1, 3))
    if i == N-1:
        img[:] = 0
    a = img[..., 3:]
    rgb = np.where(a > 1e-4, img[..., :3]/np.maximum(a, 1e-4), 1)
    return Image.fromarray((np.dstack([rgb, a]).clip(0,1)*255+.5).astype(np.uint8), "RGBA")

if __name__ == "__main__":
    sheet = Image.new("RGBA", (W*4, W*5))
    for i in range(N):
        sheet.paste(frame(i), ((i % 4)*W, (i//4)*W))
    sheet.save("parry_4x5_512x512_50fps.png")
