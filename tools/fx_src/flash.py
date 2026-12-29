"""Short white warning flash: 16-frame 2D flipbook (4x4, 512x256 cells, 50 fps)."""
import numpy as np
from PIL import Image

W, H, SS = 512, 256, 3                 # cell size, supersampling factor
N, COLS = 16, 4
rng = np.random.default_rng(7)

y, x = np.mgrid[0:H*SS, 0:W*SS].astype(np.float32)
x = (x + .5)/SS - W/2                  # pivot = exact cell centre
y = (y + .5)/SS - H/2

def smooth(a, b, v):
    t = np.clip((v-a)/(b-a), 0, 1)
    return t*t*(3-2*t)

def noise(u, v, grid):                 # smooth tileable value noise
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u-iu, v-iv
    fu, fv = fu*fu*(3-2*fu), fv*fv*(3-2*fv)
    n = grid.shape[0]
    g = lambda a, b: grid[b % n, a % n]
    top = g(iu, iv)*(1-fu) + g(iu+1, iv)*fu
    bot = g(iu, iv+1)*(1-fu) + g(iu+1, iv+1)*fu
    return top*(1-fv) + bot*fv

GRID = rng.random((32, 32)).astype(np.float32)

def spike(u, v, length, width, soft=.6):
    """Tapered needle along u, concave sides, anti-aliased edge."""
    t = np.clip(1-np.abs(u)/max(length, 1e-3), 0, 1)
    half = width*t**1.8
    return smooth(-soft, soft, half-np.abs(v))*(t > 0)

def over(dst, color, a):               # premultiplied "over"
    a = np.clip(a, 0, 1)[..., None]
    src = np.dstack([np.float32(color)/255*a, a])
    return src + dst*(1-a)

def render(i):
    p = i/(N-1)
    grow = 1-(1-min(p/.16, 1))**4              # snaps open, decelerating
    die = smooth(.25, 1.04, p)
    length = 225*(.18+.82*grow)*(1+.07*die)    # stretches a little as it dies
    thick = (.35+.65*grow)*(1-die)**1.25        # ...while getting thinner
    alpha = 1-smooth(.55, .97, p)
    pop = np.exp(-((p-.16)/.11)**2)            # brightness hit at the peak

    wob = (noise(x/28 - p*4, y/28, GRID)-.5)*2.2*die
    u, v = x, y+wob
    flow = noise(x/18 - np.sign(x)*p*9, y/5, GRID)   # streaks flow outward
    erode = smooth(die*1.05-.45, die*1.05+.15, flow)  # rising dissolve threshold
    tip = smooth(50, 190, np.abs(x))*.6                # only the tips break up
    erode = 1-(1-erode)*tip

    def cross(lk, wk):
        main = spike(u, v, length*lk, 11*thick*wk)
        vert = spike(v, u, 72*grow*(1-.5*die)*lk, 6*thick*wk)
        return np.maximum(main, vert)

    img = np.zeros((H*SS, W*SS, 4), np.float32)
    # 1 wide faint halo (plus slow afterglow)
    glow = np.exp(-((x/(length*.42+1))**2 + (y/(20+16*pop))**2))
    after = np.exp(-(x*x+y*y)/(2*(20+22*p)**2))
    after *= .22*smooth(.1, .25, p)*(1-smooth(.45, .93, p))
    img = over(img, (200, 220, 255), (.22*glow*(1-die)+.16*pop*glow+after)*alpha)
    # 2 thin deep rim, 3 body, 4 pale inner, 5 white core
    img = over(img, (185, 208, 255), cross(1.0, 1.9)*.45*erode*alpha)
    img = over(img, (232, 240, 255), cross(.97, 1.25)*.85*erode*alpha)
    img = over(img, (250, 252, 255), cross(.90, .80)*erode*alpha)
    img = over(img, (255, 255, 255), cross(.72, .48)*erode*alpha)
    # central hot spot
    r = np.hypot(x, y*1.25)
    hot = np.exp(-(r/(3+11*pop+4*grow*(1-die)))**2)*(1-smooth(.3, .7, p))
    img = over(img, (255, 255, 255), hot)

    # fade everything before the cell edge, then downsample while premultiplied
    img *= ((1-smooth(W/2-28, W/2-6, np.abs(x))) *
            (1-smooth(H/2-28, H/2-6, np.abs(y))))[..., None]
    img = img.reshape(H, SS, W, SS, 4).mean((1, 3))
    if i == N-1:
        img[:] = 0                              # clean last frame
    return img

def straight(img):                              # PNG wants straight alpha
    a = img[..., 3:]
    rgb = np.where(a > 1e-4, img[..., :3]/np.maximum(a, 1e-4), 1)
    return Image.fromarray((np.dstack([rgb, a]).clip(0, 1)*255+.5).astype(np.uint8), "RGBA")

if __name__ == "__main__":
    sheet = Image.new("RGBA", (W*COLS, H*N//COLS))
    for i in range(N):
        sheet.paste(straight(render(i)), ((i % COLS)*W, (i//COLS)*H))
    sheet.save("flash_4x4_512x256_50fps.png")
