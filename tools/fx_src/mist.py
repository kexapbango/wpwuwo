"""Subtle purple mist made of drifting puffs. 48-frame seamless loop, 8x6, 256x320, 16 fps."""
import numpy as np
from PIL import Image

W, H, N = 256, 320, 48
y, x = np.mgrid[0:H, 0:W].astype(np.float32) + .5
GRID = np.random.default_rng(1).random((64, 64)).astype(np.float32)

def noise(u, v):
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u-iu, v-iv
    fu, fv = fu*fu*(3-2*fu), fv*fv*(3-2*fv)
    g = lambda a, b: GRID[b % 64, a % 64]
    return ((g(iu, iv)*(1-fu)+g(iu+1, iv)*fu)*(1-fv)
            + (g(iu, iv+1)*(1-fu)+g(iu+1, iv+1)*fu)*fv)

def smooth(a, b, v):
    t = np.clip((v-a)/(b-a), 0, 1)
    return t*t*(3-2*t)

def puffs(count, seed, low_bias):
    rng = np.random.default_rng(seed)
    out = []
    for k in range(count):
        h = rng.random()**low_bias                      # 0 = feet, 1 = head
        side = rng.choice((-1, 1))
        out.append(dict(
            x=W/2 + rng.uniform(-48, 48)*(1-.4*h), y=276 - 218*h,
            dx=side*rng.uniform(12, 40), dy=-rng.uniform(10, 34),
            r=rng.uniform(17, 30)*(1.2-.35*h), birth=(k + rng.random()*.6)/count,
            u=rng.uniform(0, 64), v=rng.uniform(0, 64), lilac=rng.random()))
    return out

def frame(i, layer):
    count, seed, opacity, low_bias = layer
    img = np.zeros((H, W, 4), np.float32)               # premultiplied
    for q in puffs(count, seed, low_bias):
        age = (i/N - q["birth"]) % 1                    # born, drifts, dies; loops cleanly
        fade = smooth(0, .25, age)*(1-smooth(.35, 1, age))
        if fade <= 0:
            continue
        cx = q["x"] + q["dx"]*age + 7*np.sin(age*4 + q["u"])
        cy = q["y"] + q["dy"]*age
        r = q["r"]*(.65 + .85*(1-(1-age)**2))           # spreads out, slowing
        x0, x1 = max(int(cx-2.2*r), 0), min(int(cx+2.2*r)+1, W)
        y0, y1 = max(int(cy-1.7*r), 0), min(int(cy+1.7*r)+1, H)
        box = (slice(y0, y1), slice(x0, x1))
        u, v = (x[box]-cx)/r, (y[box]-cy)/(r*.65)       # flattened: mist spreads sideways
        u2 = u + (noise(u*1.7+q["u"]+age, v*1.7+q["v"])-.5)*1.3
        v2 = v + (noise(u*1.7+q["v"], v*1.7+q["u"]-age)-.5)*1.3
        tex = (noise(u2*2.2+q["u"], v2*2.2+q["v"]+age*1.5)*.65
               + noise(u2*5+q["v"], v2*5+q["u"])*.35)
        body = np.exp(-(u2*u2+v2*v2)*1.5)
        a = body * smooth(.18+.3*age, .85, tex) * fade*opacity   # breaks into shreds
        t = q["lilac"]
        col = (np.float32((112, 62, 172))*(1-t) + np.float32((176, 134, 226))*t)/255
        a = a[..., None]
        img[box] = np.concatenate([col*a, a], axis=2) + img[box]*(1-a)
    edge = smooth(0, 20, x)*smooth(0, 20, W-x)*smooth(0, 20, y)*smooth(0, 14, H-y)
    img *= edge[..., None]
    al = img[..., 3:]
    rgb = np.where(al > 1e-4, img[..., :3]/np.maximum(al, 1e-4), 0)
    return Image.fromarray((np.dstack([rgb, al]).clip(0, 1)*255+.5).astype(np.uint8), "RGBA")

#           puffs, seed, opacity, weight toward feet
LAYERS = {"back": (52, 4, .62, 1.1), "front": (28, 9, .44, 1.35)}

if __name__ == "__main__":
    for name, layer in LAYERS.items():
        sheet = Image.new("RGBA", (W*8, H*6))
        for i in range(N):
            sheet.paste(frame(i, layer), ((i % 8)*W, (i//8)*H))
        sheet.save(f"mist_{name}_8x6_256x320_16fps.png")
