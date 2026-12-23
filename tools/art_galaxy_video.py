"""assets/video/art/galaxy.mp4 and its poster: the Atlas's Galaxy on black, as small paintings, going
from the arrangement by colour to the one by SigLIP 2 and back. For the Home menu and the Research page.
Only the works the Atlas shows as images (public domain and CC0), a sample of them so each can be seen.

Needs numpy, Pillow and ffmpeg; under a minute. From the site root, after copying a new build of the
Atlas:  python tools/art_galaxy_video.py [out folder]
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

DATA = "research/art-movement-recognition/atlas/data/"
W, H, UP, FPS = 432, 540, 2, 25
WORKS, TILE = 11000, 13       # how many, and their size before the picture is halved
HOLD, TRIP = 40, 110          # frames at rest on each arrangement, and on the way

info = json.load(open(DATA + "works.json", encoding="utf8"))
rng = np.random.default_rng(7)
pick = np.sort(rng.choice(info["shown"], WORKS, replace=False))
sheet = Image.open(DATA + info["thumbs"]["files"][0]).convert("RGB")
cols, side = info["thumbs"]["cols"], info["thumbs"]["tile"]
small = np.asarray(sheet.resize((cols * TILE, sheet.height * TILE // side), Image.LANCZOS))
tiles = np.stack([small[(i // cols) * TILE:(i // cols + 1) * TILE, (i % cols) * TILE:(i % cols + 1) * TILE] for i in pick])
a, b = (np.fromfile(DATA + f, "<f4").reshape(-1, 2)[pick] for f in ("pos_color.bin", "pos_siglip.bin"))
lab = np.fromfile(DATA + "lab.bin", "<f4").reshape(-1, 3)[pick]
delay = rng.random(WORKS).astype("f4")
order = np.argsort(np.hypot(lab[:, 1], lab[:, 2]))   # the most colourful are drawn last, on top
tiles, a, b, delay = tiles[order], a[order], b[order], delay[order]
oy, ox = np.mgrid[0:TILE, 0:TILE]


def frame(t: float) -> Image.Image:
    k = np.clip(t * 1.4 - .4 * delay, 0, 1)
    k = (k * k * (3 - 2 * k))[:, None]
    xy = (a * (1 - k) + b * k) * [W * .485 * UP, -H * .48 * UP] + [W * UP / 2, H * UP * .48]
    x, y = (xy.astype(int) - TILE // 2).T
    pad = TILE * 2
    img = np.zeros((H * UP + 2 * pad, W * UP + 2 * pad, 3), "u1")
    ok = (x > -pad) & (y > -pad) & (x < W * UP + pad - TILE) & (y < H * UP + pad - TILE)
    img[y[ok, None, None] + pad + oy, x[ok, None, None] + pad + ox] = tiles[ok]
    return Image.fromarray(img[pad:-pad, pad:-pad]).resize((W, H), Image.BOX)


if __name__ == "__main__":
    root = sys.argv[1] if len(sys.argv) > 1 else "assets"
    for d in (f"{root}/video/art", f"{root}/img/art/video"):
        os.makedirs(d, exist_ok=True)
    way = [i / TRIP for i in range(1, TRIP)]
    ts = [0.] * HOLD + way + [1.] * HOLD + way[::-1]
    out = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "35", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{root}/video/art/galaxy.mp4"], stdin=subprocess.PIPE)
    done = {}
    for t in ts:
        if t not in done:
            done[t] = frame(t).tobytes()
        out.stdin.write(done[t])
    out.stdin.close()
    out.wait()
    frame(0).save(f"{root}/img/art/video/galaxy.webp", quality=70, method=6)
    print(len(ts) / FPS, "s", os.path.getsize(f"{root}/video/art/galaxy.mp4"), "bytes; poster", os.path.getsize(f"{root}/img/art/video/galaxy.webp"))
