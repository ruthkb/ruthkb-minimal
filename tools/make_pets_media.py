"""Build the WVC 2013 figures and flipbook videos for the pet-action page.

Usage: python tools/make_pets_media.py <pet-action-recognition repo> <paper_2013_WVC_action.pdf>

Everything here is real output, nothing is generated:
  - paper figures: the images embedded in the published WVC 2013 PDF;
  - replay-2013.mp4: the frames the 2013 code (OpenCV 4 port) saved while it ran on replay fold 1,
    one per 1-second block, in order. The green "Acao ENTERRAR" is drawn by the 2013 code. The band
    at the bottom is added here: block number, true action (data/replay/fold1/labels.csv) and the
    2013 decision parsed from the run log, so a viewer can see which marks are right;
  - bgsub-2013.mp4: the 24 burying blocks the 1s2f + background-subtraction variant kept in 2013,
    levels stretched so the thin silhouettes stay visible on a small screen;
  - public-2013.mp4: the same 2013 code on two public Pexels clips (digging soil, walking).
Needs Pillow, PyMuPDF and imageio-ffmpeg.
"""
import csv
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import fitz
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / "assets" / "img" / "pets"
VID = ROOT / "assets" / "video" / "pets"
FONT = "C:/Windows/Fonts/consola.ttf"
NAMES = {"burying": "burying", "sitting_in_box": "sitting in the box", "walking": "walking",
         "digging": "digging soil", "other": "walking"}
RIGHT, WRONG, INK, DIM = (111, 214, 200), (255, 138, 122), (240, 242, 243), (170, 178, 182)


def save(img: Image.Image, rel: str, q_webp: int = 86, q_avif: int = 66) -> None:
    path = IMG / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path.with_suffix(".webp"), "WEBP", quality=q_webp, method=6)
    img.save(path.with_suffix(".avif"), "AVIF", quality=q_avif, speed=4)
    print(f"{rel:28s} {img.width}x{img.height}")


def num(p: Path) -> int:
    return int(re.findall(r"\d+", p.stem)[0])


def block_of(frame_pos: int) -> int:  # same rule as eval/score.py
    return (frame_pos - 1) // 30 - 1


def verdicts(log: Path) -> dict[int, bool]:
    out = {}
    for line in log.read_text(errors="replace").splitlines():
        if "ACAO RECONHECIDA" in line or "Acao nao encontrada" in line:
            out[block_of(int(re.search(r"Frame:\s*(\d+)", line).group(1)))] = "RECONHECIDA" in line
    return out


def band(img: Image.Image, left: str, said: str, ok: bool) -> Image.Image:
    img = img.convert("RGB").resize((720, 480))
    d = ImageDraw.Draw(img, "RGBA")
    f = ImageFont.truetype(FONT, 17)
    d.rectangle((0, 438, 720, 480), fill=(14, 17, 19, 225))
    d.text((14, 449), left, font=f, fill=DIM)
    verdict = f"2013 code: {said}"
    mark = "  right" if ok else "  wrong"
    w1 = d.textlength(verdict, font=f)
    w2 = d.textlength(mark, font=f)
    d.text((706 - w1 - w2, 449), verdict, font=f, fill=INK)
    d.text((706 - w2, 449), mark, font=f, fill=RIGHT if ok else WRONG)
    return img


def encode(frames: list[Image.Image], out: Path, fps: float, crf: int = 26) -> None:
    import imageio_ffmpeg
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for i, im in enumerate(frames):
            im.save(f"{tmp}/{i:04d}.png")
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-framerate", str(fps),
                        "-i", f"{tmp}/%04d.png", "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "slow",
                        "-crf", str(crf), "-g", "6", "-movflags", "+faststart", "-an", str(out)], check=True)
    print(f"{out.name:28s} {len(frames)} frames, {out.stat().st_size // 1024} KB")


def main(repo: Path, pdf: Path) -> None:
    # 1. figures from the published paper (page, image index on that page)
    doc = fitz.open(pdf)
    figs = {"paper/fig1a-blocks": (2, 1), "paper/fig1b-bgsub": (2, 2), "paper/fig2-accuracy": (4, 0),
            "paper/fig3a-false-positives": (5, 0), "paper/fig3b-true-positives": (5, 1)}
    for rel, (page, k) in figs.items():
        xref = doc[page - 1].get_images(full=True)[k][0]
        raw = doc.extract_image(xref)
        tmp = IMG / "_fig.bin"
        IMG.mkdir(parents=True, exist_ok=True)
        tmp.write_bytes(raw["image"])
        img = Image.open(tmp).convert("RGB")
        save(img, rel)
        tmp.unlink()
        if rel.endswith("fig3b-true-positives"):  # two single tiles for the research index row
            save(img.crop((6, 4, 240, 161)), "paper/tp-tile-1")
            save(img.crop((248, 334, 481, 491)), "paper/tp-tile-2")

    # 2. the 2013 code on replay fold 1, with truth and decision in a band
    runs = repo / "runs" / "original"
    with open(repo / "data" / "replay" / "fold1" / "labels.csv") as fh:
        truth = [r["label"] for r in csv.DictReader(fh)]
    said = verdicts(runs / "replay_fold1_multiclass_1s3f.log")
    frames = []
    for p in sorted((runs / "fold1").glob("*.jpg"), key=num):
        k = block_of(num(p))
        if k not in said or k >= len(truth):
            continue
        pos = said[k]
        ok = pos == (truth[k] == "burying")
        frames.append(band(Image.open(p), f"block {k + 1:02d} · true: {NAMES[truth[k]]}",
                           "burying" if pos else "not burying", ok))
    encode(frames, VID / "replay-2013.mp4", fps=3)
    save(frames[0], "video/replay-2013")

    # 3. the 2013 background-subtraction variant: what it kept
    bs = sorted((repo / "original-2013" / "treinamentos_prontos" / "1s2f_BS" / "output" / "relevantes").glob("*.jpg"), key=num)
    bs_frames = [ImageOps.autocontrast(Image.open(p).convert("L"), cutoff=(0, 0.5)).convert("RGB") for p in bs]
    encode(bs_frames, VID / "bgsub-2013.mp4", fps=3)
    save(bs_frames[3], "video/bgsub-2013")

    # 4. the 2013 code on someone else's cat (Pexels clips, multi-class 1s3f)
    pub = []
    for clip, label in (("pexels_3678095_digging_soil", "digging"), ("pexels_3678095_walking", "other")):
        said = verdicts(runs / f"public_{clip}_multiclass_1s3f.log")
        for p in sorted((runs / "public" / clip / "mc").glob("*.jpg"), key=num):
            k = block_of(num(p))
            if k not in said:
                continue
            pos = said[k]
            pub.append(band(Image.open(p), f"public clip · true: {NAMES[label]}",
                            "burying" if pos else "not burying", pos == (label == "digging")))
    encode(pub, VID / "public-2013.mp4", fps=3, crf=31)
    save(pub[2], "video/public-2013")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
