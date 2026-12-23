"""assets/data/art-galaxy.bin: the works of the Atlas's Galaxy room, packed for the art-movement page
(assets/art-galaxy.js). Run from the site root after copying a new build of the Atlas; needs numpy and Pillow.

12 bytes per work: uint16 x, y arranged by colour; uint16 x, y arranged by SigLIP 2 (-1..1 as
0..65535); uint8 r, g, b, the work's mean colour; uint8 delay. In a fixed random order, so that no
source or movement is always drawn on top.
"""
import numpy as np

SRC, OUT = "research/art-movement-recognition/atlas/data/", "assets/data/art-galaxy.bin"

lab = np.fromfile(SRC + "lab.bin", "<f4").reshape(-1, 3).astype(float)
places = [np.fromfile(SRC + f"pos_{k}.bin", "<f4").reshape(-1, 2) for k in ("color", "siglip")]
n = len(lab)
L, a, b = lab.T  # OKLab (Björn Ottosson, 2020) -> sRGB
l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3
rgb = np.stack([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
                -.0041960863 * l - .7034186147 * m + 1.707614701 * s], 1).clip(0, 1)
rgb = np.where(rgb <= .0031308, 12.92 * rgb, 1.055 * rgb ** (1 / 2.4) - .055)
rec = np.zeros(n, [("p", "<u2", 4), ("c", "u1", 4)])
xy = np.concatenate(places, 1)
assert len(xy) == n and np.abs(xy).max() <= 1.0001, np.abs(xy).max()
rec["p"] = np.round((xy.clip(-1, 1) + 1) / 2 * 65535)
rec["c"][:, :3] = np.round(rgb * 255)
rng = np.random.default_rng(2015)
rec["c"][:, 3] = rng.integers(0, 256, n)
rec[rng.permutation(n)].tofile(OUT)
print(n, "works,", rec.nbytes, "bytes")

# The still picture, for when nothing can move: the arrangement by colour, as the page draws it.
from PIL import Image  # noqa: E402

W, H, UP = 1600, 800, 2
rec = np.fromfile(OUT, rec.dtype)
k = min(W, H) * .485
kx, ky = k * 1.75, k
size = np.sqrt(kx * ky * 2.6 / n) * UP
x = (W / 2 + (rec["p"][:, 0] / 65535 * 2 - 1) * kx) * UP
y = (H / 2 - (rec["p"][:, 1] / 65535 * 2 - 1) * ky) * UP
img = np.zeros((H * UP, W * UP, 4), "u1")
reach = int(size / 2) + 1
for dy in range(-reach, reach + 1):
    for dx in range(-reach, reach + 1):
        px, py = np.round(x).astype(int) + dx, np.round(y).astype(int) + dy
        ok = (np.hypot(px - x, py - y) <= size / 2) & (px >= 0) & (py >= 0) & (px < W * UP) & (py < H * UP)
        img[py[ok], px[ok], :3], img[py[ok], px[ok], 3] = rec["c"][ok, :3], 255
still = Image.fromarray(img).resize((W, H), Image.BOX)
still.save("assets/img/art/atlas-galaxy.webp", quality=70, method=6)
