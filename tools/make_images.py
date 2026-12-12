"""Build the site's project images from the repositories' real outputs.

Run from the site root:  python tools/make_images.py
Needs Pillow >= 11 (WebP + AVIF) and NumPy. Reads the sibling repositories in ../,
writes assets/img/<project>/*.{avif,webp}. Nothing here is decorative: every pixel
comes from a 2013/2015 artefact, a re-run, or a screenshot of the running code.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SITE = Path(__file__).resolve().parents[1]
REPOS = SITE.parent
OUT = SITE / "assets" / "img"
SCRATCH = Path(sys.argv[1]) if len(sys.argv) > 1 else None  # folder with screenshots (cap_list.png, scatter_raw.png)

PLATE = (14, 16, 17)  # same as --plate in site.css (oklch ~0.17 0 0)


def save(img: Image.Image, rel: str, q_webp: int = 80, q_avif: int = 55) -> None:
    """Write rel.avif and rel.webp; print the size so the HTML can carry width/height."""
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img = img.convert("RGB")
    img.save(path.with_suffix(".webp"), "WEBP", quality=q_webp, method=6)
    img.save(path.with_suffix(".avif"), "AVIF", quality=q_avif, speed=4)
    kb = path.with_suffix(".avif").stat().st_size // 1024, path.with_suffix(".webp").stat().st_size // 1024
    print(f"{rel:42s} {img.width}x{img.height}  avif {kb[0]} KB  webp {kb[1]} KB")


def grid(tiles: list[Image.Image], cols: int, gap: int, bg=PLATE) -> Image.Image:
    w, h = tiles[0].size
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap), bg)
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * (w + gap), (i // cols) * (h + gap)))
    return sheet


# --------------------------------------------------------------------------- pets (2013)
def pets() -> None:
    g = REPOS / "pet-action-recognition" / "original-2013" / "treinamentos_prontos"
    num = lambda p: int(p.stem)  # noqa: E731
    burying = sorted((g / "1s3f/output/relevantes").glob("*.jpg"), key=num)
    sitting = sorted((g / "1s3f/output/classe1").glob("*.jpg"), key=num)
    walking = sorted((g / "1s3f/output/classe2").glob("*.jpg"), key=num)
    bgsub = sorted((g / "1s2f_BS/output/relevantes").glob("*.jpg"), key=num)

    tw, th = 480, 320
    pick = lambda fs, idx: [Image.open(fs[i]).convert("RGB").resize((tw, th), Image.LANCZOS) for i in idx]  # noqa: E731
    # Hero plate: one row per action, as the 2013 galleries hold them.
    rows = pick(burying, [0, 4, 9, 20]) + pick(sitting, [0, 8, 16, 30]) + pick(walking, [1, 3, 5, 12])
    save(grid(rows, 4, 8), "pets/plate")
    # One block, large: the "space-time block" idea in one picture.
    save(Image.open(walking[3]).convert("RGB"), "pets/block-walking", q_webp=88, q_avif=70)
    save(Image.open(burying[4]).convert("RGB"), "pets/block-burying")
    # Background-subtraction variant (1s2f_BS): silhouettes, which in the code act as frame differences.
    save(grid(pick(bgsub, [0, 1, 2, 4]), 4, 8), "pets/bgsub")
    # Home thumbnail.
    save(Image.open(walking[3]).convert("RGB").resize((600, 400), Image.LANCZOS), "pets/thumb")


# --------------------------------------------------------------------------- LIBRAS (2015)
POSE = ["nose", "l_shoulder", "r_shoulder", "l_elbow", "r_elbow", "l_wrist", "r_wrist"]
HAND_EDGES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (5, 9), (9, 10), (10, 11),
              (11, 12), (9, 13), (13, 14), (14, 15), (15, 16), (13, 17), (17, 18), (18, 19), (19, 20), (0, 17)]


def libras() -> None:
    root = REPOS / "libras-action-recognition" / "data" / "cache"
    traj = root / "original" / "trajectories"
    lms = root / "modern" / "landmarks"
    signers, sign = ["01", "02", "05", "06"], "aluno"
    W, H = 1280, 720
    crop = (330, 130, 960, 760)  # union of where both kinds of path fall in MINDS-Libras framing (same box for both rows)

    then_tiles, now_tiles = [], []
    for s in signers:
        stem = f"minds__s{s}__{sign}__01"
        t = Image.open(traj / f"{stem}.png").convert("L").crop(crop)
        # thicken the 1-px strokes a little so they survive downscaling, keep white-on-black
        t = t.filter(ImageFilter.MaxFilter(3)).convert("RGB")
        then_tiles.append(t.resize((340, 340), Image.LANCZOS))

        a = np.load(lms / f"{stem}.npy")
        img = Image.new("RGB", (W, H + 60), (0, 0, 0))  # wrists can dip below the frame
        d = ImageDraw.Draw(img)
        o = len(POSE) * 2
        for slot, colour in ((0, (176, 236, 226)), (1, (62, 201, 182))):
            present = a[:, -2 + slot] > 0
            pts = a[:, o + slot * 63: o + slot * 63 + 63].reshape(len(a), 21, 3)
            wrist = [(float(p[0, 0]) * W, float(p[0, 1]) * H) for p, ok in zip(pts, present) if ok]
            tip = [(float(p[8, 0]) * W, float(p[8, 1]) * H) for p, ok in zip(pts, present) if ok]
            if len(wrist) > 1:
                d.line(tip, fill=tuple(int(c * 0.55) for c in colour), width=3, joint="curve")
                d.line(wrist, fill=colour, width=5, joint="curve")
        now_tiles.append(img.crop(crop).resize((340, 340), Image.LANCZOS))

    save(grid(then_tiles, 4, 8, (0, 0, 0)), "libras/trajectories-2015")
    save(grid(now_tiles, 4, 8, (0, 0, 0)), "libras/landmarks-2026")
    save(then_tiles[0].resize((400, 400), Image.LANCZOS), "libras/thumb")

    # Landmark sequence for the animated figure (one clip, ints 0..1000, ~40 KB of JSON).
    stem = "minds__s01__aluno__01"
    a = np.load(lms / f"{stem}.npy")
    frames = []
    for f in a:
        pose = [[round(float(f[2 * i]) * 1000), round(float(f[2 * i + 1]) * 1000)] for i in range(len(POSE))]
        hands = []
        for slot in range(2):
            if f[-2 + slot] > 0:
                p = f[o + slot * 63: o + slot * 63 + 63].reshape(21, 3)
                hands.append([[round(float(x) * 1000), round(float(y) * 1000)] for x, y, _ in p])
            else:
                hands.append(None)
        frames.append({"p": pose, "h": hands})
    meta = {"source": f"MINDS-Libras (CC BY 4.0), signer 1, sign 'aluno', take 1; MediaPipe landmarks from libras-action-recognition",
            "aspect": [16, 9], "fps": 30, "pose": POSE, "handEdges": HAND_EDGES, "frames": frames}
    out = SITE / "assets" / "data" / "libras-aluno-s01.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(meta, separators=(",", ":")), encoding="utf-8")
    print(f"{'data/libras-aluno-s01.json':42s} {len(frames)} frames  {out.stat().st_size // 1024} KB")


# --------------------------------------------------------------------------- Slashdot (2014)
def slashdot() -> None:
    mds = Image.open(REPOS / "slashdot-zoo-signs" / "results" / "part1_sample_mds.png").convert("RGB")
    save(mds, "slashdot/mds", q_webp=88, q_avif=70)
    save(mds.resize((400, 333), Image.LANCZOS), "slashdot/thumb", q_webp=85, q_avif=65)


# --------------------------------------------------------------------------- screenshots
def screenshots() -> None:
    if not SCRATCH:
        print("no screenshot folder given; skipping CAP app and 2015 scatterplot")
        return
    cap = Image.open(SCRATCH / "cap_list.png").convert("RGB")
    save(cap, "cap/lending-desk", q_webp=86, q_avif=62)
    scatter = Image.open(SCRATCH / "scatter_raw.png").convert("RGB")
    save(scatter, "art/scatter-2015", q_webp=84, q_avif=60)
    save(scatter.crop((700, 0, 1800, 700)).resize((660, 420), Image.LANCZOS), "art/thumb")


if __name__ == "__main__":
    pets()
    libras()
    slashdot()
    screenshots()
