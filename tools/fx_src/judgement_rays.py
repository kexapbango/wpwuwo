"""The Judgement Smite's hard light shafts -> assets/fx/judgement_rays.webp (needs numpy, Pillow).
The 'rays' layer of the Smite's preview renderer, with a fade at the far end. Half scale, like
smite_judgement.webp: the image's bottom middle is the point struck (5 px below it is cut off)."""
import numpy as np
from PIL import Image

rng = np.random.default_rng(5)
def tile(gy, gx):
    a = np.pad(rng.random((gy, gx)), 2, mode='wrap')
    im = Image.fromarray(a.astype(np.float32), 'F').resize(((gx + 4) * 256 // gx, (gy + 4) * 256 // gy), Image.BICUBIC)
    oy, ox = 512 // gy, 512 // gx
    return np.array(im)[oy:oy + 256, ox:ox + 256].clip(0, 1)
tile(6, 32); M = tile(12, 12)          # the second noise tile of the renderer
def ss(a, b, x):
    q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)

R = 600                                # reach, in the renderer's pixels
y, x = np.mgrid[0:R // 2, 0:R].astype(np.float32)
x, y = x * 2 + 1 - R, y * 2 + 1 - R    # from the point struck
th, d, a = np.arctan2(y, x) / (2 * np.pi), np.hypot(x, y), .2
rays = ss(.52, .75, M[int(a * .15 * 256) % 256, ((th * 3) * 256).astype(int) % 256]) * ss(20, 140, d) * (1 - ss(.55 * R, R, d))
out = np.zeros((R // 2, R, 4), np.uint8)
out[..., :3] = (255, 175, 50); out[..., 3] = (rays * 255).astype(np.uint8)
Image.fromarray(out).save('assets/fx/judgement_rays.webp', lossless=True)
